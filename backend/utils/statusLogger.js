const { promisePool } = require('../config/database');

/**
 * Log perubahan status pesanan ke tabel history.
 * Mendukung koneksi transaksi opsional agar tetap atomik dengan operasi utama.
 */
const logOrderStatusChange = async (
  orderId,
  statusType,
  oldStatus,
  newStatus,
  notes = null,
  changedBy = null,
  connection = null
) => {
  try {
    const executor = connection || promisePool;
    await executor.query(
      `INSERT INTO order_status_history 
       (order_id, status_type, old_status, new_status, notes, changed_by) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [orderId, statusType, oldStatus, newStatus, notes, changedBy]
    );
  } catch (error) {
    console.error('Error logging status change:', error);
  }
};

module.exports = { logOrderStatusChange };
