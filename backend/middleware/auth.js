const jwt = require('jsonwebtoken');

/**
 * Ekstrak dan verifikasi JWT token dari header Authorization.
 * Mengembalikan decoded payload atau melempar error terstruktur.
 */
const decodeBearerToken = (authHeader) => {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const err = new Error('Token tidak ditemukan. Silakan login terlebih dahulu.');
    err.statusCode = 401;
    throw err;
  }

  const token = authHeader.substring(7);
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      const err = new Error('Sesi login telah berakhir. Silakan login kembali.');
      err.statusCode = 401;
      throw err;
    }
    const err = new Error('Token tidak valid.');
    err.statusCode = 401;
    throw err;
  }
};

/**
 * Factory middleware untuk memverifikasi token dan (opsional) memeriksa role yang diizinkan.
 */
const requireRoles = (allowedRoles = []) => (req, res, next) => {
  try {
    const decoded = decodeBearerToken(req.headers.authorization);

    if (allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
      return res.status(403).json({
        success: false,
        message: allowedRoles.includes('admin')
          ? 'Akses ditolak. Hanya admin yang diizinkan.'
          : 'Akses ditolak. Halaman ini khusus untuk pelanggan terdaftar.'
      });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Terjadi kesalahan saat verifikasi token.'
    });
  }
};

const verifyToken = requireRoles([]);
const verifyAdmin = requireRoles(['admin']);
const verifyCustomer = requireRoles(['pelanggan']);

/**
 * Middleware opsional: jika Authorization header ada, verifikasi dan pasang req.user.
 * Jika tidak ada header, lanjutkan sebagai tamu (req.user = null).
 */
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    req.user = null;
    return next();
  }

  try {
    req.user = decodeBearerToken(authHeader);
    next();
  } catch (error) {
    return res.status(error.statusCode || 401).json({
      success: false,
      message: error.message || 'Sesi tidak valid.'
    });
  }
};

module.exports = {
  verifyToken,
  verifyAdmin,
  verifyCustomer,
  optionalAuth
};
