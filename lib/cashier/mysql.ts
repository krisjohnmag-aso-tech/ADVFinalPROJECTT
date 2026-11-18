import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import type { SaleItemRow, SaleRow } from "@/lib/admin/queries";
import { PAGE_SIZE } from "@/lib/admin/queries";
import { ensureMysqlStorefrontReady } from "@/lib/storefront/mysql";
import { mysqlExecute, mysqlQuery, withMysqlTransaction } from "@/lib/mysql";

function like(term: string) {
  return `%${term.replace(/[%_]/g, "\\$&")}%`;
}

function normalizeStatus(raw: string) {
  const value = raw.trim().toLowerCase();
  if (value === "completed" || value === "paid") return "paid";
  if (value === "refunded") return "refunded";
  return "pending";
}

function toMysqlStatus(raw: string) {
  const value = raw.trim().toLowerCase();
  if (value === "paid" || value === "completed") return "Completed";
  if (value === "refunded") return "Refunded";
  return "Pending";
}

function mapSaleRow(row: RowDataPacket): SaleRow {
  return {
    sale_id: Number(row.sale_id),
    customer_id: row.customer_id == null ? null : String(row.customer_id),
    user_id: Number(row.user_id),
    cashier_name: String(row.cashier_name ?? "Staff"),
    sale_date: String(row.sale_date),
    total_amount: Number(row.total_amount),
    payment_method: String(row.payment_method),
    payment_status: normalizeStatus(String(row.payment_status)),
    receipt_no: String(row.receipt_no),
  };
}

type GlobalCashierMysql = typeof globalThis & { __eastSalesStatusReady?: Promise<void> };

async function ensurePaymentStatusAllowsRefunded() {
  const g = globalThis as GlobalCashierMysql;
  if (!g.__eastSalesStatusReady) {
    g.__eastSalesStatusReady = (async () => {
      try {
        await mysqlExecute(`ALTER TABLE sales DROP CONSTRAINT chk_sales_payment_status`);
      } catch {
        /* constraint may already be replaced */
      }
      try {
        await mysqlExecute(
          `ALTER TABLE sales
           ADD CONSTRAINT chk_sales_payment_status
           CHECK (payment_status IN ('Completed', 'Pending', 'Refunded'))`,
        );
      } catch {
        /* constraint may already exist */
      }
    })().catch((error) => {
      g.__eastSalesStatusReady = undefined;
      throw error;
    });
  }
  await g.__eastSalesStatusReady;
}

export async function findMysqlUserIdByUsername(username: string) {
  await ensureMysqlStorefrontReady();
  const rows = await mysqlQuery<RowDataPacket[]>(
    "SELECT user_id FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1",
    [username],
  );
  return rows[0] ? Number(rows[0].user_id) : null;
}

export async function getMysqlCashierDeskData(username: string) {
  await ensureMysqlStorefrontReady();
  await ensurePaymentStatusAllowsRefunded();

  const mysqlUserId = await findMysqlUserIdByUsername(username);

  const today = await mysqlQuery<RowDataPacket[]>(
    `SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS total
     FROM sales
     WHERE DATE(sale_date) = CURDATE()`,
  );
  const pending = await mysqlQuery<RowDataPacket[]>(
    `SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS total
     FROM sales
     WHERE LOWER(payment_status) = 'pending'`,
  );
  const mine = mysqlUserId
    ? await mysqlQuery<RowDataPacket[]>(
        `SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS total
         FROM sales
         WHERE user_id = ? AND DATE(sale_date) = CURDATE()`,
        [mysqlUserId],
      )
    : [{ count: 0, total: 0 }];

  const recent = await mysqlQuery<RowDataPacket[]>(
    `SELECT s.sale_id, s.customer_id, s.user_id, u.full_name AS cashier_name, s.sale_date,
            s.total_amount, s.payment_method, s.payment_status, s.receipt_no
     FROM sales s
     JOIN users u ON u.user_id = s.user_id
     ORDER BY s.sale_date DESC, s.sale_id DESC
     LIMIT 8`,
  );

  const pendingSales = await mysqlQuery<RowDataPacket[]>(
    `SELECT s.sale_id, s.customer_id, s.user_id, u.full_name AS cashier_name, s.sale_date,
            s.total_amount, s.payment_method, s.payment_status, s.receipt_no,
            c.full_name AS customer_name, c.email AS customer_email
     FROM sales s
     JOIN users u ON u.user_id = s.user_id
     LEFT JOIN customers c ON c.customer_id = s.customer_id
     WHERE LOWER(s.payment_status) = 'pending'
     ORDER BY s.sale_date DESC, s.sale_id DESC
     LIMIT 8`,
  );

  return {
    todayCount: Number(today[0]?.count ?? 0),
    todayTotal: Number(today[0]?.total ?? 0),
    pendingCount: Number(pending[0]?.count ?? 0),
    pendingTotal: Number(pending[0]?.total ?? 0),
    myTodayCount: Number(mine[0]?.count ?? 0),
    myTodayTotal: Number(mine[0]?.total ?? 0),
    recentSales: recent.map(mapSaleRow),
    pendingSales: pendingSales.map((row) => ({
      ...mapSaleRow(row),
      customer_name: row.customer_name == null ? null : String(row.customer_name),
      customer_email: row.customer_email == null ? null : String(row.customer_email),
      is_online: String(row.receipt_no).startsWith("WEB-"),
    })),
  };
}

