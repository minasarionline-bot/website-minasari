process.env.JWT_SECRET = 'test_jwt_secret_minasari';
process.env.JWT_EXPIRES_IN = '1h';

const express = require('express');
const request = require('supertest');
const bcrypt = require('bcrypt');

// Stateful in-memory DB mock simulating MySQL queries used by controllers
const createMockDbState = () => ({
  users: [],
  products: [],
  product_stock_logs: [],
  couriers: [
    { id: 1, name: 'Kurir 1', phone: '081200000001', status: 'Tersedia', current_order_id: null },
    { id: 2, name: 'Kurir 2', phone: '081200000002', status: 'Tersedia', current_order_id: null }
  ],
  orders: [],
  order_items: [],
  order_status_history: [],
  nextId: { users: 1, products: 1, product_stock_logs: 1, orders: 1, order_items: 1, order_status_history: 1 }
});

let dbState;

const mockQuery = async (sql, params = []) => {
  const s = sql.replace(/\s+/g, ' ').trim();

  // Users
  if (s.startsWith('SELECT id, username, password, full_name, email, phone, address, role FROM users WHERE username = ?')) {
    return [dbState.users.filter(u => u.username === params[0])];
  }
  if (s.startsWith('SELECT id FROM users WHERE LOWER(username) = ?')) {
    return [dbState.users.filter(u => u.username.toLowerCase() === params[0])];
  }
  if (s.startsWith('SELECT id FROM users WHERE LOWER(email) = ?')) {
    return [dbState.users.filter(u => u.email && u.email.toLowerCase() === params[0])];
  }
  if (s.startsWith('SELECT id FROM users WHERE phone = ?')) {
    return [dbState.users.filter(u => u.phone === params[0])];
  }
  if (s.startsWith('INSERT INTO users')) {
    const id = dbState.nextId.users++;
    dbState.users.push({
      id,
      username: params[0],
      password: params[1],
      full_name: params[2],
      email: params[3],
      phone: params[4],
      address: params[5],
      role: 'pelanggan',
      created_at: new Date(),
      last_login: new Date()
    });
    return [{ insertId: id }];
  }
  if (s.includes('FROM users WHERE LOWER(username) = LOWER(?)')) {
    const idf = String(params[0] || '').toLowerCase();
    return [dbState.users.filter(u =>
      u.username.toLowerCase() === idf ||
      (u.email && u.email.toLowerCase() === idf) ||
      u.phone === params[2]
    ).slice(0, 1)];
  }
  if (s.startsWith('UPDATE users SET last_login = NOW() WHERE id = ?')) {
    return [{ affectedRows: 1 }];
  }
  if (s.startsWith('SELECT id, username, full_name, email, phone, address, role, created_at, last_login FROM users WHERE id = ?')) {
    return [dbState.users.filter(u => u.id === params[0])];
  }

  // Products
  if (s.startsWith('SELECT * FROM products WHERE id = ?')) {
    return [dbState.products.filter(p => p.id === parseInt(params[0], 10))];
  }
  if (s.includes('FROM products WHERE id = ? FOR UPDATE')) {
    return [dbState.products.filter(p => p.id === parseInt(params[0], 10))];
  }
  if (s.startsWith('UPDATE products SET stok = ?, status_ketersediaan = ?, stock_available = ? WHERE id = ?')) {
    const prod = dbState.products.find(p => p.id === parseInt(params[3], 10));
    if (prod) {
      prod.stok = params[0];
      prod.status_ketersediaan = params[1];
      prod.stock_available = params[2];
    }
    return [{ affectedRows: prod ? 1 : 0 }];
  }
  if (s.startsWith('UPDATE products SET status_ketersediaan = ?, stock_available = ? WHERE id = ?')) {
    const prod = dbState.products.find(p => p.id === parseInt(params[2], 10));
    if (prod) {
      prod.status_ketersediaan = params[0];
      prod.stock_available = params[1];
    }
    return [{ affectedRows: prod ? 1 : 0 }];
  }
  if (s.startsWith('INSERT INTO product_stock_logs')) {
    const id = dbState.nextId.product_stock_logs++;
    dbState.product_stock_logs.push({
      id,
      product_id: params[0],
      change_type: params[1],
      quantity_change: params[2],
      stock_before: params[3],
      stock_after: params[4],
      supplier_name: params[5],
      notes: params[6],
      changed_by: params[7],
      created_at: new Date()
    });
    return [{ insertId: id }];
  }

  // Couriers
  if (s.startsWith('SELECT COUNT(*) AS available_count FROM couriers WHERE status = \'Tersedia\'')) {
    const cnt = dbState.couriers.filter(c => c.status === 'Tersedia').length;
    return [[{ available_count: cnt }]];
  }
  if (s.startsWith('SELECT * FROM couriers ORDER BY id ASC')) {
    return [dbState.couriers.slice(0, 2)];
  }
  if (s.startsWith('SELECT * FROM couriers WHERE id = ?')) {
    return [dbState.couriers.filter(c => c.id === parseInt(params[0], 10))];
  }
  if (s.startsWith("UPDATE couriers SET status = 'Sedang Mengirim', current_order_id = ? WHERE id = ?")) {
    const c = dbState.couriers.find(x => x.id === parseInt(params[1], 10));
    if (c) {
      c.status = 'Sedang Mengirim';
      c.current_order_id = params[0];
    }
    return [{ affectedRows: c ? 1 : 0 }];
  }
  if (s.startsWith("UPDATE couriers SET status = 'Tersedia', current_order_id = NULL WHERE id = ?")) {
    const c = dbState.couriers.find(x => x.id === parseInt(params[0], 10));
    if (c) {
      c.status = 'Tersedia';
      c.current_order_id = null;
    }
    return [{ affectedRows: c ? 1 : 0 }];
  }

  // Orders & order_items
  if (s.startsWith('SELECT order_code FROM orders WHERE DATE(created_at) = CURDATE()')) {
    if (dbState.orders.length === 0) return [[]];
    return [[{ order_code: dbState.orders[dbState.orders.length - 1].order_code }]];
  }
  if (s.startsWith('INSERT INTO orders')) {
    const id = dbState.nextId.orders++;
    dbState.orders.push({
      id,
      order_code: params[0],
      user_id: params[1],
      customer_name: params[2],
      customer_phone: params[3],
      customer_address: params[4],
      delivery_method: params[5],
      delivery_address: params[6],
      requested_date: params[7],
      notes: params[8],
      total_quantity: params[9],
      total_price: params[10],
      unique_code: params[11],
      final_amount: params[12],
      payment_method: params[13],
      expires_at: params[14],
      order_status: params[15],
      payment_status: 'WAITING_PAYMENT',
      courier_id: null,
      admin_notes: null,
      created_at: new Date(),
      updated_at: new Date()
    });
    return [{ insertId: id }];
  }
  if (s.startsWith('INSERT INTO order_items')) {
    const id = dbState.nextId.order_items++;
    dbState.order_items.push({
      id,
      order_id: parseInt(params[0], 10),
      product_id: parseInt(params[1], 10),
      product_name: params[2],
      product_type: params[3],
      product_size: params[4],
      price_per_unit: params[5],
      quantity: parseInt(params[6], 10),
      subtotal: parseFloat(params[7])
    });
    return [{ insertId: id }];
  }
  if (s.startsWith('DELETE FROM order_items WHERE order_id = ?')) {
    const oid = parseInt(params[0], 10);
    dbState.order_items = dbState.order_items.filter(i => i.order_id !== oid);
    return [{ affectedRows: 1 }];
  }
  if (s.includes('FROM order_items WHERE order_id = ?')) {
    const oid = parseInt(params[0], 10);
    return [dbState.order_items.filter(i => i.order_id === oid)];
  }
  if (s.startsWith('SELECT * FROM order_items WHERE order_id IN')) {
    const ids = params.map(x => parseInt(x, 10));
    return [dbState.order_items.filter(i => ids.includes(i.order_id))];
  }
  if (s.startsWith('INSERT INTO order_status_history')) {
    const id = dbState.nextId.order_status_history++;
    dbState.order_status_history.push({ id, order_id: params[0], status_type: params[1], old_status: params[2], new_status: params[3], notes: params[4], changed_by: params[5], changed_at: new Date() });
    return [{ insertId: id }];
  }
  if (s.includes('FROM orders o LEFT JOIN couriers c ON o.courier_id = c.id WHERE o.user_id = ?')) {
    const uid = parseInt(params[0], 10);
    const list = dbState.orders
      .filter(o => o.user_id === uid)
      .map(o => {
        const c = dbState.couriers.find(cr => cr.id === o.courier_id);
        return { ...o, courier_name: c?.name || null, courier_phone: c?.phone || null, courier_status: c?.status || null };
      })
      .reverse();
    return [list];
  }
  if (s.includes('FROM orders o LEFT JOIN couriers c ON o.courier_id = c.id LEFT JOIN order_items oi')) {
    const list = dbState.orders.map(o => {
      const c = dbState.couriers.find(cr => cr.id === o.courier_id);
      const itemCount = dbState.order_items.filter(i => i.order_id === o.id).length;
      return { ...o, courier_name: c?.name || null, courier_status: c?.status || null, item_count: itemCount };
    }).reverse();
    return [list];
  }
  if (s.startsWith('SELECT * FROM orders WHERE id = ? FOR UPDATE')) {
    return [dbState.orders.filter(o => o.id === parseInt(params[0], 10))];
  }
  if (s.startsWith('SELECT * FROM orders WHERE id IN')) {
    const ids = params.map(x => parseInt(x, 10));
    return [dbState.orders.filter(o => ids.includes(o.id))];
  }
  if (s.startsWith('UPDATE orders SET delivery_method = ?, delivery_address = ?, requested_date = ?, notes = ? WHERE id = ?')) {
    const oid = parseInt(params[4], 10);
    const ord = dbState.orders.find(o => o.id === oid);
    if (ord) {
      ord.delivery_method = params[0];
      ord.delivery_address = params[1];
      ord.requested_date = params[2];
      ord.notes = params[3];
    }
    return [{ affectedRows: ord ? 1 : 0 }];
  }
  if (s.startsWith("UPDATE orders SET order_status = 'cancelled'")) {
    const ord = dbState.orders.find(o => o.id === parseInt(params[1], 10));
    if (ord) {
      ord.order_status = 'cancelled';
      ord.cancel_reason = params[0];
      ord.cancelled_at = new Date();
    }
    return [{ affectedRows: ord ? 1 : 0 }];
  }
  if (s.startsWith("UPDATE orders SET order_status = 'in_delivery', courier_id = ?")) {
    const ord = dbState.orders.find(o => o.id === parseInt(params[2], 10));
    if (ord) {
      ord.order_status = 'in_delivery';
      ord.courier_id = params[0];
      ord.assigned_at = new Date();
      if (params[1]) ord.admin_notes = params[1];
    }
    return [{ affectedRows: ord ? 1 : 0 }];
  }
  if (s.startsWith("SELECT id, order_code, order_status FROM orders WHERE courier_id = ? AND order_status = 'in_delivery'")) {
    const cid = parseInt(params[0], 10);
    return [dbState.orders.filter(o => o.courier_id === cid && o.order_status === 'in_delivery')];
  }
  if (s.startsWith("UPDATE orders SET order_status = 'completed', delivered_at = NOW() WHERE id = ?")) {
    const ord = dbState.orders.find(o => o.id === parseInt(params[0], 10));
    if (ord) {
      ord.order_status = 'completed';
      ord.delivered_at = new Date();
    }
    return [{ affectedRows: ord ? 1 : 0 }];
  }
  if (s.startsWith('SELECT id, order_code, courier_id, customer_name')) {
    return [dbState.orders.filter(o => o.order_status === 'in_delivery' && o.courier_id != null)];
  }
  if (s.startsWith("SELECT COUNT(*) AS cnt FROM orders WHERE order_status = 'waiting_delivery'")) {
    return [[{ cnt: dbState.orders.filter(o => o.order_status === 'waiting_delivery').length }]];
  }

  throw new Error(`Unhandled mock SQL query: ${s}`);
};

