const { promisePool } = require('../config/database');
const { logOrderStatusChange } = require('../utils/statusLogger');
const path = require('path');
const fs = require('fs');

/**
 * Upload bukti pembayaran (public)
 * POST /api/payments/upload
 */
const uploadPayment = async (req, res, next) => {
  try {
    const { 
      order_id, 
      order_code, 
      customer_phone, 
      payment_method = 'bank_transfer',
      sender_bank,
      sender_name,
      transfer_amount,
      unique_code,
      notes 
    } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File bukti pembayaran (JPG, PNG, atau PDF) harus diunggah (maksimal 2MB).'
      });
    }

    // Validasi order
    let orderQuery = 'SELECT id, order_code, total_price, unique_code, final_amount, payment_status, customer_name, customer_phone FROM orders WHERE (id = ? OR order_code = ?)';
    const queryParams = [order_id || 0, order_code || ''];

    if (customer_phone) {
      orderQuery += ' AND customer_phone = ?';
      queryParams.push(customer_phone);
    }

    const [orders] = await promisePool.query(orderQuery, queryParams);

    if (orders.length === 0) {
      // Hapus file yang sudah diupload
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan. Pastikan kode pesanan benar.'
      });
    }

    const order = orders[0];
    const payment_proof_url = `/uploads/payments/${req.file.filename}`;
    const file_type = req.file.mimetype || path.extname(req.file.filename);
    const nominal = transfer_amount ? parseFloat(transfer_amount) : (parseFloat(order.final_amount) || parseFloat(order.total_price));
    const code = unique_code !== undefined ? parseInt(unique_code) : (order.unique_code || 0);

    // 1. Simpan ke tabel `payment_confirmations`
    const [confirmResult] = await promisePool.query(
      `INSERT INTO payment_confirmations 
       (order_id, order_code, payment_method, sender_bank, sender_name, transfer_amount, unique_code, payment_proof_url, file_type, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'WAITING_VERIFICATION')`,
      [
        order.id,
        order.order_code,
        payment_method === 'qris' ? 'qris' : 'bank_transfer',
        sender_bank || null,
        sender_name || null,
        nominal,
        code,
        payment_proof_url,
        file_type,
        notes || null
      ]
    );

    // 2. Simpan juga ke tabel `payments` untuk kompatibilitas riwayat
    await promisePool.query(
      'INSERT INTO payments (order_id, payment_proof_url, notes, verification_status) VALUES (?, ?, ?, "pending")',
      [order.id, payment_proof_url, notes || null]
    );

    // 3. Update status pembayaran di tabel `orders`
    const old_payment_status = order.payment_status;
    await promisePool.query(
      'UPDATE orders SET payment_status = ?, payment_method = ? WHERE id = ?',
      ['WAITING_VERIFICATION', payment_method, order.id]
    );

    // 4. Log riwayat perubahan status
    await logOrderStatusChange(
      order.id,
      'payment',
      old_payment_status,
      'WAITING_VERIFICATION',
      `Bukti pembayaran via ${payment_method.toUpperCase()} diunggah (${req.file.originalname})`,
      null
    );

    res.status(201).json({
      success: true,
      message: 'Bukti pembayaran berhasil dikirim. Admin akan segera memverifikasi transaksi Anda.',
      data: {
        confirmation_id: confirmResult.insertId,
        order_id: order.id,
        order_code: order.order_code,
        payment_method,
        payment_proof_url,
        status: 'WAITING_VERIFICATION'
      }
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

/**
 * Get pending payments (admin only)
 * GET /api/payments/pending
 */
const getPendingPayments = async (req, res, next) => {
  try {
    const [payments] = await promisePool.query(
      `SELECT pc.*, o.customer_name, o.customer_phone, o.total_price, o.unique_code, o.final_amount, o.order_status, o.created_at as order_created_at
       FROM payment_confirmations pc
       INNER JOIN orders o ON pc.order_id = o.id
       WHERE pc.status = 'WAITING_VERIFICATION'
       ORDER BY pc.created_at DESC`
    );

    res.json({
      success: true,
      data: payments
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all payment confirmations with filters (admin only)
 * GET /api/payments
 */
const getAllPayments = async (req, res, next) => {
  try {
    const { status, search, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT pc.*, o.customer_name, o.customer_phone, o.total_price, o.unique_code as order_unique_code, o.final_amount, o.order_status,
             u.full_name as verified_by_name
      FROM payment_confirmations pc
      INNER JOIN orders o ON pc.order_id = o.id
      LEFT JOIN users u ON pc.verified_by = u.id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'all') {
      query += ' AND pc.status = ?';
      params.push(status);
    }

    if (search) {
      query += ' AND (pc.order_code LIKE ? OR o.customer_name LIKE ? OR o.customer_phone LIKE ? OR pc.sender_name LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam, searchParam);
    }

    query += ' ORDER BY pc.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [payments] = await promisePool.query(query, params);

    // Get count
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM payment_confirmations pc
      INNER JOIN orders o ON pc.order_id = o.id
      WHERE 1=1
    `;
    const countParams = [];

    if (status && status !== 'all') {
      countQuery += ' AND pc.status = ?';
      countParams.push(status);
    }

    if (search) {
      countQuery += ' AND (pc.order_code LIKE ? OR o.customer_name LIKE ? OR o.customer_phone LIKE ? OR pc.sender_name LIKE ?)';
      const searchParam = `%${search}%`;
      countParams.push(searchParam, searchParam, searchParam, searchParam);
    }

    const [countResult] = await promisePool.query(countQuery, countParams);

    // Count by status for counter badges
    const [countsByStatus] = await promisePool.query(`
      SELECT 
        SUM(CASE WHEN status = 'WAITING_VERIFICATION' THEN 1 ELSE 0 END) as waiting_count,
        SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) as paid_count,
        SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) as rejected_count,
        COUNT(*) as total_count
      FROM payment_confirmations
    `);

    res.json({
      success: true,
      data: payments,
      counts: countsByStatus[0] || { waiting_count: 0, paid_count: 0, rejected_count: 0, total_count: 0 },
      pagination: {
        total: countResult[0].total,
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get payment by order ID (admin & customer)
 * GET /api/payments/order/:orderId
 */
const getPaymentsByOrderId = async (req, res, next) => {
  try {
    const { orderId } = req.params;

    const [payments] = await promisePool.query(
      `SELECT pc.*, u.full_name as verified_by_name
       FROM payment_confirmations pc
       LEFT JOIN users u ON pc.verified_by = u.id
       WHERE pc.order_id = ?
       ORDER BY pc.created_at DESC`,
      [orderId]
    );

    res.json({
      success: true,
      data: payments
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Verify payment (admin only)
 * PATCH /api/payments/:id/verify
 */
const verifyPayment = async (req, res, next) => {
  const connection = await promisePool.getConnection();
  
  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const { verification_status, rejection_reason, notes } = req.body;

    const isApprove = verification_status === 'approved' || verification_status === 'PAID';
    const isReject = verification_status === 'rejected' || verification_status === 'REJECTED';

    if (!isApprove && !isReject) {
      return res.status(400).json({
        success: false,
        message: 'Status verifikasi tidak valid. Pilih PAID atau REJECTED.'
      });
    }

    if (isReject && (!rejection_reason || !rejection_reason.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Alasan penolakan wajib diisi jika pembayaran ditolak.'
      });
    }

    // Cari di tabel payment_confirmations
    const [confirmations] = await connection.query(
      'SELECT * FROM payment_confirmations WHERE id = ?',
      [id]
    );

    let orderId = null;
    let orderCode = null;

    if (confirmations.length > 0) {
      const conf = confirmations[0];
      orderId = conf.order_id;
      orderCode = conf.order_code;

      const newStatus = isApprove ? 'PAID' : 'REJECTED';
      await connection.query(
        `UPDATE payment_confirmations 
         SET status = ?, rejection_reason = ?, notes = COALESCE(?, notes),
             verified_by = ?, verified_at = NOW()
         WHERE id = ?`,
        [newStatus, isApprove ? null : rejection_reason, notes || null, req.user?.id || null, id]
      );
    } else {
      // Fallback ke tabel payments jika id mengacu ke payments
      const [payments] = await connection.query(
        'SELECT * FROM payments WHERE id = ?',
        [id]
      );

      if (payments.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Data pembayaran tidak ditemukan'
        });
      }

      orderId = payments[0].order_id;
      await connection.query(
        `UPDATE payments 
         SET verification_status = ?, rejection_reason = ?, notes = ?, 
             verified_by = ?, verified_at = NOW()
         WHERE id = ?`,
        [isApprove ? 'approved' : 'rejected', isApprove ? null : rejection_reason, notes || null, req.user?.id || null, id]
      );
    }

    // Ambil order
    const [orders] = await connection.query(
      'SELECT id, order_code, payment_status, order_status FROM orders WHERE id = ?',
      [orderId]
    );

    if (orders.length === 0) {
      throw new Error('Pesanan terkait pembayaran tidak ditemukan');
    }

    const order = orders[0];
    const old_payment_status = order.payment_status;
    const new_payment_status = isApprove ? 'PAID' : 'REJECTED';

    if (isApprove) {
      // Jika disetujui: payment_status = 'PAID', order_status otomatis menjadi 'confirmed' jika sebelumnya 'pending'
      await connection.query(
        `UPDATE orders 
         SET payment_status = 'PAID', 
             order_status = CASE WHEN order_status = 'pending' THEN 'confirmed' ELSE order_status END
         WHERE id = ?`,
        [orderId]
      );

      // Sinkronkan juga tabel payments
      await connection.query(
        'UPDATE payments SET verification_status = "approved", verified_by = ?, verified_at = NOW() WHERE order_id = ?',
        [req.user?.id || null, orderId]
      );

      // Log status change
      await connection.query(
        `INSERT INTO order_status_history (order_id, status_type, old_status, new_status, notes, changed_by)
         VALUES (?, 'payment', ?, 'PAID', ?, ?)`,
        [orderId, old_payment_status, notes || 'Pembayaran diverifikasi dan disetujui oleh admin', req.user?.id || null]
      );
    } else {
      // Jika ditolak: payment_status = 'REJECTED'
      await connection.query(
        'UPDATE orders SET payment_status = "REJECTED", admin_notes = ? WHERE id = ?',
        [`Pembayaran ditolak: ${rejection_reason}`, orderId]
      );

      // Sinkronkan juga tabel payments
      await connection.query(
        'UPDATE payments SET verification_status = "rejected", rejection_reason = ?, verified_by = ?, verified_at = NOW() WHERE order_id = ?',
        [rejection_reason, req.user?.id || null, orderId]
      );

      // Log status change
      await connection.query(
        `INSERT INTO order_status_history (order_id, status_type, old_status, new_status, notes, changed_by)
         VALUES (?, 'payment', ?, 'REJECTED', ?, ?)`,
        [orderId, old_payment_status, `Pembayaran ditolak: ${rejection_reason}`, req.user?.id || null]
      );
    }

    await connection.commit();

    res.json({
      success: true,
      message: isApprove 
        ? 'Pembayaran berhasil disetujui (PAID)!' 
        : 'Pembayaran telah ditolak (REJECTED).'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

module.exports = {
  uploadPayment,
  getPendingPayments,
  getAllPayments,
  getPaymentsByOrderId,
  verifyPayment
};
