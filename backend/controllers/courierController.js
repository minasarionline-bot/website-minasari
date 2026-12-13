const { promisePool } = require('../config/database');
const { logOrderStatusChange } = require('../utils/statusLogger');

/**
 * Ambil daftar 2 kurir beserta ringkasan ketersediaan & pesanan aktif yang sedang dikirim.
 * GET /api/couriers
 */
const getAllCouriers = async (req, res, next) => {
  try {
    const [couriers] = await promisePool.query(
      'SELECT * FROM couriers ORDER BY id ASC LIMIT 2'
    );

    const [activeDeliveries] = await promisePool.query(
      `SELECT id, order_code, courier_id, customer_name, customer_phone, delivery_address, customer_address, total_quantity, assigned_at
       FROM orders
       WHERE order_status = 'in_delivery' AND courier_id IS NOT NULL
       ORDER BY assigned_at DESC`
    );

    const [queueCountRows] = await promisePool.query(
      "SELECT COUNT(*) AS cnt FROM orders WHERE order_status = 'waiting_delivery'"
    );

    const enrichedCouriers = couriers.map((courier) => {
      const ordersForCourier = activeDeliveries.filter(o => o.courier_id === courier.id);
      return {
        ...courier,
        active_orders: ordersForCourier,
        current_order: ordersForCourier[0] || null
      };
    });

    const availableCount = enrichedCouriers.filter(c => c.status === 'Tersedia').length;
    const busyCount = enrichedCouriers.filter(c => c.status === 'Sedang Mengirim').length;

    res.json({
      success: true,
      data: enrichedCouriers,
      summary: {
        total: enrichedCouriers.length,
        available_count: availableCount,
        busy_count: busyCount,
        all_busy: availableCount === 0 && enrichedCouriers.length > 0,
        waiting_queue_count: queueCountRows[0]?.cnt || 0
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update info nama/telepon kurir (admin only)
 * PUT /api/couriers/:id
 */
const updateCourier = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Nama kurir harus diisi'
      });
    }

    const [existing] = await promisePool.query('SELECT id FROM couriers WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kurir tidak ditemukan'
      });
    }

    await promisePool.query(
      'UPDATE couriers SET name = ?, phone = ? WHERE id = ?',
      [name.trim(), phone?.trim() || null, id]
    );

    res.json({
      success: true,
      message: 'Data kurir berhasil diperbarui'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Selesaikan pengiriman aktif dari kurir agar status kurir kembali 'Tersedia'
 * dan pesanan berubah menjadi 'completed' ('Selesai').
 * PATCH /api/couriers/:id/complete
 */
const completeCourierDelivery = async (req, res, next) => {
  const connection = await promisePool.getConnection();
  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const { notes } = req.body || {};

    const [couriers] = await connection.query(
      'SELECT * FROM couriers WHERE id = ? FOR UPDATE',
      [id]
    );

    if (couriers.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Kurir tidak ditemukan'
      });
    }

    const courier = couriers[0];

    const [activeOrders] = await connection.query(
      "SELECT id, order_code, order_status FROM orders WHERE courier_id = ? AND order_status = 'in_delivery' FOR UPDATE",
      [id]
    );

    for (const ord of activeOrders) {
      await connection.query(
        "UPDATE orders SET order_status = 'completed', delivered_at = NOW() WHERE id = ?",
        [ord.id]
      );
      await logOrderStatusChange(
        ord.id,
        'order',
        ord.order_status,
        'completed',
        notes || `Pengiriman selesai oleh ${courier.name}`,
        req.user?.id || null,
        connection
      );
    }

    await connection.query(
      "UPDATE couriers SET status = 'Tersedia', current_order_id = NULL WHERE id = ?",
      [id]
    );

    await connection.commit();

    res.json({
      success: true,
      message: `${courier.name} telah menyelesaikan pengiriman dan kini berstatus Tersedia.`,
      data: {
        courier_id: parseInt(id, 10),
        completed_orders: activeOrders.map(o => o.order_code)
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

module.exports = {
  getAllCouriers,
  updateCourier,
  completeCourierDelivery
};
