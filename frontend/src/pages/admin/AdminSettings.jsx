import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-toastify';
import { authAPI, settingsAPI } from '../../utils/api';
import { formatDateTime, getImageUrl } from '../../utils/formatters';
import { useAuth } from '../../contexts/AuthContext';
import { 
  User, 
  Lock, 
  Image as ImageIcon, 
  Upload, 
  CheckCircle, 
  Info, 
  Sparkles, 
  Save, 
  Layers,
  Palette
} from 'lucide-react';

const PRESET_BACKGROUNDS = [
  {
    name: '📸 Pengurus Pokdakan di Kolam Terpal',
    url: '/uploads/backgrounds/hero-bg-minasari.jpg',
    isLocal: true
  },
  {
    name: '📸 Panen & Sortir Benih Kolam Semen',
    url: '/uploads/backgrounds/hero-bg-panen-kolam.jpg',
    isLocal: true
  },
  {
    name: '📸 Kolam Terpal Paranet Pokdakan',
    url: '/uploads/backgrounds/hero-bg-kolam-terpal.jpg',
    isLocal: true
  },
  {
    name: '🌊 Kolam Budidaya Modern (Stok)',
    url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1920&q=80',
    isLocal: false
  },
  {
    name: '🌿 Perairan Hijau Alami (Stok)',
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=80',
    isLocal: false
  },
  {
    name: '🐟 Akuakultur Terpadu (Stok)',
    url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1920&q=80',
    isLocal: false
  }
];

