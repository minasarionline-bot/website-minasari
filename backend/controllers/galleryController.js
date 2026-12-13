const { promisePool } = require('../config/database');
const path = require('path');
const fs = require('fs');

/**
 * Get all gallery images (public)
 * GET /api/gallery
 */
const getAllGallery = async (req, res, next) => {
  try {
    const { category, active_only } = req.query;

    let query = 'SELECT * FROM gallery WHERE 1=1';
    const params = [];

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (active_only === 'true') {
      query += ' AND is_active = true';
    }

    query += ' ORDER BY display_order ASC, created_at DESC';

    const [gallery] = await promisePool.query(query, params);

    res.json({
      success: true,
      data: gallery
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get gallery by ID
 * GET /api/gallery/:id
 */
const getGalleryById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [gallery] = await promisePool.query(
      'SELECT * FROM gallery WHERE id = ?',
      [id]
    );

    if (gallery.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Foto tidak ditemukan'
      });
    }

    res.json({
      success: true,
      data: gallery[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create gallery item (admin only)
 * POST /api/gallery
 */
const createGallery = async (req, res, next) => {
  try {
    const { title, description, category, display_order } = req.body;
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Foto harus diupload'
      });
    }

    const image_url = `/uploads/gallery/${req.file.filename}`;

    const [result] = await promisePool.query(
      'INSERT INTO gallery (title, description, image_url, category, display_order) VALUES (?, ?, ?, ?, ?)',
      [title, description || null, image_url, category || 'kegiatan', display_order || 0]
    );

    res.status(201).json({
      success: true,
      message: 'Foto berhasil ditambahkan',
      data: {
        id: result.insertId,
        title,
        image_url,
        category
      }
    });
  } catch (error) {
    // Hapus file jika ada error
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

/**
 * Update gallery item (admin only)
 * PUT /api/gallery/:id
 */
const updateGallery = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, category, display_order, is_active } = req.body;

    // Cek gallery exists
    const [existing] = await promisePool.query(
      'SELECT image_url FROM gallery WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({
        success: false,
        message: 'Foto tidak ditemukan'
      });
    }

    let image_url = existing[0].image_url;
    
    // Jika ada upload gambar baru
    if (req.file) {
      // Hapus gambar lama jika ada
      if (image_url) {
        const oldImagePath = path.join(__dirname, '..', image_url);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
      image_url = `/uploads/gallery/${req.file.filename}`;
    }

    await promisePool.query(
      `UPDATE gallery 
       SET title = ?, description = ?, image_url = ?, category = ?, 
           display_order = ?, is_active = ?
       WHERE id = ?`,
      [
        title,
        description || null,
        image_url,
        category || 'kegiatan',
        display_order || 0,
        is_active !== false,
        id
      ]
    );

    res.json({
      success: true,
      message: 'Foto berhasil diperbarui'
    });
  } catch (error) {
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

/**
 * Delete gallery item (admin only)
 * DELETE /api/gallery/:id
 */
const deleteGallery = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [gallery] = await promisePool.query(
      'SELECT image_url FROM gallery WHERE id = ?',
      [id]
    );

    if (gallery.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Foto tidak ditemukan'
      });
    }

    // Hapus gambar
    const image_url = gallery[0].image_url;
    if (image_url) {
      const imagePath = path.join(__dirname, '..', image_url);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await promisePool.query('DELETE FROM gallery WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Foto berhasil dihapus'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Toggle gallery status (admin only)
 * PATCH /api/gallery/:id/toggle-status
 */
const toggleGalleryStatus = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [gallery] = await promisePool.query(
      'SELECT is_active FROM gallery WHERE id = ?',
      [id]
    );

    if (gallery.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Foto tidak ditemukan'
      });
    }

    const newStatus = !gallery[0].is_active;

    await promisePool.query(
      'UPDATE gallery SET is_active = ? WHERE id = ?',
      [newStatus, id]
    );

    res.json({
      success: true,
      message: `Foto berhasil ${newStatus ? 'diaktifkan' : 'dinonaktifkan'}`,
      data: { is_active: newStatus }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllGallery,
  getGalleryById,
  createGallery,
  updateGallery,
  deleteGallery,
  toggleGalleryStatus
};
