/**
 * Utilitas bersama untuk manajemen stok bibit lele dinamis,
 * sinkronisasi status ketersediaan, dan pencatatan riwayat mutasi stok.
 */

const parseBooleanFlag = (value, defaultValue = true) => {
  if (value === undefined || value === null || value === '') return defaultValue;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const normalized = String(value).trim().toLowerCase();
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  return defaultValue;
};

/**
 * Hitung status_ketersediaan dan stock_available yang konsisten dari nilai stok.
 * Jika stok <= 0, status otomatis dipaksa menjadi 'Kosong' dan stock_available = false.
 */
const syncProductAvailability = (rawStock, requestedStatus = null) => {
  const stok = Math.max(0, parseInt(rawStock, 10) || 0);
  if (stok <= 0) {
    return {
      stok: 0,
      status_ketersediaan: 'Kosong',
      stock_available: false
    };
  }

  const status_ketersediaan = requestedStatus === 'Kosong' ? 'Kosong' : 'Tersedia';
  return {
    stok,
    status_ketersediaan,
    stock_available: status_ketersediaan === 'Tersedia'
  };
};

/**
 * Simpan catatan mutasi stok ke product_stock_logs.
 */
const recordStockLog = async (
  connection,
  {
    productId,
    changeType,
    quantityChange,
    stockBefore,
    stockAfter,
    supplierName = null,
    notes = null,
    changedBy = null
  }
) => {
  await connection.query(
    `INSERT INTO product_stock_logs
     (product_id, change_type, quantity_change, stock_before, stock_after, supplier_name, notes, changed_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      productId,
      changeType,
      quantityChange,
      stockBefore,
      stockAfter,
      supplierName || null,
      notes || null,
      changedBy || null
    ]
  );
};

/**
 * Ubah stok produk secara atomik dalam transaksi DB menggunakan row-level lock (FOR UPDATE).
 * - delta < 0: mengurangi stok (pemesanan / penambahan item edit). Memvalidasi status_ketersediaan & stok cukup.
 * - delta > 0: menambah stok (pembatalan / pengurangan item edit / pemasok masuk).
 */
const adjustProductStock = async (
  connection,
  productId,
  delta,
  {
    changeType = 'penyesuaian',
    supplierName = null,
    notes = null,
    changedBy = null,
    requireActive = true
  } = {}
) => {
  const [rows] = await connection.query(
    `SELECT id, name, type, size, price, stok, status_ketersediaan, stock_available, is_active
     FROM products WHERE id = ? FOR UPDATE`,
    [productId]
  );

  if (rows.length === 0) {
    const err = new Error(`Produk dengan ID ${productId} tidak ditemukan`);
    err.statusCode = 404;
    throw err;
  }

  const product = rows[0];
  const stockBefore = parseInt(product.stok, 10) || 0;

  if (delta < 0) {
    const qtyNeeded = Math.abs(delta);

    if (requireActive && !product.is_active) {
      const err = new Error(`Produk ${product.name} saat ini tidak aktif`);
      err.statusCode = 400;
      throw err;
    }

    if (product.status_ketersediaan === 'Kosong' || stockBefore <= 0) {
      const err = new Error(
        `Stok ${product.name} sedang habis / menunggu pasokan dari pemasok`
      );
      err.statusCode = 400;
      throw err;
    }

    if (qtyNeeded > stockBefore) {
      const err = new Error(
        `Stok ${product.name} tidak mencukupi. Tersedia: ${stockBefore.toLocaleString('id-ID')} ekor, diminta: ${qtyNeeded.toLocaleString('id-ID')} ekor`
      );
      err.statusCode = 400;
      throw err;
    }
  }

  const rawAfter = stockBefore + delta;
  const requestedStatus =
    delta > 0 && rawAfter > 0
      ? 'Tersedia'
      : product.status_ketersediaan;

  const synced = syncProductAvailability(rawAfter, requestedStatus);

  await connection.query(
    `UPDATE products
     SET stok = ?, status_ketersediaan = ?, stock_available = ?
     WHERE id = ?`,
    [synced.stok, synced.status_ketersediaan, synced.stock_available, productId]
  );

  if (delta !== 0) {
    await recordStockLog(connection, {
      productId,
      changeType,
      quantityChange: delta,
      stockBefore,
      stockAfter: synced.stok,
      supplierName,
      notes,
      changedBy
    });
  }

  return {
    ...product,
    stok: synced.stok,
    status_ketersediaan: synced.status_ketersediaan,
    stock_available: synced.stock_available
  };
};

module.exports = {
  parseBooleanFlag,
  syncProductAvailability,
  recordStockLog,
  adjustProductStock
};
