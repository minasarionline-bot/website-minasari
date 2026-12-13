const { promisePool } = require('../config/database');
const generateOrderCode = require('../utils/generateOrderCode');
const { logOrderStatusChange } = require('../utils/statusLogger');
const { adjustProductStock } = require('../utils/stockHelper');

const CUSTOMER_EDITABLE_STATUSES = ['pending', 'confirmed', 'processing', 'ready', 'waiting_delivery'];
const ACTIVE_CONSOLIDATABLE_STATUSES = ['pending', 'confirmed', 'processing', 'ready', 'waiting_delivery'];

const ORDER_STATUS_LABELS = {
  pending: 'Menunggu Konfirmasi',
  confirmed: 'Pesanan Diterima',
  processing: 'Diproses',
  ready: 'Siap Kirim / Ambil',
  waiting_delivery: 'Menunggu Antrean Pengiriman',
  in_delivery: 'Sedang Dikirim',
  completed: 'Selesai',
  rejected: 'Ditolak',
  cancelled: 'Dibatalkan'
};

/**
 * Gabungkan item produk duplikat dalam array request menjadi list unik per product_id.
 */
const normalizeItems = (items = []) => {
  const byProduct = new Map();
  for (const raw of items) {
    const productId = parseInt(raw.product_id, 10);
    const qty = parseInt(raw.quantity, 10);
    if (!productId || !qty || qty <= 0) continue;
    byProduct.set(productId, (byProduct.get(productId) || 0) + qty);
  }
  return Array.from(byProduct.entries()).map(([product_id, quantity]) => ({
    product_id,
    quantity
  }));
};

/**
 * Format tanggal lokal YYYY-MM-DD untuk pengelompokan pesanan di hari yang sama.
 */
const toLocalDateKey = (dateInput) => {
  const d = new Date(dateInput);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Normalisasi nomor HP untuk fallback grouping jika order dibuat tanpa user_id.
 */
const normalizePhoneKey = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('62')) return '0' + digits.slice(2);
  return digits;
};

/**
 * Batch-load order_items untuk sekumpulan order tanpa N+1 query.
 */
