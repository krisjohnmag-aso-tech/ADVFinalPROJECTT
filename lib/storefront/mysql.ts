import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { products as catalog } from "@/app/lib/products";
import { hashPassword } from "@/lib/admin/password";
import { getMysqlPool, mysqlExecute, mysqlQuery, withMysqlTransaction } from "@/lib/mysql";

type GlobalReady = typeof globalThis & {
  __eastDrugstoreReady?: Promise<void>;
  __eastAdminCatalogSync?: Promise<void>;
};

type ProductBatchSync = {
  stockQuantity: number;
  expiryDate: string | null;
  batchNumber: string | null;
  reorderLevel: number;
};

function genericFromName(name: string) {
  return name.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+\d.*$/, "").trim();
}

async function columnExists(table: string, column: string) {
  const rows = await mysqlQuery<RowDataPacket[]>(
    `SELECT COUNT(*) AS c
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?`,
    [table, column],
  );
  return Number(rows[0]?.c ?? 0) > 0;
}

async function ensureCustomerColumns() {
  if (!(await columnExists("customers", "email"))) {
    await mysqlExecute(
      `ALTER TABLE customers
       ADD COLUMN email VARCHAR(100) NULL AFTER full_name,
       ADD UNIQUE KEY uq_customers_email (email)`,
    );
  }
  if (!(await columnExists("customers", "firebase_uid"))) {
    await mysqlExecute(
      `ALTER TABLE customers
       ADD COLUMN firebase_uid VARCHAR(128) NULL AFTER email,
       ADD UNIQUE KEY uq_customers_firebase_uid (firebase_uid)`,
    );
  }
}

