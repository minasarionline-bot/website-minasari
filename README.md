# Website Pokdakan Mina Sari

Website profil dan pemesanan bibit lele untuk Pokdakan Mina Sari.

## Fitur Utama

### Untuk Pengunjung/Pembeli:
- Melihat profil kelompok dan katalog bibit lele
- Melakukan pemesanan multi-produk (minimal 3.000 ekor)
- Upload bukti pembayaran
- Cek status pesanan tanpa login

### Untuk Admin:
- Dashboard pengelolaan pesanan
- Manajemen katalog produk
- Verifikasi pembayaran
- Update status pengiriman
- Laporan transaksi (export PDF/Excel)

## Teknologi

- **Frontend**: React.js
- **Backend**: Node.js + Express.js
- **Database**: MySQL
- **Tools**: MySQL Workbench, Postman, Git

## Struktur Proyek

```
website-minasari/
├── backend/          # Node.js + Express API
├── frontend/         # React.js aplikasi
├── database/         # Schema dan migration MySQL
└── docs/            # Dokumentasi proyek
```

## Instalasi

### Prerequisites
- Node.js (v16+)
- MySQL (v8+)
- npm atau yarn

### Setup Backend
```bash
cd backend
npm install
cp .env.example .env
# Sesuaikan konfigurasi database di .env
npm run migrate
npm run seed
npm run dev
```

### Setup Frontend
```bash
cd frontend
npm install
npm start
```

## Database Setup

1. Buat database MySQL:
```sql
CREATE DATABASE minasari_db;
```

2. Import schema:
```bash
mysql -u root -p minasari_db < database/schema.sql
```

## Aturan Bisnis

- Minimum pemesanan: 3.000 ekor
- Wilayah pengiriman: Jawa Tengah
- Multi-produk dalam satu transaksi
- Verifikasi pembayaran manual oleh admin
- Status pesanan real-time

## Status Pesanan

1. Menunggu Konfirmasi
2. Diterima
3. Ditolak
4. Diproses
5. Siap Diambil / Siap Dikirim
6. Dalam Pengiriman
7. Sudah Diterima
8. Selesai

## Status Pembayaran

1. Belum Dibayar
2. Menunggu Verifikasi
3. Pembayaran Diterima
4. Pembayaran Ditolak

## Development

- Backend API: `http://localhost:5000`
- Frontend: `http://localhost:3000`

## Testing

```bash
# Backend
cd backend
npm test

# Frontend
cd frontend
npm test
```

## Deployment

Dokumentasi deployment akan ditambahkan sesuai infrastruktur yang dipilih.

## Lisensi

Proprietary - Pokdakan Mina Sari

## Kontak

Pokdakan Mina Sari
