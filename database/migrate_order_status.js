/**
 * migrate_order_status.js
 * Menyederhanakan enum order_status menjadi 4 status utama alur fulfillment:
 *   confirmed   → Pesanan Diterima
 *   processing  → Sedang Disiapkan
 *   ready       → Siap Kirim / Ambil
 *   completed   → Selesai
 * Plus: pending (awal), rejected, cancelled
 */

const path = require('path');
require(path.join(__dirname, '../backend/node_modules/dotenv')).config({
  path: path.join(__dirname, '../backend/.env')
});
const mysql = require(path.join(__dirname, '../backend/node_modules/mysql2/promise'));

async function migrate() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'minasari_db'
  });

  console.log('Terhubung ke database:', process.env.DB_NAME || 'minasari_db');

  try {
    // 1. Migrate existing old statuses → new ones
    console.log('\n1. Migrasi status lama...');
    await conn.execute(
      "UPDATE orders SET order_status='ready' WHERE order_status IN ('ready_pickup','ready_delivery')"
    );
    await conn.execute(
      "UPDATE orders SET order_status='completed' WHERE order_status IN ('in_delivery','received')"
    );
    console.log('   ✓ Status lama dimigrasikan');

    // 2. Alter enum
    console.log('\n2. Update enum order_status...');
    await conn.execute(
      `ALTER TABLE orders MODIFY COLUMN order_status 
       ENUM('pending','confirmed','rejected','processing','ready','completed','cancelled')
       NOT NULL DEFAULT 'pending'`
    );
    console.log('   ✓ Enum diupdate');

    // 3. Verify distribution
    const [rows] = await conn.execute(
      'SELECT order_status, COUNT(*) as cnt FROM orders GROUP BY order_status ORDER BY cnt DESC'
    );
    console.log('\n3. Distribusi status saat ini:');
    rows.forEach(r => console.log('  ', r.order_status, '→', r.cnt, 'pesanan'));

    console.log('\n✅ Migrasi selesai!');
  } catch (err) {
    console.error('❌ Error:', err.message);
    throw err;
  } finally {
    await conn.end();
  }
}

migrate().catch(err => { console.error(err); process.exit(1); });