export async function listMysqlSales(filters: {
  q?: string;
  from?: string;
  to?: string;
  status?: string;
  page?: number;
}) {
  await ensureMysqlStorefrontReady();
  await ensurePaymentStatusAllowsRefunded();

  const clauses: string[] = ["1=1"];
  const params: unknown[] = [];

  if (filters.q?.trim()) {
    const term = like(filters.q.trim());
    clauses.push(
      `(LOWER(s.receipt_no) LIKE LOWER(?) OR CAST(s.customer_id AS CHAR) LIKE ? OR LOWER(u.full_name) LIKE LOWER(?))`,
    );
    params.push(term, term, term);
  }
  if (filters.from) {
    clauses.push("DATE(s.sale_date) >= DATE(?)");
    params.push(filters.from);
  }
  if (filters.to) {
    clauses.push("DATE(s.sale_date) <= DATE(?)");
    params.push(filters.to);
  }
  if (filters.status && filters.status !== "all") {
    clauses.push("LOWER(s.payment_status) = LOWER(?)");
    params.push(toMysqlStatus(filters.status));
  }

  const where = clauses.join(" AND ");
  const totalRows = await mysqlQuery<RowDataPacket[]>(
    `SELECT COUNT(*) AS c FROM sales s JOIN users u ON u.user_id = s.user_id WHERE ${where}`,
    params,
  );
  const total = Number(totalRows[0]?.c ?? 0);
  const page = Math.max(1, filters.page ?? 1);
  const rows = await mysqlQuery<RowDataPacket[]>(
    `SELECT s.sale_id, s.customer_id, s.user_id, u.full_name AS cashier_name, s.sale_date,
            s.total_amount, s.payment_method, s.payment_status, s.receipt_no
     FROM sales s
     JOIN users u ON u.user_id = s.user_id
     WHERE ${where}
     ORDER BY s.sale_date DESC, s.sale_id DESC
     LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, (page - 1) * PAGE_SIZE],
  );

  return { rows: rows.map(mapSaleRow), total, page, pageSize: PAGE_SIZE };
}

export async function getMysqlSale(id: number) {
  await ensureMysqlStorefrontReady();
  const sales = await mysqlQuery<RowDataPacket[]>(
    `SELECT s.sale_id, s.customer_id, s.user_id, u.full_name AS cashier_name, s.sale_date,
            s.total_amount, s.payment_method, s.payment_status, s.receipt_no,
            c.full_name AS customer_name, c.email AS customer_email, c.contact_no AS customer_phone
     FROM sales s
     JOIN users u ON u.user_id = s.user_id
     LEFT JOIN customers c ON c.customer_id = s.customer_id
     WHERE s.sale_id = ?
     LIMIT 1`,
    [id],
  );
  if (!sales[0]) return null;

  const items = await mysqlQuery<RowDataPacket[]>(
    `SELECT si.sale_item_id, si.sale_id, si.product_id, p.product_name, si.quantity, si.unit_price, si.subtotal
     FROM sale_items si
     JOIN products p ON p.product_id = si.product_id
     WHERE si.sale_id = ?
     ORDER BY si.sale_item_id ASC`,
    [id],
  );

  const sale = mapSaleRow(sales[0]);
  return {
    sale: {
      ...sale,
      customer_name: sales[0].customer_name == null ? null : String(sales[0].customer_name),
      customer_email: sales[0].customer_email == null ? null : String(sales[0].customer_email),
      customer_phone: sales[0].customer_phone == null ? null : String(sales[0].customer_phone),
      is_online: sale.receipt_no.startsWith("WEB-"),
    },
    items: items.map(
      (item): SaleItemRow => ({
        sale_item_id: Number(item.sale_item_id),
        sale_id: Number(item.sale_id),
        product_id: Number(item.product_id),
        product_name: String(item.product_name),
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        subtotal: Number(item.subtotal),
      }),
    ),
  };
}

export async function updateMysqlPaymentStatus(input: {
  saleId: number;
  paymentStatus: string;
  actorUsername: string;
}) {
  await ensureMysqlStorefrontReady();
  await ensurePaymentStatusAllowsRefunded();

  const status = toMysqlStatus(input.paymentStatus);
  const sales = await mysqlQuery<RowDataPacket[]>(
    "SELECT sale_id, receipt_no, payment_status FROM sales WHERE sale_id = ? LIMIT 1",
    [input.saleId],
  );
  if (!sales[0]) throw new Error("Sale not found.");

  await mysqlExecute("UPDATE sales SET payment_status = ? WHERE sale_id = ?", [
    status,
    input.saleId,
  ]);

  const actorId =
    (await findMysqlUserIdByUsername(input.actorUsername)) ??
    (await findMysqlUserIdByUsername("cashier")) ??
    Number(sales[0].user_id);

  await mysqlExecute(
    `INSERT INTO audit_logs (user_id, action, table_name, record_id, description)
     VALUES (?, 'UPDATE', 'sales', ?, ?)`,
    [
      actorId,
      input.saleId,
      `Updated payment on ${sales[0].receipt_no} from ${sales[0].payment_status} to ${status}.`,
    ],
  );

  return {
    saleId: input.saleId,
    receiptNo: String(sales[0].receipt_no),
    from: String(sales[0].payment_status),
    to: status,
  };
}

function mapProductRow(row: RowDataPacket) {
  return {
    product_id: Number(row.product_id),
    product_name: String(row.product_name),
    generic_name: row.generic_name == null ? null : String(row.generic_name),
    category: row.category == null ? null : String(row.category),
    unit_price: Number(row.unit_price),
    stock_quantity: Number(row.stock_quantity),
    barcode: row.barcode == null ? null : String(row.barcode),
    description: row.description == null ? null : String(row.description),
    is_active: Number(row.is_active),
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
    reorder_level: Number(row.reorder_level ?? 0),
  };
}

export async function listMysqlSellableProducts() {
  await ensureMysqlStorefrontReady();
  const rows = await mysqlQuery<RowDataPacket[]>(
    `SELECT product_id, product_name, generic_name, category, unit_price, stock_quantity, barcode,
            description, is_active, created_at, updated_at,
            COALESCE((
              SELECT MIN(i.reorder_level) FROM inventory i WHERE i.product_id = products.product_id
            ), 0) AS reorder_level
     FROM products
     WHERE is_active = 1
     ORDER BY product_name ASC`,
  );
  return rows.map(mapProductRow);
}

export async function listMysqlProducts(filters: {
  q?: string;
  category?: string;
  status?: string;
  stock?: string;
  page?: number;
}) {
  await ensureMysqlStorefrontReady();
  const clauses: string[] = ["1=1"];
  const params: unknown[] = [];

  if (filters.q?.trim()) {
    const term = like(filters.q.trim());
    clauses.push(
      `(LOWER(p.product_name) LIKE LOWER(?) OR LOWER(COALESCE(p.generic_name,'')) LIKE LOWER(?) OR LOWER(COALESCE(p.barcode,'')) LIKE LOWER(?))`,
    );
    params.push(term, term, term);
  }
  if (filters.category && filters.category !== "all") {
    clauses.push("p.category = ?");
    params.push(filters.category);
  }
  if (filters.status === "active") clauses.push("p.is_active = 1");
  if (filters.status === "inactive") clauses.push("p.is_active = 0");
  if (filters.stock === "low") {
    clauses.push(
      `p.stock_quantity > 0 AND p.stock_quantity <= COALESCE((SELECT MIN(i.reorder_level) FROM inventory i WHERE i.product_id = p.product_id), 10)`,
    );
  }
  if (filters.stock === "out") clauses.push("p.stock_quantity <= 0");

  const where = clauses.join(" AND ");
  const totalRows = await mysqlQuery<RowDataPacket[]>(
    `SELECT COUNT(*) AS c FROM products p WHERE ${where}`,
    params,
  );
  const total = Number(totalRows[0]?.c ?? 0);
  const page = Math.max(1, filters.page ?? 1);
  const rows = await mysqlQuery<RowDataPacket[]>(
    `SELECT p.*, COALESCE((SELECT MIN(i.reorder_level) FROM inventory i WHERE i.product_id = p.product_id), 10) AS reorder_level
     FROM products p
     WHERE ${where}
     ORDER BY p.product_name ASC
     LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, (page - 1) * PAGE_SIZE],
  );
  return { rows: rows.map(mapProductRow), total, page, pageSize: PAGE_SIZE };
}

