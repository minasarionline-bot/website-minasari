-- Database Schema untuk Website Pokdakan Mina Sari
-- Version: 3.0 (Customer Auth, Order Consolidation, Courier Queue, Dynamic Stock)

CREATE DATABASE IF NOT EXISTS minasari_db;
USE minasari_db;

-- Tabel Users (Admin & Pelanggan)
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100),
  phone VARCHAR(20),
  address TEXT NULL,
  role ENUM('admin', 'pelanggan') NOT NULL DEFAULT 'pelanggan',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  last_login TIMESTAMP NULL
);

-- Tabel Products (Katalog Bibit dengan Stok Dinamis)
CREATE TABLE products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL COMMENT 'Jenis lele, misal: Lele Mutiara',
  size VARCHAR(20) NOT NULL COMMENT 'Ukuran, misal: 3,5 cm',
  price DECIMAL(10, 2) NOT NULL COMMENT 'Harga per ekor',
  stok INT NOT NULL DEFAULT 0 COMMENT 'Jumlah stok bibit tersedia (ekor)',
  status_ketersediaan ENUM('Tersedia', 'Kosong') NOT NULL DEFAULT 'Tersedia',
  description TEXT,
  image_url VARCHAR(255),
  stock_available BOOLEAN DEFAULT TRUE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabel Riwayat Mutasi Stok (Pemasok & Transaksi)
CREATE TABLE product_stock_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  product_id INT NOT NULL,
  change_type ENUM('masuk_pemasok', 'penyesuaian', 'pesanan', 'edit_pesanan', 'pembatalan', 'status_manual') NOT NULL,
  quantity_change INT NOT NULL,
  stock_before INT NOT NULL,
  stock_after INT NOT NULL,
  supplier_name VARCHAR(100) NULL,
  notes TEXT NULL,
  changed_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Tabel Couriers (Maksimal 2 Pengirim)
CREATE TABLE couriers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL UNIQUE,
  phone VARCHAR(20) NULL,
  status ENUM('Tersedia', 'Sedang Mengirim') NOT NULL DEFAULT 'Tersedia',
  current_order_id INT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabel Orders (Pesanan Utama)
CREATE TABLE orders (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_code VARCHAR(20) UNIQUE NOT NULL COMMENT 'Kode pesanan untuk tracking',
  user_id INT NULL COMMENT 'ID user pelanggan yang memesan',
  customer_name VARCHAR(100) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  customer_address TEXT NOT NULL,
  delivery_method ENUM('pickup', 'delivery') NOT NULL,
  delivery_address TEXT NULL COMMENT 'Alamat pengiriman jika delivery',
  requested_date DATE NULL COMMENT 'Tanggal permintaan pengambilan/pengiriman',
  notes TEXT NULL,
  total_quantity INT NOT NULL COMMENT 'Total jumlah bibit',
  total_price DECIMAL(12, 2) NOT NULL COMMENT 'Total harga keseluruhan bibit',
  unique_code INT DEFAULT 0 COMMENT '3 digit kode unik untuk transfer bank',
  final_amount DECIMAL(12, 2) NULL COMMENT 'Total akhir tagihan termasuk kode unik',
  payment_method VARCHAR(50) DEFAULT 'bank_transfer' COMMENT 'qris / bank_transfer',
  expires_at TIMESTAMP NULL COMMENT 'Batas waktu pembayaran (1x24 jam)',
  order_status ENUM(
    'pending',           -- Menunggu Konfirmasi
    'confirmed',         -- Pesanan Diterima
    'rejected',          -- Ditolak
    'processing',        -- Diproses / Sedang Disiapkan
    'ready',             -- Siap Kirim / Ambil
    'waiting_delivery',  -- Menunggu Antrean Pengiriman
    'in_delivery',       -- Sedang Dikirim
    'completed',         -- Selesai
    'cancelled'          -- Dibatalkan
  ) NOT NULL DEFAULT 'pending',
  payment_status VARCHAR(50) DEFAULT 'WAITING_PAYMENT' COMMENT 'WAITING_PAYMENT, WAITING_VERIFICATION, PAID, REJECTED',
  admin_notes TEXT NULL COMMENT 'Catatan internal admin',
  courier_id INT NULL,
  assigned_at TIMESTAMP NULL,
  delivered_at TIMESTAMP NULL,
  cancelled_at TIMESTAMP NULL,
  cancel_reason TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_orders_courier FOREIGN KEY (courier_id) REFERENCES couriers(id) ON DELETE SET NULL
);

