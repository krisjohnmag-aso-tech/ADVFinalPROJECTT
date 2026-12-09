# PharmaLink Architecture and Database Reference

This document supplements the final-project report with a rendered Mermaid ERD and a clear explanation of the two-database design.

## System architecture

```mermaid
flowchart TD
  C[Customer] --> UI[Next.js 16 / React 19 interface]
  S[Pharmacist / Cashier / Administrator] --> UI
  UI --> SA[Next.js Server Actions and route handlers]
  C -. sign-in .-> FB[Firebase Authentication]
  SA --> SQ[(SQLite runtime database<br/>data/pharmalink.db)]
  SA --> MY[(MariaDB / MySQL<br/>east_drugstore)]
  SQ <-->|product and inventory synchronization| MY
  SA --> AUD[Audit logging]
  AUD --> SQ
  AUD --> MY
```

### Database responsibilities

- **SQLite** is initialized by `lib/admin/db.ts` and is the runtime source for administrator/staff operations, including local users, products, inventory, sales, sale items, and audit logs.
- **MariaDB/MySQL** is accessed through `lib/mysql.ts`. It supports the customer storefront, customer records, online orders, prescription requests/messages, and synchronized product/inventory data.
- **Firebase Authentication** authenticates customer accounts. It is an identity provider, not a replacement for the relational customer/order records.
- Product and inventory changes made in the SQLite operations flow are synchronized to MySQL by `lib/storefront/mysql.ts`. The local batch rows are sent as batch records; the MySQL product stock total is derived from its inventory batches.
- Counter sales in the SQLite path use `lib/admin/sales.ts`; online checkout and cashier sales use MySQL transactions.

> The SQLite and MySQL databases are separate schemas with different key names. SQLite's `USERS.id` is not the same physical column as MariaDB's `users.user_id`. Do not combine their identifiers or treat the MySQL SQL export as the SQLite schema.

## Entity-relationship diagram (MariaDB export)

```mermaid
erDiagram
  USERS ||--o{ SALES : processes
  USERS ||--o{ AUDIT_LOGS : creates
  CUSTOMERS o|--o{ SALES : places
  CUSTOMERS o|--o{ PRESCRIPTION_REQUESTS : submits
  SALES ||--|{ SALE_ITEMS : contains
  PRODUCTS ||--o{ SALE_ITEMS : appears_in
  PRODUCTS ||--o{ INVENTORY : stocked_as
  PRESCRIPTION_REQUESTS ||--o{ PRESCRIPTION_MESSAGES : contains

  USERS {
    int user_id PK
    varchar username UK
    varchar password
    varchar full_name
    varchar role
    varchar email
    varchar phone
    boolean is_active
    datetime created_at
    datetime updated_at
  }
  CUSTOMERS {
    int customer_id PK
    varchar full_name
    varchar email UK
    varchar firebase_uid UK
    varchar contact_no
    text preferred_meds
    datetime created_at
  }
  PRODUCTS {
    int product_id PK
    varchar product_name
    varchar generic_name
    varchar category
    decimal unit_price
    int stock_quantity
    varchar barcode UK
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
    varchar batch_number
    int reorder_level
    datetime updated_at
  }
  SALES {
    int sale_id PK
    int customer_id FK
    int user_id FK
    datetime sale_date
    decimal total_amount
    varchar payment_method
    varchar payment_status
    varchar receipt_no UK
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
    varchar action
    varchar table_name
    int record_id
    text description
    datetime created_at
  }
  PRESCRIPTION_REQUESTS {
    int request_id PK
    int customer_id FK
    varchar customer_name
    varchar customer_email
    varchar firebase_uid
    text question
    varchar image_path
    varchar status
    varchar medicine_name
    text answer
    varchar answered_by_name
    datetime created_at
    datetime answered_at
  }
  PRESCRIPTION_MESSAGES {
    int message_id PK
    int request_id FK
    varchar sender_role
    varchar sender_name
    text body
    varchar image_path
    datetime created_at
  }
```

## Advanced MariaDB features

Run `database/east_drugstore.sql` first, then run `database/advanced_features.sql` in the same `east_drugstore` database.

The supplemental script defines:
- `fn_sale_total(sale_id)`: calculates a sale total from its `sale_items`.
- `sp_get_sales_summary(start_date, end_date)`: returns daily transaction counts, paid revenue, and pending amounts for a date range.
- Inventory insert/update/delete triggers that recalculate `products.stock_quantity` from the product's inventory batches.

These are database-side examples for the MariaDB export. The existing application sale workflow remains transaction-controlled by application code; do not claim the procedure replaces that workflow.

## Verification record

Do not mark a test as passed until it has been run against the configured environment. Record the actual result, date, environment, and evidence path.

| Test | Action | Expected result | Actual result / evidence |
|---|---|---|---|
| DB-01 | Import `database/east_drugstore.sql` into a clean MariaDB database | All tables and constraints are created | To be executed |
| DB-02 | Run `database/advanced_features.sql` | Function, procedure, and three triggers are created | To be executed |
| DB-03 | Insert, update, and delete an inventory batch | Product stock equals the sum of remaining batches | To be executed |
| DB-04 | Call `fn_sale_total` for a sale with detail rows | Function returns the sum of item subtotals | To be executed |
| DB-05 | Call `sp_get_sales_summary` for a valid date range | One summary row per day with sales | To be executed |
| APP-01 | Run `npm run build` with required environment variables and database services configured | Next.js production build completes | To be executed |
| APP-02 | Complete a counter sale with valid unexpired stock | Sale, sale items, receipt, and inventory deductions persist together | To be executed |
| APP-03 | Attempt a sale exceeding available unexpired stock | Sale is rejected and inventory remains unchanged | To be executed |

## Submission screenshots to capture

Capture the actual running application; do not substitute mockups for evidence. Add date-stamped screenshots and captions in Appendix C of the report.

1. Storefront home page and product catalog.
2. Product details and cart.
3. Customer registration/login and checkout.
4. Prescription request and pharmacist conversation.
5. Administrator dashboard and user management.
6. Product management and inventory batch/expiry screen.
7. Cashier register, completed sale, and receipt.
8. Sales report and audit log.
9. phpMyAdmin table list and relationship view.
10. MariaDB routine and trigger listings after importing the supplemental SQL.

## Environment details to fill in before submission

Record the actual versions used by the group:
- Operating system: [fill in]
- Node.js: [fill in]
- npm: [fill in]
- Next.js / React: Next.js 16.2.4 / React 19.2.4 (from package.json)
- MariaDB or MySQL server version: [fill in]
- Browser and version: [fill in]
- Firebase project configuration: [describe without exposing secrets]