async function ensureUser(username: string, user: {
  password: string;
  fullName: string;
  role: "admin" | "cashier" | "pharmacist";
  email: string;
  phone: string;
}) {
  const existing = await mysqlQuery<RowDataPacket[]>(
    "SELECT user_id FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1",
    [username],
  );
  if (existing.length > 0) return Number(existing[0].user_id);

  const result = await mysqlExecute(
    `INSERT INTO users (username, password, full_name, role, email, phone, is_active)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
    [username, hashPassword(user.password), user.fullName, user.role, user.email, user.phone || null],
  );
  return Number(result.insertId);
}

async function seedUsersIfNeeded() {
  const rows = await mysqlQuery<RowDataPacket[]>("SELECT COUNT(*) AS c FROM users");
  if (Number(rows[0]?.c ?? 0) === 0) {
    await ensureUser("admin", {
      password: process.env.ADMIN_BOOTSTRAP_PASSWORD || "PharmaAdmin!2026",
      fullName: "Pharmacy Administrator",
      role: "admin",
      email: "admin@301east.local",
      phone: "09170000000",
    });
  }

  await ensureUser("storefront", {
    password: process.env.STOREFRONT_BOOTSTRAP_PASSWORD || "Storefront!2026",
    fullName: "Online Storefront",
    role: "cashier",
    email: "orders@301east.local",
    phone: "",
  });
  await ensureUser("cashier", {
    password: process.env.CASHIER_BOOTSTRAP_PASSWORD || "CashierDemo!2026",
    fullName: "Counter Cashier",
    role: "cashier",
    email: "cashier@301east.local",
    phone: "09170000003",
  });
  await ensureUser("pharmacist", {
    password: process.env.PHARMACIST_BOOTSTRAP_PASSWORD || "PharmaDesk!2026",
    fullName: "Licensed Pharmacist",
    role: "pharmacist",
    email: "pharmacist@301east.local",
    phone: "09170000002",
  });
}

async function ensurePrescriptionRequestsTable() {
  await mysqlExecute(`
    CREATE TABLE IF NOT EXISTS prescription_requests (
      request_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      customer_id INT UNSIGNED NULL,
      customer_name VARCHAR(100) NOT NULL,
      customer_email VARCHAR(100) NOT NULL,
      firebase_uid VARCHAR(128) NULL,
      question TEXT NOT NULL,
      image_path VARCHAR(255) NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      medicine_name VARCHAR(150) NULL,
      answer TEXT NULL,
      answered_by_name VARCHAR(100) NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      answered_at DATETIME NULL,
      PRIMARY KEY (request_id),
      KEY idx_rx_status (status),
      KEY idx_rx_customer (customer_id),
      KEY idx_rx_firebase (firebase_uid),
      CONSTRAINT fk_rx_customer
        FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
        ON DELETE SET NULL ON UPDATE CASCADE,
      CONSTRAINT chk_rx_status CHECK (status IN ('pending', 'answered'))
    ) ENGINE=InnoDB
  `);
  const columns = await mysqlQuery<RowDataPacket[]>(
    "SHOW COLUMNS FROM prescription_requests LIKE 'image_path'",
  );
  if (columns.length === 0) {
    await mysqlExecute(
      "ALTER TABLE prescription_requests ADD COLUMN image_path VARCHAR(255) NULL AFTER question",
    );
  }

  await mysqlExecute(`
    CREATE TABLE IF NOT EXISTS prescription_messages (
      message_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      request_id INT UNSIGNED NOT NULL,
      sender_role VARCHAR(20) NOT NULL,
      sender_name VARCHAR(100) NOT NULL,
      body TEXT NOT NULL,
      image_path VARCHAR(255) NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (message_id),
      KEY idx_rx_msg_request (request_id, message_id),
      CONSTRAINT fk_rx_msg_request
        FOREIGN KEY (request_id) REFERENCES prescription_requests (request_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT chk_rx_msg_role CHECK (sender_role IN ('customer', 'pharmacist'))
    ) ENGINE=InnoDB
  `);

  await mysqlExecute(`
    INSERT INTO prescription_messages (request_id, sender_role, sender_name, body, image_path, created_at)
    SELECT r.request_id, 'customer', r.customer_name, r.question, NULL, r.created_at
    FROM prescription_requests r
    WHERE NOT EXISTS (
      SELECT 1 FROM prescription_messages m WHERE m.request_id = r.request_id
    )
  `);
  await mysqlExecute(`
    INSERT INTO prescription_messages (request_id, sender_role, sender_name, body, created_at)
    SELECT r.request_id, 'pharmacist', COALESCE(NULLIF(r.answered_by_name, ''), 'Pharmacist'),
           CONCAT(CASE WHEN r.medicine_name IS NULL OR r.medicine_name = '' THEN '' ELSE CONCAT('This is ', r.medicine_name, '. ') END, r.answer),
           COALESCE(r.answered_at, r.created_at)
    FROM prescription_requests r
    WHERE r.answer IS NOT NULL AND TRIM(r.answer) <> ''
      AND NOT EXISTS (
        SELECT 1 FROM prescription_messages m
        WHERE m.request_id = r.request_id AND m.sender_role = 'pharmacist'
      )
  `);
}

async function seedCatalogIfNeeded() {
  const rows = await mysqlQuery<RowDataPacket[]>("SELECT COUNT(*) AS c FROM products");
  if (Number(rows[0]?.c ?? 0) > 0) return;

  for (let index = 0; index < catalog.length; index += 1) {
    const product = catalog[index];
    const result = await mysqlExecute(
      `INSERT INTO products (
        product_name, generic_name, category, unit_price, stock_quantity, barcode, description, is_active
      ) VALUES (?, ?, ?, ?, 0, ?, ?, 1)`,
      [
        product.name,
        genericFromName(product.name),
        product.category,
        product.price,
        product.id,
        product.description,
      ],
    );
    const productId = Number(result.insertId);
    const year = new Date().getFullYear();
    const reorder = 10;
    const future = new Date();
    future.setMonth(future.getMonth() + 8 + (index % 6));
    const mainQty = index % 7 === 0 ? 4 : 24 + (index % 20);

    await mysqlExecute(
      `INSERT INTO inventory (product_id, stock_quantity, expiry_date, batch_number, reorder_level)
       VALUES (?, ?, ?, ?, ?)`,
      [
        productId,
        mainQty,
        future.toISOString().slice(0, 10),
        `B${year}${String(index + 1).padStart(3, "0")}`,
        reorder,
      ],
    );
    await mysqlExecute("UPDATE products SET stock_quantity = ? WHERE product_id = ?", [
      mainQty,
      productId,
    ]);
  }
}

export async function ensureMysqlStorefrontReady() {
  const g = globalThis as GlobalReady;
  if (!g.__eastDrugstoreReady) {
    g.__eastDrugstoreReady = (async () => {
      await getMysqlPool().query("SELECT 1");
      await ensureCustomerColumns();
      await ensurePrescriptionRequestsTable();
      await seedUsersIfNeeded();
      await seedCatalogIfNeeded();
    })().catch((error) => {
      g.__eastDrugstoreReady = undefined;
      throw error;
    });
  }
  await g.__eastDrugstoreReady;
  if (!g.__eastAdminCatalogSync) {
    g.__eastAdminCatalogSync = importAdminProductsFromSqlite().catch((error) => {
      g.__eastAdminCatalogSync = undefined;
      throw error;
    });
  }
  await g.__eastAdminCatalogSync;
}

export async function getStorefrontUserId() {
  await ensureMysqlStorefrontReady();
  const rows = await mysqlQuery<RowDataPacket[]>(
    "SELECT user_id FROM users WHERE LOWER(username) = 'storefront' LIMIT 1",
  );
  if (!rows[0]) throw new Error("The storefront account is missing in MySQL.");
  return Number(rows[0].user_id);
}

export async function upsertCustomer(input: {
  fullName: string;
  email: string;
  firebaseUid?: string | null;
  contactNo?: string | null;
}) {
  await ensureMysqlStorefrontReady();
  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  const firebaseUid = input.firebaseUid?.trim() || null;
  const contactNo = input.contactNo?.trim() || null;

  if (!fullName) throw new Error("Name is required.");
  if (!email.includes("@")) throw new Error("Enter a valid email address.");

  const byUid = firebaseUid
    ? await mysqlQuery<RowDataPacket[]>(
        "SELECT customer_id FROM customers WHERE firebase_uid = ? LIMIT 1",
        [firebaseUid],
      )
    : [];
  const byEmail = await mysqlQuery<RowDataPacket[]>(
    "SELECT customer_id FROM customers WHERE LOWER(email) = LOWER(?) LIMIT 1",
    [email],
  );

  const existingId = Number(byUid[0]?.customer_id ?? byEmail[0]?.customer_id ?? 0);
  if (existingId) {
    await mysqlExecute(
      `UPDATE customers
       SET full_name = ?, email = ?, firebase_uid = COALESCE(?, firebase_uid), contact_no = COALESCE(?, contact_no)
       WHERE customer_id = ?`,
      [fullName, email, firebaseUid, contactNo, existingId],
    );
    return existingId;
  }

  const result = await mysqlExecute(
    `INSERT INTO customers (full_name, email, firebase_uid, contact_no)
     VALUES (?, ?, ?, ?)`,
    [fullName, email, firebaseUid, contactNo],
  );
  return Number(result.insertId);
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

export type StorefrontOrderLine = { productId: string; quantity: number };

export async function placeOnlineOrder(input: {
  customerId: number;
  fullName: string;
  email: string;
  address: string;
  paymentMethod: string;
  notes?: string;
  lines: StorefrontOrderLine[];
}) {
  await ensureMysqlStorefrontReady();
  if (!input.lines.length) throw new Error("Your cart is empty.");
  if (!input.address.trim()) throw new Error("Delivery address is required.");

  const storefrontUserId = await getStorefrontUserId();
  const paymentMethod = mapPaymentMethod(input.paymentMethod);
  // Cashiers manage payments (COD / GCash confirmation) before a sale is marked paid.
  const paymentStatus = "Pending";

  return withMysqlTransaction(async (conn) => {
    const items: Array<{
      product_id: number;
      name: string;
      quantity: number;
      unit_price: number;
      subtotal: number;
    }> = [];

    for (const line of input.lines) {
      const quantity = Math.floor(Number(line.quantity));
      if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new Error("Quantities must be positive whole numbers.");
      }

      const [products] = await conn.query<RowDataPacket[]>(
        `SELECT product_id, product_name, unit_price, stock_quantity, is_active
         FROM products
         WHERE barcode = ? OR CAST(product_id AS CHAR) = ?
         LIMIT 1`,
        [line.productId, line.productId],
      );
      const product = products[0];
      if (!product || !product.is_active) {
        throw new Error(`Product ${line.productId} is not available.`);
      }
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
        [product.product_id],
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
        product_id: Number(product.product_id),
        name: String(product.product_name),
        quantity,
        unit_price: unitPrice,
        subtotal: Number((unitPrice * quantity).toFixed(2)),
      });
      await syncProductStock(conn, Number(product.product_id));
    }

    const total = Number(items.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2));
    const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const prefix = `WEB-${day}`;
    const [countRows] = await conn.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS c FROM sales WHERE receipt_no LIKE ?",
      [`${prefix}%`],
    );
    const receiptNo = `${prefix}-${String(Number(countRows[0]?.c ?? 0) + 1).padStart(4, "0")}`;

    const [saleResult] = await conn.execute<ResultSetHeader>(
      `INSERT INTO sales (customer_id, user_id, total_amount, payment_method, payment_status, receipt_no)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [input.customerId, storefrontUserId, total, paymentMethod, paymentStatus, receiptNo],
    );
    const saleId = Number(saleResult.insertId);

    for (const item of items) {
      await conn.execute(
        `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal)
         VALUES (?, ?, ?, ?, ?)`,
        [saleId, item.product_id, item.quantity, item.unit_price, item.subtotal],
      );
    }

    const note = [
      `Online order ${receiptNo}`,
      `for ${input.fullName} <${input.email}>`,
      `to ${input.address.trim()}`,
      input.notes?.trim() ? `Notes: ${input.notes.trim()}` : "",
    ]
      .filter(Boolean)
      .join(". ");

    await conn.execute(
      `INSERT INTO audit_logs (user_id, action, table_name, record_id, description)
       VALUES (?, 'CREATE', 'sales', ?, ?)`,
      [storefrontUserId, saleId, note],
    );

    return { saleId, receiptNo, total, items };
  });
}

