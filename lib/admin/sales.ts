import { getDb, nowIso, syncProductStock } from "./db";
import { writeAudit } from "./queries";

export type SaleLineInput = { product_id: number; quantity: number };

export type CommittedSale = {
  saleId: number;
  receiptNo: string;
  total: number;
  items: Array<{ product_id: number; name: string; quantity: number; unit_price: number; subtotal: number }>;
};

export function commitSale(input: {
  userId: number;
  customerId: string | null;
  paymentMethod: string;
  paymentStatus: string;
  lines: SaleLineInput[];
  note?: string;
}): CommittedSale {
  const merged = new Map<number, number>();
  for (const line of input.lines) {
    const productId = Number(line.product_id);
    const quantity = Number(line.quantity);
    if (!Number.isInteger(productId) || productId <= 0) throw new Error("Invalid product on a line item.");
    if (!Number.isInteger(quantity) || quantity <= 0) throw new Error("Quantities must be positive whole numbers.");
    merged.set(productId, (merged.get(productId) ?? 0) + quantity);
  }
  if (merged.size === 0) throw new Error("Add at least one product.");

  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const items: CommittedSale["items"] = [];
    for (const [productId, quantity] of merged.entries()) {
      const product = db
        .prepare(
          "SELECT product_id, product_name, unit_price, stock_quantity, is_active FROM PRODUCTS WHERE product_id = ?",
        )
        .get(productId) as
        | { product_id: number; product_name: string; unit_price: number; stock_quantity: number; is_active: number }
        | undefined;
      if (!product || !product.is_active) throw new Error(`Product ${productId} is not available.`);
      if (product.stock_quantity < quantity) {
        throw new Error(`Insufficient stock for ${product.product_name}. Available: ${product.stock_quantity}.`);
      }

      const batches = db
        .prepare(
          `SELECT inventory_id, stock_quantity
           FROM INVENTORY
           WHERE product_id = ? AND stock_quantity > 0
             AND (expiry_date IS NULL OR date(expiry_date) >= date('now'))
           ORDER BY (expiry_date IS NULL), date(expiry_date) ASC, inventory_id ASC`,
        )
        .all(productId) as Array<{ inventory_id: number; stock_quantity: number }>;

      let remaining = quantity;
      for (const batch of batches) {
        if (remaining <= 0) break;
        const take = Math.min(batch.stock_quantity, remaining);
        db.prepare("UPDATE INVENTORY SET stock_quantity = stock_quantity - ?, updated_at = ? WHERE inventory_id = ?").run(
          take,
          nowIso(),
          batch.inventory_id,
        );
        remaining -= take;
      }
      if (remaining > 0) {
        throw new Error(
          `Not enough unexpired stock for ${product.product_name}. Expired batches cannot be sold (FEFO).`,
        );
      }

      const unitPrice = Number(product.unit_price);
      items.push({
        product_id: productId,
        name: product.product_name,
        quantity,
        unit_price: unitPrice,
        subtotal: Number((unitPrice * quantity).toFixed(2)),
      });
      syncProductStock(db, productId);
    }

    const total = Number(items.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2));
    const saleDate = nowIso();
    const prefix = `RCP-${saleDate.slice(0, 10).replace(/-/g, "")}`;
    const count = (
      db.prepare("SELECT COUNT(*) AS c FROM SALES WHERE receipt_no LIKE ?").get(`${prefix}%`) as { c: number }
    ).c;
    const receiptNo = `${prefix}-${String(count + 1).padStart(4, "0")}`;

    const sale = db
      .prepare(
        `INSERT INTO SALES (customer_id, user_id, sale_date, total_amount, payment_method, payment_status, receipt_no)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(input.customerId, input.userId, saleDate, total, input.paymentMethod, input.paymentStatus, receiptNo);
    const saleId = Number(sale.lastInsertRowid);

    const insertItem = db.prepare(
      `INSERT INTO SALE_ITEMS (sale_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)`,
    );
    for (const item of items) {
      insertItem.run(saleId, item.product_id, item.quantity, item.unit_price, item.subtotal);
    }

    const note = input.note?.trim();
    writeAudit({
      userId: input.userId,
      action: "CREATE",
      tableName: "SALES",
      recordId: saleId,
      description: `${note ? `${note} ` : ""}Recorded sale ${receiptNo} totaling ${total.toFixed(2)} (${items.length} item groups).`,
    });
    db.exec("COMMIT");
    return { saleId, receiptNo, total, items };
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      /* no open transaction */
    }
    throw error;
  }
}
