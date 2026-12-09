-- East Drugstore
-- Physical schema for phpMyAdmin on XAMPP (MariaDB).
--
-- The ERD uses PostgreSQL types. This file keeps the same columns and
-- relationships, with these MariaDB equivalents:
--   SERIAL      -> INT UNSIGNED NOT NULL AUTO_INCREMENT
--   INTEGER FKs -> INT UNSIGNED, so they match the primary keys
--   BOOLEAN     -> BOOLEAN (stored as TINYINT(1))
--   TIMESTAMPTZ -> DATETIME (MariaDB has no TIMESTAMPTZ)
--   TIMESTAMP   -> DATETIME (avoids the 1970-2038 TIMESTAMP limit)
--
-- Cardinality from the diagram:
--   USERS     ||——o<  SALES         every sale has exactly one user
--   CUSTOMERS |o——o<  SALES         a sale has zero or one customer
--   USERS     ||——o<  AUDIT_LOGS    every log has exactly one user
--   SALES     ||——|<  SALE_ITEMS    every line belongs to one sale;
--                                   a sale should have at least one line
--   PRODUCTS  ||——o<  SALE_ITEMS    every line is for exactly one product
--   PRODUCTS  ||——o<  INVENTORY     every batch is for exactly one product
--
-- MariaDB cannot defer constraints, so "a sale contains at least one
-- sale item" cannot be enforced by a foreign key. Insert the sale and
-- its lines in one transaction in the application.

CREATE DATABASE IF NOT EXISTS east_drugstore
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE east_drugstore;

CREATE TABLE users (
  user_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL,
  email VARCHAR(100) NULL,
  phone VARCHAR(20) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_username (username),
  CONSTRAINT chk_users_role CHECK (role IN ('admin', 'cashier', 'pharmacist'))
) ENGINE=InnoDB;

CREATE TABLE customers (
  customer_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NULL,
  firebase_uid VARCHAR(128) NULL,
  contact_no VARCHAR(20) NULL,
  preferred_meds TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (customer_id),
  UNIQUE KEY uq_customers_email (email),
  UNIQUE KEY uq_customers_firebase_uid (firebase_uid)
) ENGINE=InnoDB;

CREATE TABLE products (
  product_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_name VARCHAR(150) NOT NULL,
  generic_name VARCHAR(100) NULL,
  category VARCHAR(50) NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  stock_quantity INT NOT NULL DEFAULT 0,
  barcode VARCHAR(50) NULL,
  description TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (product_id),
  UNIQUE KEY uq_products_barcode (barcode),
  CONSTRAINT chk_products_unit_price CHECK (unit_price >= 0),
  CONSTRAINT chk_products_stock_quantity CHECK (stock_quantity >= 0)
) ENGINE=InnoDB;

CREATE TABLE inventory (
  inventory_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id INT UNSIGNED NOT NULL,
  stock_quantity INT NOT NULL,
  expiry_date DATE NULL,
  batch_number VARCHAR(50) NULL,
  reorder_level INT NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (inventory_id),
  CONSTRAINT fk_inventory_product
    FOREIGN KEY (product_id) REFERENCES products (product_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_inventory_stock_quantity CHECK (stock_quantity >= 0),
  CONSTRAINT chk_inventory_reorder_level CHECK (reorder_level >= 0)
) ENGINE=InnoDB;

CREATE TABLE sales (
  sale_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  customer_id INT UNSIGNED NULL,
  user_id INT UNSIGNED NOT NULL,
  sale_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  total_amount DECIMAL(12,2) NOT NULL,
  payment_method VARCHAR(20) NOT NULL,
  payment_status VARCHAR(20) NOT NULL,
  receipt_no VARCHAR(50) NOT NULL,
  PRIMARY KEY (sale_id),
  UNIQUE KEY uq_sales_receipt_no (receipt_no),
  KEY idx_sales_customer (customer_id),
  KEY idx_sales_user (user_id),
  CONSTRAINT fk_sales_customer
    FOREIGN KEY (customer_id) REFERENCES customers (customer_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_sales_user
    FOREIGN KEY (user_id) REFERENCES users (user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_sales_total_amount CHECK (total_amount >= 0),
  CONSTRAINT chk_sales_payment_method CHECK (payment_method IN ('Cash', 'GCash')),
  CONSTRAINT chk_sales_payment_status CHECK (payment_status IN ('Completed', 'Pending', 'Refunded'))
) ENGINE=InnoDB;

CREATE TABLE sale_items (
  sale_item_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  sale_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (sale_item_id),
  KEY idx_sale_items_sale (sale_id),
  KEY idx_sale_items_product (product_id),
  CONSTRAINT fk_sale_items_sale
    FOREIGN KEY (sale_id) REFERENCES sales (sale_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_sale_items_product
    FOREIGN KEY (product_id) REFERENCES products (product_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_sale_items_quantity CHECK (quantity > 0),
  CONSTRAINT chk_sale_items_unit_price CHECK (unit_price >= 0),
  CONSTRAINT chk_sale_items_subtotal CHECK (subtotal >= 0)
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
  log_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  action VARCHAR(50) NOT NULL,
  table_name VARCHAR(50) NOT NULL,
  record_id INT NULL,
  description TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (log_id),
  KEY idx_audit_logs_user (user_id),
  CONSTRAINT fk_audit_logs_user
    FOREIGN KEY (user_id) REFERENCES users (user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- A customer uploads a prescription photo or asks which prescription it is.
-- A pharmacist is notified and replies with help.
CREATE TABLE prescription_requests (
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
) ENGINE=InnoDB;

-- Ongoing conversation for a prescription request. Customers and pharmacists can both keep replying.
CREATE TABLE prescription_messages (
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
) ENGINE=InnoDB;
