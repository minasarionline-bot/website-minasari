-- Tambahan tabel untuk Galeri Foto
USE minasari_db;

-- Tabel Gallery (Foto Kegiatan & Dokumentasi)
CREATE TABLE IF NOT EXISTS gallery (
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

-- Index untuk performa
CREATE INDEX idx_gallery_category ON gallery(category);
CREATE INDEX idx_gallery_active ON gallery(is_active);

-- Tambah kolom image_url di tabel profile jika belum ada (sudah ada, skip jika error)
-- ALTER TABLE profile ADD COLUMN image_url VARCHAR(255) NULL;
