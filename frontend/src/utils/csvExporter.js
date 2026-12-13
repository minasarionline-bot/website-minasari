/**
 * csvExporter.js
 * Utilitas untuk mengekspor laporan bisnis Pokdakan Mina Sari
 * dalam SATU file CSV terpadu yang rapi, terstruktur, kompatibel dengan Microsoft Excel,
 * serta dilengkapi metadata header, ringkasan eksekutif, rekap produk, rekap berkala,
 * dan buku besar rincian transaksi lengkap.
 */

import { formatDateTime, formatDate } from './formatters.js';
import { ORDER_STATUS, PAYMENT_STATUS, DELIVERY_METHOD } from './constants.js';

/**
 * Escape string sesuai standar RFC 4180
 */
export const escapeCSV = (val) => {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r') || str.includes(';')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * Format satu baris CSV dari array kolom
 */
export const toCSVLine = (cells) => {
  return cells.map(escapeCSV).join(',');
};

/**
 * Trigger download file CSV dengan encoding UTF-8 + BOM (\uFEFF)
 * agar Microsoft Excel di Windows dapat membaca karakter Rupiah, teks, dan aksen tanpa rusak
 */
export const downloadCSV = (filename, content) => {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Format label filter periode
 */
const getPeriodeLabel = (dateFilter) => {
  if (dateFilter?.start_date && dateFilter?.end_date) {
    return `${dateFilter.start_date} s/d ${dateFilter.end_date}`;
  } else if (dateFilter?.start_date) {
    return `Mulai ${dateFilter.start_date} s/d Sekarang`;
  } else if (dateFilter?.end_date) {
    return `Sampai dengan ${dateFilter.end_date}`;
  }
  return 'Semua Periode (Keseluruhan)';
};

// ============================================================================
// SATU FILE MASTER: LAPORAN REKAPITULASI BISNIS TERPADU (UNIFIED MASTER CSV)
// ============================================================================
export const exportUnifiedMasterReportCSV = ({
  sales = [],
  productStats = [],
  orders = [],
  summary = {},
  dateFilter = {}
}) => {
  const lines = [];

  // ── HEADER INFORMASI LAPORAN ──────────────────────────────────────────────
  lines.push(toCSVLine(['LAPORAN REKAPITULASI BISNIS & PENJUALAN LENGKAP']));
  lines.push(toCSVLine(['POKDAKAN MINA SARI - BUDIDAYA LELE MUTIARA']));
  lines.push(toCSVLine(['Sistem Informasi Manajemen Budidaya & Transaksi Bibit Lele']));
  lines.push(toCSVLine(['']));
  lines.push(toCSVLine(['Periode Filter', getPeriodeLabel(dateFilter)]));
  lines.push(toCSVLine(['Grup Waktu', dateFilter?.group_by === 'month' ? 'Bulanan' : dateFilter?.group_by === 'year' ? 'Tahunan' : 'Harian (Tanggal)']));
  lines.push(toCSVLine(['Tanggal & Waktu Ekspor', formatDateTime(new Date())]));
  lines.push(toCSVLine(['Penerbit Laporan', 'Admin Pokdakan Mina Sari']));
  lines.push(toCSVLine(['Status Validitas Data', 'Resmi Terverifikasi Sistem']));
  lines.push(toCSVLine(['']));

  // ── BAGIAN 1: RINGKASAN EKSEKUTIF (KEY METRICS) ───────────────────────────
  const totalRev = summary.total_revenue ?? sales.reduce((a, s) => a + parseFloat(s.total_revenue || 0), 0);
  const paidRev = summary.paid_revenue ?? sales.reduce((a, s) => a + parseFloat(s.paid_revenue || 0), 0);
  const totalFish = summary.total_fish ?? sales.reduce((a, s) => a + parseInt(s.total_fish || 0), 0);
  const totalOrders = summary.total_orders ?? sales.reduce((a, s) => a + parseInt(s.total_orders || 0), 0);
  const completedOrders = sales.reduce((a, s) => a + parseInt(s.completed_orders || 0), 0);

  lines.push(toCSVLine(['=== BAGIAN 1: RINGKASAN KINERJA EKSEKUTIF ===']));
  lines.push(toCSVLine(['Indikator Metrik', 'Nilai Angka', 'Keterangan']));
  lines.push(toCSVLine(['Total Nilai Transaksi Masuk (Rp)', Math.round(totalRev), 'Nilai kotor akumulasi seluruh pesanan']));
  lines.push(toCSVLine(['Total Pendapatan Terbayar Lunas (Rp)', Math.round(paidRev), 'Pembayaran berhasil diverifikasi (PAID)']));
  lines.push(toCSVLine(['Total Bibit Lele Terjual (Ekor)', totalFish, 'Total kuantitas benih lele mutiara keluar']));
  lines.push(toCSVLine(['Total Transaksi Pesanan', totalOrders, 'Jumlah transaksi pesanan pelanggan']));
  lines.push(toCSVLine(['Total Pesanan Selesai / Terkirim', completedOrders, 'Pesanan selesai sampai ke tangan pelanggan']));
  lines.push(toCSVLine(['']));

  // ── BAGIAN 2: PERFORMA PENJUALAN PER PRODUK BIBIT ─────────────────────────
  const totalSoldFish = productStats.reduce((a, p) => a + parseInt(p.total_quantity_sold || 0), 0);
  const totalProductRev = productStats.reduce((a, p) => a + parseFloat(p.total_revenue || 0), 0);
  const totalProductOrders = productStats.reduce((a, p) => a + parseInt(p.order_count || 0), 0);

  lines.push(toCSVLine(['=== BAGIAN 2: PERFORMA PENJUALAN PRODUK BIBIT LELE ===']));
  lines.push(toCSVLine([
    'No',
    'Nama Produk',
    'Kategori',
    'Ukuran Benih',
    'Harga Terkini (Rp/Ekor)',
    'Frekuensi Pesanan',
    'Total Kuantitas Terjual (Ekor)',
    'Total Pendapatan (Rp)',
    'Kontribusi Omset (%)'
  ]));

  if (productStats.length === 0) {
    lines.push(toCSVLine(['-', 'Tidak ada data penjualan produk pada periode ini', '-', '-', 0, 0, 0, 0, '0%']));
  } else {
    productStats.forEach((prod, idx) => {
      const prodRev = parseFloat(prod.total_revenue || 0);
      const share = totalProductRev > 0 ? ((prodRev / totalProductRev) * 100).toFixed(1) + '%' : '0%';
      lines.push(toCSVLine([
        idx + 1,
        prod.name,
        prod.type,
        prod.size,
        Math.round(parseFloat(prod.current_price || 0)),
        parseInt(prod.order_count || 0),
        parseInt(prod.total_quantity_sold || 0),
        Math.round(prodRev),
        share
      ]));
    });

    lines.push(toCSVLine([
      '',
      'TOTAL PRODUK',
      '-',
      '-',
      '-',
      totalProductOrders,
      totalSoldFish,
      Math.round(totalProductRev),
      '100%'
    ]));
  }
  lines.push(toCSVLine(['']));

  // ── BAGIAN 3: REKAPITULASI PENJUALAN BERKALA (TIMELINE) ───────────────────
  lines.push(toCSVLine(['=== BAGIAN 3: REKAPITULASI PENJUALAN BERKALA ===']));
  lines.push(toCSVLine([
    'No',
    'Periode Tanggal',
    'Pesanan Masuk',
    'Bibit Terjual (Ekor)',
    'Total Nilai Transaksi (Rp)',
    'Pendapatan Terbayar Lunas (Rp)',
    'Pesanan Selesai'
  ]));

  if (sales.length === 0) {
    lines.push(toCSVLine(['-', 'Tidak ada data rekapitulasi berkala pada periode ini', 0, 0, 0, 0, 0]));
  } else {
    sales.forEach((row, idx) => {
      lines.push(toCSVLine([
        idx + 1,
        row.date,
        parseInt(row.total_orders || 0),
        parseInt(row.total_fish || 0),
        Math.round(parseFloat(row.total_revenue || 0)),
        Math.round(parseFloat(row.paid_revenue || 0)),
        parseInt(row.completed_orders || 0)
      ]));
    });

    lines.push(toCSVLine([
      '',
      'TOTAL BERKALA',
      totalOrders,
      totalFish,
      Math.round(totalRev),
      Math.round(paidRev),
      completedOrders
    ]));
  }
  lines.push(toCSVLine(['']));

  // ── BAGIAN 4: BUKU BESAR RINCIAN TRANSAKSI SELURUH PESANAN ────────────────
  const totalOrdersQty = orders.reduce((a, o) => a + parseInt(o.total_quantity || 0), 0);
  const totalOrdersPrice = orders.reduce((a, o) => a + parseFloat(o.total_price || 0), 0);
  const totalOrdersFinal = orders.reduce((a, o) => a + parseFloat(o.final_amount || o.total_price || 0), 0);

  lines.push(toCSVLine(['=== BAGIAN 4: BUKU BESAR RINCIAN TRANSAKSI PESANAN ===']));
  lines.push(toCSVLine([
    'No',
    'Kode Pesanan',
    'Waktu Pemesanan',
    'Nama Pelanggan',
    'No. WhatsApp',
    'Metode Pengiriman',
    'Tanggal Permintaan',
    'Rincian Bibit Dipesan',
    'Total Kuantitas (Ekor)',
    'Nilai Pesanan (Rp)',
    'Kode Unik',
    'Total Tagihan Final (Rp)',
    'Metode Pembayaran',
    'Status Pemenuhan Pesanan',
    'Status Pembayaran',
    'Alamat Pengiriman',
    'Alamat Pelanggan'
  ]));

  if (orders.length === 0) {
    lines.push(toCSVLine(['-', 'Tidak ada transaksi pesanan ditemukan', '-', '-', '-', '-', '-', '-', 0, 0, 0, 0, '-', '-', '-', '-', '-']));
  } else {
    orders.forEach((o, idx) => {
      const orderStatusLabel = ORDER_STATUS[o.order_status]?.label || o.order_status;
      const paymentStatusLabel = PAYMENT_STATUS[o.payment_status]?.label || o.payment_status;
      const deliveryLabel = DELIVERY_METHOD[o.delivery_method] || o.delivery_method;

      lines.push(toCSVLine([
        idx + 1,
        o.order_code,
        o.created_at || '-',
        o.customer_name,
        o.customer_phone ? `'${o.customer_phone}` : '-', // Format kutip agar angka 0 tidak terpotong oleh Excel
        deliveryLabel,
        o.requested_date || '-',
        o.items_detail || '-',
        parseInt(o.total_quantity || 0),
        Math.round(parseFloat(o.total_price || 0)),
        parseInt(o.unique_code || 0),
        Math.round(parseFloat(o.final_amount || o.total_price || 0)),
        o.payment_method === 'qris' ? 'QRIS' : 'Transfer Bank',
        orderStatusLabel,
        paymentStatusLabel,
        o.delivery_address || '-',
        o.customer_address || '-'
      ]));
    });

    lines.push(toCSVLine([
      '',
      'TOTAL SELURUH TRANSAKSI',
      '-',
      `${orders.length} Transaksi Pelanggan`,
      '-',
      '-',
      '-',
      '-',
      totalOrdersQty,
      Math.round(totalOrdersPrice),
      '-',
      Math.round(totalOrdersFinal),
      '-',
      '-',
      '-',
      '-',
      '-'
    ]));
  }
  lines.push(toCSVLine(['']));

  // ── CATATAN KAKI DOKUMEN ──────────────────────────────────────────────────
  lines.push(toCSVLine(['=== CATATAN & PENGESAHAN ===']));
  lines.push(toCSVLine(['Keterangan', 'Dokumen rekapitulasi bisnis ini digenerate secara otomatis melalui Sistem Informasi Pokdakan Mina Sari.']));
  lines.push(toCSVLine(['Pusat Budidaya', 'Kelompok Pembudidaya Ikan Mina Sari - Jawa Tengah, Indonesia']));

  const dateTag = new Date().toISOString().split('T')[0];
  downloadCSV(`Laporan_Lengkap_MinaSari_${dateTag}.csv`, lines.join('\r\n'));
};

// Alias ekspor untuk halaman pesanan
export const exportOrdersReportCSV = ({ orders = [], dateFilter = {} }) => {
  exportUnifiedMasterReportCSV({
    orders,
    dateFilter
  });
};

