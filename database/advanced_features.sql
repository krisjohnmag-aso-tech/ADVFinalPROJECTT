-- PharmaLink / 301 EAST Drugstore
-- Optional MariaDB advanced database features for the east_drugstore schema.
-- Run after database/east_drugstore.sql in phpMyAdmin or the MariaDB client.
-- These objects are for reporting and inventory consistency. The application
-- continues to own the atomic sale workflow in its transaction layer.

USE east_drugstore;

DROP PROCEDURE IF EXISTS sp_get_sales_summary;
DROP FUNCTION IF EXISTS fn_sale_total;
DROP TRIGGER IF EXISTS trg_inventory_after_insert;
DROP TRIGGER IF EXISTS trg_inventory_after_update;
DROP TRIGGER IF EXISTS trg_inventory_after_delete;

DELIMITER $$

-- Custom function: calculate a sale's total from its detail rows.
CREATE FUNCTION fn_sale_total(p_sale_id INT UNSIGNED)
RETURNS DECIMAL(12,2)
READS SQL DATA
BEGIN
  DECLARE v_total DECIMAL(12,2) DEFAULT 0.00;
  SELECT COALESCE(SUM(subtotal), 0.00)
    INTO v_total
    FROM sale_items
   WHERE sale_id = p_sale_id;
  RETURN v_total;
END$$

-- Stored procedure: date-range summary for management reporting.
CREATE PROCEDURE sp_get_sales_summary(
  IN p_start_date DATE,
  IN p_end_date DATE
)
READS SQL DATA
BEGIN
  IF p_start_date IS NULL OR p_end_date IS NULL OR p_start_date > p_end_date THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Provide a valid start and end date range.';
  END IF;

  SELECT
    DATE(s.sale_date) AS sale_day,
    COUNT(*) AS transaction_count,
    SUM(CASE WHEN LOWER(s.payment_status) IN ('completed', 'paid')
             THEN s.total_amount ELSE 0 END) AS paid_revenue,
    SUM(CASE WHEN LOWER(s.payment_status) = 'pending'
             THEN s.total_amount ELSE 0 END) AS pending_amount
  FROM sales AS s
  WHERE s.sale_date >= p_start_date
    AND s.sale_date < DATE_ADD(p_end_date, INTERVAL 1 DAY)
  GROUP BY DATE(s.sale_date)
  ORDER BY sale_day;
END$$

-- Keep PRODUCTS.stock_quantity equal to the sum of its inventory batches.
-- This supports batch receiving, adjustment, and deduction from any SQL client.
CREATE TRIGGER trg_inventory_after_insert
AFTER INSERT ON inventory
FOR EACH ROW
BEGIN
  UPDATE products
     SET stock_quantity = (
       SELECT COALESCE(SUM(stock_quantity), 0)
         FROM inventory
        WHERE product_id = NEW.product_id
     )
   WHERE product_id = NEW.product_id;
END$$

CREATE TRIGGER trg_inventory_after_update
AFTER UPDATE ON inventory
FOR EACH ROW
BEGIN
  UPDATE products
     SET stock_quantity = (
       SELECT COALESCE(SUM(stock_quantity), 0)
         FROM inventory
        WHERE product_id = NEW.product_id
     )
   WHERE product_id = NEW.product_id;

  IF OLD.product_id <> NEW.product_id THEN
    UPDATE products
       SET stock_quantity = (
         SELECT COALESCE(SUM(stock_quantity), 0)
           FROM inventory
          WHERE product_id = OLD.product_id
       )
     WHERE product_id = OLD.product_id;
  END IF;
END$$

CREATE TRIGGER trg_inventory_after_delete
AFTER DELETE ON inventory
FOR EACH ROW
BEGIN
  UPDATE products
     SET stock_quantity = (
       SELECT COALESCE(SUM(stock_quantity), 0)
         FROM inventory
        WHERE product_id = OLD.product_id
     )
   WHERE product_id = OLD.product_id;
END$$

DELIMITER ;

-- Examples:
-- SELECT fn_sale_total(1) AS calculated_sale_total;
-- CALL sp_get_sales_summary('2026-01-01', '2026-12-31');
-- SHOW TRIGGERS FROM east_drugstore;
