-- ==============================================================================
-- Migrasi Database Sistem Pembayaran Manual Pokdakan Mina Sari
-- Fitur: QRIS Statis, Transfer Bank Manual dengan 3-Digit Kode Unik,
--        Batas Waktu Pembayaran 24 Jam, & Tabel payment_confirmations
-- ==============================================================================

USE minasari_db;

-- 1. Penyesuaian Kolom pada Tabel `orders`
-- Menambahkan unique_code, final_amount, payment_method, expires_at jika belum ada

-- Tambah unique_code (3 digit kode unik)
SET @col_exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'unique_code');
SET @query := IF(@col_exist = 0, 'ALTER TABLE orders ADD COLUMN unique_code INT DEFAULT 0 AFTER total_price;', 'SELECT "Column unique_code already exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Tambah final_amount (total_price + unique_code)
SET @col_exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'final_amount');
SET @query := IF(@col_exist = 0, 'ALTER TABLE orders ADD COLUMN final_amount DECIMAL(12, 2) NULL AFTER unique_code;', 'SELECT "Column final_amount already exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Tambah payment_method
SET @col_exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'payment_method');
SET @query := IF(@col_exist = 0, 'ALTER TABLE orders ADD COLUMN payment_method VARCHAR(50) DEFAULT "bank_transfer" AFTER final_amount;', 'SELECT "Column payment_method already exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Tambah expires_at (batas waktu transfer 1x24 jam)
SET @col_exist := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'expires_at');
SET @query := IF(@col_exist = 0, 'ALTER TABLE orders ADD COLUMN expires_at TIMESTAMP NULL AFTER payment_method;', 'SELECT "Column expires_at already exists";');
PREPARE stmt FROM @query; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Ubah payment_status pada `orders` menjadi VARCHAR(50) agar mendukung status baru:
-- WAITING_PAYMENT, WAITING_VERIFICATION, PAID, REJECTED
ALTER TABLE orders MODIFY COLUMN payment_status VARCHAR(50) DEFAULT 'WAITING_PAYMENT';

-- Normalisasi data status lama ke status baru
UPDATE orders SET payment_status = 'WAITING_PAYMENT' WHERE payment_status = 'unpaid' OR payment_status IS NULL;
UPDATE orders SET payment_status = 'WAITING_VERIFICATION' WHERE payment_status = 'pending_verify';
UPDATE orders SET payment_status = 'PAID' WHERE payment_status = 'paid';
UPDATE orders SET payment_status = 'REJECTED' WHERE payment_status = 'rejected';

-- Isi unique_code untuk pesanan lama yang masih 0
UPDATE orders 
SET unique_code = (id * 137 % 900) + 100 
WHERE unique_code = 0 OR unique_code IS NULL;

-- Isi expires_at untuk pesanan lama yang masih NULL (24 jam dari created_at)
UPDATE orders 
SET expires_at = DATE_ADD(created_at, INTERVAL 24 HOUR) 
WHERE expires_at IS NULL;

-- Isi final_amount untuk pesanan lama
UPDATE orders 
SET final_amount = total_price + unique_code 
WHERE final_amount IS NULL OR final_amount = 0;


-- 2. Pembuatan Tabel `payment_confirmations`
CREATE TABLE IF NOT EXISTS payment_confirmations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  order_code VARCHAR(50) NOT NULL,
  payment_method ENUM('qris', 'bank_transfer') NOT NULL DEFAULT 'bank_transfer',
  sender_bank VARCHAR(100) NULL COMMENT 'Bank/E-wallet asal pengirim',
  sender_name VARCHAR(100) NULL COMMENT 'Nama pemilik rekening / pengirim',
  transfer_amount DECIMAL(12, 2) NOT NULL COMMENT 'Nominal transfer yang dikirim',
  unique_code INT DEFAULT 0 COMMENT 'Kode unik 3-digit yang digunakan',
  payment_proof_url VARCHAR(255) NOT NULL COMMENT 'Path URL bukti transfer',
  file_type VARCHAR(50) NULL COMMENT 'Tipe file bukti transfer (image/jpeg, application/pdf, dll)',
  notes TEXT NULL COMMENT 'Catatan tambahan dari pelanggan',
  status ENUM('WAITING_VERIFICATION', 'PAID', 'REJECTED') DEFAULT 'WAITING_VERIFICATION',
  rejection_reason TEXT NULL COMMENT 'Alasan penolakan jika ditolak admin',
  verified_by INT NULL COMMENT 'ID user admin yang memverifikasi',
  verified_at TIMESTAMP NULL COMMENT 'Waktu verifikasi',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Indeks untuk pencarian dan filter cepat
CREATE INDEX idx_payment_conf_order ON payment_confirmations(order_id);
CREATE INDEX idx_payment_conf_code ON payment_confirmations(order_code);
CREATE INDEX idx_payment_conf_status ON payment_confirmations(status);
CREATE INDEX idx_payment_conf_created ON payment_confirmations(created_at);

-- 3. Sinkronisasi Data Lama dari tabel `payments` ke `payment_confirmations` (jika ada)
INSERT INTO payment_confirmations (
  order_id, 
  order_code, 
  payment_method, 
  transfer_amount, 
  payment_proof_url, 
  status, 
  rejection_reason, 
  verified_by, 
  verified_at, 
  created_at
)
SELECT 
  p.order_id, 
  o.order_code, 
  'bank_transfer', 
  COALESCE(o.final_amount, o.total_price), 
  p.payment_proof_url,
  CASE 
    WHEN p.verification_status = 'approved' THEN 'PAID'
    WHEN p.verification_status = 'rejected' THEN 'REJECTED'
    ELSE 'WAITING_VERIFICATION'
  END,
  p.rejection_reason, 
  p.verified_by, 
  p.verified_at, 
  p.upload_date
FROM payments p
JOIN orders o ON p.order_id = o.id
WHERE NOT EXISTS (
  SELECT 1 FROM payment_confirmations pc WHERE pc.order_id = p.order_id
);

-- 4. Update View `v_sales_report` agar mendukung status 'PAID' dan 'paid'
DROP VIEW IF EXISTS v_sales_report;
CREATE VIEW v_sales_report AS
SELECT 
  DATE(o.created_at) as order_date,
  COUNT(o.id) as total_orders,
  SUM(o.total_quantity) as total_fish,
  SUM(o.total_price) as total_revenue,
  SUM(CASE WHEN o.payment_status IN ('paid', 'PAID') THEN o.total_price ELSE 0 END) as paid_revenue,
  SUM(CASE WHEN o.order_status = 'completed' THEN 1 ELSE 0 END) as completed_orders
FROM orders o
GROUP BY DATE(o.created_at);
