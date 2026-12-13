# Quick Start - Website Pokdakan Mina Sari

## 🚀 Cara Cepat Memulai

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend (buka terminal baru)
cd frontend
npm install
```

### 2. Setup Database

```bash
# Buat database
mysql -u root -p
CREATE DATABASE minasari_db;
exit

# Import schema
mysql -u root -p minasari_db < database/schema.sql
```

### 3. Konfigurasi Environment

```bash
# Backend
cd backend
copy .env.example .env
# Edit .env, sesuaikan DB_PASSWORD

# Frontend
cd frontend
copy .env.example .env
```

### 4. Seed Data

```bash
cd backend
npm run seed
```

Kredensial default admin:
- Username: `admin`
- Password: `admin123`

### 5. Run Development Server

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### 6. Akses Aplikasi

- **Website Public:** http://localhost:3000
- **Admin Dashboard:** http://localhost:3000/admin/login
- **Backend API:** http://localhost:5000/api

## 📚 Dokumentasi Lengkap

- Setup Guide: `docs/SETUP_GUIDE.md`
- API Documentation: `docs/API_DOCUMENTATION.md`
- Development Status: `docs/DEVELOPMENT_STATUS.md`

## ⚠️ Catatan Penting

1. Ubah password admin setelah login pertama kali
2. Ubah JWT_SECRET di `.env` untuk production
3. Pastikan MySQL service berjalan
4. Node.js minimum v16

## 🆘 Troubleshooting

**Database connection failed:**
- Cek MySQL service
- Cek kredensial di backend/.env

**Port already in use:**
- Ubah PORT di backend/.env
- Atau stop proses yang menggunakan port tersebut

**Module not found:**
- Hapus node_modules
- Jalankan `npm install` lagi
