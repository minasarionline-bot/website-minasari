import { Link } from 'react-router-dom';
import { 
  Fish, 
  ShoppingBag, 
  CheckCircle2, 
  TrendingUp, 
  ShieldCheck, 
  Truck, 
  ArrowRight, 
  Sparkles,
  Award,
  PhoneCall
} from 'lucide-react';
import { useQuery } from 'react-query';
import { productAPI, settingsAPI } from '../../utils/api';
import { formatCurrency, formatNumber, getImageUrl } from '../../utils/formatters';
import { isProductUnavailable } from '../../utils/constants';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import AquacultureCalculator from '../../components/AquacultureCalculator';
import FAQSection from '../../components/FAQSection';

const HomePage = () => {
  // Fetch site settings (including background image)
  const { data: settingsData } = useQuery('site-settings', settingsAPI.get, {
    staleTime: 1000 * 60 * 5 // 5 minutes cache
  });
  const settings = settingsData?.data?.data || {};

  // Fetch products
  const { data: productsData } = useQuery('home-products', () =>
    productAPI.getAll({ active_only: 'true' })
  );
  const products = productsData?.data?.data || [];


  const features = [
    {
      icon: Award,
      title: 'Kualitas Indukan Unggul',
      description: 'Dihasilkan dari indukan pilihan dengan laju pertumbuhan cepat dan daya tahan tinggi.'
    },
    {
      icon: ShieldCheck,
      title: 'Tingkat Hidup Tinggi',
      description: 'Bibit diseleksi secara ketat, sehat, lincah, bebas penyakit, dan siap tebar.'
    },
    {
      icon: Truck,
      title: 'Pengiriman Aman Terjamin',
      description: 'Pengemasan beroksigen standar aman siap antar ke berbagai wilayah Jawa Tengah.'
    },
    {
      icon: CheckCircle2,
      title: 'Pemesanan Transparan',
      description: 'Proses order mudah, cek status pesanan langsung tanpa ribet, serta verifikasi aman.'
    }
  ];

  const steps = [
    {
      step: '01',
      title: 'Pilih Bibit & Ukuran',
      desc: 'Tentukan ukuran bibit lele (3,5 cm atau 4,6 cm) dengan minimal order 3.000 ekor.'
    },
    {
      step: '02',
      title: 'Isi Data & Checkout',
      desc: 'Lengkapi nama, alamat, nomor WhatsApp, dan tentukan metode pengiriman atau ambil langsung.'
    },
    {
      step: '03',
      title: 'Bayar & Pantau',
      desc: 'Lakukan transfer ke rekening Bank BCA, upload bukti bayar, dan lacak status pesanan hingga bibit sampai.'
    }
  ];

  // Hero background image fallback (pakai foto lokal Pokdakan Mina Sari)
  const heroBg = settings.hero_bg_image 
    ? getImageUrl(settings.hero_bg_image) 
    : '/uploads/backgrounds/hero-bg-minasari.jpg';

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/50">
      <Navbar />

      {/* Hero Section with Admin Customizable Background */}
      <section className="relative min-h-[580px] lg:min-h-[640px] flex items-center justify-center text-white overflow-hidden bg-gray-950">
        {/* Dynamic Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-700 transform scale-105"
          style={{ backgroundImage: `url("${heroBg}")` }}
        ></div>

        {/* Sophisticated Multi-layer Gradient Overlay for readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-gray-950/95 via-gray-900/85 to-primary-950/75"></div>
        <div className="absolute inset-0 bg-radial-glow opacity-60 pointer-events-none"></div>

        <div className="container-custom relative z-10 py-20 lg:py-28">
          <div className="max-w-3xl space-y-6">
            {/* Pill Badge */}
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-primary-500/20 border border-primary-400/30 text-primary-300 text-xs sm:text-sm font-medium backdrop-blur-md">
              <Sparkles className="h-4 w-4 text-secondary-400" />
              <span>{settings.hero_badge || 'Kelompok Pembudidaya Ikan Terpercaya • Jawa Tengah'}</span>
            </div>

            {/* Main Title */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
              {settings.hero_title || 'Bibit Lele Mutiara Berkualitas Unggul'}
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg lg:text-xl text-gray-200 leading-relaxed font-normal">
              {settings.hero_subtitle || 'Pokdakan Mina Sari menyediakan bibit lele mutiara sehat, lincah, dan bersertifikasi untuk mendukung kesuksesan panen budidaya Anda di seluruh Jawa Tengah.'}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <Link
                to="/pesan"
                className="btn btn-primary text-base px-7 py-3.5 shadow-xl shadow-primary-600/30 hover:shadow-primary-600/50 justify-center"
              >
                <ShoppingBag className="h-5 w-5" />
                <span>Pesan Bibit Sekarang</span>
              </Link>
              <Link
                to="/katalog"
                className="btn bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-md text-base px-6 py-3.5 justify-center font-semibold"
              >
                <span>Lihat Katalog & Ukuran</span>
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Floating Quick Stats Bar */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-gray-950/80 to-transparent pt-6 pb-4">
          <div className="container-custom">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-3 px-6 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-white text-center">
              <div>
                <p className="text-xl sm:text-2xl font-bold text-secondary-400">3.000+</p>
                <p className="text-xs text-gray-300">Min. Ekor Pemesanan</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-primary-300">95%+</p>
                <p className="text-xs text-gray-300">Laju Daya Tahan</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-secondary-400">Jawa Tengah</p>
                <p className="text-xs text-gray-300">Cakupan Pengiriman</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-primary-300">Grade A</p>
                <p className="text-xs text-gray-300">Sortir & Ukuran Rata</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="py-20 bg-white">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs uppercase font-bold text-primary-600 tracking-wider bg-primary-50 px-3 py-1 rounded-full border border-primary-200/50">
              Katalog Pilihan
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-3 mb-4">
              Bibit Lele Siap Tebar
            </h2>
            <p className="text-gray-600 text-sm sm:text-base">
              Tersedia berbagai pilihan ukuran bibit lele mutiara dengan harga terjangkau langsung dari petani Pokdakan Mina Sari.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {products.slice(0, 3).map((product) => {
              const unavailable = isProductUnavailable(product);
              return (
              <div 
                key={product.id} 
                className="card card-hover overflow-hidden flex flex-col border border-gray-100 group"
              >
                {/* Product Image */}
                <div className="relative h-56 bg-gray-100 overflow-hidden">
                  {product.image_url ? (
                    <img
                      src={getImageUrl(product.image_url)}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-primary-50 to-primary-100/50 text-primary-600">
                      <Fish className="h-16 w-16 mb-2 opacity-60" />
                      <span className="text-xs font-semibold text-primary-700">Pokdakan Mina Sari</span>
                    </div>
                  )}

                  <div className="absolute top-3 right-3">
                    <span className={`badge ${!unavailable ? 'badge-success bg-white/95' : 'badge-danger bg-white/95'}`}>
                      {!unavailable ? `Tersedia (${formatNumber(product.stok || 0)} ekor)` : 'Stok Habis / Menunggu Pemasok'}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3">
                    <span className="badge bg-gray-900/80 text-white backdrop-blur-sm border-0 font-medium">
                      Ukuran: {product.size}
                    </span>
                  </div>
                </div>

                {/* Product Content */}
                <div className="card-body flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-semibold text-primary-600 uppercase tracking-wide">
                      {product.type}
                    </span>
                    <h3 className="text-xl font-bold text-gray-900 mt-1 mb-2 group-hover:text-primary-700 transition-colors">
                      {product.name}
                    </h3>
                    {product.description && (
                      <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                        {product.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-gray-100 flex items-center justify-between mt-auto">
                    <div>
                      <p className="text-xs text-gray-400">Harga Satuan</p>
                      <p className="text-2xl font-extrabold text-primary-700">
                        {formatCurrency(product.price)}
                        <span className="text-xs font-normal text-gray-500"> /ekor</span>
                      </p>
                    </div>
                    {unavailable ? (
                      <button
                        type="button"
                        disabled
                        className="btn bg-gray-200 text-gray-500 text-xs py-2 px-3.5 cursor-not-allowed"
                      >
                        <span>Stok Habis</span>
                      </button>
                    ) : (
                      <Link
                        to="/pesan"
                        state={{ selectedProductId: product.id }}
                        className="btn btn-primary text-xs py-2 px-3.5 shadow-sm"
                      >
                        <span>Pesan</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
              );
            })}
          </div>

          <div className="text-center mt-12">
            <Link
              to="/katalog"
              className="btn btn-secondary inline-flex items-center space-x-2 text-sm px-6 py-3"
            >
              <span>Lihat Semua Produk Katalog</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Why Choose Us (Features) — dengan foto background subtle seperti halaman Profil */}
      <section className="py-20 relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url('/uploads/gallery/deretan-kolam-terpal-paranet.jpg')` }}
        />
        <div className="absolute inset-0 bg-white/90 backdrop-blur-sm" />
        <div className="container-custom relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs uppercase font-bold text-primary-600 tracking-wider bg-primary-100/50 px-3 py-1 rounded-full">
              Keunggulan Kami
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-3 mb-4">
              Mengapa Memilih Mina Sari?
            </h2>
            <p className="text-gray-600 text-sm sm:text-base">
              Komitmen kami adalah kepuasan petani dan kelangsungan hidup bibit yang tinggi hingga masa panen tiba.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, idx) => (
              <div 
                key={idx} 
                className="card card-hover p-6 bg-white border-0 shadow-sm"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-primary-600 to-primary-400 flex items-center justify-center text-white mb-5 shadow-md shadow-primary-500/20">
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 Steps Ordering Guide */}
      <section className="py-20 bg-white">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs uppercase font-bold text-primary-600 tracking-wider bg-primary-50 px-3 py-1 rounded-full">
              Mudah & Cepat
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-3 mb-4">
              Cara Pemesanan Bibit
            </h2>
            <p className="text-gray-600 text-sm sm:text-base">
              Hanya butuh beberapa menit untuk memesan bibit berkualitas langsung ke kolam Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {steps.map((st, i) => (
              <div key={i} className="card p-8 bg-gray-50/50 border border-gray-100 relative">
                <span className="text-4xl font-black text-primary-200/80 mb-4 block">
                  {st.step}
                </span>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{st.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Aquaculture Calculator Section — background kolam terpal lembut & bersih */}
      <section className="py-20 relative overflow-hidden border-y border-gray-100">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url('/uploads/backgrounds/hero-bg-kolam-terpal.jpg')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/95 via-primary-50/90 to-white/95 backdrop-blur-md" />
        <div className="container-custom relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs uppercase font-bold text-primary-600 tracking-wider bg-primary-100/60 px-3.5 py-1 rounded-full border border-primary-200/50">
              Perencanaan Kolam Mitra
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-3 mb-3">
              Simulasi Kebutuhan Tebar Kolam
            </h2>
            <p className="text-gray-600 text-sm sm:text-base">
              Gunakan simulasi interaktif di bawah untuk memperkirakan ukuran kolam terpal, pakan, dan potensi tonase panen lele Anda.
            </p>
          </div>

          <AquacultureCalculator />
        </div>
      </section>

      {/* FAQ Accordion Section */}
      <FAQSection />


      {/* Modern CTA Banner — foto background nyata seperti halaman Profil */}
      <section className="py-16 bg-white">
        <div className="container-custom">
          <div className="relative rounded-3xl overflow-hidden p-8 sm:p-14 shadow-xl">
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url('/uploads/gallery/packing-pengiriman-jeriken-lele.jpg')` }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-primary-950/92 via-primary-900/85 to-gray-950/75" />

            <div className="relative z-10 max-w-2xl">
              <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-white/95 text-xs font-bold border border-white/25 mb-4">
                Siap Melayani Kebutuhan Anda
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4 drop-shadow-md">
                Mulai Budidaya Lele Sukses Bersama Pokdakan Mina Sari
              </h2>
              <p className="text-white/85 text-sm sm:text-base leading-relaxed mb-8">
                Pesan bibit lele mutiara minimal 3.000 ekor. Konsultasikan kebutuhan tebar kolam Anda bersama kami.
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  to="/pesan"
                  className="btn btn-primary text-sm sm:text-base font-bold shadow-lg shadow-primary-600/30"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Pesan Bibit Sekarang</span>
                </Link>
                <Link
                  to="/cek-pesanan"
                  className="btn bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-md text-sm sm:text-base font-semibold"
                >
                  <span>Cek Status Pesanan</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default HomePage;
