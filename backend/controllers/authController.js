const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { promisePool } = require('../config/database');

const signUserToken = (user) =>
  jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

const serializeUser = (user) => ({
  id: user.id,
  username: user.username,
  full_name: user.full_name,
  email: user.email,
  phone: user.phone,
  address: user.address || null,
  role: user.role
});

/**
 * Login khusus Admin
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    const [users] = await promisePool.query(
      'SELECT id, username, password, full_name, email, phone, address, role FROM users WHERE username = ?',
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah'
      });
    }

    const user = users[0];
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah'
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Akun pelanggan tidak memiliki akses ke halaman Admin. Silakan login melalui portal pelanggan.'
      });
    }

    const token = signUserToken(user);
    await promisePool.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

    res.json({
      success: true,
      message: 'Login berhasil',
      data: {
        token,
        user: serializeUser(user)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Registrasi khusus Pelanggan
 * POST /api/auth/register
 */
const registerCustomer = async (req, res, next) => {
  try {
    const { username, full_name, email, phone, address, password } = req.body;
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email ? email.trim().toLowerCase() : null;
    const normalizedPhone = phone.trim();

    const [existingUsername] = await promisePool.query(
      'SELECT id FROM users WHERE LOWER(username) = ?',
      [normalizedUsername]
    );
    if (existingUsername.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Username sudah digunakan. Silakan pilih username lain.'
      });
    }

    if (normalizedEmail) {
      const [existingEmail] = await promisePool.query(
        'SELECT id FROM users WHERE LOWER(email) = ?',
        [normalizedEmail]
      );
      if (existingEmail.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Email sudah terdaftar. Silakan gunakan email lain atau login.'
        });
      }
    }

    const [existingPhone] = await promisePool.query(
      'SELECT id FROM users WHERE phone = ?',
      [normalizedPhone]
    );
    if (existingPhone.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Nomor WhatsApp sudah terdaftar. Silakan login dengan akun Anda.'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await promisePool.query(
      `INSERT INTO users (username, password, full_name, email, phone, address, role, last_login)
       VALUES (?, ?, ?, ?, ?, ?, 'pelanggan', NOW())`,
      [normalizedUsername, hashedPassword, full_name.trim(), normalizedEmail, normalizedPhone, address?.trim() || null]
    );

    const newUser = {
      id: result.insertId,
      username: normalizedUsername,
      full_name: full_name.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      address: address?.trim() || null,
      role: 'pelanggan'
    };

    const token = signUserToken(newUser);

    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil! Selamat datang di Pokdakan Mina Sari.',
      data: {
        token,
        user: serializeUser(newUser)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Login khusus Pelanggan (username, email, atau nomor HP)
 * POST /api/auth/customer/login
 */
const loginCustomer = async (req, res, next) => {
  try {
    const identifier = (req.body.identifier || req.body.username || '').trim();
    const { password } = req.body;

    const [users] = await promisePool.query(
      `SELECT id, username, password, full_name, email, phone, address, role
       FROM users
       WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?) OR phone = ?
       LIMIT 1`,
      [identifier, identifier, identifier]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Username/Email/No. WhatsApp atau password salah'
      });
    }

    const user = users[0];
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Username/Email/No. WhatsApp atau password salah'
      });
    }

    if (user.role !== 'pelanggan') {
      return res.status(403).json({
        success: false,
        message: 'Akun admin tidak dapat login di halaman pelanggan. Gunakan halaman Login Admin.'
      });
    }

    const token = signUserToken(user);
    await promisePool.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

    res.json({
      success: true,
      message: 'Login berhasil',
      data: {
        token,
        user: serializeUser(user)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get profile user yang sedang login (admin atau pelanggan)
 * GET /api/auth/profile
 */
const getProfile = async (req, res, next) => {
  try {
    const [users] = await promisePool.query(
      'SELECT id, username, full_name, email, phone, address, role, created_at, last_login FROM users WHERE id = ?',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan'
      });
    }

    res.json({
      success: true,
      data: users[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update profile user yang sedang login
 * PUT /api/auth/profile
 */
const updateProfile = async (req, res, next) => {
  try {
    const { full_name, email, phone, address } = req.body;

    if (!full_name || full_name.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Nama lengkap minimal 3 karakter'
      });
    }

    await promisePool.query(
      'UPDATE users SET full_name = ?, email = ?, phone = ?, address = ? WHERE id = ?',
      [full_name.trim(), email?.trim() || null, phone?.trim() || null, address?.trim() || null, req.user.id]
    );

    const [updated] = await promisePool.query(
      'SELECT id, username, full_name, email, phone, address, role FROM users WHERE id = ?',
      [req.user.id]
    );

    res.json({
      success: true,
      message: 'Profil berhasil diperbarui',
      data: updated[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update password user yang sedang login
 * PUT /api/auth/change-password
 */
const changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json({
        success: false,
        message: 'Password lama dan password baru harus diisi'
      });
    }

    if (new_password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password baru minimal 6 karakter'
      });
    }

    const [users] = await promisePool.query(
      'SELECT password FROM users WHERE id = ?',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan'
      });
    }

    const isPasswordValid = await bcrypt.compare(current_password, users[0].password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Password lama tidak sesuai'
      });
    }

    const hashedPassword = await bcrypt.hash(new_password, 10);

    await promisePool.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, req.user.id]
    );

    res.json({
      success: true,
      message: 'Password berhasil diubah'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  registerCustomer,
  loginCustomer,
  getProfile,
  updateProfile,
  changePassword
};
