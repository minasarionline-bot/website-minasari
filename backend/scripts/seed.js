require('dotenv').config();
const bcrypt = require('bcrypt');
const { promisePool } = require('../config/database');

async function seed() {
  try {
    console.log('🌱 Starting database seeding...');

    // Hash password
    const hashedPassword = await bcrypt.hash(
      process.env.ADMIN_PASSWORD || 'admin123',
      10
    );

    // Insert admin user
    await promisePool.query(
      `INSERT INTO users (username, password, full_name, email, phone, role) 
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE password = VALUES(password)`,
      [
        process.env.ADMIN_USERNAME || 'admin',
        hashedPassword,
        'Admin Pokdakan',
        process.env.ADMIN_EMAIL || 'admin@minasari.com',
        '081234567890',
        'admin'
      ]
    );
    console.log('✅ Admin user created/updated');

    // Insert products
    await promisePool.query(
      `INSERT INTO products (name, type, size, price, stok, status_ketersediaan, description, stock_available, is_active) 
       VALUES 
       ('Bibit Lele Mutiara 3,5 cm', 'Lele Mutiara', '3,5 cm', 120.00, 50000, 'Tersedia', 'Bibit lele mutiara ukuran 3,5 cm dengan kualitas terbaik. Cocok untuk pembesaran.', TRUE, TRUE),
       ('Bibit Lele Mutiara 4,6 cm', 'Lele Mutiara', '4,6 cm', 250.00, 50000, 'Tersedia', 'Bibit lele mutiara ukuran 4,6 cm dengan pertumbuhan optimal. Siap untuk pembesaran cepat.', TRUE, TRUE)
       ON DUPLICATE KEY UPDATE price = VALUES(price)`
    );
    console.log('✅ Products seeded');

    // Insert default 2 couriers
    await promisePool.query(
      `INSERT IGNORE INTO couriers (id, name, phone, status) VALUES
       (1, 'Kurir 1', '081200000001', 'Tersedia'),
       (2, 'Kurir 2', '081200000002', 'Tersedia')`
    );
    console.log('✅ Couriers (Kurir 1 & Kurir 2) seeded');

    // Insert profile sections
    await promisePool.query(
      `INSERT INTO profile (section, title, content, display_order, is_active) 
       VALUES 
       ('about', 'Tentang Kami', 'Pokdakan Mina Sari adalah kelompok pembudidaya ikan yang berfokus pada pembibitan dan pembesaran lele berkualitas tinggi. Kami berkomitmen untuk menyediakan bibit lele terbaik untuk mendukung usaha peternakan ikan di wilayah Jawa Tengah.', 1, TRUE),
       ('vision', 'Visi', 'Menjadi penyedia bibit lele terpercaya dan berkualitas di Jawa Tengah.', 2, TRUE),
       ('mission', 'Misi', '1. Menghasilkan bibit lele berkualitas tinggi\n2. Memberikan pelayanan terbaik kepada pelanggan\n3. Mendukung pengembangan budidaya lele di masyarakat\n4. Menerapkan praktik budidaya yang berkelanjutan', 3, TRUE),
       ('history', 'Sejarah', 'Pokdakan Mina Sari didirikan dengan tujuan untuk meningkatkan kualitas pembibitan lele di daerah kami. Dengan pengalaman bertahun-tahun, kami terus berkembang dan melayani berbagai kalangan pembudidaya.', 4, TRUE)
       ON DUPLICATE KEY UPDATE content = VALUES(content)`
    );
    console.log('✅ Profile sections seeded');

    console.log('✨ Database seeding completed successfully!');
    console.log('\n📝 Default Admin Credentials:');
    console.log(`   Username: ${process.env.ADMIN_USERNAME || 'admin'}`);
    console.log(`   Password: ${process.env.ADMIN_PASSWORD || 'admin123'}`);
    console.log('\n⚠️  Please change the default password after first login!\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

seed();
