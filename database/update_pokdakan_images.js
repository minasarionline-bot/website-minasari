/**
 * update_pokdakan_images.js
 * Migrates products, profile, gallery, and site_settings
 * to use the real Pokdakan Mina Sari photos.
 */

const path = require('path');
require(path.join(__dirname, '../backend/node_modules/dotenv')).config({
  path: path.join(__dirname, '../backend/.env')
});
const mysql = require(path.join(__dirname, '../backend/node_modules/mysql2/promise'));

async function run() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'minasari_db'
  });

  console.log('✅ Terhubung ke database:', process.env.DB_NAME || 'minasari_db');

  try {
    // ─── 1. PRODUCTS ────────────────────────────────────────────────────────
    console.log('\n📦 Update tabel products...');

    await conn.execute(
      `UPDATE products SET image_url = ? WHERE id = 1`,
      ['/uploads/products/product-lele-3-5cm.jpg']
    );
    console.log('  ✓ Produk ID 1 (3,5 cm) → product-lele-3-5cm.jpg');

    await conn.execute(
      `UPDATE products SET image_url = ? WHERE id = 2`,
      ['/uploads/products/product-lele-4-6cm.jpg']
    );
    console.log('  ✓ Produk ID 2 (4,6 cm) → product-lele-4-6cm.jpg');

    // ─── 2. PROFILE ─────────────────────────────────────────────────────────
    console.log('\n👤 Update tabel profile...');

    await conn.execute(
      `UPDATE profile SET image_url = ? WHERE section = 'about'`,
      ['/uploads/gallery/kegiatan-pengecekan-kolam-pengurus.jpg']
    );
    console.log('  ✓ Profil "about" → kegiatan-pengecekan-kolam-pengurus.jpg');

    await conn.execute(
      `UPDATE profile SET image_url = ? WHERE section = 'history'`,
      ['/uploads/gallery/kegiatan-panen-sortir-kolam-semen.jpg']
    );
    console.log('  ✓ Profil "history" → kegiatan-panen-sortir-kolam-semen.jpg');

    // ─── 3. SITE SETTINGS ───────────────────────────────────────────────────
    console.log('\n⚙️  Update tabel site_settings...');

    await conn.execute(
      `UPDATE site_settings SET setting_value = ? WHERE setting_key = 'hero_bg_image'`,
      ['/uploads/backgrounds/hero-bg-minasari.jpg']
    );
    console.log('  ✓ hero_bg_image → hero-bg-minasari.jpg');

    // ─── 4. GALLERY ─────────────────────────────────────────────────────────
    console.log('\n🖼️  Repopulate tabel gallery...');

    // Clear existing gallery data
    await conn.execute(`DELETE FROM gallery`);
    console.log('  ✓ Gallery lama dihapus');

    // Reset auto-increment
    await conn.execute(`ALTER TABLE gallery AUTO_INCREMENT = 1`);

    const galleryItems = [
      // Kegiatan
      {
        title: 'Pengecekan Rutin Kualitas Kolam Terpal',
        description: 'Pengurus Pokdakan melakukan pengecekan langsung kondisi air dan pertumbuhan benih di kolam terpal merah.',
        image_url: '/uploads/gallery/kegiatan-pengecekan-kolam-pengurus.jpg',
        category: 'kegiatan',
        is_active: 1,
        sort_order: 1
      },
      {
        title: 'Pengukuran Parameter Air & TDS Digital',
        description: 'Anggota pokdakan menggunakan alat digital untuk mengukur kadar TDS dan pH air kolam demi memastikan kualitas optimal.',
        image_url: '/uploads/gallery/pengujian-kualitas-air-digital.jpg',
        category: 'kegiatan',
        is_active: 1,
        sort_order: 2
      },
      {
        title: 'Gotong Royong Sortir & Panen Benih',
        description: 'Para anggota bekerja sama melakukan panen dan sortir benih lele mutiara dari kolam semen secara bergotong-royong.',
        image_url: '/uploads/gallery/kegiatan-panen-sortir-kolam-semen.jpg',
        category: 'kegiatan',
        is_active: 1,
        sort_order: 3
      },
      {
        title: 'Grading Ukuran Benih Lele Mutiara',
        description: 'Proses grading manual untuk memisahkan benih berdasarkan ukuran sehingga keseragaman ukuran terjamin sebelum pengiriman.',
        image_url: '/uploads/gallery/proses-sortir-grading-benih.jpg',
        category: 'kegiatan',
        is_active: 1,
        sort_order: 4
      },
      // Produk
      {
        title: 'Benih Lele Mutiara Grade A Siap Tebar',
        description: 'Benih lele mutiara aktif dan lincah dalam ember merah, menandakan kondisi prima dan kesiapan tebar ke kolam pembesaran.',
        image_url: '/uploads/gallery/bibit-lele-mutiara-segar-ember.jpg',
        category: 'produk',
        is_active: 1,
        sort_order: 5
      },
      {
        title: 'Pengemasan Jeriken Oksigen Siap Kirim',
        description: 'Metode pengemasan jeriken ber-oksigen untuk menjaga kelangsungan hidup benih selama pengiriman ke berbagai wilayah Jawa Tengah.',
        image_url: '/uploads/gallery/packing-pengiriman-jeriken-lele.jpg',
        category: 'produk',
        is_active: 1,
        sort_order: 6
      },
      // Dokumentasi
      {
        title: 'Fasilitas Kolam Terpal Beratap Paranet',
        description: 'Deretan kolam terpal biru berlindung di bawah jaring paranet untuk menjaga suhu air dan melindungi benih dari sengatan matahari langsung.',
        image_url: '/uploads/gallery/deretan-kolam-terpal-paranet.jpg',
        category: 'dokumentasi',
        is_active: 1,
        sort_order: 7
      },
      {
        title: 'Unit Kolam Bulat Bioflok Rangka Wiremesh',
        description: 'Kolam budidaya bioflok berbentuk bulat dengan rangka wiremesh dan terpal sebagai teknologi budi daya lele masa kini yang efisien.',
        image_url: '/uploads/gallery/kolam-bulat-bioflok-1.jpg',
        category: 'dokumentasi',
        is_active: 1,
        sort_order: 8
      },
      {
        title: 'Sistem Sirkulasi Air Kolam Bulat',
        description: 'Tampak atas kolam bulat bioflok dengan sistem sirkulasi air aktif untuk menjaga kadar oksigen dan kebersihan media budidaya.',
        image_url: '/uploads/gallery/kolam-bulat-bioflok-2.jpg',
        category: 'dokumentasi',
        is_active: 1,
        sort_order: 9
      }
    ];

    // Check gallery columns
    const [cols] = await conn.execute(`DESCRIBE gallery`);
    const colNames = cols.map(c => c.Field);
    console.log('  Kolom gallery:', colNames.join(', '));

    const hasIsActive = colNames.includes('is_active');
    const hasSortOrder = colNames.includes('sort_order');

    for (const item of galleryItems) {
      if (hasIsActive && hasSortOrder) {
        await conn.execute(
          `INSERT INTO gallery (title, description, image_url, category, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
          [item.title, item.description, item.image_url, item.category, item.is_active, item.sort_order]
        );
      } else if (hasIsActive) {
        await conn.execute(
          `INSERT INTO gallery (title, description, image_url, category, is_active) VALUES (?, ?, ?, ?, ?)`,
          [item.title, item.description, item.image_url, item.category, item.is_active]
        );
      } else {
        await conn.execute(
          `INSERT INTO gallery (title, description, image_url, category) VALUES (?, ?, ?, ?)`,
          [item.title, item.description, item.image_url, item.category]
        );
      }
      console.log(`  ✓ Galeri: "${item.title}" [${item.category}]`);
    }

    // ─── Verify ─────────────────────────────────────────────────────────────
    console.log('\n🔍 Verifikasi hasil...');

    const [products] = await conn.execute(`SELECT id, name, image_url FROM products`);
    products.forEach(p => console.log(`  products: [${p.id}] ${p.name} → ${p.image_url}`));

    const [profiles] = await conn.execute(`SELECT section, image_url FROM profile WHERE image_url IS NOT NULL`);
    profiles.forEach(p => console.log(`  profile: [${p.section}] → ${p.image_url}`));

    const [setting] = await conn.execute(`SELECT setting_value FROM site_settings WHERE setting_key = 'hero_bg_image'`);
    console.log(`  hero_bg_image → ${setting[0]?.setting_value}`);

    const [gallery] = await conn.execute(`SELECT COUNT(*) as cnt FROM gallery`);
    console.log(`  gallery: ${gallery[0].cnt} foto tersimpan`);

    console.log('\n🎉 Semua data berhasil diperbarui!');
  } catch (err) {
    console.error('❌ Error:', err.message);
    throw err;
  } finally {
    await conn.end();
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
