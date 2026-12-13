-- ==============================================================================
-- Migrasi Database v2 Pokdakan Mina Sari
-- Fitur:
--   1. Role Pelanggan (users.role + users.address)
--   2. Relasi Pesanan ke Pelanggan & Pengiriman Kurir (orders.user_id, courier_id, dll.)
--   3. Tabel Couriers (Maksimal 2 Pengirim: Kurir 1 & Kurir 2)
--   4. Manajemen Stok Dinamis (products.stok, status_ketersediaan, product_stock_logs)
--   5. Status Pesanan Lengkap (waiting_delivery & in_delivery)
-- ==============================================================================

USE minasari_db;

-- 1. Update tabel `users` untuk mendukung role 'pelanggan' & alamat default
ALTER TABLE users
  MODIFY COLUMN role ENUM('admin', 'pelanggan') NOT NULL DEFAULT 'pelanggan';

SET @col_exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'address');
SET @query := IF(@col_exist = 0, 'ALTER TABLE users ADD COLUMN address TEXT NULL AFTER phone;', 'SELECT "Column users.address already exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 2. Update tabel `products` untuk stok angka & status_ketersediaan
SET @col_exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products' AND COLUMN_NAME = 'stok');
SET @query := IF(@col_exist = 0, 'ALTER TABLE products ADD COLUMN stok INT NOT NULL DEFAULT 0 AFTER price;', 'SELECT "Column products.stok already exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products' AND COLUMN_NAME = 'status_ketersediaan');
SET @query := IF(@col_exist = 0, "ALTER TABLE products ADD COLUMN status_ketersediaan ENUM('Tersedia', 'Kosong') NOT NULL DEFAULT 'Tersedia' AFTER stok;", 'SELECT "Column products.status_ketersediaan already exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Sinkronisasi data lama produk yang sudah ada
UPDATE products
SET
  status_ketersediaan = CASE WHEN stock_available = 1 THEN 'Tersedia' ELSE 'Kosong' END,
  stok = CASE WHEN stock_available = 1 AND stok = 0 THEN 50000 ELSE stok END;

-- 3. Tabel riwayat mutasi stok (dari pemasok, pesanan, edit, pembatalan)
CREATE TABLE IF NOT EXISTS product_stock_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  product_id INT NOT NULL,
  change_type ENUM('masuk_pemasok', 'penyesuaian', 'pesanan', 'edit_pesanan', 'pembatalan', 'status_manual') NOT NULL,
  quantity_change INT NOT NULL COMMENT 'Positif untuk penambahan, negatif untuk pengurangan',
  stock_before INT NOT NULL,
  stock_after INT NOT NULL,
  supplier_name VARCHAR(100) NULL,
  notes TEXT NULL,
  changed_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- 4. Tabel `couriers` (Maksimal 2 Pengirim)
CREATE TABLE IF NOT EXISTS couriers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL UNIQUE,
  phone VARCHAR(20) NULL,
  status ENUM('Tersedia', 'Sedang Mengirim') NOT NULL DEFAULT 'Tersedia',
  current_order_id INT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT IGNORE INTO couriers (id, name, phone, status) VALUES
  (1, 'Kurir 1', '081200000001', 'Tersedia'),
  (2, 'Kurir 2', '081200000002', 'Tersedia');

-- 5. Update tabel `orders` untuk user_id, courier_id, timestamps & status enum baru
SET @col_exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'user_id');
SET @query := IF(@col_exist = 0, 'ALTER TABLE orders ADD COLUMN user_id INT NULL AFTER order_code;', 'SELECT "Column orders.user_id already exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'courier_id');
SET @query := IF(@col_exist = 0, 'ALTER TABLE orders ADD COLUMN courier_id INT NULL AFTER admin_notes;', 'SELECT "Column orders.courier_id already exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'assigned_at');
SET @query := IF(@col_exist = 0, 'ALTER TABLE orders ADD COLUMN assigned_at TIMESTAMP NULL AFTER courier_id;', 'SELECT "Column orders.assigned_at already exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'delivered_at');
SET @query := IF(@col_exist = 0, 'ALTER TABLE orders ADD COLUMN delivered_at TIMESTAMP NULL AFTER assigned_at;', 'SELECT "Column orders.delivered_at already exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'cancelled_at');
SET @query := IF(@col_exist = 0, 'ALTER TABLE orders ADD COLUMN cancelled_at TIMESTAMP NULL AFTER delivered_at;', 'SELECT "Column orders.cancelled_at already exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'cancel_reason');
SET @query := IF(@col_exist = 0, 'ALTER TABLE orders ADD COLUMN cancel_reason TEXT NULL AFTER cancelled_at;', 'SELECT "Column orders.cancel_reason already exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Tambah enum waiting_delivery dan in_delivery pada order_status
ALTER TABLE orders MODIFY COLUMN order_status
  ENUM('pending','confirmed','rejected','processing','ready','waiting_delivery','in_delivery','completed','cancelled')
  NOT NULL DEFAULT 'pending';

-- Tambah FK & Index jika belum ada
SET @fk_user := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND CONSTRAINT_NAME = 'fk_orders_user');
SET @query := IF(@fk_user = 0, 'ALTER TABLE orders ADD CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;', 'SELECT "FK fk_orders_user exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @fk_courier := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND CONSTRAINT_NAME = 'fk_orders_courier');
SET @query := IF(@fk_courier = 0, 'ALTER TABLE orders ADD CONSTRAINT fk_orders_courier FOREIGN KEY (courier_id) REFERENCES couriers(id) ON DELETE SET NULL;', 'SELECT "FK fk_orders_courier exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @idx_user := (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND INDEX_NAME = 'idx_orders_user');
SET @query := IF(@idx_user = 0, 'CREATE INDEX idx_orders_user ON orders(user_id);', 'SELECT "idx_orders_user exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @idx_courier := (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND INDEX_NAME = 'idx_orders_courier');
SET @query := IF(@idx_courier = 0, 'CREATE INDEX idx_orders_courier ON orders(courier_id);', 'SELECT "idx_orders_courier exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 6. Perbarui Views Laporan
DROP VIEW IF EXISTS v_order_summary;
CREATE VIEW v_order_summary AS
SELECT 
  o.id,
  o.order_code,
  o.user_id,
  o.courier_id,
  o.customer_name,
  o.customer_phone,
  o.delivery_method,
  o.total_quantity,
  o.total_price,
  o.final_amount,
  o.order_status,
  o.payment_status,
  o.created_at,
  COUNT(oi.id) as item_count
FROM orders o
LEFT JOIN order_items oi ON o.id = oi.order_id
GROUP BY o.id;

DROP VIEW IF EXISTS v_sales_report;
CREATE VIEW v_sales_report AS
SELECT 
  DATE(o.created_at) as order_date,
  COUNT(o.id) as total_orders,
  SUM(CASE WHEN o.order_status NOT IN ('cancelled', 'rejected') THEN o.total_quantity ELSE 0 END) as total_fish,
  SUM(CASE WHEN o.order_status NOT IN ('cancelled', 'rejected') THEN o.total_price ELSE 0 END) as total_revenue,
  SUM(CASE WHEN o.payment_status IN ('paid', 'PAID') AND o.order_status NOT IN ('cancelled', 'rejected') THEN o.total_price ELSE 0 END) as paid_revenue,
  SUM(CASE WHEN o.order_status = 'completed' THEN 1 ELSE 0 END) as completed_orders
FROM orders o
GROUP BY DATE(o.created_at);
