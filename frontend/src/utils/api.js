import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor: lampirkan JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: tangani 401 sesuai area (admin vs pelanggan), hindari redirect saat gagal login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url || '';
    const isAuthAttempt =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/auth/customer/login') ||
      reqUrl.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem('token');
      const currentPath = window.location.pathname;
      if (currentPath.startsWith('/admin') && currentPath !== '/admin/login') {
        window.location.href = '/admin/login';
      } else if (currentPath === '/pesanan-saya') {
        window.location.href = '/masuk';
      }
    }
    return Promise.reject(error);
  }
);

// Products
export const productAPI = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/products', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  update: (id, data) => api.put(`/products/${id}`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  updateStock: (id, data) => api.patch(`/products/${id}/stock`, data),
  toggleAvailability: (id, data) => api.patch(`/products/${id}/availability`, data),
  getStockLogs: (id) => api.get(`/products/${id}/stock-logs`),
  delete: (id) => api.delete(`/products/${id}`),
  toggleStatus: (id) => api.patch(`/products/${id}/toggle-status`)
};

// Orders
export const orderAPI = {
  create: (data) => api.post('/orders', data),
  getMyOrders: () => api.get('/orders/my-orders'),
  updateMyOrder: (id, data) => api.put(`/orders/${id}`, data),
  cancelMyOrder: (id, data) => api.post(`/orders/${id}/cancel`, data),
  getAll: (params) => api.get('/orders', { params }),
  getById: (id) => api.get(`/orders/${id}`),
  getByCode: (orderCode) => api.get('/orders/check', { params: { order_code: orderCode } }),
  check: (params) => api.get('/orders/check', { params }),
  assignCourier: (id, data) => api.patch(`/orders/${id}/assign-courier`, data),
  updateStatus: (id, data) => api.patch(`/orders/${id}/status`, data),
  getDashboardStats: () => api.get('/orders/stats/dashboard')
};

// Couriers (Maksimal 2 Pengirim)
export const courierAPI = {
  getAll: () => api.get('/couriers'),
  update: (id, data) => api.put(`/couriers/${id}`, data),
  completeDelivery: (id, data) => api.patch(`/couriers/${id}/complete`, data)
};

// Payments
export const paymentAPI = {
  create: (data) => api.post('/payments/upload', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  upload: (data) => api.post('/payments/upload', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getAll: (params) => api.get('/payments', { params }),
  getByOrderId: (orderId) => api.get(`/payments/order/${orderId}`),
  verify: (id, data) => api.patch(`/payments/${id}/verify`, data),
  getPending: () => api.get('/payments/pending')
};

// Profile
export const profileAPI = {
  getAll: (params) => api.get('/profile', { params }),
  getById: (id) => api.get(`/profile/${id}`),
  create: (data) => api.post('/profile', data),
  update: (id, data) => api.put(`/profile/${id}`, data),
  delete: (id) => api.delete(`/profile/${id}`)
};

// Reports
export const reportAPI = {
  getSales: (params) => api.get('/reports/sales', { params }),
  getProducts: (params) => api.get('/reports/products', { params }),
  getOrders: (params) => api.get('/reports/orders', { params }),
  getSummary: (params) => api.get('/reports/summary', { params })
};

// Gallery
export const galleryAPI = {
  getAll: (params) => api.get('/gallery', { params }),
  getById: (id) => api.get(`/gallery/${id}`),
  create: (data) => api.post('/gallery', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  update: (id, data) => api.put(`/gallery/${id}`, data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  delete: (id) => api.delete(`/gallery/${id}`),
  toggleStatus: (id) => api.patch(`/gallery/${id}/toggle-status`)
};

// Settings
export const settingsAPI = {
  get: () => api.get('/settings'),
  update: (data) => api.put('/settings', data),
  uploadHeroBackground: (formData) => api.post('/settings/hero-background', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
};

// Auth
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  customerLogin: (data) => api.post('/auth/customer/login', data),
  registerCustomer: (data) => api.post('/auth/register', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data)
};

export default api;
