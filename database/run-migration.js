const { promisePool } = require('../backend/config/database');

async function run() {
  try {
    console.log('Running migration...');
    const [cols] = await promisePool.query('DESCRIBE orders');
    const colNames = cols.map(c => c.Field);

    if (!colNames.includes('unique_code')) {
      await promisePool.query('ALTER TABLE orders ADD COLUMN unique_code INT DEFAULT 0 AFTER total_price');
      console.log('Added unique_code');
    }
    if (!colNames.includes('final_amount')) {
      await promisePool.query('ALTER TABLE orders ADD COLUMN final_amount DECIMAL(12, 2) NULL AFTER unique_code');
      console.log('Added final_amount');
    }
    if (!colNames.includes('payment_method')) {
      await promisePool.query("ALTER TABLE orders ADD COLUMN payment_method VARCHAR(50) DEFAULT 'bank_transfer' AFTER final_amount");
      console.log('Added payment_method');
    }
    if (!colNames.includes('expires_at')) {
      await promisePool.query('ALTER TABLE orders ADD COLUMN expires_at TIMESTAMP NULL AFTER payment_method');
      console.log('Added expires_at');
    }

    await promisePool.query("ALTER TABLE orders MODIFY COLUMN payment_status VARCHAR(50) DEFAULT 'WAITING_PAYMENT'");
    console.log('Updated orders.payment_status column definition');

    await promisePool.query(`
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
        file_type VARCHAR(50) NULL COMMENT 'Tipe file bukti transfer',
        notes TEXT NULL COMMENT 'Catatan tambahan dari pelanggan',
        status ENUM('WAITING_VERIFICATION', 'PAID', 'REJECTED') DEFAULT 'WAITING_VERIFICATION',
        rejection_reason TEXT NULL COMMENT 'Alasan penolakan jika ditolak admin',
        verified_by INT NULL,
        verified_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
      )
    `);
    console.log('Ensured table payment_confirmations exists');

    // Normalization of statuses
    await promisePool.query("UPDATE orders SET payment_status = 'WAITING_PAYMENT' WHERE payment_status = 'unpaid'");
    await promisePool.query("UPDATE orders SET payment_status = 'WAITING_VERIFICATION' WHERE payment_status = 'pending_verify' OR payment_status = '' OR payment_status IS NULL");
    await promisePool.query("UPDATE orders SET payment_status = 'PAID' WHERE payment_status = 'paid'");
    await promisePool.query("UPDATE orders SET payment_status = 'REJECTED' WHERE payment_status = 'rejected'");

    // Update unique_code, expires_at, final_amount
    await promisePool.query("UPDATE orders SET unique_code = (id * 137 % 900) + 100 WHERE unique_code = 0 OR unique_code IS NULL");
    await promisePool.query("UPDATE orders SET expires_at = DATE_ADD(created_at, INTERVAL 24 HOUR) WHERE expires_at IS NULL");
    await promisePool.query("UPDATE orders SET final_amount = total_price + unique_code WHERE final_amount IS NULL OR final_amount = 0");

    // Copy payments to payment_confirmations
    await promisePool.query(`
      INSERT INTO payment_confirmations (
        order_id, order_code, payment_method, transfer_amount, unique_code, payment_proof_url, status, rejection_reason, verified_by, verified_at, created_at
      )
      SELECT 
        p.order_id, o.order_code, 'bank_transfer', COALESCE(o.final_amount, o.total_price), o.unique_code, p.payment_proof_url,
        CASE 
          WHEN p.verification_status = 'approved' THEN 'PAID'
          WHEN p.verification_status = 'rejected' THEN 'REJECTED'
          ELSE 'WAITING_VERIFICATION'
        END,
        p.rejection_reason, p.verified_by, p.verified_at, p.upload_date
      FROM payments p
      JOIN orders o ON p.order_id = o.id
      WHERE NOT EXISTS (
        SELECT 1 FROM payment_confirmations pc WHERE pc.order_id = p.order_id
      )
    `);

    // Verify
    const [rows] = await promisePool.query('SELECT id, order_code, payment_status, total_price, unique_code, final_amount, expires_at FROM orders LIMIT 5');
    console.log('Sample updated orders:', rows);

    const [confirms] = await promisePool.query('SELECT * FROM payment_confirmations');
    console.log('Payment confirmations count:', confirms.length);

    console.log('✅ Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Migration error:', err);
    process.exit(1);
  }
}

run();
