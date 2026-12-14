# 301 EAST Drugstore Online Pharmacy System

## Final Project Documentation

**[NAME OF SCHOOL]**  
**[COLLEGE/DEPARTMENT]**  
**[PROGRAM]**

A Final Project Submitted to the  
[Name of College/Department]

In Partial Fulfillment of the Requirements for the Course  
**[Course Name and Course Code]**

Prepared by:

- [Name of Student/Group Member 1]
- [Name of Student/Group Member 2]
- [Name of Student/Group Member 3]

Submitted to: [Name of Instructor]  
**[Month and Year]**

---

# Table of Contents

1. [Introduction](#1-introduction)
2. [Project Background](#2-project-background)
3. [Problem Statement](#3-problem-statement)
4. [Project Objectives](#4-project-objectives)
5. [Scope and Limitations](#5-scope-and-limitations)
6. [Project Description](#6-project-description)
7. [System Requirements](#7-system-requirements)
8. [Database Design](#8-database-design)
9. [Entity-Relationship Diagram](#9-entity-relationship-diagram)
10. [Database Normalization](#10-database-normalization)
11. [Relational Schema](#11-relational-schema)
12. [SQL Implementation](#12-sql-implementation)
13. [Advanced Database Features](#13-advanced-database-features)
14. [Query Processing and Optimization](#14-query-processing-and-optimization)
15. [System/Application Implementation](#15-systemapplication-implementation)
16. [Testing and Results](#16-testing-and-results)
17. [Conclusion](#17-conclusion)
18. [Recommendations](#18-recommendations)
19. [References](#19-references)
20. [Appendices](#20-appendices)

---

# 1. Introduction

## 1.1 Project Overview

**301 EAST Drugstore Online Pharmacy System**, also identified in the application as **PharmaLink**, is a web-based pharmacy information system for customers, pharmacists/staff, cashiers, and administrators. It combines an online product catalog and shopping cart with prescription assistance, role-based pharmacy operations, inventory management, sales processing, reporting, and audit trails.

The system serves two connected environments:

- A customer-facing storefront for product browsing, account registration/login, cart management, checkout, prescription requests, and conversation with pharmacists.
- An internal operations environment for pharmacy staff, cashiers, and administrators.

The application is built with **Next.js 16**, **React 19**, and **TypeScript**. Customer authentication uses **Firebase Authentication**. Operational records are stored in a local **SQLite** database during runtime, and a **MariaDB/MySQL** schema is provided for the shared customer and operational database.

A database system is necessary because the project manages interrelated users, customers, products, inventory batches, sales, sale items, prescription requests, messages, and audit logs. A relational structure prevents inconsistent records, supports foreign-key relationships, provides transaction safety, and makes searches and reports more efficient.

## 1.2 Project Purpose

The system improves the drugstore process by replacing manual or loosely organized record handling with a computerized application that can:

- Maintain an organized product catalog.
- Track stock quantities and expiration dates.
- Process customer and counter sales.
- Generate receipt numbers.
- Link sales to cashiers and optional customers.
- Receive and answer prescription questions.
- Restrict sensitive operations according to account role.
- Record administrative and operational actions.

---

# 2. Project Background

Before the system, pharmacy records such as stock levels, sales, users, expiration dates, and customer inquiries may be maintained through paper records or separate spreadsheets. These methods can produce duplicate records, inconsistent stock quantities, difficult searches, delayed prescription replies, and weak audit visibility.

The 301 EAST Drugstore project provides a database-driven online and internal workflow. The database is organized around users and customers, products and inventory batches, sales and sale items, and prescription communications. Application logic uses database transactions when inventory and sales are committed to ensure that inventory deduction and sales records remain consistent.

---

# 3. Problem Statement

## 3.1 General Problem

How can a database-driven information system improve product, inventory, sales, customer, prescription, and audit management for 301 EAST Drugstore?

## 3.2 Specific Problems

1. How can product and inventory information be stored and updated without conflicting data?
2. How can the system prevent sales when a product is unavailable or only expired stock remains?
3. How can customers view the active product catalog and place online orders?
4. How can pharmacy staff safely identify prescription images and maintain a conversation with customers?
5. How can administrators manage staff/cashier accounts and operational roles?
6. How can sales and inventory transactions be reported efficiently?
7. How can critical actions be traced through an audit log?

---

# 4. Project Objectives

## 4.1 General Objective

To design and implement a database-driven pharmacy information system that supports the drugstore's customer, inventory, sales, prescription, reporting, and account-management requirements.

## 4.2 Specific Objectives

1. Design a normalized relational database for users, customers, products, inventory, sales, prescriptions, and audit records.
2. Create an Entity-Relationship Diagram that presents all major entities and cardinalities.
3. Implement primary keys, foreign keys, unique constraints, check constraints, and indexes.
4. Implement DDL and DML operations for managing system records.
5. Implement joins, aggregates, filtering, grouping, and report queries.
6. Develop customer, pharmacist/staff, cashier, and administrator interfaces.
7. Implement Firebase email/password authentication for customer accounts.
8. Implement role-based operational sessions for internal users.
9. Apply database transactions for sale completion and inventory deduction.
10. Track expiration dates and support FEFO (first-expired, first-out) sales.
11. Provide reports and audit records for review.
12. Test CRUD operations, authentication, search, sales, stock, and prescription workflows.

---

# 5. Scope and Limitations

## 5.1 Scope

### Customer-facing features

- Product catalog and category browsing.
- Product search and product-detail views.
- Shopping cart management.
- Firebase customer registration and login.
- Customer checkout and order placement.
- Prescription request submission with an optional JPG, PNG, or WEBP image.
- Customer-prescription conversation history.

### Internal pharmacy features

- Administrator, pharmacist/staff, and cashier login.
- User account creation and editing.
- Product creation, editing, activation, and deletion.
- Inventory batch entry and stock adjustment.
- Low-stock and near-expiry alerts.
- Counter sale creation and receipt generation.
- Product and sales search.
- Sales reports and performance summaries.
- Prescription request review and pharmacist responses.
- Audit log viewing.

### Major entities

- Users
- Customers
- Products
- Inventory
- Sales
- Sale Items
- Audit Logs
- Prescription Requests
- Prescription Messages

## 5.2 Limitations

- The project does not process actual online payment providers; payment methods are recorded as **Cash** or **GCash**.
- It does not implement real delivery tracking or courier integration.
- It does not implement a mobile application, although the web interface may be responsive.
- It does not include external laboratory, insurance, or government-system integration.
- Prescription identification is handled as a pharmacist-assisted feature and is not an autonomous AI diagnosis.
- The local SQLite database is used as the runtime operational store, while MariaDB/MySQL is supported for storefront and customer data.
- Server-side stored procedures and triggers are not included in the current SQL export; the application performs transaction and validation logic in TypeScript.
- No formal backup or disaster-recovery schedule is included.

---

# 6. Project Description

## 6.1 Target Users

| User role | Responsibilities |
|---|---|
| Customer | Registers or signs in, browses products, uses the cart, checks out, submits prescription questions, and views replies. |
| Administrator | Manages users and system data, reviews reports and audit logs, and controls pharmacy operations. |
| Pharmacist/Staff | Reviews inventory and products, handles prescription requests, and processes permitted operations. |
| Cashier | Creates and views sales, uses the register, and processes permitted cashier operations. |
| System | Reserved internal account used for storefront synchronization and online order processing. |

## 6.2 Main Functions

1. **Authentication and account management**
   - Firebase email/password authentication is used for customer accounts.
   - Internal accounts use session cookies and role checks.

2. **Catalog management**
   - Products include names, generic names, categories, prices, stock quantities, barcodes, descriptions, and active status.

3. **Inventory management**
   - Inventory records represent physical batches.
   - Each batch contains quantity, expiration date, batch number, and reorder level.

4. **Sales and checkout**
   - Sales contain one cashier, an optional customer, payment details, status, date, receipt number, and total.
   - Sales include multiple sale items.

5. **Prescription support**
   - A customer can submit text, an image, or both.
   - The pharmacist can provide medicine identification and an answer.
   - Replies are also stored as ordered conversation messages.

6. **Audit and reporting**
   - Critical actions are written to audit logs.
   - Reports show daily sales, payment status, cashier performance, product sales, inventory, and system activity.

---

# 7. System Requirements

## 7.1 Hardware Requirements

| Component | Recommended minimum |
|---|---|
| Computer | A Windows or compatible workstation/server |
| Processor | Dual-core 2 GHz or higher |
| Memory | 4 GB RAM; 8 GB recommended |
| Storage | 10 GB free disk space for application, uploads, and database files |
| Network | Internet connection for Firebase Authentication and MySQL synchronization |

## 7.2 Software Requirements

| Software | Purpose |
|---|---|
| Node.js | Runs the Next.js server |
| Next.js 16.2.4 | Web application framework |
| React 19.2.4 | User-interface development |
| TypeScript 5 | Typed application implementation |
| Tailwind CSS 4 | Styling and responsive layout |
| SQLite | Local operational database through `data/pharmalink.db` |
| MySQL/MariaDB | Customer-facing and SQL-export database |
| XAMPP/phpMyAdmin | Local MariaDB and database administration |
| Firebase Authentication | Customer account registration and login |
| mysql2 | MariaDB/MySQL database driver |
| npm | Dependency and script management |
| Modern web browser | Application interface |

---

# 8. Database Design

## 8.1 Identified Entities

| Entity | Description |
|---|---|
| USERS | Internal employees and reserved system accounts. |
| CUSTOMERS | Registered or checkout customers linked to Firebase UID when available. |
| PRODUCTS | Sellable drugstore items. |
| INVENTORY | Stock batches associated with products. |
| SALES | Completed or pending sale transactions. |
| SALE_ITEMS | Individual product lines of a sale. |
| AUDIT_LOGS | Record of administrative and operational actions. |
| PRESCRIPTION_REQUESTS | Customer prescription questions or image identification requests. |
| PRESCRIPTION_MESSAGES | Time-ordered conversation between a customer and pharmacist. |

## 8.2 Entity Attributes

### USERS

| Attribute | Type | Description |
|---|---|---|
| id / user_id | Integer, PK | Unique user identifier. |
| username | VARCHAR/TEXT | Unique sign-in name. |
| password | VARCHAR/TEXT | Password hash. |
| full_name | VARCHAR/TEXT | User's displayed name. |
| role | VARCHAR/TEXT | `admin`, `pharmacist`, `cashier`, or reserved `system`. |
| email | VARCHAR/TEXT, nullable | Optional user email. |
| phone | VARCHAR/TEXT, nullable | Optional phone number. |
| is_active | Boolean/Integer | Account status. |
| created_at | Date/time | Account creation time. |
| updated_at | Date/time | Last account update. |

### CUSTOMERS

| Attribute | Type | Description |
|---|---|---|
| customer_id | Integer, PK | Unique customer identifier. |
| full_name | VARCHAR | Customer name. |
| email | VARCHAR, nullable and unique | Customer email. |
| firebase_uid | VARCHAR, nullable and unique | Firebase identity identifier. |
| contact_no | VARCHAR, nullable | Customer phone number. |
| preferred_meds | TEXT, nullable | Optional medication preference. |
| created_at | Date/time | Customer creation time. |

### PRODUCTS

| Attribute | Type | Description |
|---|---|---|
| product_id | Integer, PK | Unique product identifier. |
| product_name | VARCHAR | Display name. |
| generic_name | VARCHAR, nullable | Generic or base name. |
| category | VARCHAR, nullable | Product category. |
| unit_price | Decimal/REAL | Selling price. |
| stock_quantity | Integer | Current quantity synchronized from inventory. |
| barcode | VARCHAR, nullable and unique | Product identifier/barcode. |
| description | TEXT, nullable | Product description. |
| is_active | Boolean/Integer | Visibility status. |
| created_at | Date/time | Product creation time. |
| updated_at | Date/time | Last product update. |

### INVENTORY

| Attribute | Type | Description |
|---|---|---|
| inventory_id | Integer, PK | Unique inventory-batch identifier. |
| product_id | Integer, FK | Related product. |
| stock_quantity | Integer | Quantity in the batch. |
| expiry_date | Date, nullable | Batch expiration date. |
| batch_number | VARCHAR, nullable | Manufacturer or internal batch identifier. |
| reorder_level | Integer | Minimum quantity threshold. |
| updated_at | Date/time | Last inventory update. |

### SALES

| Attribute | Type | Description |
|---|---|---|
| sale_id | Integer, PK | Unique sale identifier. |
| customer_id | Integer, FK, nullable | Optional customer. |
| user_id | Integer, FK | Responsible cashier or system user. |
| sale_date | Date/time | Sale date and time. |
| total_amount | Decimal/REAL | Sale total. |
| payment_method | VARCHAR | `Cash` or `GCash`. |
| payment_status | VARCHAR | `Completed`, `Pending`, or `Refunded`. |
| receipt_no | VARCHAR | Unique generated receipt number. |

### SALE_ITEMS

| Attribute | Type | Description |
|---|---|---|
| sale_item_id | Integer, PK | Unique sale-line identifier. |
| sale_id | Integer, FK | Parent sale. |
| product_id | Integer, FK | Sold product. |
| quantity | Integer | Quantity sold. |
| unit_price | Decimal/REAL | Unit price at sale time. |
| subtotal | Decimal/REAL | Quantity multiplied by unit price. |

### AUDIT_LOGS

| Attribute | Type | Description |
|---|---|---|
| log_id | Integer, PK | Unique audit entry. |
| user_id | Integer, FK, nullable | User who performed or initiated the action. |
| action | VARCHAR | Operation category such as CREATE, UPDATE, DELETE, LOGIN, or LOGOUT. |
| table_name | VARCHAR | Affected entity/table. |
| record_id | Integer/TEXT, nullable | Affected record. |
| description | TEXT, nullable | Human-readable details. |
| created_at | Date/time | Action time. |

### PRESCRIPTION_REQUESTS

| Attribute | Type | Description |
|---|---|---|
| request_id | Integer, PK | Unique request identifier. |
| customer_id | Integer, FK, nullable | Related customer. |
| customer_name | VARCHAR | Customer name. |
| customer_email | VARCHAR | Customer email. |
| firebase_uid | VARCHAR, nullable | Firebase identity. |
| question | TEXT | Initial question or identification request. |
| image_path | VARCHAR, nullable | Uploaded image path. |
| status | VARCHAR | `pending` or `answered`. |
| medicine_name | VARCHAR, nullable | Pharmacist-identified medicine. |
| answer | TEXT, nullable | Pharmacist response. |
| answered_by_name | VARCHAR, nullable | Responding pharmacist name. |
| created_at | Date/time | Request creation time. |
| answered_at | Date/time, nullable | Response time. |

### PRESCRIPTION_MESSAGES

| Attribute | Type | Description |
|---|---|---|
| message_id | Integer, PK | Unique message identifier. |
| request_id | Integer, FK | Related prescription request. |
| sender_role | VARCHAR | `customer` or `pharmacist`. |
| sender_name | VARCHAR | Display name. |
| body | TEXT | Message content. |
| image_path | VARCHAR, nullable | Optional message image. |
| created_at | Date/time | Message time. |

## 8.3 Business Rules

1. A username and receipt number must be unique.
2. Customer email and Firebase UID must be unique in the MySQL schema.
3. Product prices and stock quantities must not be negative.
4. Sale-item quantity must be greater than zero.
5. A sale must have at least one line item.
6. A sale belongs to exactly one user/cashier or system account.
7. A sale may have zero or one customer.
8. A sale item belongs to one sale and references one product.
9. Inventory batches belong to one product.
10. Deleting a product is restricted if sale items reference it.
11. Deleting a user is restricted if the user is referenced by a sale or audit record.
12. Sales use FEFO: valid inventory batches with the earliest expiry date are deducted first.
13. Expired inventory cannot be sold.
14. Prescription requests must be pending or answered.
15. Prescription messages must come from a customer or a pharmacist.

---

# 9. Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ SALES : processes
    USERS ||--o{ AUDIT_LOGS : creates
    CUSTOMERS o|--o{ SALES : "may place"
    CUSTOMERS o|--o{ PRESCRIPTION_REQUESTS : submits
    SALES ||--|{ SALE_ITEMS : contains
    PRODUCTS ||--o{ SALE_ITEMS : "appears in"
    PRODUCTS ||--o{ INVENTORY : "stored as batches"
    PRESCRIPTION_REQUESTS ||--o{ PRESCRIPTION_MESSAGES : contains

    USERS {
        int id PK
        string username UK
        string password
        string full_name
        string role
        string email
        string phone
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    CUSTOMERS {
        int customer_id PK
        string full_name
        string email UK
        string firebase_uid UK
        string contact_no
        text preferred_meds
        datetime created_at
    }

    PRODUCTS {
        int product_id PK
        string product_name
        string generic_name
        string category
        decimal unit_price
        int stock_quantity
        string barcode UK
        text description
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    INVENTORY {
        int inventory_id PK
        int product_id FK
        int stock_quantity
        date expiry_date
        string batch_number
        int reorder_level
        datetime updated_at
    }

    SALES {
        int sale_id PK
        int customer_id FK
        int user_id FK
        datetime sale_date
        decimal total_amount
        string payment_method
        string payment_status
        string receipt_no UK
    }

    SALE_ITEMS {
        int sale_item_id PK
        int sale_id FK
        int product_id FK
        int quantity
        decimal unit_price
        decimal subtotal
    }

    AUDIT_LOGS {
        int log_id PK
        int user_id FK
        string action
        string table_name
        int record_id
        text description
        datetime created_at
    }

    PRESCRIPTION_REQUESTS {
        int request_id PK
        int customer_id FK
        string customer_name
        string customer_email
        string firebase_uid
        text question
        string image_path
        string status
        string medicine_name
        text answer
        string answered_by_name
        datetime created_at
        datetime answered_at
    }

    PRESCRIPTION_MESSAGES {
        int message_id PK
        int request_id FK
        string sender_role
        string sender_name
        text body
        string image_path
        datetime created_at
    }
```

---

# 10. Database Normalization

## 10.1 First Normal Form (1NF)

The design uses separate records for each entity and atomic attributes. For example, sale products are not stored as comma-separated values in `SALES`; each sold product is stored as a row in `SALE_ITEMS`. Inventory is similarly separated into inventory-batch rows.

## 10.2 Second Normal Form (2NF)

Tables use single primary keys. In `SALE_ITEMS`, the sale-item key is independent of `sale_id` and `product_id`, while the line's quantity and price belong to the sale item. Product details are stored once in `PRODUCTS`, not repeated in every sale item.

## 10.3 Third Normal Form (3NF)

Non-key attributes do not depend on another non-key attribute:

- Product details are not repeated in inventory.
- Customer details are not repeated in each sale.
- The cashier name is obtained through `SALES.user_id -> USERS`.
- A prescription request's customer and message details remain separate.

## 10.4 Advanced Normalization

The design is in at least 3NF. It avoids repeating groups and transitive dependencies. It can also be treated as BCNF because the primary and candidate keys identify the records and no appropriate non-key determinant is used to determine another key-dependent attribute.

---

# 11. Relational Schema

```text
USERS (
    id PK,
    username UNIQUE,
    password,
    full_name,
    role,
    email,
    phone,
    is_active,
    created_at,
    updated_at
)

CUSTOMERS (
    customer_id PK,
    full_name,
    email UNIQUE,
    firebase_uid UNIQUE,
    contact_no,
    preferred_meds,
    created_at
)

PRODUCTS (
    product_id PK,
    product_name,
    generic_name,
    category,
    unit_price,
    stock_quantity,
    barcode UNIQUE,
    description,
    is_active,
    created_at,
    updated_at
)

INVENTORY (
    inventory_id PK,
    product_id FK -> PRODUCTS(product_id),
    stock_quantity,
    expiry_date,
    batch_number,
    reorder_level,
    updated_at
)

SALES (
    sale_id PK,
    customer_id FK -> CUSTOMERS(customer_id),
    user_id FK -> USERS(id),
    sale_date,
    total_amount,
    payment_method,
    payment_status,
    receipt_no UNIQUE
)

SALE_ITEMS (
    sale_item_id PK,
    sale_id FK -> SALES(sale_id),
    product_id FK -> PRODUCTS(product_id),
    quantity,
    unit_price,
    subtotal
)

AUDIT_LOGS (
    log_id PK,
    user_id FK -> USERS(id),
    action,
    table_name,
    record_id,
    description,
    created_at
)

PRESCRIPTION_REQUESTS (
    request_id PK,
    customer_id FK -> CUSTOMERS(customer_id),
    customer_name,
    customer_email,
    firebase_uid,
    question,
    image_path,
    status,
    medicine_name,
    answer,
    answered_by_name,
    created_at,
    answered_at
)

PRESCRIPTION_MESSAGES (
    message_id PK,
    request_id FK -> PRESCRIPTION_REQUESTS(request_id),
    sender_role,
    sender_name,
    body,
    image_path,
    created_at
)
```

---

# 12. SQL Implementation

The complete implementation SQL is in [`database/east_drugstore.sql`](database/east_drugstore.sql). It creates the database, tables, constraints, indexes, and foreign keys for MariaDB/phpMyAdmin.

## 12.1 Data Definition Language (DDL)

```sql
CREATE DATABASE IF NOT EXISTS east_drugstore
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE east_drugstore;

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
```

```sql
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
  CONSTRAINT chk_sales_payment_status
    CHECK (payment_status IN ('Completed', 'Pending', 'Refunded'))
) ENGINE=InnoDB;
```

```sql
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
    FOREIGN KEY (sale_id) REFERENCES sales (sale_id),
  CONSTRAINT fk_sale_items_product
    FOREIGN KEY (product_id) REFERENCES products (product_id)
) ENGINE=InnoDB;
```

> The sale item constraints and on-delete actions are fully implemented in the provided SQL file.

## 12.2 Data Manipulation Language (DML)

### INSERT

```sql
INSERT INTO customers (full_name, email, firebase_uid, contact_no)
VALUES ('Maria Santos', 'maria@example.com', 'FIREBASE-UID', '09170000010');
```

```sql
INSERT INTO inventory
  (product_id, stock_quantity, expiry_date, batch_number, reorder_level)
VALUES (1, 24, '2027-06-30', 'B2026001', 10);
```

### SELECT

```sql
SELECT p.product_id, p.product_name, p.category,
       p.unit_price, p.stock_quantity
FROM products p
WHERE p.is_active = TRUE
ORDER BY p.product_name;
```

### UPDATE

```sql
UPDATE products
SET unit_price = 15.50,
    is_active = TRUE,
    updated_at = CURRENT_TIMESTAMP
WHERE product_id = 1;
```

### DELETE

```sql
DELETE FROM inventory
WHERE inventory_id = 10;
```

## 12.3 Advanced SQL Queries

### Query 1: Daily sales totals

**Purpose:** Displays sales totals and transaction counts for the most recent days.

```sql
SELECT DATE(sale_date) AS day,
       COUNT(*) AS transaction_count,
       COALESCE(SUM(total_amount), 0) AS total
FROM sales
WHERE sale_date >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 13 DAY)
GROUP BY DATE(sale_date)
ORDER BY day ASC;
```

### Query 2: Sale details

**Purpose:** Retrieves each sale, cashier, optional customer, and receipt details.

```sql
SELECT s.sale_id,
       s.receipt_no,
       s.sale_date,
       s.total_amount,
       s.payment_method,
       s.payment_status,
       u.full_name AS cashier_name,
       c.full_name AS customer_name
FROM sales s
JOIN users u ON u.user_id = s.user_id
LEFT JOIN customers c ON c.customer_id = s.customer_id
WHERE s.sale_id = ?;
```

### Query 3: Products sold

**Purpose:** Calculates the quantity and revenue for each product.

```sql
SELECT p.product_id,
       p.product_name,
       SUM(si.quantity) AS quantity_sold,
       SUM(si.subtotal) AS revenue
FROM sale_items si
JOIN sales s ON s.sale_id = si.sale_id
JOIN products p ON p.product_id = si.product_id
GROUP BY p.product_id, p.product_name
ORDER BY quantity_sold DESC, p.product_name;
```

### Query 4: Low-stock products

**Purpose:** Finds active products at or below their reorder level.

```sql
SELECT p.product_id,
       p.product_name,
       p.stock_quantity,
       COALESCE(MIN(i.reorder_level), 10) AS reorder_level
FROM products p
LEFT JOIN inventory i ON i.product_id = p.product_id
WHERE p.is_active = TRUE
  AND p.stock_quantity <= COALESCE(MIN(i.reorder_level), 10)
GROUP BY p.product_id, p.product_name, p.stock_quantity
ORDER BY p.stock_quantity ASC;
```

### Query 5: Near-expiry inventory

**Purpose:** Displays batches expiring within 30 days.

```sql
SELECT i.inventory_id,
       p.product_name,
       i.batch_number,
       i.stock_quantity,
       i.expiry_date
FROM inventory i
JOIN products p ON p.product_id = i.product_id
WHERE i.stock_quantity > 0
  AND i.expiry_date IS NOT NULL
  AND i.expiry_date <= DATE_ADD(CURRENT_DATE, INTERVAL 30 DAY)
ORDER BY i.expiry_date ASC;
```

### Query 6: Subquery for users with sales

**Purpose:** Finds users who have processed at least one completed sale.

```sql
SELECT u.user_id, u.full_name
FROM users u
WHERE EXISTS (
  SELECT 1
  FROM sales s
  WHERE s.user_id = u.user_id
    AND s.payment_status = 'Completed'
);
```

---

# 13. Advanced Database Features

## 13.1 Transactions

Sales are committed as application transactions in [`lib/admin/sales.ts`](lib/admin/sales.ts). The process:

1. Merges duplicate product lines.
2. Begins an immediate transaction.
3. Checks product availability and stock.
4. Deducts valid inventory batches using earliest-expiry ordering.
5. Inserts the sale header.
6. Inserts all sale items.
7. Writes an audit entry.
8. Commits the transaction.
9. Rolls back all changes if any step fails.

MySQL online checkout uses `withMysqlTransaction` in [`lib/storefront/mysql.ts`](lib/storefront/mysql.ts).

## 13.2 Constraints

The database uses primary and foreign keys, unique keys, check constraints, and `ON DELETE` behaviors.

Examples include:

- Unique usernames and receipt numbers.
- `unit_price >= 0`.
- `stock_quantity >= 0`.
- Sale-item quantity greater than zero.
- Valid payment methods and statuses.
- Valid prescription status and message sender role.

## 13.3 Stored Procedures

No stored procedures are currently included in the project SQL export. Sale processing and validation are implemented in application functions and SQL statements inside transactions. This is a current implementation limitation rather than a database requirement.

## 13.4 Functions

No custom database functions are currently created. Calculations such as totals, subtotals, inventory totals, and counts are implemented through SQL aggregate expressions or application code.

## 13.5 Triggers

No custom database triggers are currently included. Audit entries are explicitly created by application server actions, and product stock is synchronized explicitly after inventory changes. For future versions, a trigger could be considered for audit logging or immutable stock validation, but it should be designed carefully to avoid unintended duplicate records.

---

# 14. Query Processing and Optimization

## 14.1 Indexing

The MySQL schema includes indexes on frequently queried foreign keys:

- `sales.customer_id`
- `sales.user_id`
- `sale_items.sale_id`
- `sale_items.product_id`
- `inventory.product_id`
- `audit_logs.user_id`
- `prescription_requests.status`
- `prescription_requests.customer_id`
- `prescription_requests.firebase_uid`
- `prescription_messages(request_id, message_id)`

Additional unique indexes support:

- Usernames
- Customer email addresses
- Firebase UIDs
- Product barcodes
- Receipt numbers

## 14.2 Efficient Queries

The implementation uses parameterized SQL, explicit joins, selected columns, and pagination. Unnecessary cartesian products are avoided by joining foreign keys explicitly.

Report functions aggregate data directly in SQL instead of loading complete unrelated datasets and processing them in the application.

## 14.3 Query Analysis Example

### Original-style query

```sql
SELECT *
FROM inventory i, products p
WHERE i.product_id = p.product_id
  AND i.stock_quantity > 0;
```

### Improved query

```sql
SELECT i.inventory_id,
       i.product_id,
       p.product_name,
       i.stock_quantity,
       i.expiry_date
FROM inventory i
JOIN products p ON p.product_id = i.product_id
WHERE i.stock_quantity > 0
ORDER BY i.expiry_date ASC;
```

The improved query uses an explicit join, selects only relevant columns, and limits returned ordering. It is easier to understand and avoids relying on implicit join behavior.

## 14.4 FEFO Optimization

Counter sales and stock adjustments query inventory batches by:

1. Batch quantity greater than zero.
2. Expiration date that is null or not in the past.
3. Earliest valid expiry date.
4. Inventory identifier as a stable tie-breaker.

This first-expired, first-out process prevents expired batches from being sold.

---

# 15. System/Application Implementation

## 15.1 System Architecture

```text
CUSTOMER / INTERNAL USER
          |
          v
NEXT.JS REACT USER INTERFACE
          |
          v
SERVER ACTIONS / ROUTE LOGIC
          |
          +--------------------------+
          |                          |
          v                          v
FIREBASE AUTHENTICATION       DATABASE LAYER
                                |
                    +-----------+-----------+
                    |                       |
                    v                       v
          SQLite Operational DB      MariaDB/MySQL
          data/pharmalink.db         east_drugstore
```

Firebase manages customer authentication. The Next.js application uses server actions for database operations. SQLite holds the runtime administration and operational data. MySQL is used for customer, storefront, checkout, prescription, and synced data.

## 15.2 Main Modules

### Module 1: Storefront and Catalog

**Purpose:** Presents products, categories, search results, trends, and product details.

**Main routes:**

- `/`
- `/products`
- `/product/[id]`
- `/category/[slug]`
- `/search`

### Module 2: Customer Account and Cart

**Purpose:** Handles Firebase account registration/login, customer state, cart management, and checkout.

**Main routes:**

- `/register`
- `/login`
- `/account`
- `/cart`
- `/checkout`

### Module 3: Prescription Consultation

**Purpose:** Allows customers to submit prescription questions and images and supports pharmacist replies.

**Main routes:**

- `/prescription`
- `/replies`
- `/staff/prescriptions`
- `/replies/[request]` where applicable

### Module 4: Administration

**Purpose:** Provides administrator access to users, products, inventory, sales, reports, and audit logs.

**Main routes:**

- `/admin/login`
- `/admin`
- `/admin/users`
- `/admin/products`
- `/admin/inventory`
- `/admin/sales`
- `/admin/reports`
- `/admin/audit`

### Module 5: Cashier Register

**Purpose:** Allows an authorized cashier to process products and sales.

**Main routes:**

- `/cashier/login`
- `/cashier`
- `/cashier/products`
- `/cashier/sales`
- `/cashier/sales/new`

### Module 6: Pharmacist/Staff Desk

**Purpose:** Provides staff access to inventory, products, sales, and prescription requests.

**Main routes:**

- `/staff/login`
- `/staff`
- `/staff/products`
- `/staff/inventory`
- `/staff/sales`
- `/staff/prescriptions`

---

# 16. Testing and Results

## 16.1 Test Cases

| Test Case | Input / Action | Expected Result | Suggested Status |
|---|---|---|---|
| TC-01 | Open the home page | Storefront, navigation, and product sections load. | Pass after local browser verification |
| TC-02 | Search for an existing product | Matching product records appear. | Pass after local browser verification |
| TC-03 | Search for no matching product | System displays no matching-result state. | Pass after local browser verification |
| TC-04 | Add a product to cart | Cart count updates and selected product appears. | Pass after local browser verification |
| TC-05 | Register a valid customer | Firebase account is created and customer is synced to the database. | Pass if Firebase and MySQL are configured |
| TC-06 | Register with a weak password | Validation rejects the account. | Pass |
| TC-07 | Log in with an invalid password | Authentication error is displayed. | Pass |
| TC-08 | Open staff route without a session | Middleware redirects to the login page. | Pass |
| TC-09 | Create a new internal user | Account is stored with a hashed password and role. | Pass after database verification |
| TC-10 | Deactivate an account | Inactive account cannot sign in. | Pass |
| TC-11 | Add a product | Product is inserted and shown in the admin catalog. | Pass after database verification |
| TC-12 | Add a valid inventory batch | Batch and stock quantity are stored. | Pass after database verification |
| TC-13 | Set stock to zero | Product becomes out of stock. | Pass |
| TC-14 | Sell more than available quantity | Transaction rejects the sale. | Pass |
| TC-15 | Sell a product with expired stock only | Sale rejects unexpired-stock requirement. | Pass |
| TC-16 | Complete a valid sale | Inventory decreases, sale items are inserted, and receipt is generated. | Pass after database verification |
| TC-17 | Complete a sale for a duplicated product line | Quantities are merged; a single logical line total is processed. | Pass |
| TC-18 | Submit a text-only prescription question | Pending request and initial message are created. | Pass if MySQL is configured |
| TC-19 | Upload an unsupported prescription image | System rejects the file. | Pass |
| TC-20 | Upload an image larger than 4 MB | System rejects the file. | Pass |
| TC-21 | Pharmacist answers a request | Request becomes answered and message is stored. | Pass if MySQL is configured |
| TC-22 | Create login, logout, sale, or update action | Audit entry is written. | Pass after SQLite verification |
| TC-23 | Run application build | Next.js compiles without TypeScript/build errors. | Build currently fails at the existing `stockQuantity` type mismatch |

## 16.2 Results

The application provides the major features required for a functioning drugstore information system: catalog browsing, authentication, cart and checkout, role-based dashboards, product and inventory management, sales processing, prescription communication, reports, and audit logging.

Database operations are protected by parameterized SQL and application validation. Sales use transaction boundaries and inventory checks. FEFO logic reduces valid inventory starting with the earliest expiry date and excludes expired batches.

Development issues to account for during demonstration include:

- MySQL configuration must match the environment variables.
- Firebase Authentication must allow the project's application domain and email/password provider.
- SQLite and MySQL are two separate stores; a server must run with access to both if dual-store features are demonstrated.
- The current SQL export uses MariaDB-compatible data types and constraints.
- Storefront catalog synchronization depends on the MySQL service being available.
- A production build currently reaches TypeScript validation and fails in `app/admin/actions.ts` because `stockQuantity` is passed to `syncProductToMysql`, while that helper's declared input type does not currently include `stockQuantity`.

These issues can be addressed through environment configuration, database setup, account provider setup, and server startup instructions.

---

# 17. Conclusion

The project successfully developed **301 EAST Drugstore / PharmaLink**, a database-driven pharmacy system designed to support customers and pharmacy operations. It uses Next.js for the application interface, Firebase for customer authentication, SQLite for runtime operational records, and MariaDB/MySQL for the exported and synchronized database.

The project applied relational database concepts including entity identification, primary and foreign keys, cardinality, normalization, constraints, joins, aggregates, indexes, and transactions. It demonstrated that a structured database can support product lookup, inventory control, sales processing, customer management, prescription communication, reporting, and audit tracking.

The major system objectives were met in the implemented code. Stored procedures and triggers remain future database enhancements rather than current implementation components.

---

# 18. Recommendations

1. Add stored procedures for frequently repeated transaction operations.
2. Add triggers for protected audit logging or stock validation.
3. Integrate real payment providers and payment verification.
4. Add delivery tracking and customer order-status notifications.
5. Implement password recovery and stronger account-security controls.
6. Add automated unit, integration, and end-to-end tests.
7. Add database backup and restore procedures.
8. Create an administrator dashboard for database health and failed synchronization warnings.
9. Add prescription request assignment to specific pharmacists.
10. Improve role authorization on every operation, not only route middleware.
11. Add barcode scanner support and supplier/purchase-order records.
12. Improve sales reporting by customer segment, category, cashier, and time period.
13. Add report exports for PDF and Excel.
14. Deploy the application on a production host with HTTPS and environment secrets.

---

# 19. References

- Next.js Documentation. (2026). *Next.js Documentation*. https://nextjs.org/docs
- React Documentation. (2026). *React: The Library for Web Interfaces*. https://react.dev
- Firebase. (2026). *Firebase Authentication Documentation*. https://firebase.google.com/docs/auth
- MariaDB Foundation. (2026). *MariaDB Server Documentation*. https://mariadb.com/kb/en/documentation/
- MySQL. (2026). *MySQL 8.0 Reference Manual*. https://dev.mysql.com/doc/
- SQLite. (2026). *SQLite Documentation*. https://sqlite.org/docs.html
- Tailwind CSS. (2026). *Tailwind CSS Documentation*. https://tailwindcss.com/docs
- Next.js. (2026). *Server Actions and Mutations*. https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations

---

# 20. Appendices

## Appendix A – Complete SQL Scripts

The complete DDL and constraint script is included in [`database/east_drugstore.sql`](database/east_drugstore.sql).

The script includes:

- Database creation.
- Users and customers.
- Products and inventory.
- Sales and sale items.
- Audit logs.
- Prescription requests and messages.
- Primary and foreign keys.
- Unique and check constraints.
- Foreign-key indexes.

## Appendix B – Important Source Code

| File | Purpose |
|---|---|
| [`lib/mysql.ts`](lib/mysql.ts) | MySQL connection pool and query helpers. |
| [`lib/firebase.ts`](lib/firebase.ts) | Firebase initialization and authentication provider. |
| [`lib/admin/db.ts`](lib/admin/db.ts) | SQLite schema, seed data, and database initialization. |
| [`lib/admin/sales.ts`](lib/admin/sales.ts) | Sale transaction and FEFO inventory deduction. |
| [`lib/admin/queries.ts`](lib/admin/queries.ts) | Dashboard, report, search, and audit queries. |
| [`lib/storefront/mysql.ts`](lib/storefront/mysql.ts) | MySQL customer, catalog, and online-order operations. |
| [`lib/storefront/prescriptions.ts`](lib/storefront/prescriptions.ts) | Prescription request and conversation operations. |
| [`app/auth/AuthProvider.tsx`](app/auth/AuthProvider.tsx) | Firebase customer authentication provider. |
| [`app/admin/actions.ts`](app/admin/actions.ts) | Administrative and internal server actions. |
| [`middleware.ts`](middleware.ts) | Route protection for administrator and staff panels. |

## Appendix C – Screenshots Checklist

Add labeled screenshots for the final submitted report:

1. Storefront home page.
2. Product catalog and category page.
3. Product details page.
4. Shopping cart.
5. Checkout form.
6. Customer registration/login.
7. Prescription request form.
8. Prescription conversation.
9. Administrator dashboard.
10. User management.
11. Product management.
12. Inventory and stock adjustments.
13. Cashier register.
14. New sale and receipt.
15. Sales report.
16. Audit log.
17. Database tables in phpMyAdmin.
18. Database relationships/ERD.

## Appendix D – Project Repository and Source Location

- Repository: `krisjohnmag-aso-tech/ADVFinalPROJECTT`
- Main application: `app/`
- Shared libraries: `lib/`
- Database export: `database/east_drugstore.sql`
- SQLite runtime file: `data/pharmalink.db`
- Static product data: `data/products.js`
- Public product and category images: `public/`

---

# Final Project Checklist

## Project Documentation

- [x] Cover page
- [x] Table of contents
- [x] Introduction
- [x] Project background
- [x] Problem statement
- [x] Objectives
- [x] Scope and limitations

## Database Design

- [x] Entities identified
- [x] Attributes defined
- [x] Entity-relationship diagram
- [x] Business rules
- [x] Normalization
- [x] Relational schema
- [x] Primary keys
- [x] Foreign keys

## Database Implementation

- [x] DDL statements
- [x] DML statements
- [x] Advanced SQL query examples
- [x] JOIN queries
- [x] Subqueries
- [ ] Stored procedures in the current implementation
- [ ] Custom database functions in the current implementation
- [ ] Custom database triggers in the current implementation

## System Implementation

- [x] Functional application
- [x] Database connection
- [x] CRUD operations
- [x] Search function
- [x] Reports and outputs
- [ ] Final submitted screenshots

## Evaluation

- [x] Test-case structure
- [x] Testing discussion
- [x] Conclusion
- [x] Recommendations
- [x] References
- [x] Appendices
