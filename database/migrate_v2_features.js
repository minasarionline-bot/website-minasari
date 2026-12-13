/**
 * migrate_v2_features.js
 * Menjalankan migrasi skema database v2 secara idempoten:
 *  1. Role 'pelanggan' & kolom address pada users
 *  2. Kolom stok (INT) & status_ketersediaan ('Tersedia'|'Kosong') pada products + product_stock_logs
 *  3. Tabel couriers (maks. 2 pengirim: Kurir 1 & Kurir 2)
 *  4. Kolom user_id, courier_id, assigned_at, delivered_at, cancelled_at, cancel_reason & enum status pada orders
 *  5. Views laporan terbaru
 */

const path = require('path');
require(path.join(__dirname, '../backend/node_modules/dotenv')).config({
  path: path.join(__dirname, '../backend/.env')
});
const mysql = require(path.join(__dirname, '../backend/node_modules/mysql2/promise'));

async function columnExists(conn, tableName, columnName) {
  const [rows] = await conn.query(
    `SELECT COUNT(*) AS cnt FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );
  return rows[0].cnt > 0;
}

async function constraintExists(conn, tableName, constraintName) {
  const [rows] = await conn.query(
    `SELECT COUNT(*) AS cnt FROM information_schema.TABLE_CONSTRAINTS
     WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = ? AND CONSTRAINT_NAME = ?`,
    [tableName, constraintName]
  );
  return rows[0].cnt > 0;
}

async function indexExists(conn, tableName, indexName) {
  const [rows] = await conn.query(
    `SELECT COUNT(*) AS cnt FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [tableName, indexName]
  );
  return rows[0].cnt > 0;
}

