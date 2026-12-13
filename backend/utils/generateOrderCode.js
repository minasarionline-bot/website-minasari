/**
 * Generate kode pesanan unik
 * Format: ORD-YYYYMMDD-XXX
 * Contoh: ORD-20240115-001
 */
const generateOrderCode = async (connection) => {
  const today = new Date();
  const dateStr = today.toISOString().split('T')[0].replace(/-/g, '');
  
  // Cari pesanan terakhir hari ini (MySQL syntax)
  const [rows] = await connection.query(
    'SELECT order_code FROM orders WHERE DATE(created_at) = CURDATE() ORDER BY id DESC LIMIT 1'
  );

  let sequence = 1;
  
  if (rows.length > 0) {
    // Ambil nomor urut terakhir dan tambah 1
    const lastCode = rows[0].order_code;
    const lastSequence = parseInt(lastCode.split('-')[2]);
    sequence = lastSequence + 1;
  }

  // Format dengan leading zeros (3 digit)
  const sequenceStr = sequence.toString().padStart(3, '0');
  
  return `ORD-${dateStr}-${sequenceStr}`;
};

module.exports = generateOrderCode;
