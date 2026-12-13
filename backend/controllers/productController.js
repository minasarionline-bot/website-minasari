const { promisePool } = require('../config/database');
const path = require('path');
const fs = require('fs');
const {
  parseBooleanFlag,
  syncProductAvailability,
  recordStockLog
} = require('../utils/stockHelper');

/**
 * Get semua produk (public - untuk katalog & admin)
 * GET /api/products
 */
const getAllProducts = async (req, res, next) => {
  try {
    const { active_only } = req.query;

    let query = 'SELECT * FROM products';
    if (active_only === 'true') {
      query += ' WHERE is_active = true';
    }
    query += ' ORDER BY type, size';

    const [products] = await promisePool.query(query);

    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get produk by ID
 * GET /api/products/:id
 */
const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [products] = await promisePool.query(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan'
      });
    }

    res.json({
      success: true,
      data: products[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create produk baru (admin only)
 * POST /api/products
 */
const createProduct = async (req, res, next) => {
  const connection = await promisePool.getConnection();
  try {
    await connection.beginTransaction();

    const { name, type, size, price, description, stok, status_ketersediaan, stock_available, is_active } = req.body;

    let image_url = null;
    if (req.file) {
      image_url = `/uploads/products/${req.file.filename}`;
    }

    const parsedStock = stok !== undefined && stok !== '' ? parseInt(stok, 10) : (parseBooleanFlag(stock_available, true) ? 10000 : 0);
    const requestedStatus = status_ketersediaan || (parseBooleanFlag(stock_available, true) ? 'Tersedia' : 'Kosong');
    const synced = syncProductAvailability(parsedStock, requestedStatus);
    const activeFlag = parseBooleanFlag(is_active, true);

    const [result] = await connection.query(
      `INSERT INTO products (name, type, size, price, stok, status_ketersediaan, description, image_url, stock_available, is_active) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        type.trim(),
        size.trim(),
        price,
        synced.stok,
        synced.status_ketersediaan,
        description || null,
        image_url,
        synced.stock_available,
        activeFlag
      ]
    );

    if (synced.stok > 0) {
      await recordStockLog(connection, {
        productId: result.insertId,
        changeType: 'masuk_pemasok',
        quantityChange: synced.stok,
        stockBefore: 0,
        stockAfter: synced.stok,
        notes: 'Stok awal saat pembuatan produk',
        changedBy: req.user?.id || null
      });
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: 'Produk berhasil ditambahkan',
      data: {
        id: result.insertId,
        name,
        type,
        size,
        price,
        stok: synced.stok,
        status_ketersediaan: synced.status_ketersediaan,
        description,
        image_url,
        stock_available: synced.stock_available,
        is_active: activeFlag
      }
    });
  } catch (error) {
    await connection.rollback();
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  } finally {
    connection.release();
  }
};

/**
 * Update produk (admin only)
 * PUT /api/products/:id
 */
const updateProduct = async (req, res, next) => {
  const connection = await promisePool.getConnection();
  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const { name, type, size, price, description, stok, status_ketersediaan, stock_available, is_active } = req.body;

    const [existing] = await connection.query(
      'SELECT * FROM products WHERE id = ? FOR UPDATE',
      [id]
    );

    if (existing.length === 0) {
      await connection.rollback();
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan'
      });
    }

    const current = existing[0];
    let image_url = current.image_url;

    if (req.file) {
      if (image_url) {
        const oldImagePath = path.join(__dirname, '..', image_url);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
      image_url = `/uploads/products/${req.file.filename}`;
    }

    const nextStock = stok !== undefined && stok !== '' ? parseInt(stok, 10) : current.stok;
    const requestedStatus = status_ketersediaan || (stock_available !== undefined
      ? (parseBooleanFlag(stock_available, true) ? 'Tersedia' : 'Kosong')
      : current.status_ketersediaan);

    const synced = syncProductAvailability(nextStock, requestedStatus);
    const activeFlag = is_active !== undefined ? parseBooleanFlag(is_active, true) : Boolean(current.is_active);

    await connection.query(
      `UPDATE products 
       SET name = ?, type = ?, size = ?, price = ?, stok = ?, status_ketersediaan = ?, description = ?, 
           image_url = ?, stock_available = ?, is_active = ?
       WHERE id = ?`,
      [
        name.trim(),
        type.trim(),
        size.trim(),
        price,
        synced.stok,
        synced.status_ketersediaan,
        description || null,
        image_url,
        synced.stock_available,
        activeFlag,
        id
      ]
    );

    const stockDelta = synced.stok - (parseInt(current.stok, 10) || 0);
    if (stockDelta !== 0) {
      await recordStockLog(connection, {
        productId: id,
        changeType: 'penyesuaian',
        quantityChange: stockDelta,
        stockBefore: current.stok,
        stockAfter: synced.stok,
        notes: 'Pembaruan melalui edit produk',
        changedBy: req.user?.id || null
      });
    }

    await connection.commit();

    res.json({
      success: true,
      message: 'Produk berhasil diperbarui'
    });
  } catch (error) {
    await connection.rollback();
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  } finally {
    connection.release();
  }
};

/**
 * Update stok masuk dari pemasok atau atur stok manual (admin only)
 * PATCH /api/products/:id/stock
 */
const updateProductStock = async (req, res, next) => {
  const connection = await promisePool.getConnection();
  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const { mode = 'add', quantity, status_ketersediaan, supplier_name, notes } = req.body;
    const qtyNum = parseInt(quantity, 10);

    const [rows] = await connection.query(
      'SELECT * FROM products WHERE id = ? FOR UPDATE',
      [id]
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan'
      });
    }

    const product = rows[0];
    const stockBefore = parseInt(product.stok, 10) || 0;
    const rawNewStock = mode === 'set' ? qtyNum : stockBefore + qtyNum;

    const requestedStatus = status_ketersediaan || (rawNewStock > 0 ? 'Tersedia' : 'Kosong');
    const synced = syncProductAvailability(rawNewStock, requestedStatus);

    await connection.query(
      `UPDATE products
       SET stok = ?, status_ketersediaan = ?, stock_available = ?
       WHERE id = ?`,
      [synced.stok, synced.status_ketersediaan, synced.stock_available, id]
    );

    const delta = synced.stok - stockBefore;
    await recordStockLog(connection, {
      productId: id,
      changeType: mode === 'add' ? 'masuk_pemasok' : 'penyesuaian',
      quantityChange: delta,
      stockBefore,
      stockAfter: synced.stok,
      supplierName: supplier_name || null,
      notes: notes || (mode === 'add' ? 'Stok masuk dari pemasok' : 'Penyesuaian total stok oleh admin'),
      changedBy: req.user?.id || null
    });

    await connection.commit();

    res.json({
      success: true,
      message: mode === 'add'
        ? `Berhasil menambahkan ${qtyNum.toLocaleString('id-ID')} ekor ke stok ${product.name}`
        : `Stok ${product.name} diperbarui menjadi ${synced.stok.toLocaleString('id-ID')} ekor`,
      data: {
        id: parseInt(id, 10),
        stok: synced.stok,
        status_ketersediaan: synced.status_ketersediaan,
        stock_available: synced.stock_available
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
 * Ubah status ketersediaan bibit secara manual dengan cepat (admin only)
 * PATCH /api/products/:id/availability
 */
const toggleProductAvailability = async (req, res, next) => {
  const connection = await promisePool.getConnection();
  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const { status_ketersediaan } = req.body;

    const [rows] = await connection.query(
      'SELECT * FROM products WHERE id = ? FOR UPDATE',
      [id]
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan'
      });
    }

    const product = rows[0];
    const currentStock = parseInt(product.stok, 10) || 0;
    const targetStatus = status_ketersediaan || (product.status_ketersediaan === 'Tersedia' ? 'Kosong' : 'Tersedia');

    if (targetStatus === 'Tersedia' && currentStock <= 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: `Stok ${product.name} saat ini 0 ekor. Tambahkan stok masuk dari pemasok terlebih dahulu sebelum menandai Tersedia.`
      });
    }

    const synced = syncProductAvailability(currentStock, targetStatus);

    await connection.query(
      'UPDATE products SET status_ketersediaan = ?, stock_available = ? WHERE id = ?',
      [synced.status_ketersediaan, synced.stock_available, id]
    );

    await recordStockLog(connection, {
      productId: id,
      changeType: 'status_manual',
      quantityChange: 0,
      stockBefore: currentStock,
      stockAfter: currentStock,
      notes: `Status ketersediaan diubah manual menjadi ${synced.status_ketersediaan}`,
      changedBy: req.user?.id || null
    });

    await connection.commit();

    res.json({
      success: true,
      message: `Status ketersediaan ${product.name} diubah menjadi ${synced.status_ketersediaan}`,
      data: {
        id: parseInt(id, 10),
        stok: synced.stok,
        status_ketersediaan: synced.status_ketersediaan,
        stock_available: synced.stock_available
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
 * Riwayat mutasi stok per produk (admin only)
 * GET /api/products/:id/stock-logs
 */
const getProductStockLogs = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [logs] = await promisePool.query(
      `SELECT l.*, u.full_name as changed_by_name
       FROM product_stock_logs l
       LEFT JOIN users u ON l.changed_by = u.id
       WHERE l.product_id = ?
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT 30`,
      [id]
    );

    res.json({
      success: true,
      data: logs
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete produk (admin only)
 * DELETE /api/products/:id
 */
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [products] = await promisePool.query(
      'SELECT image_url FROM products WHERE id = ?',
      [id]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan'
      });
    }

    const [orders] = await promisePool.query(
      'SELECT COUNT(*) as count FROM order_items WHERE product_id = ?',
      [id]
    );

    if (orders[0].count > 0) {
      return res.status(409).json({
        success: false,
        message: 'Produk tidak dapat dihapus karena sudah digunakan dalam pesanan. Anda bisa menonaktifkan produk ini.'
      });
    }

    const image_url = products[0].image_url;
    if (image_url) {
      const imagePath = path.join(__dirname, '..', image_url);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await promisePool.query('DELETE FROM products WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Produk berhasil dihapus'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Toggle status aktif produk (admin only)
 * PATCH /api/products/:id/toggle-status
 */
const toggleProductStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [products] = await promisePool.query(
      'SELECT is_active FROM products WHERE id = ?',
      [id]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Produk tidak ditemukan'
      });
    }

    const newStatus = !products[0].is_active;

    await promisePool.query(
      'UPDATE products SET is_active = ? WHERE id = ?',
      [newStatus, id]
    );

    res.json({
      success: true,
      message: `Produk berhasil ${newStatus ? 'diaktifkan' : 'dinonaktifkan'}`,
      data: { is_active: newStatus }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  updateProductStock,
  toggleProductAvailability,
  getProductStockLogs,
  deleteProduct,
  toggleProductStatus
};
