# Panduan Setup Website Pokdakan Mina Sari

## Prerequisites

Pastikan Anda sudah menginstall:
- **Node.js** v16 atau lebih tinggi ([Download](https://nodejs.org/))
- **MySQL** v8 atau lebih tinggi ([Download](https://dev.mysql.com/downloads/mysql/))
- **npm** atau **yarn** (terinstall otomatis dengan Node.js)

## Langkah 1: Clone/Download Project

Jika menggunakan Git:
```bash
git clone <repository-url>
cd website-minasari
```

## Langkah 2: Setup Database

1. Buka MySQL Workbench atau MySQL command line

2. Buat database baru:
```sql
CREATE DATABASE minasari_db;
```

3. Import schema database:
```bash
mysql -u root -p minasari_db < database/schema.sql
```

Atau melalui MySQL Workbench:
- File → Run SQL Script
- Pilih file `database/schema.sql`

## Langkah 3: Setup Backend

1. Masuk ke folder backend:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Copy file environment:
```bash
copy .env.example .env
```

4. Edit file `.env` dan sesuaikan konfigurasi database:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password_here
DB_NAME=minasari_db

JWT_SECRET=your_secret_key_here_change_in_production
```

5. Jalankan seeding (data awal):
```bash
npm run seed
```

6. Jalankan server backend:
```bash
npm run dev
```

Server akan berjalan di `http://localhost:5000`

## Langkah 4: Setup Frontend

1. Buka terminal baru, masuk ke folder frontend:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Copy file environment:
```bash
copy .env.example .env
```

4. Jalankan aplikasi frontend:
```bash
npm run dev
```

Aplikasi akan berjalan di `http://localhost:3000`

## Langkah 5: Akses Aplikasi

### Website Publik
Buka browser dan akses: `http://localhost:3000`

### Dashboard Admin
1. Akses: `http://localhost:3000/admin/login`
2. Login dengan kredensial default:
   - **Username**: `admin`
   - **Password**: `admin123`

⚠️ **PENTING**: Segera ubah password default setelah login pertama kali!

## Testing API

Anda bisa menggunakan Postman untuk testing API:

1. Install Postman
2. Import collection dari folder `docs/postman` (jika ada)
3. Base URL: `http://localhost:5000/api`

Dokumentasi lengkap API tersedia di `docs/API_DOCUMENTATION.md`

## Troubleshooting

### Error: Cannot connect to database
- Pastikan MySQL service berjalan
- Cek kredensial database di file `.env`
- Pastikan database `minasari_db` sudah dibuat

### Error: Port 5000 already in use
- Ubah PORT di file `backend/.env` ke port lain (misal 5001)
- Jangan lupa update VITE_API_URL di `frontend/.env`

### Error: Module not found
- Hapus folder `node_modules`
- Jalankan `npm install` lagi

### Frontend tidak bisa akses API
- Pastikan backend sudah berjalan
- Cek konfigurasi proxy di `frontend/vite.config.js`
- Cek CORS setting di backend

## Build untuk Production

### Backend
```bash
cd backend
npm start
```

### Frontend
```bash
cd frontend
npm run build
```

File build akan tersimpan di folder `frontend/dist`

## Struktur Folder

```
website-minasari/
├── backend/           # Backend API (Node.js + Express)
│   ├── config/       # Konfigurasi database
│   ├── controllers/  # Logic bisnis
│   ├── middleware/   # Middleware
│   ├── routes/       # API routes
│   ├── utils/        # Helper functions
│   └── server.js     # Entry point
├── frontend/         # Frontend (React + Vite)
│   ├── src/
│   │   ├── components/  # Komponen reusable
│   │   ├── pages/       # Halaman
│   │   ├── utils/       # Utilities
│   │   └── App.jsx      # Main app
│   └── index.html
├── database/         # Schema & seed SQL
└── docs/            # Dokumentasi
```

## Kontak Support

Jika mengalami kesulitan dalam setup, silakan hubungi tim pengembang.

## Checklist Setup

- [ ] MySQL terinstall dan berjalan
- [ ] Node.js terinstall
- [ ] Database `minasari_db` sudah dibuat
- [ ] Schema database sudah diimport
- [ ] Backend dependencies terinstall
- [ ] Backend `.env` sudah dikonfigurasi
- [ ] Seeding data berhasil
- [ ] Backend server berjalan di port 5000
- [ ] Frontend dependencies terinstall
- [ ] Frontend `.env` sudah dikonfigurasi
- [ ] Frontend server berjalan di port 3000
- [ ] Bisa akses website publik
- [ ] Bisa login ke dashboard admin
- [ ] Password admin sudah diubah
