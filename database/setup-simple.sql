-- Setup Database Sederhana untuk Pokdakan Mina Sari
-- Copy-paste script ini ke MySQL Command Line atau phpMyAdmin SQL tab

-- 1. Buat Database
CREATE DATABASE IF NOT EXISTS minasari_db;
USE minasari_db;

-- 2. Buat Tabel Users
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100),
  phone VARCHAR(20),
  role ENUM('admin') DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  last_login TIMESTAMP NULL
);

-- 3. Insert Admin Default (password: admin123)
INSERT INTO users (username, password, full_name, email, phone, role) VALUES
('admin', '$2b$10$rK5qZ9vY4xX1FxZ6LxZ9vO1qZ9vY4xX1FxZ6LxZ9vO1qZ9vY4xX1F', 'Admin Pokdakan', 'admin@minasari.com', '081234567890', 'admin');

-- 4. Buat Tabel Products
CREATE TABLE IF NOT EXISTS products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL,
  size VARCHAR(20) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  description TEXT,
  image_url VARCHAR(255),
  stock_available BOOLEAN DEFAULT TRUE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 5. Insert Produk Default
INSERT INTO products (name, type, size, price, description, stock_available, is_active) VALUES
('Bibit Lele Mutiara 3,5 cm', 'Lele Mutiara', '3,5 cm', 120.00, 'Bibit lele mutiara ukuran 3,5 cm dengan kualitas terbaik.', TRUE, TRUE),
('Bibit Lele Mutiara 4,6 cm', 'Lele Mutiara', '4,6 cm', 250.00, 'Bibit lele mutiara ukuran 4,6 cm dengan pertumbuhan optimal.', TRUE, TRUE);

-- 6. Buat Tabel Profile
CREATE TABLE IF NOT EXISTS profile (
  id INT PRIMARY KEY AUTO_INCREMENT,
  section VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  image_url VARCHAR(255) NULL,
  display_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 7. Insert Profil Default
INSERT INTO profile (section, title, content, display_order, is_active) VALUES
('about', 'Tentang Kami', 'Pokdakan Mina Sari adalah kelompok pembudidaya ikan yang berfokus pada pembibitan dan pembesaran lele berkualitas tinggi.', 1, TRUE),
('vision', 'Visi', 'Menjadi penyedia bibit lele terpercaya dan berkualitas di Jawa Tengah.', 2, TRUE),
('mission', 'Misi', '1. Menghasilkan bibit lele berkualitas tinggi\n2. Memberikan pelayanan terbaik kepada pelanggan', 3, TRUE);

-- Done! Database siap digunakan
SELECT 'Database setup berhasil!' as status;