function expiryDateOrNull(value: string | null) {
  if (!value) return null;
  const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

async function refreshProductStock(productId: number) {
  await mysqlExecute(
    `UPDATE products
     SET stock_quantity = (
       SELECT COALESCE(SUM(stock_quantity), 0) FROM inventory WHERE product_id = ?
     )
     WHERE product_id = ?`,
    [productId, productId],
  );
}

async function upsertProductRecord(input: {
  barcode: string;
  productName: string;
  genericName: string | null;
  category: string | null;
  unitPrice: number;
  description: string | null;
  isActive: number;
  batches?: ProductBatchSync[];
}) {
  const existing = await mysqlQuery<RowDataPacket[]>(
    "SELECT product_id FROM products WHERE barcode = ? LIMIT 1",
    [input.barcode],
  );

  let productId = Number(existing[0]?.product_id ?? 0);
  if (productId) {
    await mysqlExecute(
      `UPDATE products
       SET product_name = ?, generic_name = ?, category = ?, unit_price = ?, description = ?, is_active = ?
       WHERE product_id = ?`,
      [
        input.productName,
        input.genericName,
        input.category,
        input.unitPrice,
        input.description,
        input.isActive,
        productId,
      ],
    );
  } else {
    const result = await mysqlExecute(
      `INSERT INTO products (
        product_name, generic_name, category, unit_price, stock_quantity, barcode, description, is_active
      ) VALUES (?, ?, ?, ?, 0, ?, ?, ?)`,
      [
        input.productName,
        input.genericName,
        input.category,
        input.unitPrice,
        input.barcode,
        input.description,
        input.isActive,
      ],
    );
    productId = Number(result.insertId);
  }

  if (!productId || !input.batches) return productId;

  let syncedRealBatch = false;
  for (const batch of input.batches) {
    const batchNumber = batch.batchNumber?.trim() ?? "";
    if (!batchNumber) continue;
    const quantity = Math.max(0, Math.floor(Number(batch.stockQuantity) || 0));
    const reorderLevel = Math.max(0, Math.floor(Number(batch.reorderLevel) || 0));
    const expiryDate = expiryDateOrNull(batch.expiryDate);
    const rows = await mysqlQuery<RowDataPacket[]>(
      "SELECT inventory_id FROM inventory WHERE product_id = ? AND batch_number = ? LIMIT 1",
      [productId, batchNumber],
    );
    const inventoryId = Number(rows[0]?.inventory_id ?? 0);
    if (inventoryId) {
      await mysqlExecute(
        `UPDATE inventory
         SET stock_quantity = ?, expiry_date = ?, reorder_level = ?
         WHERE inventory_id = ?`,
        [quantity, expiryDate, reorderLevel, inventoryId],
      );
    } else {
      await mysqlExecute(
        `INSERT INTO inventory (product_id, stock_quantity, expiry_date, batch_number, reorder_level)
         VALUES (?, ?, ?, ?, ?)`,
        [productId, quantity, expiryDate, batchNumber.slice(0, 50), reorderLevel],
      );
    }
    if (!batchNumber.startsWith("WEB-")) syncedRealBatch = true;
  }

  if (syncedRealBatch) {
    await mysqlExecute("DELETE FROM inventory WHERE product_id = ? AND batch_number LIKE 'WEB-%'", [productId]);
  }
  await refreshProductStock(productId);
  return productId;
}

async function importAdminProductsFromSqlite() {
  const { getDb } = await import("@/lib/admin/db");
  const catalogIds = new Set(catalog.map((product) => product.id));
  const db = getDb();
  const products = db
    .prepare(
      `SELECT product_id, product_name, generic_name, category, unit_price, barcode, description, is_active
       FROM PRODUCTS`,
    )
    .all() as Array<{
    product_id: number;
    product_name: string;
    generic_name: string | null;
    category: string | null;
    unit_price: number;
    barcode: string | null;
    description: string | null;
    is_active: number;
  }>;

  for (const row of products) {
    const barcode = row.barcode?.trim() || `p-${row.product_id}`;
    if (catalogIds.has(barcode)) continue;

    const batches = db
      .prepare(
        `SELECT stock_quantity, expiry_date, batch_number, reorder_level
         FROM INVENTORY
         WHERE product_id = ?`,
      )
      .all(row.product_id) as Array<{
      stock_quantity: number;
      expiry_date: string | null;
      batch_number: string | null;
      reorder_level: number;
    }>;

    await upsertProductRecord({
      barcode,
      productName: row.product_name,
      genericName: row.generic_name,
      category: row.category,
      unitPrice: Number(row.unit_price),
      description: row.description,
      isActive: row.is_active ? 1 : 0,
      batches: batches.map((batch) => ({
        stockQuantity: Number(batch.stock_quantity),
        expiryDate: batch.expiry_date,
        batchNumber: batch.batch_number,
        reorderLevel: Number(batch.reorder_level),
      })),
    });
  }
}

export async function syncProductToMysql(input: {
  barcode: string;
  productName: string;
  genericName: string | null;
  category: string | null;
  unitPrice: number;
  description: string | null;
  isActive: number;
  batches?: ProductBatchSync[];
}) {
  await ensureMysqlStorefrontReady();
  await upsertProductRecord(input);
}
