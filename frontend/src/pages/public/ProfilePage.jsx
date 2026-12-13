import { useState, useMemo } from 'react';
import { useQuery } from 'react-query';
import { Link } from 'react-router-dom';
import { profileAPI, galleryAPI, settingsAPI } from '../../utils/api';
import { getImageUrl } from '../../utils/formatters';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { 
  Fish, 
  Compass, 
  Target, 
  CheckCircle2, 
  Award, 
  ShieldCheck, 
  History, 
  Users, 
  Sparkles, 
  ArrowRight, 
  MessageCircle, 
  ZoomIn, 
  X, 
  TrendingUp, 
  HeartHandshake,
  MapPin,
  Calendar
} from 'lucide-react';

const ProfilePage = () => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activePhotoModal, setActivePhotoModal] = useState(null);

  // Fetch profile sections
  const { data: profileData, isLoading: profileLoading } = useQuery(
    'profile-public',
    () => profileAPI.getAll({ active_only: true })
  );

  // Fetch site settings
  const { data: settingsData } = useQuery(
    'site-settings-profile',
    settingsAPI.get,
    { staleTime: 1000 * 60 * 5 }
  );

  // Fetch gallery photos
  const { data: galleryData, isLoading: galleryLoading } = useQuery(
    ['gallery-public-page', selectedCategory],
    async () => {
      const params = { active_only: 'true' };
      if (selectedCategory !== 'all') {
        params.category = selectedCategory;
      }
      const response = await galleryAPI.getAll(params);
      return response?.data?.data || [];
    }
  );

  const profiles = profileData?.data?.data || [];
  const galleryPhotos = galleryData || [];
  const settings = settingsData?.data?.data || {};

  // Group profile items by section
  const sections = useMemo(() => {
    const map = {
      about: [],
      vision: [],
      mission: [],
      history: [],
      structure: []
    };
    profiles.forEach(item => {
      if (map[item.section]) {
        map[item.section].push(item);
      }
    });
    return map;
  }, [profiles]);

  // Primary section items
  const aboutItem = sections.about[0] || null;
  const visionItem = sections.vision[0] || null;
  const missionItem = sections.mission[0] || null;
  const historyItem = sections.history[0] || null;
  const structureItems = sections.structure;

  // Helper to parse mission lines into array
  const missionPoints = useMemo(() => {
    if (!missionItem?.content) return [];
    return missionItem.content
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .map(line => line.replace(/^(\d+[\.\)]|\-|\*|\•)\s*/, ''));
  }, [missionItem]);

  const categories = [
    { value: 'all', label: 'Semua Foto' },
    { value: 'produk', label: 'Bibit & Produk' },
    { value: 'kegiatan', label: 'Kegiatan Kolam' },
    { value: 'dokumentasi', label: 'Dokumentasi' }
  ];

  const highlights = [
    {
      icon: Award,
      title: 'Bibit Lele Mutiara Pilihan',
      desc: 'Galur unggul bersertifikasi dengan laju pertumbuhan optimal dan konversi pakan efisien.'
    },
    {
      icon: ShieldCheck,
      title: 'Karantina & Standar Higienis',
      desc: 'Sistem bio-security kolam ketat guna mencegah patogen dan memastikan benih bebas parasit.'
    },
    {
      icon: TrendingUp,
      title: 'Tingkat Kelulushidupan 95%+',
      desc: 'Benih aktif, gesit, dan adaptif terhadap berbagai kondisi kolam pembesaran mitra.'
    },
    {
      icon: HeartHandshake,
      title: 'Pendampingan Pembudidaya',
      desc: 'Mendampingi peternak dari tata kelola air, pemberian pakan hingga persiapan panen.'
    }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/60 selection:bg-primary-500 selection:text-white">
      <Navbar />

      {/* Hero Header Section — Full Photo Background */}
      <section className="relative min-h-[480px] lg:min-h-[540px] flex items-center justify-center text-white overflow-hidden bg-gray-950">
        {/* Background foto asli Pokdakan */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-105"
          style={{ backgroundImage: `url('/uploads/backgrounds/hero-bg-minasari.jpg')` }}
        />

        {/* Gradient overlay berlapis agar teks terbaca */}
        <div className="absolute inset-0 bg-gradient-to-b from-gray-950/80 via-gray-900/70 to-gray-950/90" />
        {/* Subtle tint hijau pokdakan */}
        <div className="absolute inset-0 bg-gradient-to-r from-primary-950/50 via-transparent to-transparent" />

        {/* Decorative bokeh circles */}
        <div className="absolute top-10 right-10 w-72 h-72 bg-primary-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 left-10 w-56 h-56 bg-secondary-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="container-custom relative z-10 text-center max-w-4xl mx-auto py-20 lg:py-28 space-y-6">
          {/* Badge */}
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-white/90 text-xs sm:text-sm font-semibold backdrop-blur-md shadow-sm">
            <Sparkles className="h-4 w-4 text-secondary-300" />
            <span>Mengenal Lebih Dekat Pokdakan Mina Sari</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-white drop-shadow-lg">
            Dedikasi untuk Budidaya Lele{' '}
            <span className="bg-gradient-to-r from-primary-300 via-secondary-300 to-emerald-300 bg-clip-text text-transparent">
              Unggul & Terpercaya
            </span>
          </h1>

          <p className="text-white/80 text-base sm:text-lg max-w-2xl mx-auto font-normal leading-relaxed drop-shadow">
            Menghadirkan bibit lele mutiara berkualitas tinggi melalui praktik budidaya modern dan berkelanjutan untuk memberdayakan petani ikan di Jawa Tengah.
          </p>

          {/* Quick Metrics Bar — glassmorphism card */}
          <div className="pt-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-0 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 shadow-xl max-w-3xl mx-auto text-center overflow-hidden">
              <div className="p-4 sm:p-6">
                <p className="text-2xl sm:text-3xl font-extrabold text-white">100%</p>
                <p className="text-xs text-white/70 font-medium mt-0.5">Indukan Pilihan</p>
              </div>
              <div className="p-4 sm:p-6 border-l border-white/15">
                <p className="text-2xl sm:text-3xl font-extrabold text-secondary-300">Grade A</p>
                <p className="text-xs text-white/70 font-medium mt-0.5">Seleksi Sortir Ketat</p>
              </div>
              <div className="p-4 sm:p-6 border-t md:border-t-0 md:border-l border-white/15">
                <p className="text-2xl sm:text-3xl font-extrabold text-white">35+</p>
                <p className="text-xs text-white/70 font-medium mt-0.5">Kab/Kota Jangkauan</p>
              </div>
              <div className="p-4 sm:p-6 border-t md:border-t-0 md:border-l border-white/15">
                <p className="text-2xl sm:text-3xl font-extrabold text-secondary-300">95%+</p>
                <p className="text-xs text-white/70 font-medium mt-0.5">Daya Hidup Kolam</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="flex-grow py-16 space-y-24">
        {/* Section 1: Tentang Kami (Split Showcase) */}
        <section className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center space-x-2 text-xs font-bold text-primary-600 uppercase tracking-wider bg-primary-50 px-3 py-1 rounded-full border border-primary-200/50">
                <Fish className="h-3.5 w-3.5" />
                <span>Profil & Identitas Kelompok</span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
                {aboutItem?.title || 'Tentang Pokdakan Mina Sari'}
              </h2>

              <div className="text-gray-600 text-base leading-relaxed space-y-4">
                <p className="whitespace-pre-line text-justify">
                  {aboutItem?.content ||
                    'Pokdakan Mina Sari adalah kelompok pembudidaya ikan berbadan hukum yang berfokus pada pembibitan, pembenihan, dan pembesaran lele mutiara berkualitas tinggi. Dengan pengelolaan kolam berbasis standar higienis dan pemilihan indukan unggul, kami siap memenuhi kebutuhan bibit lele untuk petani di seluruh pelosok Jawa Tengah.'}
                </p>
              </div>

              {/* Pillars / Feature checks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
                <div className="flex items-start space-x-2.5 p-3.5 rounded-xl bg-white border border-gray-100 shadow-sm">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">Kelompok Resmi Terdaftar</h4>
                    <p className="text-xs text-gray-500">Kemitraan aman dan terpercaya</p>
                  </div>
                </div>

                <div className="flex items-start space-x-2.5 p-3.5 rounded-xl bg-white border border-gray-100 shadow-sm">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">Standar Oksigen Pengiriman</h4>
                    <p className="text-xs text-gray-500">Segar & fit sampai tujuan</p>
                  </div>
                </div>

                <div className="flex items-start space-x-2.5 p-3.5 rounded-xl bg-white border border-gray-100 shadow-sm">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">Keseragaman Ukuran</h4>
                    <p className="text-xs text-gray-500">Grading rutin & akurat</p>
                  </div>
                </div>

                <div className="flex items-start space-x-2.5 p-3.5 rounded-xl bg-white border border-gray-100 shadow-sm">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">Harga Langsung Peternak</h4>
                    <p className="text-xs text-gray-500">Kompetitif & transparan</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Visual Card */}
            <div className="lg:col-span-5">
              <div className="relative">
                {/* Decorative border ring */}
                <div className="absolute -inset-3 rounded-3xl bg-gradient-to-tr from-primary-600 to-secondary-400 opacity-20 blur-xl"></div>

                <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-white border border-gray-100">
                  <img
                    src={
                      aboutItem?.image_url
                        ? getImageUrl(aboutItem.image_url)
                        : 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80'
                    }
                    alt={aboutItem?.title || 'Kolam Pokdakan Mina Sari'}
                    className="w-full h-80 sm:h-96 object-cover"
                  />

                  {/* Floating badge */}
                  <div className="absolute bottom-4 inset-x-4 p-4 rounded-2xl bg-white/95 backdrop-blur-md border border-white/60 shadow-lg flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-primary-600 text-white flex items-center justify-center">
                        <Fish className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-bold text-gray-900 text-sm">Pokdakan Mina Sari</p>
                        <p className="text-xs text-gray-500 flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-primary-600" /> Jawa Tengah, Indonesia
                        </p>
                      </div>
                    </div>
                    <span className="badge badge-success text-[11px]">Aktif & Produktif</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Visi & Misi — dengan foto background subtle */}
        <section className="relative py-16 sm:py-20 overflow-hidden">
          {/* Foto background blur/subtle */}
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('/uploads/gallery/deretan-kolam-terpal-paranet.jpg')` }}
          />
          <div className="absolute inset-0 bg-white/90 backdrop-blur-sm" />
          <div className="container-custom relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <span className="text-xs uppercase font-bold text-primary-600 tracking-wider bg-primary-100/60 px-3 py-1 rounded-full border border-primary-200/40">
                Arah & Landasan
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-3 mb-4">
                Visi & Misi Kami
              </h2>
              <p className="text-gray-600 text-sm sm:text-base">
                Prinsip dan tujuan utama yang membimbing setiap langkah pengembangan bibit lele Pokdakan Mina Sari.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Visi Card (Bento Left: 5 cols) */}
              <div className="lg:col-span-5 flex">
                <div className="relative w-full rounded-3xl overflow-hidden bg-gradient-to-br from-primary-50/60 via-white to-primary-100/30 border border-primary-200/80 p-8 sm:p-10 flex flex-col justify-between shadow-sm">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-primary-200/30 rounded-full blur-2xl pointer-events-none"></div>

                  <div className="relative z-10 space-y-6">
                    <div className="w-14 h-14 rounded-2xl bg-white border border-primary-200 shadow-sm flex items-center justify-center text-primary-600">
                      <Target className="h-7 w-7" />
                    </div>

                    <div>
                      <span className="text-xs uppercase font-bold tracking-widest text-primary-600">
                        Pandangan Masa Depan
                      </span>
                      <h3 className="text-2xl sm:text-3xl font-extrabold mt-1 text-gray-900">
                        {visionItem?.title || 'Visi Pokdakan'}
                      </h3>
                    </div>

                    <div className="relative">
                      <span className="text-6xl font-serif text-primary-200 absolute -top-6 -left-3 select-none">
                        “
                      </span>
                      <p className="text-lg sm:text-xl font-medium text-gray-700 italic relative z-10 leading-relaxed pt-2">
                        {visionItem?.content ||
                          'Menjadi penyedia bibit lele terpercaya dan berkualitas tinggi yang menjadi rujukan utama bagi pembudidaya di Jawa Tengah.'}
                      </p>
                    </div>
                  </div>

                  <div className="relative z-10 pt-8 border-t border-gray-100 mt-6 flex items-center justify-between text-xs font-semibold text-primary-700">
                    <span>Komitmen Mutu</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-400"></span>
                    <span>Keberlanjutan</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-400"></span>
                    <span>Kemakmuran Petani</span>
                  </div>
                </div>
              </div>

              {/* Misi Card (Bento Right: 7 cols) */}
              <div className="lg:col-span-7 flex relative z-10">
                <div className="w-full card p-8 sm:p-10 border border-gray-100 bg-white flex flex-col justify-between shadow-sm">
                  <div>
                    <div className="flex items-center space-x-3 mb-6">
                      <div className="w-12 h-12 rounded-2xl bg-primary-50 border border-primary-100 flex items-center justify-center text-primary-600">
                        <Compass className="h-6 w-6" />
                      </div>
                      <div>
                        <span className="text-xs uppercase font-bold tracking-widest text-primary-600">
                          Langkah Konkret
                        </span>
                        <h3 className="text-2xl font-extrabold text-gray-900">
                          {missionItem?.title || 'Misi Pokdakan'}
                        </h3>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {missionPoints.length > 0 ? (
                        missionPoints.map((point, index) => (
                          <div
                            key={index}
                            className="group p-4 rounded-2xl bg-gray-50/70 hover:bg-primary-50/50 border border-gray-100 hover:border-primary-200 transition-all duration-200 flex items-start space-x-4"
                          >
                            <span className="w-8 h-8 rounded-xl bg-white group-hover:bg-primary-600 group-hover:text-white border border-gray-200 group-hover:border-primary-600 text-primary-700 font-extrabold text-sm flex items-center justify-center flex-shrink-0 transition-colors shadow-sm">
                              {index + 1}
                            </span>
                            <p className="text-gray-700 font-medium text-sm sm:text-base leading-relaxed pt-1">
                              {point}
                            </p>
                          </div>
                        ))
                      ) : (
                        <div className="space-y-3">
                          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex items-start space-x-3">
                            <CheckCircle2 className="h-5 w-5 text-primary-600 flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-gray-700">
                              Menghasilkan bibit lele berkualitas tinggi dengan seleksi ketat.
                            </p>
                          </div>
                          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex items-start space-x-3">
                            <CheckCircle2 className="h-5 w-5 text-primary-600 flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-gray-700">
                              Memberikan pelayanan terbaik dan transparan kepada pelanggan.
                            </p>
                          </div>
                          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex items-start space-x-3">
                            <CheckCircle2 className="h-5 w-5 text-primary-600 flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-gray-700">
                              Mendukung pengembangan teknik budidaya lele modern di masyarakat.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-8 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                    <span>Fokus: Peningkatan Kesejahteraan Pembudidaya</span>
                    <span className="font-semibold text-primary-600">Standar Pokdakan</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Sejarah & Perjalanan — full photo background */}
        {historyItem && (
          <section className="relative overflow-hidden min-h-[400px] flex items-center">
            {/* Foto background */}
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url('/uploads/gallery/kegiatan-panen-sortir-kolam-semen.jpg')` }}
            />
            {/* Overlay gelap agar teks terbaca */}
            <div className="absolute inset-0 bg-gradient-to-r from-gray-950/90 via-gray-900/80 to-gray-950/60" />

            <div className="container-custom relative z-10 py-16">
              <div className="max-w-2xl space-y-5">
                <div className="inline-flex items-center space-x-2 text-xs font-bold text-secondary-300 uppercase tracking-wider bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full border border-white/20">
                  <History className="h-3.5 w-3.5" />
                  <span>Jejak Langkah</span>
                </div>

                <h2 className="text-3xl sm:text-4xl font-extrabold text-white drop-shadow-lg">
                  {historyItem.title || 'Sejarah Pokdakan Mina Sari'}
                </h2>

                <p className="text-white/80 text-base leading-relaxed whitespace-pre-line text-justify">
                  {historyItem.content}
                </p>

                {historyItem.image_url && (
                  <div className="pt-4">
                    <img
                      src={getImageUrl(historyItem.image_url)}
                      alt={historyItem.title}
                      className="rounded-2xl w-full max-h-72 object-cover border border-white/20 shadow-xl"
                    />
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Section 4: Nilai Keunggulan (Core Values) */}
        <section className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs uppercase font-bold text-primary-600 tracking-wider bg-primary-50 px-3 py-1 rounded-full">
              Standar Operasional
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-3 mb-4">
              Nilai Utama Pokdakan Mina Sari
            </h2>
            <p className="text-gray-600 text-sm sm:text-base">
              Setiap ekor benih yang kami keluarkan melalui proses kendali mutu yang ketat.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {highlights.map((item, idx) => (
              <div
                key={idx}
                className="card card-hover p-6 bg-white border border-gray-100 flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary-600 to-primary-400 text-white flex items-center justify-center mb-5 shadow-md shadow-primary-500/20">
                    <item.icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-bold text-lg text-gray-900 mb-2">{item.title}</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 5: Struktur Organisasi (Optional if present) */}
        {structureItems.length > 0 && (
          <section className="container-custom">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs uppercase font-bold text-primary-600 tracking-wider bg-primary-50 px-3 py-1 rounded-full">
                Tata Kelola
              </span>
              <h2 className="text-3xl font-extrabold text-gray-900 mt-3 mb-3">
                Struktur Organisasi
              </h2>
              <p className="text-gray-600 text-sm">
                Pengurus dan anggota pengelola Pokdakan Mina Sari yang berdedikasi.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {structureItems.map((item) => (
                <div key={item.id} className="card p-6 text-center border border-gray-100">
                  {item.image_url ? (
                    <img
                      src={getImageUrl(item.image_url)}
                      alt={item.title}
                      className="w-24 h-24 rounded-full mx-auto object-cover mb-4 border-2 border-primary-500"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center mx-auto mb-4 font-bold text-xl">
                      <Users className="h-8 w-8" />
                    </div>
                  )}
                  <h3 className="font-bold text-lg text-gray-900">{item.title}</h3>
                  <p className="text-sm text-primary-600 font-medium mb-2">{item.section}</p>
                  <p className="text-xs text-gray-500 whitespace-pre-line">{item.content}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 6: Galeri Foto Interaktif (Gallery with Lightbox) */}
        <section className="container-custom">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between mb-8">
            <div>
              <span className="text-xs uppercase font-bold text-primary-600 tracking-wider bg-primary-100/60 px-3 py-1 rounded-full">
                Dokumentasi Lapangan
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-2">
                Galeri Kolam & Kegiatan
              </h2>
              <p className="text-gray-500 text-sm mt-1">
                Aktivitas pembibitan, seleksi sortir benih, dan panen Pokdakan Mina Sari
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-2 mt-4 md:mt-0">
              {categories.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => setSelectedCategory(cat.value)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                    selectedCategory === cat.value
                      ? 'bg-primary-600 text-white shadow-md shadow-primary-600/20'
                      : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Photos Grid */}
          {galleryLoading ? (
            <div className="flex justify-center py-20">
              <div className="spinner w-12 h-12"></div>
            </div>
          ) : galleryPhotos.length === 0 ? (
            <div className="card card-body text-center py-16 text-gray-500">
              Belum ada foto dokumentasi pada kategori ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {galleryPhotos.map((photo) => (
                <div
                  key={photo.id}
                  onClick={() => setActivePhotoModal(photo)}
                  className="group relative aspect-[4/3] rounded-2xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-300 cursor-pointer bg-gray-100 border border-gray-100"
                >
                  <img
                    src={getImageUrl(photo.image_url)}
                    alt={photo.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-950/80 via-gray-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs uppercase font-semibold text-secondary-400">
                          {photo.category}
                        </span>
                        <h3 className="font-bold text-base mt-0.5">{photo.title}</h3>
                        {photo.description && (
                          <p className="text-xs text-gray-300 line-clamp-1 mt-0.5">
                            {photo.description}
                          </p>
                        )}
                      </div>
                      <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                        <ZoomIn className="h-4 w-4" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 7: CTA Banner — foto background nyata */}
        <section className="relative overflow-hidden min-h-[320px] flex items-center">
          {/* Foto background pengiriman jeriken */}
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('/uploads/gallery/packing-pengiriman-jeriken-lele.jpg')` }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary-950/92 via-primary-900/85 to-gray-950/70" />

          <div className="container-custom relative z-10 py-16">
            <div className="max-w-2xl space-y-5">
              <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-sm text-white/90 text-xs font-bold border border-white/20">
                Kemitraan & Pemesanan
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white drop-shadow-lg">
                Siap Memulai Budidaya Bersama Mina Sari?
              </h2>
              <p className="text-white/80 text-sm sm:text-base leading-relaxed">
                Kami siap memasok bibit lele mutiara berkualitas prima langsung ke kolam Anda dengan minimal order 3.000 ekor.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <Link
                  to="/pesan"
                  className="btn btn-primary font-bold px-7 py-3 text-sm sm:text-base shadow-lg shadow-primary-600/30"
                >
                  <span>Pesan Bibit Sekarang</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <a
                  href={`https://wa.me/62${(settings.contact_whatsapp || '081234567890').replace(/^0+/, '')}?text=Halo%20Pokdakan%20Mina%20Sari,%20saya%20ingin%20konsultasi%20pemesanan%20bibit%20lele.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn bg-emerald-500 hover:bg-emerald-400 text-white font-bold px-6 py-3 text-sm sm:text-base shadow-md flex items-center justify-center space-x-2"
                >
                  <MessageCircle className="h-5 w-5" />
                  <span>Konsultasi via WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Lightbox Modal for Gallery Photo Preview */}
      {activePhotoModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActivePhotoModal(null)}
        >
          <div
            className="relative bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl animate-scaleUp"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActivePhotoModal(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="max-h-[70vh] bg-black flex items-center justify-center overflow-hidden">
              <img
                src={getImageUrl(activePhotoModal.image_url)}
                alt={activePhotoModal.title}
                className="max-h-[70vh] w-auto object-contain mx-auto"
              />
            </div>

            <div className="p-6 space-y-2">
              <div className="flex items-center justify-between">
                <span className="badge badge-info text-xs uppercase">
                  {activePhotoModal.category}
                </span>
                <span className="text-xs text-gray-400">Dokumentasi Mina Sari</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900">{activePhotoModal.title}</h3>
              {activePhotoModal.description && (
                <p className="text-gray-600 text-sm leading-relaxed">
                  {activePhotoModal.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default ProfilePage;
