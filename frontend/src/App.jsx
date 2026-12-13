import { Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import FloatingWhatsApp from './components/FloatingWhatsApp';

// Public Pages
import HomePage from './pages/public/HomePage';
import ProfilePage from './pages/public/ProfilePage';
import CatalogPage from './pages/public/CatalogPage';
import OrderPage from './pages/public/OrderPage';
import PaymentPage from './pages/public/PaymentPage';
import CheckOrderPage from './pages/public/CheckOrderPage';
import CustomerLoginPage from './pages/public/CustomerLoginPage';
import CustomerRegisterPage from './pages/public/CustomerRegisterPage';
import CustomerOrdersPage from './pages/public/CustomerOrdersPage';

// Admin Pages
import AdminLogin from './pages/admin/AdminLogin';
import AdminLayout from './layouts/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminProducts from './pages/admin/AdminProducts';
import AdminOrders from './pages/admin/AdminOrders';
import AdminOrderDetail from './pages/admin/AdminOrderDetail';
import AdminPayments from './pages/admin/AdminPayments';
import AdminGallery from './pages/admin/AdminGallery';
import AdminReports from './pages/admin/AdminReports';
import AdminProfile from './pages/admin/AdminProfile';
import AdminSettings from './pages/admin/AdminSettings';

// Components
import PrivateRoute from './components/PrivateRoute';
import NotFound from './pages/NotFound';

function App() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  return (
    <AuthProvider>
      <Routes>
        {/* Public & Customer Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/profil" element={<ProfilePage />} />
        <Route path="/katalog" element={<CatalogPage />} />
        <Route path="/pesan" element={<OrderPage />} />
        <Route path="/pembayaran/:orderCode" element={<PaymentPage />} />
        <Route path="/cek-pesanan" element={<CheckOrderPage />} />
        <Route path="/masuk" element={<CustomerLoginPage />} />
        <Route path="/daftar" element={<CustomerRegisterPage />} />
        <Route
          path="/pesanan-saya"
          element={
            <PrivateRoute allowedRoles={['pelanggan']} redirectTo="/masuk">
              <CustomerOrdersPage />
            </PrivateRoute>
          }
        />

        {/* Admin Login */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Admin Protected Routes */}
        <Route
          path="/admin"
          element={
            <PrivateRoute allowedRoles={['admin']} redirectTo="/admin/login">
              <AdminLayout />
            </PrivateRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="produk" element={<AdminProducts />} />
          <Route path="pesanan" element={<AdminOrders />} />
          <Route path="pesanan/:id" element={<AdminOrderDetail />} />
          <Route path="pembayaran" element={<AdminPayments />} />
          <Route path="galeri" element={<AdminGallery />} />
          <Route path="laporan" element={<AdminReports />} />
          <Route path="profil-kelompok" element={<AdminProfile />} />
          <Route path="pengaturan" element={<AdminSettings />} />
        </Route>

        {/* 404 Not Found */}
        <Route path="*" element={<NotFound />} />
      </Routes>

      {/* Floating WhatsApp on all public customer-facing pages */}
      {!isAdmin && <FloatingWhatsApp />}
    </AuthProvider>
  );
}

export default App;
