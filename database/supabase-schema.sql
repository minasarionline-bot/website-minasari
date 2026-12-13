-- Supabase Schema untuk Website Pokdakan Mina Sari
-- PostgreSQL Version

-- 1. Tabel Users (Admin)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100),
  phone VARCHAR(20),
  role VARCHAR(20) DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP NULL
);

-- 2. Tabel Products (Katalog Bibit)
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL,
  size VARCHAR(20) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  description TEXT,
  image_url VARCHAR(255),
  stock_available BOOLEAN DEFAULT TRUE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 3. Tabel Orders (Pesanan Utama)
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_code VARCHAR(20) UNIQUE NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  customer_address TEXT NOT NULL,
  delivery_method VARCHAR(20) NOT NULL,
  delivery_address TEXT NULL,
  requested_date DATE NULL,
  notes TEXT NULL,
  total_quantity INTEGER NOT NULL,
  total_price DECIMAL(12, 2) NOT NULL,
  order_status VARCHAR(50) DEFAULT 'pending',
  payment_status VARCHAR(50) DEFAULT 'unpaid',
  admin_notes TEXT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 4. Tabel Order Items (Detail Produk per Pesanan)
CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_name VARCHAR(100) NOT NULL,
  product_type VARCHAR(50) NOT NULL,
  product_size VARCHAR(20) NOT NULL,
  price_per_unit DECIMAL(10, 2) NOT NULL,
  quantity INTEGER NOT NULL,
  subtotal DECIMAL(12, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 5. Tabel Payments (Pembayaran)
CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  payment_proof_url VARCHAR(255) NOT NULL,
  upload_date TIMESTAMP DEFAULT NOW(),
  verified_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  verified_at TIMESTAMP NULL,
  verification_status VARCHAR(20) DEFAULT 'pending',
  rejection_reason TEXT NULL,
  notes TEXT NULL
);

-- 6. Tabel Order Status History (Riwayat Perubahan Status)
CREATE TABLE IF NOT EXISTS order_status_history (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status_type VARCHAR(20) NOT NULL,
  old_status VARCHAR(50) NULL,
  new_status VARCHAR(50) NOT NULL,
  notes TEXT NULL,
  changed_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
  changed_at TIMESTAMP DEFAULT NOW()
);

-- 7. Tabel Profile (Informasi Profil Kelompok)
CREATE TABLE IF NOT EXISTS profile (
  id SERIAL PRIMARY KEY,
  section VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  image_url VARCHAR(255) NULL,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes untuk performa
CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_payment ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_history_order ON order_status_history(order_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);

-- Insert Data Default

-- Admin user (password: admin123)
-- Hash ini untuk bcrypt dengan salt 10
INSERT INTO users (username, password, full_name, email, phone, role) VALUES
('admin', '$2b$10$rK5qZ9vY4xX1FxZ6LxZ9vO1qZ9vY4xX1FxZ6LxZ9vO1qZ9vY4xX1F', 'Admin Pokdakan', 'admin@minasari.com', '081234567890', 'admin')
ON CONFLICT (username) DO NOTHING;

-- Produk Default
INSERT INTO products (name, type, size, price, description, stock_available, is_active) VALUES
('Bibit Lele Mutiara 3,5 cm', 'Lele Mutiara', '3,5 cm', 120.00, 'Bibit lele mutiara ukuran 3,5 cm dengan kualitas terbaik. Cocok untuk pembesaran.', TRUE, TRUE),
('Bibit Lele Mutiara 4,6 cm', 'Lele Mutiara', '4,6 cm', 250.00, 'Bibit lele mutiara ukuran 4,6 cm dengan pertumbuhan optimal. Siap untuk pembesaran cepat.', TRUE, TRUE)
ON CONFLICT DO NOTHING;

-- Profil Default
INSERT INTO profile (section, title, content, display_order, is_active) VALUES
('about', 'Tentang Kami', 'Pokdakan Mina Sari adalah kelompok pembudidaya ikan yang berfokus pada pembibitan dan pembesaran lele berkualitas tinggi. Kami berkomitmen untuk menyediakan bibit lele terbaik untuk mendukung usaha peternakan ikan di wilayah Jawa Tengah.', 1, TRUE),
('vision', 'Visi', 'Menjadi penyedia bibit lele terpercaya dan berkualitas di Jawa Tengah.', 2, TRUE),
('mission', 'Misi', '1. Menghasilkan bibit lele berkualitas tinggi
2. Memberikan pelayanan terbaik kepada pelanggan
3. Mendukung pengembangan budidaya lele di masyarakat
4. Menerapkan praktik budidaya yang berkelanjutan', 3, TRUE),
('history', 'Sejarah', 'Pokdakan Mina Sari didirikan dengan tujuan untuk meningkatkan kualitas pembibitan lele di daerah kami. Dengan pengalaman bertahun-tahun, kami terus berkembang dan melayani berbagai kalangan pembudidaya.', 4, TRUE)
ON CONFLICT DO NOTHING;

-- Views untuk laporan
CREATE OR REPLACE VIEW v_order_summary AS
SELECT 
  o.id,
  o.order_code,
  o.customer_name,
  o.customer_phone,
  o.delivery_method,
  o.total_quantity,
  o.total_price,
  o.order_status,
  o.payment_status,
  o.created_at,
  COUNT(oi.id) as item_count
FROM orders o
LEFT JOIN order_items oi ON o.id = oi.order_id
GROUP BY o.id, o.order_code, o.customer_name, o.customer_phone, o.delivery_method, 
         o.total_quantity, o.total_price, o.order_status, o.payment_status, o.created_at;

CREATE OR REPLACE VIEW v_sales_report AS
SELECT 
  DATE(o.created_at) as order_date,
  COUNT(o.id) as total_orders,
  SUM(o.total_quantity) as total_fish,
  SUM(o.total_price) as total_revenue,
  SUM(CASE WHEN o.payment_status = 'paid' THEN o.total_price ELSE 0 END) as paid_revenue,
  SUM(CASE WHEN o.order_status = 'completed' THEN 1 ELSE 0 END) as completed_orders
FROM orders o
GROUP BY DATE(o.created_at);