-- Tabel Order Items (Detail Produk per Pesanan)
CREATE TABLE order_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  product_name VARCHAR(100) NOT NULL COMMENT 'Snapshot nama produk saat transaksi',
  product_type VARCHAR(50) NOT NULL COMMENT 'Snapshot jenis saat transaksi',
  product_size VARCHAR(20) NOT NULL COMMENT 'Snapshot ukuran saat transaksi',
  price_per_unit DECIMAL(10, 2) NOT NULL COMMENT 'Snapshot harga saat transaksi',
  quantity INT NOT NULL,
  subtotal DECIMAL(12, 2) NOT NULL COMMENT 'price_per_unit * quantity',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
);

-- Tabel Payment Confirmations (Konfirmasi Pembayaran Manual: QRIS & Transfer Bank)
CREATE TABLE payment_confirmations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  order_code VARCHAR(50) NOT NULL,
  payment_method ENUM('qris', 'bank_transfer') NOT NULL DEFAULT 'bank_transfer',
  sender_bank VARCHAR(100) NULL COMMENT 'Bank atau E-wallet pengirim',
  sender_name VARCHAR(100) NULL COMMENT 'Nama pemilik rekening / pengirim',
  transfer_amount DECIMAL(12, 2) NOT NULL COMMENT 'Nominal transfer yang dikirim',
  unique_code INT DEFAULT 0 COMMENT 'Kode unik 3-digit yang digunakan',
  payment_proof_url VARCHAR(255) NOT NULL COMMENT 'Path URL bukti transfer (JPG/PNG/PDF)',
  file_type VARCHAR(50) NULL COMMENT 'Tipe file bukti transfer',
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

-- Tabel Payments (Tabel Riwayat Pembayaran Tambahan untuk Kompatibilitas)
CREATE TABLE payments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  payment_proof_url VARCHAR(255) NOT NULL COMMENT 'Path file bukti pembayaran',
  upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  verified_by INT NULL COMMENT 'Admin yang memverifikasi',
  verified_at TIMESTAMP NULL,
  verification_status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  rejection_reason TEXT NULL,
  notes TEXT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Tabel Order Status History (Riwayat Perubahan Status)
CREATE TABLE order_status_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  status_type ENUM('order', 'payment', 'delivery') NOT NULL,
  old_status VARCHAR(50) NULL,
  new_status VARCHAR(50) NOT NULL,
  notes TEXT NULL,
  changed_by INT NULL COMMENT 'User/Admin yang mengubah, NULL jika sistem',
  changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Tabel Profile (Informasi Profil Kelompok)
CREATE TABLE profile (
  id INT PRIMARY KEY AUTO_INCREMENT,
  section VARCHAR(50) NOT NULL COMMENT 'about, vision, mission, history, structure',
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  image_url VARCHAR(255) NULL,
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabel Gallery (Foto Kegiatan, Dokumentasi, Produk)
CREATE TABLE gallery (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  image_url VARCHAR(255) NOT NULL,
  category ENUM('kegiatan', 'dokumentasi', 'produk') DEFAULT 'kegiatan',
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabel Site Settings (Pengaturan Background & Tampilan Website)
CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(50) PRIMARY KEY,
  setting_value TEXT,
  setting_group VARCHAR(50) DEFAULT 'general',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Index untuk performa
CREATE INDEX idx_orders_code ON orders(order_code);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_courier ON orders(courier_id);
CREATE INDEX idx_orders_status ON orders(order_status);
CREATE INDEX idx_orders_payment ON orders(payment_status);
CREATE INDEX idx_orders_date ON orders(created_at);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_payments_order ON payments(order_id);
CREATE INDEX idx_history_order ON order_status_history(order_id);
CREATE INDEX idx_products_active ON products(is_active);

-- Views untuk laporan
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