jest.mock('../config/database', () => ({
  pool: {},
  promisePool: {
    query: (...args) => mockQuery(...args),
    getConnection: async () => ({
      query: (...args) => mockQuery(...args),
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => {},
      release: () => {}
    })
  }
}));

const authRoutes = require('../routes/auth');
const productRoutes = require('../routes/products');
const orderRoutes = require('../routes/orders');
const courierRoutes = require('../routes/couriers');
const { errorHandler } = require('../middleware/errorHandler');

const buildTestApp = () => {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/couriers', courierRoutes);
  app.use(errorHandler);
  return app;
};

describe('Pokdakan Mina Sari v2 Integration Flows', () => {
  let app;
  let adminToken;
  let customerToken;
  let customer2Token;

  beforeEach(async () => {
    dbState = createMockDbState();
    const adminPass = await bcrypt.hash('admin123', 4);
    dbState.users.push({
      id: dbState.nextId.users++,
      username: 'admin',
      password: adminPass,
      full_name: 'Admin Pokdakan',
      email: 'admin@minasari.com',
      phone: '081200000000',
      address: 'Kolam Pusat',
      role: 'admin'
    });
    dbState.products.push(
      {
        id: dbState.nextId.products++,
        name: 'Bibit Lele Mutiara 3,5 cm',
        type: 'Lele Mutiara',
        size: '3,5 cm',
        price: 120,
        stok: 10000,
        status_ketersediaan: 'Tersedia',
        stock_available: true,
        is_active: true
      },
      {
        id: dbState.nextId.products++,
        name: 'Bibit Lele Mutiara 4,6 cm',
        type: 'Lele Mutiara',
        size: '4,6 cm',
        price: 250,
        stok: 0,
        status_ketersediaan: 'Kosong',
        stock_available: false,
        is_active: true
      }
    );
    app = buildTestApp();

    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'admin123' });
    adminToken = adminRes.body.data.token;

    const custRes = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'budi_petani',
        full_name: 'Budi Santoso',
        email: 'budi@test.com',
        phone: '081234567890',
        address: 'Jl. Kolam No. 1, Klaten',
        password: 'password123'
      });
    customerToken = custRes.body.data.token;

    const cust2Res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'siti_petani',
        full_name: 'Siti Aminah',
        email: 'siti@test.com',
        phone: '081298765432',
        address: 'Jl. Tambak No. 2, Solo',
        password: 'password123'
      });
    customer2Token = cust2Res.body.data.token;
  });

  test('1. Pemisahan role admin & pelanggan pada autentikasi dan endpoint terproteksi', async () => {
    // Pelanggan tidak bisa login lewat endpoint admin
    const custOnAdmin = await request(app)
      .post('/api/auth/login')
      .send({ username: 'budi_petani', password: 'password123' });
    expect(custOnAdmin.status).toBe(403);

    // Admin tidak bisa login lewat endpoint pelanggan
    const adminOnCust = await request(app)
      .post('/api/auth/customer/login')
      .send({ identifier: 'admin', password: 'admin123' });
    expect(adminOnCust.status).toBe(403);

    // Pelanggan ditolak mengakses daftar pesanan admin
    const custAdminOrders = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custAdminOrders.status).toBe(403);

    // Admin ditolak mengakses endpoint pelanggan /my-orders
    const adminMyOrders = await request(app)
      .get('/api/orders/my-orders')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminMyOrders.status).toBe(403);
  });

  test('2. Manajemen stok dinamis: validasi batas stok, stok kosong, dan restock pemasok', async () => {
    // Pesan produk yang stoknya 0 / Kosong -> gagal
    const emptyOrder = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customer_name: 'Budi Santoso',
        customer_phone: '081234567890',
        customer_address: 'Jl. Kolam No. 1',
        delivery_method: 'pickup',
        items: [{ product_id: 2, quantity: 3000 }]
      });
    expect(emptyOrder.status).toBe(400);
    expect(emptyOrder.body.message).toMatch(/habis|pemasok/i);

    // Pesan melebihi stok (15000 > 10000) -> gagal
    const overOrder = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customer_name: 'Budi Santoso',
        customer_phone: '081234567890',
        customer_address: 'Jl. Kolam No. 1',
        delivery_method: 'pickup',
        items: [{ product_id: 1, quantity: 15000 }]
      });
    expect(overOrder.status).toBe(400);
    expect(overOrder.body.message).toMatch(/tidak mencukupi/i);

    // Admin tidak boleh ubah produk stok 0 menjadi Tersedia sebelum isi stok
    const availFail = await request(app)
      .patch('/api/products/2/availability')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status_ketersediaan: 'Tersedia' });
    expect(availFail.status).toBe(400);

    // Admin tambah stok dari pemasok (+5000) -> produk 2 otomatis Tersedia
    const restockRes = await request(app)
      .patch('/api/products/2/stock')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ mode: 'add', quantity: 5000, supplier_name: 'Hatchery Solo' });
    expect(restockRes.status).toBe(200);
    expect(restockRes.body.data.stok).toBe(5000);
    expect(restockRes.body.data.status_ketersediaan).toBe('Tersedia');
  });

  test('3. Edit & Batalkan pesanan mandiri + pengembalian stok otomatis + blokir saat Sedang Dikirim/Selesai', async () => {
    const createRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customer_name: 'Budi Santoso',
        customer_phone: '081234567890',
        customer_address: 'Jl. Kolam No. 1',
        delivery_method: 'delivery',
        delivery_address: 'Kolam Budi, Klaten',
        items: [{ product_id: 1, quantity: 4000 }]
      });
    expect(createRes.status).toBe(201);
    const orderId = createRes.body.data.order_id;
    expect(dbState.products[0].stok).toBe(6000);

    // Edit pesanan (ubah metode, tanggal, catatan) saat status masih pending -> berhasil
    const editRes = await request(app)
      .put(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        delivery_method: 'pickup',
        requested_date: '2026-12-10',
        notes: 'Mohon disiapkan pagi'
      });
    expect(editRes.status).toBe(200);
    expect(dbState.products[0].stok).toBe(6000);

    // Mencoba ubah items saat edit pesanan -> ditolak (400)
    const editItemsBlocked = await request(app)
      .put(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ product_id: 1, quantity: 5000 }]
      });
    expect(editItemsBlocked.status).toBe(400);

    // Batalkan pesanan -> stok 4000 kembali jadi 10000
    const cancelRes = await request(app)
      .post(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'Jadwal tebar ditunda' });
    expect(cancelRes.status).toBe(200);
    expect(dbState.products[0].stok).toBe(10000);

    // Buat order kedua lalu tugaskan kurir (status menjadi in_delivery)
    const createRes2 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customer_name: 'Budi Santoso',
        customer_phone: '081234567890',
        customer_address: 'Jl. Kolam No. 1',
        delivery_method: 'delivery',
        delivery_address: 'Kolam Budi, Klaten',
        items: [{ product_id: 1, quantity: 3000 }]
      });
    const order2Id = createRes2.body.data.order_id;

    await request(app)
      .patch(`/api/orders/${order2Id}/assign-courier`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ courier_id: 1 });

    // Edit & Cancel harus diblokir saat status Sedang Dikirim
    const blockedEdit = await request(app)
      .put(`/api/orders/${order2Id}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ notes: 'Ubah catatan' });
    expect(blockedEdit.status).toBe(400);

    const blockedCancel = await request(app)
      .post(`/api/orders/${order2Id}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({});
    expect(blockedCancel.status).toBe(400);

    // Selesaikan pengiriman -> status menjadi completed, edit & cancel tetap diblokir
    const completeRes = await request(app)
      .patch('/api/couriers/1/complete')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(completeRes.status).toBe(200);

    const blockedEditCompleted = await request(app)
      .put(`/api/orders/${order2Id}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ notes: 'Ubah setelah selesai' });
    expect(blockedEditCompleted.status).toBe(400);

    // Cek GET /api/orders/my-orders flag can_modify = false untuk cancelled/completed
    const myOrdersRes = await request(app)
      .get('/api/orders/my-orders')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(myOrdersRes.status).toBe(200);
    expect(myOrdersRes.body.data.length).toBe(2);
    expect(myOrdersRes.body.data.every(o => o.can_modify === false)).toBe(true);
  });

  test('4. Penggabungan pesanan pelanggan di hari yang sama (Admin Orders Consolidation)', async () => {
    // Budi buat 2 pesanan di hari yang sama
    await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customer_name: 'Budi Santoso',
        customer_phone: '081234567890',
        customer_address: 'Jl. Kolam No. 1',
        delivery_method: 'pickup',
        items: [{ product_id: 1, quantity: 3000 }]
      });

    await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customer_name: 'Budi Santoso',
        customer_phone: '081234567890',
        customer_address: 'Jl. Kolam No. 1',
        delivery_method: 'pickup',
        items: [{ product_id: 1, quantity: 3500 }]
      });

    const adminListRes = await request(app)
      .get('/api/orders?grouped=true')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(adminListRes.status).toBe(200);
    expect(adminListRes.body.data.length).toBe(1);
    expect(adminListRes.body.data[0].is_consolidated).toBe(true);
    expect(adminListRes.body.data[0].consolidated_count).toBe(2);
    expect(adminListRes.body.data[0].total_quantity).toBe(6500);
    expect(adminListRes.body.data[0].order_codes.length).toBe(2);
  });

  test('5. Manajemen 2 kurir: antrean otomatis saat kedua kurir sibuk & pembebasan saat selesai', async () => {
    // Order 1 (Budi) -> Kurir 1
    const o1 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customer_name: 'Budi Santoso',
        customer_phone: '081234567890',
        customer_address: 'Klaten',
        delivery_method: 'delivery',
        delivery_address: 'Klaten',
        items: [{ product_id: 1, quantity: 3000 }]
      });
    const ship1 = await request(app)
      .patch(`/api/orders/${o1.body.data.order_id}/assign-courier`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ courier_id: 1 });
    expect(ship1.status).toBe(200);

    // Order 2 (Siti) -> coba pakai Kurir 1 yang sedang mengirim -> ditolak (409)
    const o2 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({
        customer_name: 'Siti Aminah',
        customer_phone: '081298765432',
        customer_address: 'Solo',
        delivery_method: 'delivery',
        delivery_address: 'Solo',
        items: [{ product_id: 1, quantity: 3000 }]
      });
    const busyAttempt = await request(app)
      .patch(`/api/orders/${o2.body.data.order_id}/assign-courier`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ courier_id: 1 });
    expect(busyAttempt.status).toBe(409);

    // Tugaskan Order 2 ke Kurir 2 -> berhasil, kini kedua kurir Sedang Mengirim
    const ship2 = await request(app)
      .patch(`/api/orders/${o2.body.data.order_id}/assign-courier`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ courier_id: 2 });
    expect(ship2.status).toBe(200);

    // Order 3 masuk saat kedua kurir Sedang Mengirim -> otomatis status 'waiting_delivery'
    const o3 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customer_name: 'Budi Santoso',
        customer_phone: '081234567890',
        customer_address: 'Klaten',
        delivery_method: 'delivery',
        delivery_address: 'Klaten',
        items: [{ product_id: 1, quantity: 3000 }]
      });
    expect(o3.status).toBe(201);
    expect(o3.body.data.order_status).toBe('waiting_delivery');
    expect(o3.body.data.queued_for_delivery).toBe(true);

    // Cek GET /api/couriers summary saat kedua kurir sibuk
    const couriersBusyRes = await request(app)
      .get('/api/couriers')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(couriersBusyRes.status).toBe(200);
    expect(couriersBusyRes.body.summary.all_busy).toBe(true);
    expect(couriersBusyRes.body.summary.waiting_queue_count).toBe(1);

    // Coba assign Order 3 saat kedua kurir sibuk -> ditolak (409)
    const queueBlock = await request(app)
      .patch(`/api/orders/${o3.body.data.order_id}/assign-courier`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ courier_id: 1 });
    expect(queueBlock.status).toBe(409);

    // Selesaikan pengiriman Kurir 1 -> Order 1 jadi 'completed', Kurir 1 kembali 'Tersedia'
    const complete1 = await request(app)
      .patch('/api/couriers/1/complete')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(complete1.status).toBe(200);
    expect(dbState.couriers[0].status).toBe('Tersedia');

    // Sekarang Order 3 bisa ditugaskan ke Kurir 1!
    const ship3 = await request(app)
      .patch(`/api/orders/${o3.body.data.order_id}/assign-courier`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ courier_id: 1 });
    expect(ship3.status).toBe(200);
  });
});
