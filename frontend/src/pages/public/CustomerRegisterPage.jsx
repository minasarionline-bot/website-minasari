import { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useAuth } from '../../contexts/AuthContext';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { UserPlus, LogIn, Fish } from 'lucide-react';

const CustomerRegisterPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { registerCustomer, isCustomer } = useAuth();
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm();

  const redirectTarget = location.state?.from || '/pesan';
  const passwordValue = watch('password');

  useEffect(() => {
    if (isCustomer) {
      navigate(redirectTarget, { replace: true });
    }
  }, [isCustomer, navigate, redirectTarget]);

  const onSubmit = async (data) => {
    try {
      await registerCustomer({
        username: data.username,
        full_name: data.full_name,
        email: data.email || null,
        phone: data.phone,
        address: data.address || null,
        password: data.password
      });
      toast.success('Pendaftaran berhasil! Akun pelanggan Anda sudah aktif.');
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Gagal mendaftar. Silakan periksa kembali data Anda.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/70">
      <Navbar />

      <main className="flex-grow flex items-center justify-center py-12 px-4">
        <div className="max-w-lg w-full space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary-600 to-primary-400 text-white shadow-lg shadow-primary-500/25">
              <Fish className="h-7 w-7" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              Daftar Akun Pelanggan
            </h1>
            <p className="text-sm text-gray-600">
              Buat akun gratis untuk memesan bibit lele, melacak pengiriman, serta mengubah atau membatalkan pesanan kapan saja.
            </p>
          </div>

          <div className="card p-6 sm:p-8 bg-white border border-gray-100 shadow-sm">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Nama Lengkap *</label>
                  <input
                    {...register('full_name', {
                      required: 'Nama lengkap wajib diisi',
                      minLength: { value: 3, message: 'Nama minimal 3 karakter' }
                    })}
                    className={`input ${errors.full_name ? 'input-error' : ''}`}
                    placeholder="Contoh: Budi Santoso"
                  />
                  {errors.full_name && <p className="error-text">{errors.full_name.message}</p>}
                </div>

                <div>
                  <label className="label">Username *</label>
                  <input
                    {...register('username', {
                      required: 'Username wajib diisi',
                      minLength: { value: 3, message: 'Minimal 3 karakter' },
                      pattern: {
                        value: /^[a-zA-Z0-9._-]+$/,
                        message: 'Hanya huruf, angka, titik, _ atau -'
                      }
                    })}
                    className={`input ${errors.username ? 'input-error' : ''}`}
                    placeholder="Contoh: budi_lele"
                    autoComplete="username"
                  />
                  {errors.username && <p className="error-text">{errors.username.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Nomor WhatsApp Aktif *</label>
                  <input
                    {...register('phone', {
                      required: 'Nomor WhatsApp wajib diisi',
                      pattern: {
                        value: /^(\+62|62|0)[0-9]{8,13}$/,
                        message: 'Format nomor tidak valid (contoh: 081234567890)'
                      }
                    })}
                    className={`input ${errors.phone ? 'input-error' : ''}`}
                    placeholder="081234567890"
                  />
                  {errors.phone && <p className="error-text">{errors.phone.message}</p>}
                </div>

                <div>
                  <label className="label">Email (Opsional)</label>
                  <input
                    {...register('email', {
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: 'Format email tidak valid'
                      }
                    })}
                    type="email"
                    className={`input ${errors.email ? 'input-error' : ''}`}
                    placeholder="budi@email.com"
                  />
                  {errors.email && <p className="error-text">{errors.email.message}</p>}
                </div>
              </div>

              <div>
                <label className="label">Alamat Lengkap / Lokasi Kolam *</label>
                <textarea
                  {...register('address', {
                    required: 'Alamat lengkap wajib diisi',
                    minLength: { value: 5, message: 'Alamat minimal 5 karakter' }
                  })}
                  rows="2"
                  className={`input ${errors.address ? 'input-error' : ''}`}
                  placeholder="Jalan, RT/RW, Desa/Kelurahan, Kecamatan, Kabupaten..."
                />
                {errors.address && <p className="error-text">{errors.address.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Password *</label>
                  <input
                    {...register('password', {
                      required: 'Password wajib diisi',
                      minLength: { value: 6, message: 'Password minimal 6 karakter' }
                    })}
                    type="password"
                    className={`input ${errors.password ? 'input-error' : ''}`}
                    placeholder="Minimal 6 karakter"
                    autoComplete="new-password"
                  />
                  {errors.password && <p className="error-text">{errors.password.message}</p>}
                </div>

                <div>
                  <label className="label">Konfirmasi Password *</label>
                  <input
                    {...register('confirm_password', {
                      required: 'Konfirmasi password wajib diisi',
                      validate: value => value === passwordValue || 'Password tidak cocok'
                    })}
                    type="password"
                    className={`input ${errors.confirm_password ? 'input-error' : ''}`}
                    placeholder="Ulangi password"
                    autoComplete="new-password"
                  />
                  {errors.confirm_password && <p className="error-text">{errors.confirm_password.message}</p>}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary w-full py-3 text-sm font-bold shadow-md shadow-primary-600/20 justify-center mt-2"
              >
                <UserPlus className="h-4 w-4" />
                <span>{isSubmitting ? 'Mendaftarkan...' : 'Daftar & Masuk'}</span>
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-gray-100 text-center">
              <p className="text-xs text-gray-500 mb-3">Sudah mempunyai akun pelanggan?</p>
              <Link
                to="/masuk"
                state={{ from: redirectTarget }}
                className="btn btn-secondary w-full py-2.5 text-sm font-semibold justify-center"
              >
                <LogIn className="h-4 w-4" />
                <span>Masuk ke Akun Anda</span>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CustomerRegisterPage;