const AdminSettings = () => {
  const queryClient = useQueryClient();
  const { user: authUser } = useAuth();
  const [activeTab, setActiveTab] = useState('appearance'); // 'appearance' | 'account'

  // Settings State
  const { data: settingsData, isLoading: settingsLoading } = useQuery(
    'site-settings-admin',
    settingsAPI.get
  );
  const settings = settingsData?.data?.data || {};

  const [heroForm, setHeroForm] = useState({
    hero_title: '',
    hero_subtitle: '',
    hero_badge: '',
    hero_bg_image: ''
  });

  // Track if heroForm is initialized
  const [formInitialized, setFormInitialized] = useState(false);
  if (!formInitialized && settings.hero_title) {
    setHeroForm({
      hero_title: settings.hero_title || '',
      hero_subtitle: settings.hero_subtitle || '',
      hero_badge: settings.hero_badge || '',
      hero_bg_image: settings.hero_bg_image || ''
    });
    setFormInitialized(true);
  }

  const [bgFile, setBgFile] = useState(null);
  const [bgPreview, setBgPreview] = useState(null);
  const [uploadingBg, setUploadingBg] = useState(false);

  // Password State
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });
  const [loadingPassword, setLoadingPassword] = useState(false);

  // Profile Query
  const { data: profileData, isLoading: profileLoading } = useQuery(
    'admin-profile-info',
    authAPI.getProfile
  );
  const adminProfile = profileData?.data?.data || authUser || {};

  // Mutation for updating settings text
  const updateSettingsMutation = useMutation(
    (newSettings) => settingsAPI.update(newSettings),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('site-settings');
        queryClient.invalidateQueries('site-settings-admin');
        toast.success('Pengaturan tampilan berhasil disimpan!');
      },
      onError: (err) => {
        toast.error(err.response?.data?.message || 'Gagal menyimpan pengaturan');
      }
    }
  );

  const handleHeroFormChange = (e) => {
    const { name, value } = e.target;
    setHeroForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSaveHeroTexts = (e) => {
    e.preventDefault();
    updateSettingsMutation.mutate({
      hero_title: heroForm.hero_title,
      hero_subtitle: heroForm.hero_subtitle,
      hero_badge: heroForm.hero_badge
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Ukuran gambar maksimal 5MB');
        return;
      }
      setBgFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setBgPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadBg = async () => {
    if (!bgFile) {
      toast.error('Pilih file gambar background terlebih dahulu');
      return;
    }

    setUploadingBg(true);
    try {
      const formData = new FormData();
      formData.append('background', bgFile);

      const res = await settingsAPI.uploadHeroBackground(formData);
      queryClient.invalidateQueries('site-settings');
      queryClient.invalidateQueries('site-settings-admin');
      
      setHeroForm(prev => ({ ...prev, hero_bg_image: res.data.data.image_url }));
      setBgFile(null);
      setBgPreview(null);
      toast.success('Gambar background website berhasil diubah!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Gagal mengupload gambar background');
    } finally {
      setUploadingBg(false);
    }
  };

  const handleApplyPreset = (presetUrl) => {
    updateSettingsMutation.mutate({
      hero_bg_image: presetUrl
    }, {
      onSuccess: () => {
        setHeroForm(prev => ({ ...prev, hero_bg_image: presetUrl }));
        setBgPreview(null);
        setBgFile(null);
      }
    });
  };

  // Password submission
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    if (!passwordData.current_password || !passwordData.new_password) {
      toast.error('Semua kolom password harus diisi');
      return;
    }

    if (passwordData.new_password.length < 6) {
      toast.error('Password baru minimal 6 karakter');
      return;
    }

    if (passwordData.new_password !== passwordData.confirm_password) {
      toast.error('Konfirmasi password tidak cocok');
      return;
    }

    setLoadingPassword(true);
    try {
      await authAPI.changePassword({
        current_password: passwordData.current_password,
        new_password: passwordData.new_password
      });

      toast.success('Password berhasil diubah!');
      setPasswordData({
        current_password: '',
        new_password: '',
        confirm_password: ''
      });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Gagal mengubah password');
    } finally {
      setLoadingPassword(false);
    }
  };

  const currentBgDisplay = bgPreview || getImageUrl(heroForm.hero_bg_image || settings.hero_bg_image);

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Pengaturan Sistem & Tampilan</h1>
        <p className="text-gray-600 mt-1">
          Kustomisasi gambar background, teks beranda, dan konfigurasi akun admin
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('appearance')}
          className={`py-3 px-6 font-semibold text-sm border-b-2 flex items-center space-x-2 transition-colors ${
            activeTab === 'appearance'
              ? 'border-primary-600 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Palette className="h-4 w-4" />
          <span>Tampilan & Background Website</span>
        </button>
        <button
          onClick={() => setActiveTab('account')}
          className={`py-3 px-6 font-semibold text-sm border-b-2 flex items-center space-x-2 transition-colors ${
            activeTab === 'account'
              ? 'border-primary-600 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <User className="h-4 w-4" />
          <span>Akun & Keamanan</span>
        </button>
      </div>

      {/* TAB 1: APPEARANCE & BACKGROUND */}
      {activeTab === 'appearance' && (
        <div className="space-y-8">
          {/* Card: Background Manager */}
          <div className="card card-body space-y-6">
            <div className="flex items-center space-x-3 pb-4 border-b">
              <div className="p-3 bg-primary-50 text-primary-600 rounded-xl">
                <ImageIcon className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Gambar Background Website (Hero Banner)</h2>
                <p className="text-sm text-gray-500">
                  Ubah gambar latar utama yang tampil pada halaman depan (Beranda)
                </p>
              </div>
            </div>

            {/* Live Visual Preview */}
            <div>
              <label className="label">Pratinjau Background Saat Ini</label>
              <div className="relative h-64 sm:h-72 w-full rounded-2xl overflow-hidden border border-gray-200 shadow-inner group bg-gray-900">
                <div 
                  className="absolute inset-0 bg-cover bg-center transition-all duration-300"
                  style={{ backgroundImage: `url("${currentBgDisplay}")` }}
                ></div>
                {/* Simulated Overlay */}
                <div className="absolute inset-0 bg-gradient-to-r from-gray-950/90 via-gray-900/70 to-primary-950/60 p-6 flex flex-col justify-center text-white">
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-primary-500/30 border border-primary-400/30 text-primary-300 text-xs font-semibold w-max mb-3">
                    <Sparkles className="h-3 w-3" />
                    <span>{heroForm.hero_badge || settings.hero_badge || 'Teks Badge'}</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold max-w-xl text-white line-clamp-2">
                    {heroForm.hero_title || settings.hero_title || 'Judul Hero'}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-200 max-w-lg mt-2 line-clamp-2">
                    {heroForm.hero_subtitle || settings.hero_subtitle || 'Deskripsi singkat hero banner...'}
                  </p>
                </div>

                <div className="absolute top-3 right-3 bg-black/60 text-white text-xs px-2.5 py-1 rounded-lg backdrop-blur-md">
                  Pratinjau Tampilan Beranda
                </div>
              </div>
            </div>

            {/* Upload Zone */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="p-6 border-2 border-dashed border-gray-200 hover:border-primary-400 rounded-2xl bg-gray-50/50 flex flex-col items-center justify-center text-center transition-colors">
                <Upload className="h-10 w-10 text-primary-500 mb-3" />
                <p className="text-sm font-semibold text-gray-800">
                  Pilih Gambar Baru dari Komputer
                </p>
                <p className="text-xs text-gray-500 mt-1 mb-4">
                  Format didukung: JPG, PNG, WEBP (Maksimal 5MB)
                </p>
                
                <input
                  type="file"
                  id="bg_upload"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                
                <label
                  htmlFor="bg_upload"
                  className="btn btn-secondary text-sm cursor-pointer"
                >
                  Pilih Berkas Foto
                </label>

                {bgFile && (
                  <div className="mt-4 w-full">
                    <p className="text-xs text-primary-700 font-medium truncate mb-2">
                      File terpilih: {bgFile.name}
                    </p>
                    <button
                      type="button"
                      onClick={handleUploadBg}
                      disabled={uploadingBg}
                      className="btn btn-primary w-full text-sm"
                    >
                      {uploadingBg ? 'Mengupload...' : 'Terapkan Background Ini'}
                    </button>
                  </div>
                )}
              </div>

              {/* Presets */}
              <div className="space-y-3">
                <p className="text-sm font-semibold text-gray-800">
                  Atau Gunakan Pilihan Gambar Siap Pakai:
                </p>
                {/* Local Photos (Pokdakan) */}
                <p className="text-xs text-primary-700 font-semibold uppercase tracking-wider mt-1">📷 Foto Pokdakan Mina Sari</p>
                <div className="grid grid-cols-3 gap-2">
                  {PRESET_BACKGROUNDS.filter(p => p.isLocal).map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplyPreset(preset.url)}
                      className="group relative h-20 rounded-xl overflow-hidden border-2 border-primary-200 hover:border-primary-500 focus:ring-2 focus:ring-primary-500 text-left transition-all"
                    >
                      <img 
                        src={getImageUrl(preset.url)} 
                        alt={preset.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
                        onError={(e) => { e.target.style.display='none'; }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex items-end p-1.5">
                        <span className="text-[10px] font-semibold text-white leading-tight">
                          {preset.name.replace(/^📸\s*/, '')}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
                {/* Stock Photos */}
                <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mt-2">🌐 Foto Stok Online</p>
                <div className="grid grid-cols-3 gap-2">
                  {PRESET_BACKGROUNDS.filter(p => !p.isLocal).map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplyPreset(preset.url)}
                      className="group relative h-20 rounded-xl overflow-hidden border border-gray-200 hover:border-primary-400 focus:ring-2 focus:ring-primary-500 text-left transition-all"
                    >
                      <img 
                        src={preset.url} 
                        alt={preset.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
                      />
                      <div className="absolute inset-0 bg-black/50 group-hover:bg-black/30 transition-colors flex items-end p-1.5">
                        <span className="text-[10px] font-semibold text-white leading-tight">
                          {preset.name.replace(/^[🌊🌿🐟]\s*/, '')}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Card: Hero Text Customizer */}
          <div className="card card-body space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b">
              <div className="p-3 bg-secondary-100 text-secondary-800 rounded-xl">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Kustomisasi Teks Hero Banner</h3>
                <p className="text-xs text-gray-500">Sesuaikan judul dan deskripsi yang tampil di atas background</p>
              </div>
            </div>

            <form onSubmit={handleSaveHeroTexts} className="space-y-4">
              <div>
                <label className="label">Label Badge Kecil</label>
                <input
                  type="text"
                  name="hero_badge"
                  value={heroForm.hero_badge}
                  onChange={handleHeroFormChange}
                  className="input"
                  placeholder="Contoh: Kelompok Pembudidaya Ikan Terpercaya • Jawa Tengah"
                />
              </div>

              <div>
                <label className="label">Judul Utama Hero *</label>
                <input
                  type="text"
                  name="hero_title"
                  value={heroForm.hero_title}
                  onChange={handleHeroFormChange}
                  className="input font-semibold"
                  placeholder="Contoh: Bibit Lele Mutiara Berkualitas Unggul"
                  required
                />
              </div>

              <div>
                <label className="label">Deskripsi / Subtitle Hero *</label>
                <textarea
                  name="hero_subtitle"
                  value={heroForm.hero_subtitle}
                  onChange={handleHeroFormChange}
                  className="input"
                  rows="3"
                  placeholder="Deskripsi pendukung hero banner..."
                  required
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={updateSettingsMutation.isLoading}
                  className="btn btn-primary text-sm"
                >
                  <Save className="h-4 w-4" />
                  <span>{updateSettingsMutation.isLoading ? 'Menyimpan...' : 'Simpan Teks Hero'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: ACCOUNT & SECURITY */}
      {activeTab === 'account' && (
        <div className="space-y-8">
          {/* Admin Profile Info */}
          <div className="card card-body">
            <div className="flex items-center space-x-3 mb-6 pb-4 border-b">
              <div className="p-3 bg-primary-100 text-primary-600 rounded-xl">
                <User className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Informasi Akun Admin</h2>
                <p className="text-sm text-gray-500">Data profil administrator yang sedang aktif</p>
              </div>
            </div>

            {profileLoading ? (
              <div className="flex justify-center py-6">
                <div className="spinner w-8 h-8"></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs text-gray-500 font-semibold uppercase">Nama Pengguna (Username)</label>
                  <p className="text-lg font-medium text-gray-900 mt-1">{adminProfile.username || '-'}</p>
                </div>

                <div>
                  <label className="text-xs text-gray-500 font-semibold uppercase">Nama Lengkap</label>
                  <p className="text-lg font-medium text-gray-900 mt-1">{adminProfile.full_name || '-'}</p>
                </div>

                <div>
                  <label className="text-xs text-gray-500 font-semibold uppercase">Email</label>
                  <p className="text-lg font-medium text-gray-900 mt-1">{adminProfile.email || '-'}</p>
                </div>

                <div>
                  <label className="text-xs text-gray-500 font-semibold uppercase">No. Telepon / WhatsApp</label>
                  <p className="text-lg font-medium text-gray-900 mt-1">{adminProfile.phone || '-'}</p>
                </div>

                <div>
                  <label className="text-xs text-gray-500 font-semibold uppercase">Peran (Role)</label>
                  <div className="mt-1">
                    <span className="badge badge-success capitalize">{adminProfile.role || 'Admin'}</span>
                  </div>
                </div>

                <div>
                  <label className="text-xs text-gray-500 font-semibold uppercase">Terakhir Login</label>
                  <p className="text-sm font-medium text-gray-700 mt-1">
                    {formatDateTime(adminProfile.last_login)}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Change Password */}
          <div className="card card-body">
            <div className="flex items-center space-x-3 mb-6 pb-4 border-b">
              <div className="p-3 bg-amber-100 text-amber-700 rounded-xl">
                <Lock className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Ubah Password Akun</h2>
                <p className="text-sm text-gray-500">Perbarui kata sandi akun secara berkala untuk keamanan</p>
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-lg">
              <div>
                <label className="label">Password Saat Ini *</label>
                <input
                  type="password"
                  name="current_password"
                  value={passwordData.current_password}
                  onChange={(e) => setPasswordData(prev => ({ ...prev, current_password: e.target.value }))}
                  className="input"
                  placeholder="Masukkan password lama"
                  required
                />
              </div>

              <div>
                <label className="label">Password Baru *</label>
                <input
                  type="password"
                  name="new_password"
                  value={passwordData.new_password}
                  onChange={(e) => setPasswordData(prev => ({ ...prev, new_password: e.target.value }))}
                  className="input"
                  placeholder="Minimal 6 karakter"
                  minLength={6}
                  required
                />
              </div>

              <div>
                <label className="label">Konfirmasi Password Baru *</label>
                <input
                  type="password"
                  name="confirm_password"
                  value={passwordData.confirm_password}
                  onChange={(e) => setPasswordData(prev => ({ ...prev, confirm_password: e.target.value }))}
                  className="input"
                  placeholder="Ulangi password baru"
                  minLength={6}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loadingPassword}
                className="btn btn-primary"
              >
                {loadingPassword ? 'Memperbarui...' : 'Simpan Password Baru'}
              </button>
            </form>
          </div>

          {/* Business Rules Summary */}
          <div className="card card-body">
            <div className="flex items-center space-x-3 mb-4 pb-3 border-b">
              <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
                <Info className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Aturan & Ketentuan Operasional</h3>
              </div>
            </div>

            <div className="space-y-2.5 text-sm text-gray-700">
              <div className="flex items-start space-x-2">
                <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                <span><strong>Minimal Pemesanan:</strong> 3.000 ekor per transaksi pesanan bibit lele (dapat memilih kombinasi ukuran).</span>
              </div>
              <div className="flex items-start space-x-2">
                <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                <span><strong>Wilayah Pengiriman:</strong> Melayani seluruh kabupaten/kota di Jawa Tengah dan pengambilan mandiri (pickup).</span>
              </div>
              <div className="flex items-start space-x-2">
                <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                <span><strong>Verifikasi Pembayaran:</strong> Verifikasi transfer manual di menu Pembayaran sebelum pesanan diproses.</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSettings;