export async function mysqlProductCategories() {
  await ensureMysqlStorefrontReady();
  const rows = await mysqlQuery<RowDataPacket[]>(
    `SELECT DISTINCT category FROM products
     WHERE category IS NOT NULL AND category != ''
     ORDER BY category`,
  );
  return rows.map((row) => ({ category: String(row.category) }));
}

export async function getMysqlProduct(id: number) {
  await ensureMysqlStorefrontReady();
  const rows = await mysqlQuery<RowDataPacket[]>(
    `SELECT p.*, COALESCE((SELECT MIN(i.reorder_level) FROM inventory i WHERE i.product_id = p.product_id), 10) AS reorder_level
     FROM products p WHERE p.product_id = ? LIMIT 1`,
    [id],
  );
  return rows[0] ? mapProductRow(rows[0]) : null;
}

export async function getMysqlProductBatches(productId: number) {
  await ensureMysqlStorefrontReady();
  const rows = await mysqlQuery<RowDataPacket[]>(
    `SELECT i.inventory_id, i.product_id, p.product_name, i.stock_quantity, i.expiry_date,
            i.batch_number, i.reorder_level, i.updated_at
     FROM inventory i
     JOIN products p ON p.product_id = i.product_id
     WHERE i.product_id = ?
     ORDER BY i.expiry_date ASC`,
    [productId],
  );
  return rows.map((row) => ({
    inventory_id: Number(row.inventory_id),
    product_id: Number(row.product_id),
    product_name: String(row.product_name),
    stock_quantity: Number(row.stock_quantity),
    expiry_date: row.expiry_date == null ? null : String(row.expiry_date),
    batch_number: row.batch_number == null ? null : String(row.batch_number),
    reorder_level: Number(row.reorder_level),
    updated_at: String(row.updated_at ?? ""),
  }));
}

