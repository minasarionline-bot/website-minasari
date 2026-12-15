/**
 * Generate kode pesanan unik
 * Format: ORD-YYYYMMDD-XXX
 * Contoh: ORD-20261216-001
 */
const generateOrderCode = async (connection) => {
  const dateStr = new Date()
    .toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
    .replace(/-/g, '');

  const prefix = `ORD-${dateStr}-`;

  // Cari nomor urut terakhir untuk tanggal WIB hari ini (aman dari bentrok & transaksi bersamaan)
  const [rows] = await connection.query(
    `SELECT order_code
     FROM orders
     WHERE order_code LIKE ?
     ORDER BY CAST(SUBSTRING_INDEX(order_code, '-', -1) AS UNSIGNED) DESC
     LIMIT 1
     FOR UPDATE`,
    [`${prefix}%`]
  );

  let sequence = 1;

  if (rows.length > 0 && rows[0].order_code) {
    const lastCode = rows[0].order_code;
    const lastSequence = parseInt(lastCode.split('-')[2], 10);
    if (!Number.isNaN(lastSequence)) {
      sequence = lastSequence + 1;
    }
  }

  // Format dengan leading zeros (3 digit)
  const sequenceStr = sequence.toString().padStart(3, '0');

  return `${prefix}${sequenceStr}`;
};

module.exports = generateOrderCode;