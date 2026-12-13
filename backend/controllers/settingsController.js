const { promisePool } = require('../config/database');
const fs = require('fs');
const path = require('path');

/**
 * Get all site settings (public)
 * GET /api/settings
 */
const getSettings = async (req, res, next) => {
  try {
    const [rows] = await promisePool.query('SELECT setting_key, setting_value, setting_group FROM site_settings');
    
    // Transform rows to an easy key-value map
    const settings = {};
    rows.forEach(row => {
      settings[row.setting_key] = row.setting_value;
    });

    res.json({
      success: true,
      data: settings,
      raw: rows
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update site settings (admin only)
 * PUT /api/settings
 */
const updateSettings = async (req, res, next) => {
  try {
    const settings = req.body; // e.g. { hero_title: '...', hero_subtitle: '...', hero_bg_image: '...' }

    for (const [key, value] of Object.entries(settings)) {
      await promisePool.query(
        `INSERT INTO site_settings (setting_key, setting_value)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, value]
      );
    }

    res.json({
      success: true,
      message: 'Pengaturan berhasil diperbarui'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Upload hero background image (admin only)
 * POST /api/settings/hero-background
 */
const uploadHeroBackground = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File gambar background harus diupload'
      });
    }

    const image_url = `/uploads/backgrounds/${req.file.filename}`;

    // Get previous background to delete old local file if necessary
    const [prev] = await promisePool.query(
      'SELECT setting_value FROM site_settings WHERE setting_key = "hero_bg_image"'
    );

    if (prev.length > 0 && prev[0].setting_value && prev[0].setting_value.startsWith('/uploads/backgrounds/')) {
      const oldFilePath = path.join(__dirname, '..', prev[0].setting_value);
      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }
    }

    // Save setting
    await promisePool.query(
      `INSERT INTO site_settings (setting_key, setting_value, setting_group)
       VALUES ('hero_bg_image', ?, 'hero')
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [image_url]
    );

    res.json({
      success: true,
      message: 'Gambar background hero berhasil diperbarui',
      data: {
        image_url
      }
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

module.exports = {
  getSettings,
  updateSettings,
  uploadHeroBackground
};
