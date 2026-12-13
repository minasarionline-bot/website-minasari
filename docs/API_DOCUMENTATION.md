# API Documentation - Pokdakan Mina Sari

Base URL: `http://localhost:5000/api`

## Authentication

### Login Admin
**POST** `/auth/login`

Request Body:
```json
{
  "username": "admin",
  "password": "admin123"
}
```

Response:
```json
{
  "success": true,
  "message": "Login berhasil",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "username": "admin",
      "full_name": "Admin Pokdakan",
      "email": "admin@minasari.com",
      "role": "admin"
    }
  }
}
```

### Get Profile
**GET** `/auth/profile`
- Requires: Bearer Token

### Change Password
**PUT** `/auth/change-password`
- Requires: Bearer Token

Request Body:
```json
{
  "current_password": "admin123",
  "new_password": "newpassword123"
}
```

---

## Products (Katalog)

### Get All Products (Public)
**GET** `/products?active_only=true`

Response:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Bibit Lele Mutiara 3,5 cm",
      "type": "Lele Mutiara",
      "size": "3,5 cm",
      "price": 120.00,
      "description": "Bibit lele mutiara ukuran 3,5 cm...",
      "image_url": "/uploads/products/image.jpg",
      "stock_available": true,
      "is_active": true
    }
  ]
}
```

### Get Product by ID (Public)
**GET** `/products/:id`

### Create Product (Admin)
**POST** `/products`
- Requires: Bearer Token
- Content-Type: multipart/form-data

Form Data:
```
name: Bibit Lele Mutiara 5 cm
type: Lele Mutiara
size: 5 cm
price: 300
description: Deskripsi produk
stock_available: true
image: [file]
```

### Update Product (Admin)
**PUT** `/products/:id`
- Requires: Bearer Token
- Content-Type: multipart/form-data

### Delete Product (Admin)
**DELETE** `/products/:id`
- Requires: Bearer Token

### Toggle Product Status (Admin)
**PATCH** `/products/:id/toggle-status`
- Requires: Bearer Token

---

## Orders (Pesanan)

### Create Order (Public)
**POST** `/orders`

Request Body:
```json
{
  "customer_name": "Budi Santoso",
  "customer_phone": "081234567890",
  "customer_address": "Jl. Merpati No. 10, Semarang",
  "delivery_method": "delivery",
  "delivery_address": "Jl. Merpati No. 10, Semarang, Jawa Tengah",
  "requested_date": "2024-01-15",
  "notes": "Harap dikirim pagi hari",
  "items": [
    {
      "product_id": 1,
      "quantity": 3000
    },
    {
      "product_id": 2,
      "quantity": 2000
    }
  ]
}
```

Response:
```json
{
  "success": true,
  "message": "Pesanan berhasil dibuat",
  "data": {
    "order_id": 1,
    "order_code": "ORD-20240115-001",
    "total_quantity": 5000,
    "total_price": 860000.00
  }
}
```

### Check Order (Public)
**GET** `/orders/check?order_code=ORD-20240115-001&customer_phone=081234567890`

Response:
```json
{
  "success": true,
  "data": {
    "id": 1,
    "order_code": "ORD-20240115-001",
    "customer_name": "Budi Santoso",
    "total_quantity": 5000,
    "total_price": 860000.00,
    "order_status": "pending",
    "payment_status": "unpaid",
    "items": [...],
    "payment": {...},
    "history": [...]
  }
}
```

### Get All Orders (Admin)
**GET** `/orders?status=pending&limit=20&offset=0`
- Requires: Bearer Token

Query Parameters:
- `status`: order status filter
- `payment_status`: payment status filter
- `start_date`: YYYY-MM-DD
- `end_date`: YYYY-MM-DD
- `limit`: pagination limit
- `offset`: pagination offset

### Get Order by ID (Admin)
**GET** `/orders/:id`
- Requires: Bearer Token

### Update Order Status (Admin)
**PATCH** `/orders/:id/status`
- Requires: Bearer Token

Request Body:
```json
{
  "order_status": "confirmed",
  "notes": "Pesanan dikonfirmasi, stok tersedia"
}
```

### Get Dashboard Stats (Admin)
**GET** `/orders/stats/dashboard`
- Requires: Bearer Token

---

## Payments (Pembayaran)

### Upload Payment Proof (Public)
**POST** `/payments/upload`
- Content-Type: multipart/form-data

Form Data:
```
order_code: ORD-20240115-001
customer_phone: 081234567890
notes: Pembayaran via transfer BCA
payment_proof: [file]
```

### Get Payments by Order ID (Admin)
**GET** `/payments/order/:orderId`
- Requires: Bearer Token

### Verify Payment (Admin)
**PATCH** `/payments/:id/verify`
- Requires: Bearer Token

Request Body:
```json
{
  "verification_status": "approved",
  "notes": "Pembayaran valid"
}
```

OR

```json
{
  "verification_status": "rejected",
  "rejection_reason": "Nominal tidak sesuai",
  "notes": "Silakan upload ulang"
}
```

### Get Pending Payments (Admin)
**GET** `/payments/pending`
- Requires: Bearer Token

---

## Profile (Profil Kelompok)

### Get All Profile Content (Public)
**GET** `/profile?section=about&active_only=true`

### Get Profile by ID (Public)
**GET** `/profile/:id`

### Create Profile Content (Admin)
**POST** `/profile`
- Requires: Bearer Token

Request Body:
```json
{
  "section": "about",
  "title": "Tentang Kami",
  "content": "Pokdakan Mina Sari adalah...",
  "image_url": "/uploads/about.jpg",
  "display_order": 1
}
```

### Update Profile Content (Admin)
**PUT** `/profile/:id`
- Requires: Bearer Token

### Delete Profile Content (Admin)
**DELETE** `/profile/:id`
- Requires: Bearer Token

---

## Reports (Laporan)

### Get Sales Report (Admin)
**GET** `/reports/sales?start_date=2024-01-01&end_date=2024-01-31&group_by=day`
- Requires: Bearer Token

Query Parameters:
- `start_date`: YYYY-MM-DD
- `end_date`: YYYY-MM-DD
- `group_by`: day|month|year

### Get Product Sales Report (Admin)
**GET** `/reports/products?start_date=2024-01-01&end_date=2024-01-31`
- Requires: Bearer Token

### Get Orders Report (Admin)
**GET** `/reports/orders?start_date=2024-01-01&end_date=2024-01-31&status=completed`
- Requires: Bearer Token

### Get Summary Report (Admin)
**GET** `/reports/summary?start_date=2024-01-01&end_date=2024-01-31`
- Requires: Bearer Token

---

## Status Values

### Order Status
- `pending` - Menunggu Konfirmasi
- `confirmed` - Diterima
- `rejected` - Ditolak
- `processing` - Diproses
- `ready_pickup` - Siap Diambil
- `ready_delivery` - Siap Dikirim
- `in_delivery` - Dalam Pengiriman
- `received` - Sudah Diterima
- `completed` - Selesai

### Payment Status
- `unpaid` - Belum Dibayar
- `pending_verify` - Menunggu Verifikasi
- `paid` - Pembayaran Diterima
- `rejected` - Pembayaran Ditolak

---

## Error Responses

All endpoints may return error responses in this format:

```json
{
  "success": false,
  "message": "Error message here",
  "errors": [
    {
      "field": "field_name",
      "message": "Validation error message"
    }
  ]
}
```

Common HTTP Status Codes:
- 200: Success
- 201: Created
- 400: Bad Request / Validation Error
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 409: Conflict
- 500: Internal Server Error
