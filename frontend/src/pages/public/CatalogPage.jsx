import { useState } from 'react';
import { useQuery } from 'react-query';
import { Link, useNavigate } from 'react-router-dom';
import { productAPI } from '../../utils/api';
import { formatCurrency, formatNumber, getImageUrl } from '../../utils/formatters';
import { isProductUnavailable } from '../../utils/constants';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { ShoppingBag, Fish, Check, Sparkles, AlertCircle, ArrowRight } from 'lucide-react';

const CatalogPage = () => {
  const navigate = useNavigate();
  const [filterType, setFilterType] = useState('all');

  const { data, isLoading } = useQuery('products', () =>
    productAPI.getAll({ active_only: true })
  );

  const products = data?.data?.data || [];

  const filteredProducts = filterType === 'all' 
    ? products 
    : products.filter(p => p.type === filterType);

  const types = ['all', ...new Set(products.map(p => p.type))];

  const handleOrderSpecific = (product) => {
    navigate('/pesan', { state: { selectedProductId: product.id } });
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/50">
      <Navbar />

      {/* Header Banner */}
      <section className="bg-gradient-to-b from-primary-50/70 via-white to-gray-50 py-14 sm:py-16 border-b border-gray-100 relative overflow-hidden">
        <div className="container-custom relative z-10 text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-primary-100/80 text-primary-800 text-xs font-semibold border border-primary-200/60 shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-primary-600" />
            <span>Katalog Resmi Pokdakan Mina Sari</span>
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-gray-900">
            Katalog Bibit Lele Berkualitas
          </h1>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
            Pilihan bibit lele mutiara sehat dengan laju pertumbuhan optimal dan tingkat kelulushidupan tinggi. Minimum pemesanan 3.000 ekor (bisa kombinasi ukuran).
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-grow py-12">
        <div className="container-custom">
          {/* Type Filter */}
          {types.length > 2 && (
            <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
              {types.map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                    filterType === t
                      ? 'bg-primary-600 text-white shadow-md shadow-primary-600/25'
                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  {t === 'all' ? 'Semua Produk' : t}
                </button>
              ))}
            </div>
          )}

          {isLoading ? (
            <div className="flex justify-center py-20">
              <div className="spinner w-12 h-12"></div>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="card card-body text-center py-16 max-w-md mx-auto">
              <Fish className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-700 mb-1">Belum Ada Bibit Tersedia</h3>
              <p className="text-gray-500 text-sm">
                Saat ini stok bibit sedang dalam tahap persiapan pembesaran berikutnya.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredProducts.map((product) => {
                const unavailable = isProductUnavailable(product);
                return (
                <div 
                  key={product.id} 
                  className={`card card-hover overflow-hidden flex flex-col group border border-gray-200/80 ${unavailable ? 'opacity-90' : ''}`}
                >
                  {/* Image & Badges */}
                  <div className="relative h-56 bg-gray-100 overflow-hidden">
                    {product.image_url ? (
                      <img
                        src={getImageUrl(product.image_url)}
                        alt={product.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100 text-primary-600">
                        <Fish className="h-16 w-16 mb-2 opacity-60" />
                        <span className="text-xs font-semibold">Bibit Lele Mutiara</span>
                      </div>
                    )}

                    <div className="absolute top-3 right-3">
                      <span className={`badge ${!unavailable ? 'badge-success bg-white/95 backdrop-blur-sm' : 'badge-danger bg-white/95 backdrop-blur-sm'}`}>
                        {!unavailable ? `Tersedia • ${formatNumber(product.stok || 0)} ekor` : 'Stok Habis / Menunggu Pemasok'}
                      </span>
                    </div>

                    <div className="absolute bottom-3 left-3">
                      <span className="badge bg-gray-950/80 text-white border-0 font-medium text-xs backdrop-blur-sm">
                        Ukuran: {product.size}
                      </span>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="card-body flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-bold text-primary-600 uppercase tracking-wider">
                        {product.type}
                      </span>
                      <h3 className="text-xl font-bold text-gray-900 mt-1 mb-2 group-hover:text-primary-700 transition-colors">
                        {product.name}
                      </h3>
                      {product.description && (
                        <p className="text-sm text-gray-600 line-clamp-3 mb-4 leading-relaxed">
                          {product.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-5 border-t border-gray-100 flex items-center justify-between mt-auto">
                      <div>
                        <p className="text-xs text-gray-400 font-medium">Harga Satuan</p>
                        <p className="text-2xl font-extrabold text-primary-700">
                          {formatCurrency(product.price)}
                          <span className="text-xs font-normal text-gray-500"> /ekor</span>
                        </p>
                      </div>

                      <button
                        onClick={() => handleOrderSpecific(product)}
                        disabled={unavailable}
                        className={`btn text-xs py-2.5 px-4 shadow-sm ${
                          unavailable
                            ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                            : 'btn-primary'
                        }`}
                      >
                        <ShoppingBag className="h-4 w-4" />
                        <span>{unavailable ? 'Stok Habis' : 'Pesan Ukuran Ini'}</span>
                      </button>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}

          {/* Quick FAQ / Guide Section */}
          <div className="mt-16 card p-8 sm:p-10 bg-gradient-to-br from-primary-50/70 to-white border-primary-100">
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-primary-600 text-white">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Informasi Penting Sebelum Memesan</h3>
                  <p className="text-xs text-gray-500">Panduan untuk menjaga bibit tetap sehat dan hidup maksimal</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-gray-700">
                <div className="p-4 rounded-xl bg-white border border-gray-100 shadow-sm space-y-1">
                  <p className="font-bold text-gray-900 flex items-center space-x-2">
                    <Check className="h-4 w-4 text-green-600" />
                    <span>Minimal Order 3.000 Ekor</span>
                  </p>
                  <p className="text-xs text-gray-600">
                    Dapat dikombinasikan antara ukuran 3,5 cm dan 4,6 cm dalam satu invoice transaksi.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-white border border-gray-100 shadow-sm space-y-1">
                  <p className="font-bold text-gray-900 flex items-center space-x-2">
                    <Check className="h-4 w-4 text-green-600" />
                    <span>Garansi Pengiriman Aman</span>
                  </p>
                  <p className="text-xs text-gray-600">
                    Dikemas dengan kantong oksigen ganda berkualitas tinggi untuk memastikan bibit segar sampai kolam Anda.
                  </p>
                </div>
              </div>

              <div className="text-center pt-4">
                <Link to="/pesan" className="btn btn-primary px-8 py-3 text-sm font-bold shadow-md shadow-primary-600/20">
                  <ShoppingBag className="h-4 w-4" />
                  <span>Lanjutkan ke Halaman Pemesanan</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CatalogPage;
