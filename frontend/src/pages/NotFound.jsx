import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center">
        <h1 className="text-9xl font-bold text-primary-600">404</h1>
        <h2 className="text-3xl font-semibold text-gray-900 mt-4 mb-2">
          Halaman Tidak Ditemukan
        </h2>
        <p className="text-gray-600 mb-8">
          Maaf, halaman yang Anda cari tidak tersedia.
        </p>
        <Link to="/" className="btn btn-primary inline-flex items-center space-x-2">
          <Home className="h-5 w-5" />
          <span>Kembali ke Beranda</span>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