function mapPaymentMethod(raw: string) {
  const value = raw.trim().toLowerCase();
  if (value.includes("gcash") || value.includes("ewallet") || value.includes("e-wallet")) {
    return "GCash" as const;
  }
  return "Cash" as const;
}

async function syncProductStock(conn: PoolConnection, productId: number) {
  const [rows] = await conn.query<RowDataPacket[]>(
    "SELECT COALESCE(SUM(stock_quantity), 0) AS total FROM inventory WHERE product_id = ?",
    [productId],
  );
  const total = Number(rows[0]?.total ?? 0);
  await conn.execute("UPDATE products SET stock_quantity = ? WHERE product_id = ?", [total, productId]);
  return total;
}

export async function commitMysqlCashierSale(input: {
  cashierUsername: string;
  customerId?: string | null;
  paymentMethod: string;
  paymentStatus: string;
  lines: Array<{ product_id: number; quantity: number }>;
}) {
  await ensureMysqlStorefrontReady();
  await ensurePaymentStatusAllowsRefunded();

  const cashierId =
    (await findMysqlUserIdByUsername(input.cashierUsername)) ??
    (await findMysqlUserIdByUsername("cashier"));
  if (!cashierId) throw new Error("Cashier account is missing in MySQL.");

  const merged = new Map<number, number>();
  for (const line of input.lines) {
    const productId = Number(line.product_id);
    const quantity = Number(line.quantity);
    if (!Number.isInteger(productId) || productId <= 0) throw new Error("Invalid product on a line item.");
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Quantities must be positive whole numbers.");
    }
    merged.set(productId, (merged.get(productId) ?? 0) + quantity);
  }
  if (merged.size === 0) throw new Error("Add at least one product.");

  let customerId: number | null = null;
  const rawCustomer = input.customerId?.trim();
  if (rawCustomer) {
    const parsed = Number(rawCustomer);
    if (Number.isInteger(parsed) && parsed > 0) {
      const existing = await mysqlQuery<RowDataPacket[]>(
        "SELECT customer_id FROM customers WHERE customer_id = ? LIMIT 1",
        [parsed],
      );
      if (existing[0]) customerId = parsed;
    }
  }

  const paymentMethod = mapPaymentMethod(input.paymentMethod);
  const paymentStatus = toMysqlStatus(input.paymentStatus);

  return withMysqlTransaction(async (conn) => {
    const items: Array<{
      product_id: number;
      name: string;
      quantity: number;
      unit_price: number;
      subtotal: number;
    }> = [];

    for (const [productId, quantity] of merged.entries()) {
      const [products] = await conn.query<RowDataPacket[]>(
        `SELECT product_id, product_name, unit_price, stock_quantity, is_active
         FROM products WHERE product_id = ? LIMIT 1`,
        [productId],
      );
      const product = products[0];
      if (!product || !product.is_active) throw new Error(`Product ${productId} is not available.`);
      if (Number(product.stock_quantity) < quantity) {
        throw new Error(
          `Insufficient stock for ${product.product_name}. Available: ${product.stock_quantity}.`,
        );
      }

      const [batches] = await conn.query<RowDataPacket[]>(
        `SELECT inventory_id, stock_quantity
         FROM inventory
         WHERE product_id = ? AND stock_quantity > 0
           AND (expiry_date IS NULL OR expiry_date >= CURDATE())
         ORDER BY (expiry_date IS NULL), expiry_date ASC, inventory_id ASC`,
        [productId],
      );

      let remaining = quantity;
      for (const batch of batches) {
        if (remaining <= 0) break;
        const take = Math.min(Number(batch.stock_quantity), remaining);
        await conn.execute(
          "UPDATE inventory SET stock_quantity = stock_quantity - ? WHERE inventory_id = ?",
          [take, batch.inventory_id],
        );
        remaining -= take;
      }
      if (remaining > 0) {
        throw new Error(`Not enough unexpired stock for ${product.product_name}.`);
      }

      const unitPrice = Number(product.unit_price);
      items.push({
        product_id: productId,
        name: String(product.product_name),
        quantity,
        unit_price: unitPrice,
        subtotal: Number((unitPrice * quantity).toFixed(2)),
      });
      await syncProductStock(conn, productId);
    }

    const total = Number(items.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2));
    const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const prefix = `RCP-${day}`;
    const [countRows] = await conn.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS c FROM sales WHERE receipt_no LIKE ?",
      [`${prefix}%`],
    );
    const receiptNo = `${prefix}-${String(Number(countRows[0]?.c ?? 0) + 1).padStart(4, "0")}`;

    const [saleResult] = await conn.execute<ResultSetHeader>(
      `INSERT INTO sales (customer_id, user_id, total_amount, payment_method, payment_status, receipt_no)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [customerId, cashierId, total, paymentMethod, paymentStatus, receiptNo],
    );
    const saleId = Number(saleResult.insertId);

    for (const item of items) {
      await conn.execute(
        `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal)
         VALUES (?, ?, ?, ?, ?)`,
        [saleId, item.product_id, item.quantity, item.unit_price, item.subtotal],
      );
    }

    await conn.execute(
      `INSERT INTO audit_logs (user_id, action, table_name, record_id, description)
       VALUES (?, 'CREATE', 'sales', ?, ?)`,
      [
        cashierId,
        saleId,
        `Recorded sale ${receiptNo} totaling ${total.toFixed(2)} (${items.length} item groups).`,
      ],
    );

    return { saleId, receiptNo, total, items };
  });
}
