const { body, query, validationResult } = require('express-validator');

const PHONE_REGEX = /^(\+62|62|0)[0-9]{8,13}$/;

/**
 * Middleware untuk menangani hasil validasi express-validator.
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const mapped = errors.array().map(err => ({
      field: err.path,
      message: err.msg
    }));
    return res.status(400).json({
      success: false,
      message: mapped[0]?.message || 'Validasi gagal',
      errors: mapped
    });
  }

  next();
};

/**
 * Validasi login admin
 */
const validateLogin = [
  body('username')
    .trim()
    .notEmpty().withMessage('Username harus diisi')
    .isLength({ min: 3 }).withMessage('Username minimal 3 karakter'),
  body('password')
    .notEmpty().withMessage('Password harus diisi')
    .isLength({ min: 6 }).withMessage('Password minimal 6 karakter'),
  handleValidationErrors
];

/**
 * Validasi login pelanggan (menerima username/email/no HP via field identifier atau username)
 */
const validateCustomerLogin = [
  body().custom((value) => {
    const id = (value.identifier || value.username || '').trim();
    if (!id) {
      throw new Error('Username, email, atau nomor WhatsApp harus diisi');
    }
    return true;
  }),
  body('password')
    .notEmpty().withMessage('Password harus diisi')
    .isLength({ min: 6 }).withMessage('Password minimal 6 karakter'),
  handleValidationErrors
];

/**
 * Validasi registrasi akun pelanggan
 */
const validateCustomerRegister = [
  body('username')
    .trim()
    .notEmpty().withMessage('Username harus diisi')
    .isLength({ min: 3, max: 50 }).withMessage('Username harus 3–50 karakter')
    .matches(/^[a-zA-Z0-9._-]+$/).withMessage('Username hanya boleh huruf, angka, titik, garis bawah, atau tanda hubung'),
  body('full_name')
    .trim()
    .notEmpty().withMessage('Nama lengkap harus diisi')
    .isLength({ min: 3, max: 100 }).withMessage('Nama lengkap minimal 3 karakter'),
  body('email')
    .optional({ checkFalsy: true })
    .trim()
    .isEmail().withMessage('Format email tidak valid'),
  body('phone')
    .trim()
    .notEmpty().withMessage('Nomor WhatsApp aktif harus diisi')
    .matches(PHONE_REGEX).withMessage('Format nomor WhatsApp tidak valid (contoh: 081234567890)'),
  body('address')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 5 }).withMessage('Alamat minimal 5 karakter jika diisi'),
  body('password')
    .notEmpty().withMessage('Password harus diisi')
    .isLength({ min: 6 }).withMessage('Password minimal 6 karakter'),
  handleValidationErrors
];

/**
 * Validasi item array pesanan
 */
const itemsRules = [
  body('items')
    .isArray({ min: 1 }).withMessage('Pesanan harus memiliki minimal 1 produk')
    .custom((items) => {
      const totalQty = items.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 0), 0);
      if (totalQty < 3000) {
        throw new Error('Total pesanan minimal 3.000 ekor');
      }
      return true;
    }),
  body('items.*.product_id')
    .isInt({ min: 1 }).withMessage('ID produk tidak valid'),
  body('items.*.quantity')
    .isInt({ min: 1 }).withMessage('Jumlah bibit harus minimal 1 ekor')
];

/**
 * Validasi pembuatan pesanan baru
 */
const validateOrder = [
  body('customer_name')
    .trim()
    .notEmpty().withMessage('Nama pelanggan harus diisi')
    .isLength({ min: 3 }).withMessage('Nama minimal 3 karakter'),
  body('customer_phone')
    .trim()
    .notEmpty().withMessage('Nomor WhatsApp harus diisi')
    .matches(PHONE_REGEX).withMessage('Format nomor telepon tidak valid'),
  body('customer_address')
    .trim()
    .notEmpty().withMessage('Alamat harus diisi'),
  body('delivery_method')
    .isIn(['pickup', 'delivery']).withMessage('Metode pengambilan tidak valid'),
  body('delivery_address')
    .if(body('delivery_method').equals('delivery'))
    .trim()
    .notEmpty().withMessage('Alamat pengiriman harus diisi untuk metode delivery'),
  body('requested_date')
    .optional({ checkFalsy: true })
    .isISO8601().withMessage('Format tanggal tidak valid'),
  ...itemsRules,
  handleValidationErrors
];

