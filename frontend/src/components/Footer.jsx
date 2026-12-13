import { Link } from 'react-router-dom';
import { Fish, Mail, Phone, MapPin, Clock, ShieldCheck, Heart } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-gray-950 text-white relative overflow-hidden border-t border-gray-800">
      {/* Subtle top glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-24 bg-primary-600/10 blur-3xl rounded-full pointer-events-none"></div>

      <div className="container-custom pt-16 pb-12 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-primary-500 to-primary-300 flex items-center justify-center text-white shadow-lg shadow-primary-500/20">
                <Fish className="h-5 w-5 transform -rotate-12" />
              </div>
              <div>
                <span className="text-xl font-extrabold text-white">Pokdakan Mina Sari</span>
                <p className="text-xs text-primary-400 font-medium">Budidaya Lele Berkualitas</p>
              </div>
            </Link>

            <p className="text-gray-400 text-sm leading-relaxed max-w-sm">
              Kelompok Pembudidaya Ikan (Pokdakan) yang berdedikasi menyediakan bibit lele mutiara unggul, sehat, berdaya tahan tinggi, dan terpercaya di Jawa Tengah.
            </p>

            <div className="flex items-center space-x-3 pt-2">
              <div className="flex items-center space-x-2 text-xs text-primary-300 bg-primary-950/80 border border-primary-800/40 px-3 py-1.5 rounded-full">
                <ShieldCheck className="h-4 w-4 text-primary-400" />
                <span>Bibit Bersertifikasi & Berkualitas</span>
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Navigasi Cepat
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-400">
              <li>
                <Link to="/" className="hover:text-primary-400 transition-colors">
                  Beranda
                </Link>
              </li>
              <li>
                <Link to="/profil" className="hover:text-primary-400 transition-colors">
                  Profil Kelompok
                </Link>
              </li>
              <li>
                <Link to="/katalog" className="hover:text-primary-400 transition-colors">
                  Katalog Bibit Lele
                </Link>
              </li>
              <li>
                <Link to="/pesan" className="hover:text-primary-400 transition-colors">
                  Pemesanan Online
                </Link>
              </li>
              <li>
                <Link to="/cek-pesanan" className="hover:text-primary-400 transition-colors">
                  Lacak Status Pesanan
                </Link>
              </li>
            </ul>
          </div>

          {/* Operational Hours */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Layanan & Operasional
            </h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li className="flex items-start space-x-2.5">
                <Clock className="h-4 w-4 text-primary-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-gray-200 font-medium">Buka Setiap Hari</p>
                  <p className="text-xs text-gray-400">07:00 - 17:00 WIB</p>
                </div>
              </li>
              <li className="text-xs leading-relaxed text-gray-400">
                Pemesanan online dapat dilakukan 24 jam. Konfirmasi dan pengiriman diproses pada jam operasional.
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              Kontak Kami
            </h4>
            <ul className="space-y-3 text-sm text-gray-400">
              <li className="flex items-start space-x-2.5">
                <MapPin className="h-4 w-4 text-primary-400 flex-shrink-0 mt-0.5" />
                <span>Jawa Tengah, Indonesia</span>
              </li>
              <li className="flex items-center space-x-2.5">
                <Phone className="h-4 w-4 text-primary-400 flex-shrink-0" />
                <a 
                  href="https://wa.me/6281234567890" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="hover:text-primary-400 transition-colors"
                >
                  0851-1962-1055
                </a>
              </li>
              <li className="flex items-center space-x-2.5">
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-gray-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-400 gap-4">
          <p>© {new Date().getFullYear()} Pokdakan Mina Sari. Hak Cipta Dilindungi.</p>
          <div className="flex items-center space-x-4">
            <Link to="/admin/login" className="text-gray-400 hover:text-gray-200 transition-colors">
              Portal Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
