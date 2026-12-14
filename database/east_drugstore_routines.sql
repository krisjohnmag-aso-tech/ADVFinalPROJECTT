USE east_drugstore;

DELIMITER $$

-- Function 1: total stock of a product across all of its inventory batches
CREATE FUNCTION fn_product_total_stock(p_product_id INT UNSIGNED)
RETURNS INT
READS SQL DATA
BEGIN
  DECLARE v_total INT DEFAULT 0;

  SELECT COALESCE(SUM(stock_quantity), 0)
    INTO v_total
    FROM inventory
   WHERE product_id = p_product_id;

  RETURN v_total;
END$$

-- Function 2: next receipt number for a given date (RCP-YYYYMMDD-0001)
CREATE FUNCTION fn_next_receipt_no(p_date DATE)
RETURNS VARCHAR(50)
READS SQL DATA
BEGIN
  DECLARE v_prefix VARCHAR(20);
  DECLARE v_count  INT DEFAULT 0;

  SET v_prefix = CONCAT('RCP-', DATE_FORMAT(p_date, '%Y%m%d'));

  SELECT COUNT(*)
    INTO v_count
    FROM sales
   WHERE receipt_no LIKE CONCAT(v_prefix, '%');

  RETURN CONCAT(v_prefix, '-', LPAD(v_count + 1, 4, '0'));
END$$

-- Trigger 1: keep products.stock_quantity equal to the sum of its batches
CREATE TRIGGER trg_inventory_after_insert
AFTER INSERT ON inventory
FOR EACH ROW
BEGIN
  UPDATE products
     SET stock_quantity = fn_product_total_stock(NEW.product_id)
   WHERE product_id = NEW.product_id;
END$$

CREATE TRIGGER trg_inventory_after_update
AFTER UPDATE ON inventory
FOR EACH ROW
BEGIN
  UPDATE products
     SET stock_quantity = fn_product_total_stock(NEW.product_id)
   WHERE product_id = NEW.product_id;

  IF OLD.product_id <> NEW.product_id THEN
    UPDATE products
       SET stock_quantity = fn_product_total_stock(OLD.product_id)
     WHERE product_id = OLD.product_id;
  END IF;
END$$

CREATE TRIGGER trg_inventory_after_delete
AFTER DELETE ON inventory
FOR EACH ROW
BEGIN
  UPDATE products
     SET stock_quantity = fn_product_total_stock(OLD.product_id)
   WHERE product_id = OLD.product_id;
END$$

-- Trigger 2: the stored subtotal always equals quantity x unit price
CREATE TRIGGER trg_sale_items_before_insert
BEFORE INSERT ON sale_items
FOR EACH ROW
BEGIN
  SET NEW.subtotal = ROUND(NEW.quantity * NEW.unit_price, 2);
END$$

-- Procedure 1: receive a new stock batch and write an audit record
CREATE PROCEDURE sp_receive_stock(
  IN p_product_id    INT UNSIGNED,
  IN p_batch_number  VARCHAR(50),
  IN p_quantity      INT,
  IN p_expiry_date   DATE,
  IN p_reorder_level INT,
  IN p_user_id       INT UNSIGNED
)
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Quantity must be a positive whole number.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM products WHERE product_id = p_product_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Product does not exist.';
  END IF;

  START TRANSACTION;

  INSERT INTO inventory (product_id, stock_quantity, expiry_date, batch_number, reorder_level)
  VALUES (p_product_id, p_quantity, p_expiry_date, p_batch_number, COALESCE(p_reorder_level, 10));

  INSERT INTO audit_logs (user_id, action, table_name, record_id, description)
  VALUES (p_user_id, 'CREATE', 'inventory', LAST_INSERT_ID(),
          CONCAT('Received ', p_quantity, ' units in batch ', COALESCE(p_batch_number, 'n/a'), '.'));

  COMMIT;

  SELECT product_id, product_name, stock_quantity
    FROM products
   WHERE product_id = p_product_id;
END$$

-- Procedure 2: change the payment status of a sale and write an audit record
CREATE PROCEDURE sp_update_payment_status(
  IN p_sale_id INT UNSIGNED,
  IN p_status  VARCHAR(20),
  IN p_user_id INT UNSIGNED
)
BEGIN
  DECLARE v_receipt VARCHAR(50);
  DECLARE v_old     VARCHAR(20);

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  IF p_status NOT IN ('Completed', 'Pending', 'Refunded') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invalid payment status.';
  END IF;

  SELECT receipt_no, payment_status
    INTO v_receipt, v_old
    FROM sales
   WHERE sale_id = p_sale_id;

  IF v_receipt IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Sale not found.';
  END IF;

  START TRANSACTION;

  UPDATE sales SET payment_status = p_status WHERE sale_id = p_sale_id;

  INSERT INTO audit_logs (user_id, action, table_name, record_id, description)
  VALUES (p_user_id, 'UPDATE', 'sales', p_sale_id,
          CONCAT('Updated payment on ', v_receipt, ' from ', v_old, ' to ', p_status, '.'));

  COMMIT;

  SELECT sale_id, receipt_no, v_old AS old_status, payment_status AS new_status
    FROM sales
   WHERE sale_id = p_sale_id;
END$$

-- Procedure 3: sales summary per payment status for a date range
CREATE PROCEDURE sp_sales_report(IN p_from DATE, IN p_to DATE)
BEGIN
  SELECT payment_status,
         COUNT(*)          AS transactions,
         SUM(total_amount) AS total_amount
    FROM sales
   WHERE sale_date >= p_from
     AND sale_date <  DATE_ADD(p_to, INTERVAL 1 DAY)
   GROUP BY payment_status
   ORDER BY total_amount DESC;
END$$

DELIMITER ;