/**
 * Validasi perubahan pesanan mandiri oleh pelanggan
 * (hanya metode pengambilan, alamat pengiriman, estimasi tanggal, dan catatan)
 */
const validateOrderUpdate = [
  body('items')
    .not().exists().withMessage('Daftar dan jumlah bibit tidak dapat diubah. Anda hanya dapat mengubah metode pengambilan, estimasi tanggal, dan catatan.'),
  body('delivery_method')
    .optional()
    .isIn(['pickup', 'delivery']).withMessage('Metode pengambilan tidak valid'),
  body('delivery_address')
    .optional({ nullable: true })
    .trim(),
  body('requested_date')
    .optional({ checkFalsy: true })
    .isISO8601().withMessage('Format tanggal tidak valid'),
  body('notes')
    .optional({ nullable: true })
    .trim(),
  handleValidationErrors
];

/**
 * Validasi produk
 */
const validateProduct = [
  body('name')
    .trim()
    .notEmpty().withMessage('Nama produk harus diisi'),
  body('type')
    .trim()
    .notEmpty().withMessage('Jenis lele harus diisi'),
  body('size')
    .trim()
    .notEmpty().withMessage('Ukuran harus diisi'),
  body('price')
    .isFloat({ min: 0 }).withMessage('Harga harus berupa angka positif'),
  body('stok')
    .optional()
    .isInt({ min: 0 }).withMessage('Stok harus berupa bilangan bulat non-negatif'),
  body('status_ketersediaan')
    .optional()
    .isIn(['Tersedia', 'Kosong']).withMessage('Status ketersediaan harus Tersedia atau Kosong'),
  body('description')
    .optional()
    .trim(),
  handleValidationErrors
];

/**
 * Validasi pembaruan stok dari pemasok / penyesuaian manual
 */
const validateStockUpdate = [
  body('mode')
    .optional()
    .isIn(['add', 'set']).withMessage('Mode stok harus add atau set'),
  body('quantity')
    .isInt({ min: 0 }).withMessage('Jumlah stok harus berupa bilangan bulat minimal 0'),
  body('status_ketersediaan')
    .optional()
    .isIn(['Tersedia', 'Kosong']).withMessage('Status ketersediaan harus Tersedia atau Kosong'),
  body('supplier_name')
    .optional({ checkFalsy: true })
    .trim(),
  body('notes')
    .optional({ checkFalsy: true })
    .trim(),
  handleValidationErrors
];

/**
 * Validasi update status pesanan (termasuk antrean & pengiriman kurir)
 */
const validateOrderStatus = [
  body('order_status')
    .isIn([
      'pending', 'confirmed', 'rejected', 'cancelled',
      'processing', 'ready', 'waiting_delivery', 'in_delivery', 'completed',
      'ready_pickup', 'ready_delivery', 'received'
    ])
    .withMessage('Status pesanan tidak valid'),
  body('courier_id')
    .optional({ nullable: true })
    .isInt({ min: 1 }).withMessage('ID kurir tidak valid'),
  body('notes')
    .optional({ nullable: true })
    .trim(),
  handleValidationErrors
];

/**
 * Validasi verifikasi pembayaran
 */
const validatePaymentVerification = [
  body('verification_status')
    .isIn(['approved', 'rejected', 'PAID', 'REJECTED'])
    .withMessage('Status verifikasi tidak valid (pilih disetujui / ditolak)'),
  body('rejection_reason')
    .if(body('verification_status').custom(val => val === 'rejected' || val === 'REJECTED'))
    .trim()
    .notEmpty().withMessage('Alasan penolakan harus diisi jika pembayaran ditolak'),
  handleValidationErrors
];

/**
 * Validasi pemeriksaan pesanan publik
 */
const validateOrderCheck = [
  query('order_code')
    .trim()
    .notEmpty().withMessage('Kode pesanan harus diisi'),
  query('customer_phone')
    .optional()
    .trim(),
  handleValidationErrors
];

module.exports = {
  validateLogin,
  validateCustomerLogin,
  validateCustomerRegister,
  validateProduct,
  validateStockUpdate,
  validateOrder,
  validateOrderUpdate,
  validateOrderStatus,
  validatePaymentVerification,
  validateOrderCheck
};
