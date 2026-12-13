import { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useAuth } from '../../contexts/AuthContext';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { Fish, LogIn, UserPlus, ArrowRight, ShieldAlert } from 'lucide-react';

const CustomerLoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { customerLogin, isCustomer, isAdmin, logout } = useAuth();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  const redirectTarget = location.state?.from || '/pesanan-saya';

  useEffect(() => {
    if (isCustomer) {
      navigate(redirectTarget, { replace: true });
    }
  }, [isCustomer, navigate, redirectTarget]);

  const onSubmit = async (data) => {
    try {
      await customerLogin(data.identifier, data.password);
      toast.success('Berhasil masuk! Selamat berbelanja bibit lele.');
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Gagal masuk. Periksa kembali akun dan password Anda.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/70">
      <Navbar />

      <main className="flex-grow flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary-600 to-primary-400 text-white shadow-lg shadow-primary-500/25">
              <Fish className="h-7 w-7" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              Masuk Akun Pelanggan
            </h1>
            <p className="text-sm text-gray-600">
              Masuk untuk memesan bibit, melihat riwayat transaksi, atau mengubah/membatalkan pesanan Anda.
            </p>
          </div>

          {isAdmin && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                <span>Anda sedang login sebagai Admin</span>
              </div>
              <p>Untuk masuk sebagai pelanggan, silakan keluar dari sesi Admin terlebih dahulu.</p>
              <button
                type="button"
                onClick={logout}
                className="btn btn-secondary text-xs py-1.5 px-3"
              >
                Keluar dari Sesi Admin
              </button>
            </div>
          )}

          <div className="card p-6 sm:p-8 bg-white border border-gray-100 shadow-sm">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <label className="label">Username, Email, atau No. WhatsApp *</label>
                <input
                  {...register('identifier', {
                    required: 'Username, email, atau nomor WhatsApp harus diisi'
                  })}
                  className={`input ${errors.identifier ? 'input-error' : ''}`}
                  placeholder="Contoh: budisantoso atau 081234567890"
                  autoComplete="username"
                />
                {errors.identifier && (
                  <p className="error-text">{errors.identifier.message}</p>
                )}
              </div>

              <div>
                <label className="label">Password *</label>
                <input
                  {...register('password', {
                    required: 'Password harus diisi',
                    minLength: { value: 6, message: 'Password minimal 6 karakter' }
                  })}
                  type="password"
                  className={`input ${errors.password ? 'input-error' : ''}`}
                  placeholder="Masukkan password Anda"
                  autoComplete="current-password"
                />
                {errors.password && (
                  <p className="error-text">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary w-full py-3 text-sm font-bold shadow-md shadow-primary-600/20 justify-center"
              >
                <LogIn className="h-4 w-4" />
                <span>{isSubmitting ? 'Memproses...' : 'Masuk Sekarang'}</span>
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-gray-100 text-center space-y-3">
              <p className="text-xs text-gray-500">
                Belum memiliki akun pelanggan Mina Sari?
              </p>
              <Link
                to="/daftar"
                state={{ from: redirectTarget }}
                className="btn btn-outline w-full py-2.5 text-sm font-semibold justify-center"
              >
                <UserPlus className="h-4 w-4" />
                <span>Daftar Akun Pelanggan Baru</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <p className="text-center text-xs text-gray-500">
            Pengelola / Admin?{' '}
            <Link to="/admin/login" className="font-semibold text-primary-700 hover:underline">
              Masuk ke Portal Admin
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CustomerLoginPage;
