import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Menu,
  X,
  Fish,
  ShoppingBag,
  Search,
  User,
  LogOut,
  LogIn,
  UserPlus,
  ClipboardList,
  LayoutDashboard
} from 'lucide-react';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, isCustomer, logout } = useAuth();

  const navigation = [
    { name: 'Beranda', path: '/' },
    { name: 'Profil', path: '/profil' },
    { name: 'Katalog Bibit', path: '/katalog' },
    { name: 'Cek Pesanan', path: '/cek-pesanan', icon: Search },
    ...(isCustomer ? [{ name: 'Pesanan Saya', path: '/pesanan-saya', icon: ClipboardList }] : [])
  ];

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const handleLogout = () => {
    logout();
    setIsOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 transition-all">
      <div className="container-custom">
        <div className="flex justify-between items-center h-20">
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-primary-600 to-primary-400 flex items-center justify-center text-white shadow-md shadow-primary-500/25 group-hover:scale-105 transition-transform duration-200">
              <Fish className="h-6 w-6 transform -rotate-12" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="text-xl font-extrabold bg-gradient-to-r from-gray-900 to-primary-900 bg-clip-text text-transparent">
                  Mina Sari
                </span>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary-500"></span>
              </div>
              <p className="text-[11px] font-medium text-gray-400 tracking-wider uppercase">
                Pokdakan Bibit Lele
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1">
            {navigation.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center space-x-1.5 ${
                    active
                      ? 'text-primary-700 bg-primary-50/80 shadow-sm'
                      : 'text-gray-600 hover:text-primary-600 hover:bg-gray-50'
                  }`}
                >
                  {item.icon && <item.icon className="h-4 w-4" />}
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Desktop Action Buttons */}
          <div className="hidden lg:flex items-center space-x-2.5">
            {!isAuthenticated ? (
              <>
                <Link
                  to="/masuk"
                  className="px-3.5 py-2 rounded-xl text-sm font-semibold text-gray-700 hover:text-primary-700 hover:bg-gray-100 transition-colors flex items-center space-x-1.5"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Masuk</span>
                </Link>
                <Link
                  to="/daftar"
                  className="px-3.5 py-2 rounded-xl text-sm font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 border border-primary-200/60 transition-colors flex items-center space-x-1.5"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Daftar</span>
                </Link>
              </>
            ) : isAdmin ? (
              <Link
                to="/admin"
                className="px-3.5 py-2 rounded-xl text-sm font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 border border-primary-200/60 transition-colors flex items-center space-x-1.5"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard Admin</span>
              </Link>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/pesanan-saya"
                  className="px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 hover:border-primary-300 flex items-center space-x-1.5"
                  title="Lihat Riwayat & Kelola Pesanan"
                >
                  <User className="h-3.5 w-3.5 text-primary-600" />
                  <span className="max-w-[110px] truncate">{user?.full_name}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors"
                  title="Keluar"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}

            <Link
              to="/pesan"
              className="btn btn-primary text-sm shadow-lg shadow-primary-600/25 hover:shadow-primary-600/40"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Pesan Bibit</span>
            </Link>
          </div>

          {/* Mobile menu button */}
          <div className="lg:hidden flex items-center space-x-2">
            <Link
              to="/pesan"
              className="px-3 py-1.5 rounded-lg bg-primary-600 text-white text-xs font-semibold flex items-center space-x-1"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Pesan</span>
            </Link>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-xl text-gray-700 hover:text-primary-600 hover:bg-gray-100 focus:outline-none transition-colors"
              aria-label="Toggle menu"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isOpen && (
        <div className="lg:hidden border-t border-gray-100 bg-white/95 backdrop-blur-xl animate-fadeIn">
          <div className="container-custom py-4 space-y-1">
            {navigation.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                    active
                      ? 'text-primary-700 bg-primary-50'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    {item.icon && <item.icon className="h-4 w-4" />}
                    <span>{item.name}</span>
                  </div>
                  {active && <span className="w-1.5 h-1.5 rounded-full bg-primary-600"></span>}
                </Link>
              );
            })}

            <div className="pt-3 border-t border-gray-100 space-y-2">
              {!isAuthenticated ? (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/masuk"
                    onClick={() => setIsOpen(false)}
                    className="btn btn-secondary text-sm py-2.5 justify-center"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Masuk</span>
                  </Link>
                  <Link
                    to="/daftar"
                    onClick={() => setIsOpen(false)}
                    className="btn btn-outline text-sm py-2.5 justify-center"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Daftar</span>
                  </Link>
                </div>
              ) : isAdmin ? (
                <Link
                  to="/admin"
                  onClick={() => setIsOpen(false)}
                  className="btn btn-secondary w-full text-sm py-2.5 justify-center"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Dashboard Admin</span>
                </Link>
              ) : (
                <div className="flex items-center justify-between px-4 py-2 bg-gray-50 rounded-xl">
                  <div className="flex items-center space-x-2">
                    <User className="h-4 w-4 text-primary-600" />
                    <div>
                      <p className="text-xs font-bold text-gray-900">{user?.full_name}</p>
                      <p className="text-[11px] text-gray-500">{user?.phone}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-xs font-semibold text-rose-600 flex items-center space-x-1 px-2.5 py-1.5 rounded-lg hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Keluar</span>
                  </button>
                </div>
              )}

              <Link
                to="/pesan"
                onClick={() => setIsOpen(false)}
                className="btn btn-primary w-full text-center py-3 text-sm justify-center"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Pesan Bibit Sekarang</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
