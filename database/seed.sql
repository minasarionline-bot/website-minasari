-- Data Awal untuk Testing
USE minasari_db;

-- Admin Default (password: admin123)
-- Password hash menggunakan bcrypt dengan salt rounds 10
INSERT INTO users (username, password, full_name, email, phone, role) VALUES
('admin', '$2b$10$rK5qZ9vY4xX1FxZ6LxZ9vO1qZ9vY4xX1FxZ6LxZ9vO1qZ9vY4xX1F', 'Admin Pokdakan', 'admin@minasari.com', '081234567890', 'admin');

-- Produk Bibit Lele
INSERT INTO products (name, type, size, price, description, stock_available, is_active) VALUES
('Bibit Lele Mutiara 3,5 cm', 'Lele Mutiara', '3,5 cm', 120.00, 'Bibit lele mutiara ukuran 3,5 cm dengan kualitas terbaik. Cocok untuk pembesaran.', TRUE, TRUE),
('Bibit Lele Mutiara 4,6 cm', 'Lele Mutiara', '4,6 cm', 250.00, 'Bibit lele mutiara ukuran 4,6 cm dengan pertumbuhan optimal. Siap untuk pembesaran cepat.', TRUE, TRUE);

-- Profil Kelompok
INSERT INTO profile (section, title, content, display_order, is_active) VALUES
('about', 'Tentang Kami', 'Pokdakan Mina Sari adalah kelompok pembudidaya ikan yang berfokus pada pembibitan dan pembesaran lele berkualitas tinggi. Kami berkomitmen untuk menyediakan bibit lele terbaik untuk mendukung usaha peternakan ikan di wilayah Jawa Tengah.', 1, TRUE),
('vision', 'Visi', 'Menjadi penyedia bibit lele terpercaya dan berkualitas di Jawa Tengah.', 2, TRUE),
('mission', 'Misi', '1. Menghasilkan bibit lele berkualitas tinggi\n2. Memberikan pelayanan terbaik kepada pelanggan\n3. Mendukung pengembangan budidaya lele di masyarakat\n4. Menerapkan praktik budidaya yang berkelanjutan', 3, TRUE),
('history', 'Sejarah', 'Pokdakan Mina Sari didirikan dengan tujuan untuk meningkatkan kualitas pembibitan lele di daerah kami. Dengan pengalaman bertahun-tahun, kami terus berkembang dan melayani berbagai kalangan pembudidaya.', 4, TRUE);

-- Sample Orders untuk Testing (Optional)
-- Uncomment jika ingin data sample pesanan

/*
INSERT INTO orders (order_code, customer_name, customer_phone, customer_address, delivery_method, delivery_address, requested_date, notes, total_quantity, total_price, order_status, payment_status) VALUES
('ORD-20240101-001', 'Budi Santoso', '081234567890', 'Jl. Merpati No. 10, Semarang', 'delivery', 'Jl. Merpati No. 10, Semarang, Jawa Tengah', '2024-01-15', 'Harap dikirim pagi hari', 5000, 600000.00, 'pending', 'unpaid'),
('ORD-20240101-002', 'Siti Aminah', '081298765432', 'Jl. Kenari No. 25, Solo', 'pickup', NULL, '2024-01-16', NULL, 3000, 360000.00, 'confirmed', 'pending_verify');

INSERT INTO order_items (order_id, product_id, product_name, product_type, product_size, price_per_unit, quantity, subtotal) VALUES
(1, 1, 'Bibit Lele Mutiara 3,5 cm', 'Lele Mutiara', '3,5 cm', 120.00, 5000, 600000.00),
(2, 1, 'Bibit Lele Mutiara 3,5 cm', 'Lele Mutiara', '3,5 cm', 120.00, 2000, 240000.00),
(2, 2, 'Bibit Lele Mutiara 4,6 cm', 'Lele Mutiara', '4,6 cm', 250.00, 1000, 250000.00);
*/
