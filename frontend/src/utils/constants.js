export const MIN_ORDER_QUANTITY = parseInt(import.meta.env.VITE_MIN_ORDER_QUANTITY) || 3000;

export const ORDER_STATUS = {
  // Status awal & pembatalan
  pending:          { label: 'Menunggu Konfirmasi',         color: 'yellow', badge: 'badge-pending', icon: '⏳', step: 0 },
  waiting_delivery: { label: 'Menunggu Antrean Pengiriman', color: 'amber',  badge: 'badge-pending', icon: '🚦', step: 0 },
  rejected:         { label: 'Ditolak',                     color: 'red',    badge: 'badge-danger',  icon: '✗',  step: -1 },
  cancelled:        { label: 'Dibatalkan',                  color: 'gray',   badge: 'badge-gray',    icon: '✗',  step: -1 },
  // Alur pemenuhan
  confirmed:        { label: 'Pesanan Diterima',            color: 'blue',   badge: 'badge-info',    icon: '✓',  step: 1 },
  processing:       { label: 'Diproses',                    color: 'orange', badge: 'badge-pending', icon: '🐟', step: 2 },
  ready:            { label: 'Siap Kirim / Ambil',          color: 'teal',   badge: 'badge-success', icon: '📦', step: 3 },
  in_delivery:      { label: 'Sedang Dikirim',              color: 'indigo', badge: 'badge-info',    icon: '🚚', step: 4 },
  completed:        { label: 'Selesai',                     color: 'green',  badge: 'badge-success', icon: '🎉', step: 5 },
};

export const CUSTOMER_EDITABLE_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'ready',
  'waiting_delivery'
];

export const PAYMENT_STATUS = {
  WAITING_PAYMENT:      { label: 'Menunggu Pembayaran', color: 'yellow', badge: 'badge-pending' },
  WAITING_VERIFICATION: { label: 'Menunggu Verifikasi', color: 'blue',   badge: 'badge-info' },
  PAID:                 { label: 'Pembayaran Diterima', color: 'green',  badge: 'badge-success' },
  REJECTED:             { label: 'Pembayaran Ditolak',  color: 'red',    badge: 'badge-danger' },
  // Backward compatibility
  unpaid:               { label: 'Menunggu Pembayaran', color: 'yellow', badge: 'badge-pending' },
  pending_verify:       { label: 'Menunggu Verifikasi', color: 'blue',   badge: 'badge-info' },
  paid:                 { label: 'Pembayaran Diterima', color: 'green',  badge: 'badge-success' },
  rejected:             { label: 'Pembayaran Ditolak',  color: 'red',    badge: 'badge-danger' }
};

export const DELIVERY_METHOD = {
  pickup: 'Diambil Langsung',
  delivery: 'Dikirim'
};

export const PROFILE_SECTIONS = {
  about: 'Tentang Kami',
  vision: 'Visi',
  mission: 'Misi',
  history: 'Sejarah',
  structure: 'Struktur Organisasi'
};

/**
 * Cek apakah produk bibit lele habis / menunggu pasokan pemasok.
 */
export const isProductUnavailable = (product) => {
  if (!product) return true;
  const stok = Number(product.stok ?? (product.stock_available ? 1 : 0));
  return stok <= 0 || product.status_ketersediaan === 'Kosong' || !product.stock_available;
};