async function migrate() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'minasari_db'
  });

  console.log('Terhubung ke database:', process.env.DB_NAME || 'minasari_db');

  try {
    // 1. Users: role pelanggan + address
    console.log('\n1. Migrasi tabel users...');
    await conn.query(
      "ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'pelanggan') NOT NULL DEFAULT 'pelanggan'"
    );
    if (!(await columnExists(conn, 'users', 'address'))) {
      await conn.query('ALTER TABLE users ADD COLUMN address TEXT NULL AFTER phone');
    }
    console.log('   ✓ Tabel users diperbarui');

    // 2. Products: stok + status_ketersediaan + product_stock_logs
    console.log('\n2. Migrasi tabel products & product_stock_logs...');
    const hadStok = await columnExists(conn, 'products', 'stok');
    if (!hadStok) {
      await conn.query('ALTER TABLE products ADD COLUMN stok INT NOT NULL DEFAULT 0 AFTER price');
    }
    if (!(await columnExists(conn, 'products', 'status_ketersediaan'))) {
      await conn.query(
        "ALTER TABLE products ADD COLUMN status_ketersediaan ENUM('Tersedia', 'Kosong') NOT NULL DEFAULT 'Tersedia' AFTER stok"
      );
    }
    if (!hadStok) {
      await conn.query(
        `UPDATE products
         SET
           status_ketersediaan = CASE WHEN stock_available = 1 THEN 'Tersedia' ELSE 'Kosong' END,
           stok = CASE WHEN stock_available = 1 THEN 50000 ELSE 0 END`
      );
    }

    await conn.query(`
      CREATE TABLE IF NOT EXISTS product_stock_logs (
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
      )
    `);
    console.log('   ✓ Tabel products & product_stock_logs siap');

    // 3. Couriers (max 2)
    console.log('\n3. Migrasi tabel couriers...');
    await conn.query(`
      CREATE TABLE IF NOT EXISTS couriers (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL UNIQUE,
        phone VARCHAR(20) NULL,
        status ENUM('Tersedia', 'Sedang Mengirim') NOT NULL DEFAULT 'Tersedia',
        current_order_id INT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    await conn.query(`
      INSERT IGNORE INTO couriers (id, name, phone, status) VALUES
        (1, 'Kurir 1', '081200000001', 'Tersedia'),
        (2, 'Kurir 2', '081200000002', 'Tersedia')
    `);
    console.log('   ✓ Tabel couriers (2 pengirim) siap');

    // 4. Orders: user_id, courier_id, timestamps, order_status enum
    console.log('\n4. Migrasi tabel orders...');
    if (!(await columnExists(conn, 'orders', 'user_id'))) {
      await conn.query('ALTER TABLE orders ADD COLUMN user_id INT NULL AFTER order_code');
    }
    if (!(await columnExists(conn, 'orders', 'courier_id'))) {
      await conn.query('ALTER TABLE orders ADD COLUMN courier_id INT NULL AFTER admin_notes');
    }
    if (!(await columnExists(conn, 'orders', 'assigned_at'))) {
      await conn.query('ALTER TABLE orders ADD COLUMN assigned_at TIMESTAMP NULL AFTER courier_id');
    }
    if (!(await columnExists(conn, 'orders', 'delivered_at'))) {
      await conn.query('ALTER TABLE orders ADD COLUMN delivered_at TIMESTAMP NULL AFTER assigned_at');
    }
    if (!(await columnExists(conn, 'orders', 'cancelled_at'))) {
      await conn.query('ALTER TABLE orders ADD COLUMN cancelled_at TIMESTAMP NULL AFTER delivered_at');
    }
    if (!(await columnExists(conn, 'orders', 'cancel_reason'))) {
      await conn.query('ALTER TABLE orders ADD COLUMN cancel_reason TEXT NULL AFTER cancelled_at');
    }

    await conn.query(
      `ALTER TABLE orders MODIFY COLUMN order_status
       ENUM('pending','confirmed','rejected','processing','ready','waiting_delivery','in_delivery','completed','cancelled')
       NOT NULL DEFAULT 'pending'`
    );

    if (!(await constraintExists(conn, 'orders', 'fk_orders_user'))) {
      await conn.query(
        'ALTER TABLE orders ADD CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL'
      );
    }
    if (!(await constraintExists(conn, 'orders', 'fk_orders_courier'))) {
      await conn.query(
        'ALTER TABLE orders ADD CONSTRAINT fk_orders_courier FOREIGN KEY (courier_id) REFERENCES couriers(id) ON DELETE SET NULL'
      );
    }
    if (!(await indexExists(conn, 'orders', 'idx_orders_user'))) {
      await conn.query('CREATE INDEX idx_orders_user ON orders(user_id)');
    }
    if (!(await indexExists(conn, 'orders', 'idx_orders_courier'))) {
      await conn.query('CREATE INDEX idx_orders_courier ON orders(courier_id)');
    }
    console.log('   ✓ Tabel orders diperbarui');

    // 5. Views
    console.log('\n5. Memperbarui views...');
    await conn.query('DROP VIEW IF EXISTS v_order_summary');
    await conn.query(`
      CREATE VIEW v_order_summary AS
      SELECT 
        o.id, o.order_code, o.user_id, o.courier_id, o.customer_name, o.customer_phone,
        o.delivery_method, o.total_quantity, o.total_price, o.final_amount,
        o.order_status, o.payment_status, o.created_at,
        COUNT(oi.id) as item_count
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      GROUP BY o.id
    `);

    await conn.query('DROP VIEW IF EXISTS v_sales_report');
    await conn.query(`
      CREATE VIEW v_sales_report AS
      SELECT 
        DATE(o.created_at) as order_date,
        COUNT(o.id) as total_orders,
        SUM(CASE WHEN o.order_status NOT IN ('cancelled', 'rejected') THEN o.total_quantity ELSE 0 END) as total_fish,
        SUM(CASE WHEN o.order_status NOT IN ('cancelled', 'rejected') THEN o.total_price ELSE 0 END) as total_revenue,
        SUM(CASE WHEN o.payment_status IN ('paid', 'PAID') AND o.order_status NOT IN ('cancelled', 'rejected') THEN o.total_price ELSE 0 END) as paid_revenue,
        SUM(CASE WHEN o.order_status = 'completed' THEN 1 ELSE 0 END) as completed_orders
      FROM orders o
      GROUP BY DATE(o.created_at)
    `);
    console.log('   ✓ Views diperbarui');

    console.log('\n✅ Migrasi v2 selesai dengan sukses!');
  } catch (err) {
    console.error('❌ Migrasi gagal:', err.message);
    throw err;
  } finally {
    await conn.end();
  }
}

if (require.main === module) {
  migrate().catch(() => process.exit(1));
}

module.exports = migrate;
