const { promisePool } = require('../config/database');

/**
 * Get semua konten profil (public)
 * GET /api/profile
 */
const getAllProfile = async (req, res, next) => {
  try {
    const { section, active_only } = req.query;

    let query = 'SELECT * FROM profile WHERE 1=1';
    const params = [];

    if (section) {
      query += ' AND section = ?';
      params.push(section);
    }

    if (active_only === 'true') {
      query += ' AND is_active = true';
    }

    query += ' ORDER BY display_order ASC, id ASC';

    const [profiles] = await promisePool.query(query, params);

    res.json({
      success: true,
      data: profiles
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get profile by ID (public)
 * GET /api/profile/:id
 */
const getProfileById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [profiles] = await promisePool.query(
      'SELECT * FROM profile WHERE id = ?',
      [id]
    );

    if (profiles.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Konten profil tidak ditemukan'
      });
    }

    res.json({
      success: true,
      data: profiles[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create konten profil baru (admin only)
 * POST /api/profile
 */
const createProfile = async (req, res, next) => {
  try {
    const { section, title, content, image_url, display_order, is_active } = req.body;

    if (!title || !title.trim() || !content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Judul dan konten profil wajib diisi.'
      });
    }

    const [result] = await promisePool.query(
      'INSERT INTO profile (section, title, content, image_url, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [
        section || 'about',
        title.trim(),
        content.trim(),
        image_url || null,
        display_order || 0,
        is_active === false ? 0 : 1
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Konten profil berhasil ditambahkan',
      data: {
        id: result.insertId
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update konten profil (admin only)
 * PUT /api/profile/:id
 */
const updateProfile = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { section, title, content, image_url, display_order, is_active } = req.body;

    const [profiles] = await promisePool.query(
      'SELECT id FROM profile WHERE id = ?',
      [id]
    );

    if (profiles.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Konten profil tidak ditemukan'
      });
    }

    await promisePool.query(
      'UPDATE profile SET section = ?, title = ?, content = ?, image_url = ?, display_order = ?, is_active = ? WHERE id = ?',
      [section, title, content, image_url || null, display_order || 0, is_active !== false, id]
    );

    res.json({
      success: true,
      message: 'Konten profil berhasil diperbarui'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete konten profil (admin only)
 * DELETE /api/profile/:id
 */
const deleteProfile = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [profiles] = await promisePool.query(
      'SELECT id FROM profile WHERE id = ?',
      [id]
    );

    if (profiles.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Konten profil tidak ditemukan'
      });
    }

    await promisePool.query('DELETE FROM profile WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Konten profil berhasil dihapus'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllProfile,
  getProfileById,
  createProfile,
  updateProfile,
  deleteProfile
};