const fetchItemsByOrderIds = async (orderIds, executor = promisePool) => {
  if (!orderIds || orderIds.length === 0) return new Map();
  const placeholders = orderIds.map(() => '?').join(',');
  const [rows] = await executor.query(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`,
    orderIds
  );
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.order_id)) map.set(row.order_id, []);
    map.get(row.order_id).push(row);
  }
  return map;
};

/**
 * Bebaskan kurir kembali ke status 'Tersedia' jika tidak ada pesanan 'in_delivery' lain yang tersisa.
 */
const releaseCourierIfIdle = async (connection, courierId, excludeOrderId = null) => {
  if (!courierId) return;
  const query = excludeOrderId
    ? "SELECT id FROM orders WHERE courier_id = ? AND order_status = 'in_delivery' AND id != ? LIMIT 1"
    : "SELECT id FROM orders WHERE courier_id = ? AND order_status = 'in_delivery' LIMIT 1";
  const params = excludeOrderId ? [courierId, excludeOrderId] : [courierId];

  const [remaining] = await connection.query(query, params);
  if (remaining.length === 0) {
    await connection.query(
      "UPDATE couriers SET status = 'Tersedia', current_order_id = NULL WHERE id = ?",
      [courierId]
    );
  } else {
    await connection.query(
      'UPDATE couriers SET current_order_id = ? WHERE id = ?',
      [remaining[0].id, courierId]
    );
  }
};

/**
 * Kembalikan seluruh stok item pesanan (mis. saat pembatalan atau penolakan).
 */
const restoreOrderItemsStock = async (connection, orderId, orderCode, changeType, notes, changedBy) => {
  const [items] = await connection.query(
    'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
    [orderId]
  );

  for (const item of items) {
    await adjustProductStock(connection, item.product_id, parseInt(item.quantity, 10), {
      changeType,
      notes: `${notes} (${orderCode})`,
      changedBy,
      requireActive: false
    });
  }
};

/**
 * Kelompokkan pesanan aktif milik pelanggan yang sama di hari yang sama (Opsi B: Consolidated Admin View).
 * Pesanan yang sudah in_delivery / completed / cancelled / rejected tetap tampil sebagai histori terpisah.
 */
const groupOrdersForAdmin = (orders) => {
  const groups = [];
  const activeGroupIndexMap = new Map();

  for (const order of orders) {
    const canConsolidate = ACTIVE_CONSOLIDATABLE_STATUSES.includes(order.order_status);
    if (!canConsolidate) {
      groups.push({
        ...order,
        group_key: `single_${order.id}`,
        is_consolidated: false,
        consolidated_count: 1,
        order_codes: [order.order_code],
        child_orders: [order]
      });
      continue;
    }

    const customerKey = order.user_id
      ? `u_${order.user_id}`
      : `p_${normalizePhoneKey(order.customer_phone)}`;
    const dateKey = toLocalDateKey(order.created_at);
    const groupKey = `${customerKey}_${dateKey}`;

    if (!activeGroupIndexMap.has(groupKey)) {
      activeGroupIndexMap.set(groupKey, groups.length);
      groups.push({
        ...order,
        group_key: groupKey,
        is_consolidated: false,
        consolidated_count: 1,
        order_codes: [order.order_code],
        child_orders: [order],
        combined_items: [...(order.items || [])]
      });
    } else {
      const idx = activeGroupIndexMap.get(groupKey);
      const grp = groups[idx];

      grp.is_consolidated = true;
      grp.consolidated_count += 1;
      grp.order_codes.push(order.order_code);
      grp.child_orders.push(order);
      grp.total_quantity = (parseInt(grp.total_quantity, 10) || 0) + (parseInt(order.total_quantity, 10) || 0);
      grp.total_price = parseFloat(grp.total_price || 0) + parseFloat(order.total_price || 0);
      grp.final_amount =
        parseFloat(grp.final_amount || grp.total_price || 0) +
        parseFloat(order.final_amount || order.total_price || 0);
      grp.item_count = (parseInt(grp.item_count, 10) || 0) + (parseInt(order.item_count, 10) || 0);

      // Gabungkan ringkasan item berdasarkan product_id
      const mergedByProduct = new Map();
      for (const it of [...(grp.combined_items || []), ...(order.items || [])]) {
        const pid = it.product_id || it.product_name;
        if (!mergedByProduct.has(pid)) {
          mergedByProduct.set(pid, {
            ...it,
            quantity: parseInt(it.quantity, 10) || 0,
            subtotal: parseFloat(it.subtotal || 0)
          });
        } else {
          const existing = mergedByProduct.get(pid);
          existing.quantity += parseInt(it.quantity, 10) || 0;
          existing.subtotal += parseFloat(it.subtotal || 0);
        }
      }
      grp.combined_items = Array.from(mergedByProduct.values());
      grp.items = grp.combined_items;
      grp.items_detail = grp.combined_items
        .map(it => `${it.product_name} (${parseInt(it.quantity, 10).toLocaleString('id-ID')} ekor)`)
        .join(', ');
    }
  }

  return groups;
};

/**
 * Create pesanan baru (pelanggan login atau tamu)
 * POST /api/orders
 */
const createOrder = async (req, res, next) => {
  const connection = await promisePool.getConnection();

  try {
    if (req.user && req.user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Akun admin tidak dapat membuat pesanan melalui halaman pelanggan.'
      });
    }

    await connection.beginTransaction();

    const {
      customer_name,
      customer_phone,
      customer_address,
      delivery_method,
      delivery_address,
      requested_date,
      notes,
      items: rawItems
    } = req.body;

    const items = normalizeItems(rawItems);
    if (items.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Pesanan harus memiliki minimal 1 produk dengan jumlah valid'
      });
    }

    const totalQtyCheck = items.reduce((sum, i) => sum + i.quantity, 0);
    if (totalQtyCheck < 3000) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Total pesanan minimal 3.000 ekor'
      });
    }

    const userId = req.user?.role === 'pelanggan' ? req.user.id : null;
    const order_code = await generateOrderCode(connection);

    let total_quantity = 0;
    let total_price = 0;
    const preparedItems = [];

    // Validasi & kurangi stok secara atomik (row-level lock)
    for (const item of items) {
      const updatedProduct = await adjustProductStock(connection, item.product_id, -item.quantity, {
        changeType: 'pesanan',
        notes: `Pesanan ${order_code}`,
        changedBy: userId
      });

      const subtotal = parseFloat(updatedProduct.price) * item.quantity;
      total_quantity += item.quantity;
      total_price += subtotal;

      preparedItems.push({
        product_id: updatedProduct.id,
        product_name: updatedProduct.name,
        product_type: updatedProduct.type,
        product_size: updatedProduct.size,
        price_per_unit: updatedProduct.price,
        quantity: item.quantity,
        subtotal
      });
    }

    // Cek ketersediaan 2 kurir jika metode pengiriman adalah delivery
    let initialStatus = 'pending';
    let queuedForDelivery = false;

    if (delivery_method === 'delivery') {
      const [courierStats] = await connection.query(
        "SELECT COUNT(*) AS available_count FROM couriers WHERE status = 'Tersedia' FOR UPDATE"
      );
      if ((courierStats[0]?.available_count || 0) === 0) {
        initialStatus = 'waiting_delivery';
        queuedForDelivery = true;
      }
    }

    const unique_code = Math.floor(100 + Math.random() * 900);
    const final_amount = total_price + unique_code;
    const payment_method = req.body.payment_method || 'bank_transfer';
    const expires_at = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const [orderResult] = await connection.query(
      `INSERT INTO orders 
       (order_code, user_id, customer_name, customer_phone, customer_address, delivery_method, 
        delivery_address, requested_date, notes, total_quantity, total_price, unique_code, final_amount, payment_method, expires_at, order_status, payment_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'WAITING_PAYMENT')`,
      [
        order_code,
        userId,
        customer_name.trim(),
        customer_phone.trim(),
        customer_address.trim(),
        delivery_method,
        delivery_method === 'delivery' ? (delivery_address?.trim() || null) : null,
        requested_date || null,
        notes?.trim() || null,
        total_quantity,
        total_price,
        unique_code,
        final_amount,
        payment_method,
        expires_at,
        initialStatus
      ]
    );

    const order_id = orderResult.insertId;

    for (const item of preparedItems) {
      await connection.query(
        `INSERT INTO order_items 
         (order_id, product_id, product_name, product_type, product_size, price_per_unit, quantity, subtotal)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          order_id,
          item.product_id,
          item.product_name,
          item.product_type,
          item.product_size,
          item.price_per_unit,
          item.quantity,
          item.subtotal
        ]
      );
    }

    const initialLogNote = queuedForDelivery
      ? 'Pesanan dibuat. Kedua kurir sedang bertugas sehingga status otomatis Menunggu Antrean Pengiriman.'
      : 'Pesanan dibuat';

    await logOrderStatusChange(
      order_id,
      'order',
      null,
      initialStatus,
      initialLogNote,
      userId,
      connection
    );

    await connection.commit();

    res.status(201).json({
      success: true,
      message: queuedForDelivery
        ? 'Pesanan berhasil dibuat dan masuk antrean pengiriman (kedua kurir sedang mengirim).'
        : 'Pesanan berhasil dibuat',
      data: {
        order_id,
        order_code,
        order_status: initialStatus,
        queued_for_delivery: queuedForDelivery,
        total_quantity,
        total_price,
        unique_code,
        final_amount
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

/**
 * Get riwayat pesanan milik pelanggan yang sedang login
 * GET /api/orders/my-orders
 */
const getMyOrders = async (req, res, next) => {
  try {
    const [orders] = await promisePool.query(
      `SELECT o.*, c.name AS courier_name, c.phone AS courier_phone, c.status AS courier_status
       FROM orders o
       LEFT JOIN couriers c ON o.courier_id = c.id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    const orderIds = orders.map(o => o.id);
    const itemsMap = await fetchItemsByOrderIds(orderIds);

    const enriched = orders.map((order) => ({
      ...order,
      items: itemsMap.get(order.id) || [],
      can_modify: CUSTOMER_EDITABLE_STATUSES.includes(order.order_status)
    }));

    res.json({
      success: true,
      data: enriched
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Edit pesanan mandiri oleh pelanggan yang sedang login
 * (hanya estimasi tanggal, metode pengambilan, alamat pengiriman, dan catatan tambahan)
 * PUT /api/orders/:id
 */
const updateMyOrder = async (req, res, next) => {
  const connection = await promisePool.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const {
      delivery_method,
      delivery_address,
      requested_date,
      notes,
      items: rawItems
    } = req.body;

    if (rawItems !== undefined) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Jumlah dan daftar bibit tidak dapat diubah. Anda hanya dapat mengubah metode pengambilan, estimasi tanggal, dan catatan tambahan.'
      });
    }

    const [orders] = await connection.query(
      'SELECT * FROM orders WHERE id = ? FOR UPDATE',
      [id]
    );

    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan'
      });
    }

    const order = orders[0];
    if (order.user_id !== req.user.id) {
      await connection.rollback();
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk mengubah pesanan ini'
      });
    }

    if (!CUSTOMER_EDITABLE_STATUSES.includes(order.order_status)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Pesanan dengan status "${ORDER_STATUS_LABELS[order.order_status] || order.order_status}" tidak dapat diubah.`
      });
    }

    const nextDeliveryMethod = delivery_method || order.delivery_method;
    const nextDeliveryAddress =
      nextDeliveryMethod === 'delivery'
        ? (delivery_address !== undefined ? delivery_address : (order.delivery_address || order.customer_address))
        : null;

    if (nextDeliveryMethod === 'delivery' && (!nextDeliveryAddress || !nextDeliveryAddress.trim())) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Alamat pengiriman wajib diisi untuk metode pengiriman antar'
      });
    }

    await connection.query(
      `UPDATE orders
       SET delivery_method = ?, delivery_address = ?, requested_date = ?, notes = ?
       WHERE id = ?`,
      [
        nextDeliveryMethod,
        nextDeliveryAddress ? nextDeliveryAddress.trim() : null,
        requested_date !== undefined ? (requested_date || null) : order.requested_date,
        notes !== undefined ? (notes?.trim() || null) : order.notes,
        id
      ]
    );

    await logOrderStatusChange(
      id,
      'order',
      order.order_status,
      order.order_status,
      'Metode pengambilan, estimasi tanggal, atau catatan pesanan diperbarui oleh pelanggan',
      req.user.id,
      connection
    );

    await connection.commit();

    res.json({
      success: true,
      message: 'Pesanan berhasil diperbarui',
      data: {
        id: parseInt(id, 10),
        order_code: order.order_code,
        delivery_method: nextDeliveryMethod,
        delivery_address: nextDeliveryAddress ? nextDeliveryAddress.trim() : null,
        requested_date: requested_date !== undefined ? (requested_date || null) : order.requested_date,
        notes: notes !== undefined ? (notes?.trim() || null) : order.notes
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

/**
 * Batalkan pesanan oleh pelanggan yang sedang login + kembalikan stok otomatis
 * POST /api/orders/:id/cancel
 */
const cancelMyOrder = async (req, res, next) => {
  const connection = await promisePool.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const { reason } = req.body || {};

    const [orders] = await connection.query(
      'SELECT * FROM orders WHERE id = ? FOR UPDATE',
      [id]
    );

    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan'
      });
    }

    const order = orders[0];
    if (order.user_id !== req.user.id) {
      await connection.rollback();
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk membatalkan pesanan ini'
      });
    }

    if (!CUSTOMER_EDITABLE_STATUSES.includes(order.order_status)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Pesanan yang sudah berstatus "${ORDER_STATUS_LABELS[order.order_status] || order.order_status}" tidak dapat dibatalkan.`
      });
    }

    const cancelReason = reason?.trim() || 'Dibatalkan oleh pelanggan';

    await restoreOrderItemsStock(
      connection,
      order.id,
      order.order_code,
      'pembatalan',
      'Pengembalian stok karena pembatalan pesanan pelanggan',
      req.user.id
    );

    await connection.query(
      `UPDATE orders
       SET order_status = 'cancelled', cancelled_at = NOW(), cancel_reason = ?
       WHERE id = ?`,
      [cancelReason, order.id]
    );

    await logOrderStatusChange(
      order.id,
      'order',
      order.order_status,
      'cancelled',
      cancelReason,
      req.user.id,
      connection
    );

    await connection.commit();

    res.json({
      success: true,
      message: 'Pesanan berhasil dibatalkan dan stok bibit telah dikembalikan otomatis.'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

/**
 * Get semua pesanan (admin only) — mendukung penggabungan pesanan pelanggan di hari yang sama
 * GET /api/orders
 */
const getAllOrders = async (req, res, next) => {
  try {
    const { status, payment_status, start_date, end_date, search, limit, offset, grouped = 'true' } = req.query;

    let query = `
      SELECT o.*, c.name AS courier_name, c.status AS courier_status, COUNT(oi.id) AS item_count
      FROM orders o
      LEFT JOIN couriers c ON o.courier_id = c.id
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND o.order_status = ?';
      params.push(status);
    }

    if (payment_status) {
      if (payment_status === 'WAITING_PAYMENT') {
        query += ' AND o.payment_status IN ("WAITING_PAYMENT", "unpaid")';
      } else if (payment_status === 'WAITING_VERIFICATION') {
        query += ' AND o.payment_status IN ("WAITING_VERIFICATION", "pending_verify")';
      } else if (payment_status === 'PAID') {
        query += ' AND o.payment_status IN ("PAID", "paid")';
      } else if (payment_status === 'REJECTED') {
        query += ' AND o.payment_status IN ("REJECTED", "rejected")';
      } else {
        query += ' AND o.payment_status = ?';
        params.push(payment_status);
      }
    }

    if (start_date) {
      query += ' AND DATE(o.created_at) >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND DATE(o.created_at) <= ?';
      params.push(end_date);
    }

    if (search && search.trim()) {
      query += ' AND (o.order_code LIKE ? OR o.customer_name LIKE ? OR o.customer_phone LIKE ?)';
      const kw = `%${search.trim()}%`;
      params.push(kw, kw, kw);
    }

    query += ' GROUP BY o.id ORDER BY o.created_at DESC';

    const [orders] = await promisePool.query(query, params);
    const orderIds = orders.map(o => o.id);
    const itemsMap = await fetchItemsByOrderIds(orderIds);

    const hydrated = orders.map((ord) => {
      const items = itemsMap.get(ord.id) || [];
      return {
        ...ord,
        items,
        items_detail: items
          .map(it => `${it.product_name} (${parseInt(it.quantity, 10).toLocaleString('id-ID')} ekor)`)
          .join(', ')
      };
    });

    const resultRows = grouped === 'false' ? hydrated : groupOrdersForAdmin(hydrated);

    const parsedLimit = limit ? parseInt(limit, 10) : resultRows.length;
    const parsedOffset = offset ? parseInt(offset, 10) : 0;
    const paginatedRows = limit ? resultRows.slice(parsedOffset, parsedOffset + parsedLimit) : resultRows;

    res.json({
      success: true,
      data: paginatedRows,
      pagination: {
        total: resultRows.length,
        raw_total: orders.length,
        limit: parsedLimit,
        offset: parsedOffset
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get detail pesanan by ID (admin only)
 * GET /api/orders/:id
 */
const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [orders] = await promisePool.query(
      `SELECT o.*, c.name AS courier_name, c.phone AS courier_phone, c.status AS courier_status
       FROM orders o
       LEFT JOIN couriers c ON o.courier_id = c.id
       WHERE o.id = ?`,
      [id]
    );

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan'
      });
    }

    const [items] = await promisePool.query(
      'SELECT * FROM order_items WHERE order_id = ?',
      [id]
    );

    const [confirmations] = await promisePool.query(
      `SELECT pc.*, u.full_name as verified_by_name
       FROM payment_confirmations pc
       LEFT JOIN users u ON pc.verified_by = u.id
       WHERE pc.order_id = ?
       ORDER BY pc.created_at DESC`,
      [id]
    );

    const [legacyPayments] = await promisePool.query(
      'SELECT * FROM payments WHERE order_id = ? ORDER BY upload_date DESC',
      [id]
    );

    const [history] = await promisePool.query(
      `SELECT osh.*, u.full_name as changed_by_name
       FROM order_status_history osh
       LEFT JOIN users u ON osh.changed_by = u.id
       WHERE osh.order_id = ?
       ORDER BY osh.changed_at ASC`,
      [id]
    );

    res.json({
      success: true,
      data: {
        ...orders[0],
        items,
        payments: confirmations.length > 0 ? confirmations : legacyPayments,
        confirmations,
        history
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Check pesanan (public - untuk tracking customer)
 * GET /api/orders/check
 */
const checkOrder = async (req, res, next) => {
  try {
    const { order_code, customer_phone } = req.query;

    let query = `
      SELECT o.*, c.name AS courier_name, c.phone AS courier_phone
      FROM orders o
      LEFT JOIN couriers c ON o.courier_id = c.id
      WHERE o.order_code = ?
    `;
    const params = [order_code];

    if (customer_phone) {
      query += ' AND o.customer_phone = ?';
      params.push(customer_phone);
    }

    const [orders] = await promisePool.query(query, params);

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan. Periksa kembali kode pesanan dan nomor telepon Anda.'
      });
    }

    const order = orders[0];

    const [items] = await promisePool.query(
      'SELECT * FROM order_items WHERE order_id = ?',
      [order.id]
    );

    const [confirmations] = await promisePool.query(
      `SELECT pc.*, u.full_name as verified_by_name
       FROM payment_confirmations pc
       LEFT JOIN users u ON pc.verified_by = u.id
       WHERE pc.order_id = ?
       ORDER BY pc.created_at DESC`,
      [order.id]
    );

    const [payments] = await promisePool.query(
      'SELECT id, payment_proof_url, upload_date, verification_status, rejection_reason FROM payments WHERE order_id = ? ORDER BY upload_date DESC LIMIT 1',
      [order.id]
    );

    const [history] = await promisePool.query(
      'SELECT status_type, old_status, new_status, notes, changed_at FROM order_status_history WHERE order_id = ? ORDER BY changed_at ASC',
      [order.id]
    );

    const latestPayment = confirmations[0] || (payments[0] ? {
      ...payments[0],
      status: payments[0].verification_status === 'approved' ? 'PAID' : payments[0].verification_status === 'rejected' ? 'REJECTED' : 'WAITING_VERIFICATION'
    } : null);

    res.json({
      success: true,
      data: {
        ...order,
        items,
        payment: latestPayment,
        payments: confirmations.length > 0 ? confirmations : payments,
        confirmations,
        history
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Helper internal: tugaskan kurir yang Tersedia ke satu atau beberapa order (konsolidasi).
 */
const performCourierAssignment = async (connection, { orderIds, courierId, notes, adminId }) => {
  const placeholders = orderIds.map(() => '?').join(',');
  const [targetOrders] = await connection.query(
    `SELECT * FROM orders WHERE id IN (${placeholders}) FOR UPDATE`,
    orderIds
  );

  if (targetOrders.length !== orderIds.length) {
    const err = new Error('Sebagian atau seluruh pesanan tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  for (const ord of targetOrders) {
    if (ord.delivery_method !== 'delivery') {
      const err = new Error(`Pesanan ${ord.order_code} menggunakan metode Ambil Langsung (Pickup) dan tidak memerlukan kurir.`);
      err.statusCode = 400;
      throw err;
    }
    if (['completed', 'cancelled', 'rejected'].includes(ord.order_status)) {
      const err = new Error(`Pesanan ${ord.order_code} sudah ${ORDER_STATUS_LABELS[ord.order_status] || ord.order_status}.`);
      err.statusCode = 400;
      throw err;
    }
  }

  const [allCouriers] = await connection.query(
    'SELECT * FROM couriers ORDER BY id ASC FOR UPDATE'
  );

  const availableCouriers = allCouriers.filter(c => c.status === 'Tersedia');
  if (availableCouriers.length === 0) {
    // Kedua kurir sedang bertugas -> pastikan order masuk antrean pengiriman
    for (const ord of targetOrders) {
      if (ord.order_status !== 'waiting_delivery') {
        await connection.query(
          "UPDATE orders SET order_status = 'waiting_delivery' WHERE id = ?",
          [ord.id]
        );
        await logOrderStatusChange(
          ord.id,
          'order',
          ord.order_status,
          'waiting_delivery',
          'Semua kurir sedang bertugas. Pesanan dipindahkan ke antrean pengiriman.',
          adminId,
          connection
        );
      }
    }

    const err = new Error(
      'Kedua kurir (Kurir 1 & Kurir 2) sedang bertugas mengirim. Pesanan otomatis masuk status "Menunggu Antrean Pengiriman" sampai salah satu kurir tersedia.'
    );
    err.statusCode = 409;
    throw err;
  }

  const selectedCourier = allCouriers.find(c => c.id === parseInt(courierId, 10));
  if (!selectedCourier) {
    const err = new Error('Kurir tidak ditemukan');
    err.statusCode = 404;
    throw err;
  }

  if (selectedCourier.status !== 'Tersedia') {
    const err = new Error(`${selectedCourier.name} saat ini berstatus "${selectedCourier.status}". Pilih kurir lain yang berstatus Tersedia.`);
    err.statusCode = 409;
    throw err;
  }

  const primaryOrderId = targetOrders[0].id;
  await connection.query(
    "UPDATE couriers SET status = 'Sedang Mengirim', current_order_id = ? WHERE id = ?",
    [primaryOrderId, selectedCourier.id]
  );

  for (const ord of targetOrders) {
    await connection.query(
      `UPDATE orders
       SET order_status = 'in_delivery', courier_id = ?, assigned_at = NOW(), admin_notes = COALESCE(?, admin_notes)
       WHERE id = ?`,
      [selectedCourier.id, notes || null, ord.id]
    );

    await logOrderStatusChange(
      ord.id,
      'order',
      ord.order_status,
      'in_delivery',
      notes || `Pesanan sedang dikirim oleh ${selectedCourier.name}`,
      adminId,
      connection
    );
  }

  return { selectedCourier, targetOrders };
};

/**
 * Tugaskan kurir & ubah status pesanan menjadi 'in_delivery' (Sedang Dikirim)
 * PATCH /api/orders/:id/assign-courier
 */
const assignCourierAndShip = async (req, res, next) => {
  const connection = await promisePool.getConnection();
  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const { courier_id, order_ids, notes } = req.body;

    if (!courier_id) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Silakan pilih kurir yang tersedia terlebih dahulu.'
      });
    }

    const targetIds = Array.isArray(order_ids) && order_ids.length > 0
      ? order_ids.map(x => parseInt(x, 10)).filter(Boolean)
      : [parseInt(id, 10)];

    const { selectedCourier, targetOrders } = await performCourierAssignment(connection, {
      orderIds: targetIds,
      courierId: courier_id,
      notes,
      adminId: req.user?.id || null
    });

    await connection.commit();

    res.json({
      success: true,
      message: `${selectedCourier.name} berhasil ditugaskan untuk mengirim ${targetOrders.map(o => o.order_code).join(', ')}.`,
      data: {
        courier: { id: selectedCourier.id, name: selectedCourier.name, status: 'Sedang Mengirim' },
        order_ids: targetOrders.map(o => o.id)
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

/**
 * Update status pesanan (admin only)
 * PATCH /api/orders/:id/status
 */
const updateOrderStatus = async (req, res, next) => {
  const connection = await promisePool.getConnection();
  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const { order_status, courier_id, notes, order_ids } = req.body;

    // Jika mengubah status menjadi 'in_delivery', wajib lewat alur penugasan kurir yang Tersedia
    if (order_status === 'in_delivery') {
      if (!courier_id) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Pilih kurir yang berstatus Tersedia sebelum mengubah status ke Sedang Dikirim.'
        });
      }

      const targetIds = Array.isArray(order_ids) && order_ids.length > 0
        ? order_ids.map(x => parseInt(x, 10)).filter(Boolean)
        : [parseInt(id, 10)];

      const { selectedCourier } = await performCourierAssignment(connection, {
        orderIds: targetIds,
        courierId: courier_id,
        notes,
        adminId: req.user?.id || null
      });

      await connection.commit();
      return res.json({
        success: true,
        message: `Status diperbarui ke Sedang Dikirim oleh ${selectedCourier.name}`
      });
    }

    const targetIds = Array.isArray(order_ids) && order_ids.length > 0
      ? order_ids.map(x => parseInt(x, 10)).filter(Boolean)
      : [parseInt(id, 10)];

    const placeholders = targetIds.map(() => '?').join(',');
    const [orders] = await connection.query(
      `SELECT * FROM orders WHERE id IN (${placeholders}) FOR UPDATE`,
      targetIds
    );

    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan'
      });
    }

    for (const order of orders) {
      const old_status = order.order_status;

      // Kembalikan stok otomatis jika admin membatalkan atau menolak pesanan yang belum dibatalkan
      if (
        ['cancelled', 'rejected'].includes(order_status) &&
        !['cancelled', 'rejected'].includes(old_status)
      ) {
        await restoreOrderItemsStock(
          connection,
          order.id,
          order.order_code,
          'pembatalan',
          `Pengembalian stok (pesanan ${order_status === 'rejected' ? 'ditolak' : 'dibatalkan'} admin)`,
          req.user?.id || null
        );
      }

      const clearCourier = !['in_delivery', 'completed'].includes(order_status);
      await connection.query(
        `UPDATE orders
         SET order_status = ?,
             admin_notes = COALESCE(?, admin_notes),
             delivered_at = CASE WHEN ? = 'completed' THEN COALESCE(delivered_at, NOW()) ELSE delivered_at END,
             cancelled_at = CASE WHEN ? IN ('cancelled', 'rejected') THEN COALESCE(cancelled_at, NOW()) ELSE cancelled_at END,
             courier_id = CASE WHEN ? THEN NULL ELSE courier_id END,
             assigned_at = CASE WHEN ? THEN NULL ELSE assigned_at END
         WHERE id = ?`,
        [
          order_status,
          notes || null,
          order_status,
          order_status,
          clearCourier ? 1 : 0,
          clearCourier ? 1 : 0,
          order.id
        ]
      );

      // Jika sebelumnya ditugaskan ke kurir & status berubah ke completed/ready/cancelled, bebaskan kurir jika idle
      if (order.courier_id && old_status === 'in_delivery' && order_status !== 'in_delivery') {
        await releaseCourierIfIdle(connection, order.courier_id, order.id);
      }

      await logOrderStatusChange(
        order.id,
        'order',
        old_status,
        order_status,
        notes || null,
        req.user?.id || null,
        connection
      );
    }

    await connection.commit();

    res.json({
      success: true,
      message: 'Status pesanan berhasil diperbarui'
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

/**
 * Get dashboard statistics + courier availability + low stock alerts (admin only)
 * GET /api/orders/stats/dashboard
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const [totalOrders] = await promisePool.query('SELECT COUNT(*) as total FROM orders');
    const [pendingOrders] = await promisePool.query('SELECT COUNT(*) as total FROM orders WHERE order_status = "pending"');
    const [processingOrders] = await promisePool.query(
      'SELECT COUNT(*) as total FROM orders WHERE order_status IN ("confirmed", "processing", "ready", "waiting_delivery", "in_delivery", "ready_pickup", "ready_delivery")'
    );
    const [waitingQueueOrders] = await promisePool.query(
      'SELECT COUNT(*) as total FROM orders WHERE order_status = "waiting_delivery"'
    );
    const [inDeliveryOrders] = await promisePool.query(
      'SELECT COUNT(*) as total FROM orders WHERE order_status = "in_delivery"'
    );
    const [completedOrders] = await promisePool.query('SELECT COUNT(*) as total FROM orders WHERE order_status = "completed"');
    const [pendingPayments] = await promisePool.query(
      'SELECT COUNT(*) as total FROM orders WHERE payment_status IN ("pending_verify", "WAITING_VERIFICATION")'
    );

    const [revenueToday] = await promisePool.query(
      'SELECT COALESCE(SUM(total_price), 0) as total FROM orders WHERE DATE(created_at) = CURDATE() AND payment_status IN ("paid", "PAID") AND order_status NOT IN ("cancelled", "rejected")'
    );

    const [revenueMonth] = await promisePool.query(
      'SELECT COALESCE(SUM(total_price), 0) as total FROM orders WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE()) AND payment_status IN ("paid", "PAID") AND order_status NOT IN ("cancelled", "rejected")'
    );

    const [recentOrders] = await promisePool.query(
      `SELECT o.id, o.order_code, o.customer_name, o.total_quantity, o.total_price, o.order_status, o.payment_status, o.created_at, c.name AS courier_name
       FROM orders o
       LEFT JOIN couriers c ON o.courier_id = c.id
       ORDER BY o.created_at DESC LIMIT 10`
    );

    const [couriers] = await promisePool.query('SELECT * FROM couriers ORDER BY id ASC LIMIT 2');
    const [activeDeliveries] = await promisePool.query(
      "SELECT id, order_code, courier_id, customer_name, delivery_address, customer_address, total_quantity, assigned_at FROM orders WHERE order_status = 'in_delivery'"
    );
    const enrichedCouriers = couriers.map((c) => ({
      ...c,
      active_orders: activeDeliveries.filter(d => d.courier_id === c.id),
      current_order: activeDeliveries.find(d => d.courier_id === c.id) || null
    }));

    const [lowStockProducts] = await promisePool.query(
      "SELECT id, name, size, stok, status_ketersediaan FROM products WHERE is_active = 1 AND (stok <= 5000 OR status_ketersediaan = 'Kosong') ORDER BY stok ASC"
    );

    res.json({
      success: true,
      data: {
        total_orders: totalOrders[0].total,
        pending_orders: pendingOrders[0].total,
        processing_orders: processingOrders[0].total,
        waiting_queue_orders: waitingQueueOrders[0].total,
        in_delivery_orders: inDeliveryOrders[0].total,
        completed_orders: completedOrders[0].total,
        pending_payments: pendingPayments[0].total,
        revenue_today: parseFloat(revenueToday[0].total),
        revenue_month: parseFloat(revenueMonth[0].total),
        recent_orders: recentOrders,
        couriers: enrichedCouriers,
        low_stock_products: lowStockProducts
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  updateMyOrder,
  cancelMyOrder,
  getAllOrders,
  getOrderById,
  checkOrder,
  assignCourierAndShip,
  updateOrderStatus,
  getDashboardStats
};
