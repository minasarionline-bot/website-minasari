import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useAuth } from '../../contexts/AuthContext';
import { Fish } from 'lucide-react';

const AdminLogin = () => {
  const navigate = useNavigate();
  const { login, isAdmin, isCustomer, logout } = useAuth();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  useEffect(() => {
    if (isAdmin) {
      navigate('/admin');
    }
  }, [isAdmin, navigate]);

  const onSubmit = async (data) => {
    try {
      await login(data.username, data.password);
      toast.success('Login berhasil!');
      navigate('/admin');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login gagal');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-600 to-primary-800 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-full mb-4">
            <Fish className="h-10 w-10 text-primary-600" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            Admin Pokdakan Mina Sari
          </h1>
          <p className="text-primary-100">
            Silakan login untuk mengakses dashboard
          </p>
        </div>

        <div className="card card-body">
          {isCustomer && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
              <p className="font-semibold">Anda saat ini login sebagai akun Pelanggan.</p>
              <button type="button" onClick={logout} className="btn btn-secondary text-xs py-1 px-3">
                Keluar dari Akun Pelanggan
              </button>
            </div>
          )}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label className="label">Username</label>
              <input
                {...register('username', { required: 'Username harus diisi' })}
                className={`input ${errors.username ? 'input-error' : ''}`}
                placeholder="Masukkan username"
                autoComplete="username"
              />
              {errors.username && (
                <p className="error-text">{errors.username.message}</p>
              )}
            </div>

            <div>
              <label className="label">Password</label>
              <input
                {...register('password', { required: 'Password harus diisi' })}
                type="password"
                className={`input ${errors.password ? 'input-error' : ''}`}
                placeholder="Masukkan password"
                autoComplete="current-password"
              />
              {errors.password && (
                <p className="error-text">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn btn-primary w-full"
            >
              {isSubmitting ? 'Memproses...' : 'Login'}
            </button>
          </form>
        </div>

        <p className="text-center text-primary-100 text-sm mt-6">
          © {new Date().getFullYear()} Pokdakan Mina Sari
        </p>
      </div>
    </div>
  );
};

export default AdminLogin;
