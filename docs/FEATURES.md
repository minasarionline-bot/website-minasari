# Fitur Website Pokdakan Mina Sari

## 🌐 Fitur Public (Pengunjung/Pembeli)

### 1. Halaman Beranda
- Informasi utama Pokdakan Mina Sari
- Hero section dengan CTA
- Keunggulan layanan
- Call-to-action untuk pemesanan

### 2. Halaman Profil
- Tentang kami
- Visi dan misi
- Sejarah kelompok
- Struktur organisasi

### 3. Katalog Produk
- Daftar bibit lele tersedia
- Informasi detail produk (jenis, ukuran, harga)
- Foto produk
- Status ketersediaan

### 4. Pemesanan
**Formulir Pemesanan:**
- Data pembeli (nama, WhatsApp, alamat)
- Pilihan metode: diambil langsung / dikirim
- Alamat pengiriman (jika delivery)
- Tanggal permintaan
- Catatan tambahan

**Pemilihan Produk:**
- Pilih multiple produk dalam 1 pesanan
- Input jumlah per produk
- Validasi minimum 3.000 ekor total
- Perhitungan otomatis subtotal dan total

**Konfirmasi:**
- Ringkasan pesanan
- Total jumlah dan harga
- Generate kode pesanan unik

### 5. Cek Status Pesanan
- Input kode pesanan + nomor WhatsApp
- Tampilan detail pesanan lengkap
- Status pesanan real-time
- Status pembayaran
- Riwayat perubahan status
- Info pembayaran ditolak (jika ada)

---

## 🔐 Fitur Admin

### 1. Login & Autentikasi
- Login dengan username & password
- JWT authentication
- Session management
- Auto-logout saat token expired

### 2. Dashboard
**Statistik:**
- Total pesanan
- Pesanan menunggu konfirmasi
- Pesanan sedang diproses
- Pesanan selesai
- Pembayaran pending verifikasi
- Pendapatan hari ini
- Pendapatan bulan ini

**Tabel:**
- 10 pesanan terbaru
- Quick view status

### 3. Manajemen Produk
- Create: Tambah produk baru dengan foto
- Read: Lihat semua produk
- Update: Edit info produk & ganti foto
- Delete: Hapus produk (dengan validasi)
- Toggle status aktif/nonaktif
- Upload dan manage gambar produk

### 4. Manajemen Pesanan
**List Pesanan:**
- View semua pesanan
- Filter by status, payment status, tanggal
- Pagination
- Search by kode/nama

**Detail Pesanan:**
- Info lengkap pembeli
- Detail items yang dipesan
- Total quantity & price
- Timeline status
- Notes admin

**Update Status:**
- Pending → Confirmed/Rejected
- Processing
- Ready for pickup/delivery
- In delivery
- Received
- Completed

### 5. Verifikasi Pembayaran
**Pending Payments List:**
- Daftar pembayaran pending
- Preview bukti transfer

**Verification:**
- View bukti pembayaran full size
- Approve: set status paid
- Reject: dengan alasan penolakan
- Automatic status update ke order

### 6. Laporan
**Sales Report:**
- Total penjualan per periode
- Group by: day/month/year
- Grafik trend penjualan

**Product Report:**
- Produk terlaris
- Quantity terjual per produk
- Revenue per produk

**Order Report:**
- Daftar order lengkap
- Filter by periode & status
- Export ready data

**Summary Report:**
- Overview periode tertentu
- Total orders, revenue, quantity
- Breakdown by status
- Top products

### 7. Kelola Profil Kelompok
- Edit informasi profil
- Update tentang kami, visi, misi
- Manage sejarah
- Update struktur organisasi
- Upload images

### 8. Pengaturan
- Change password
- Update informasi admin
- System settings (future)

---

## 🔒 Keamanan

- Password hashing (bcrypt)
- JWT token authentication
- Input validation & sanitization
- File upload restrictions (type, size)
- SQL injection prevention (parameterized queries)
- XSS protection
- CORS configuration
- Helmet.js security headers

---

## 📊 Business Rules

### Pemesanan
- Minimum order: 3.000 ekor
- Multi-product dalam 1 transaksi
- Validasi ketersediaan produk
- Auto-generate kode pesanan
- Wilayah pengiriman: Jawa Tengah

### Status Flow
**Order Status:**
```
Pending → Confirmed → Processing → 
  → Ready (Pickup/Delivery) → 
  → In Delivery (if delivery) → 
  → Received → Completed
```

**Payment Status:**
```
Unpaid → Pending Verify → Paid/Rejected
```

### Verifikasi
- Manual verification by admin
- Admin bisa approve/reject pembayaran
- Customer bisa upload ulang jika rejected

---

## 📱 Responsive Design

- Desktop optimized
- Tablet friendly
- Mobile responsive
- Touch-friendly UI

---

## 🎨 UI/UX Features

- Clean & modern design
- Intuitive navigation
- Loading states
- Error messages yang jelas
- Success notifications (toast)
- Form validation real-time
- Smooth transitions
- Consistent color scheme
- Accessible components

---

## 🚀 Performance

- Fast page loads
- Optimized images
- Efficient API calls
- React Query caching
- Minimal re-renders
- Code splitting (ready)
- Lazy loading (ready)
