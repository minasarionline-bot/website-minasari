import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-toastify';
import { profileAPI } from '../../utils/api';
import { PROFILE_SECTIONS } from '../../utils/constants';
import { getImageUrl } from '../../utils/formatters';
import { Plus, Edit2, Trash2, Eye, EyeOff, X, BookOpen, Layers } from 'lucide-react';

const AdminProfile = () => {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [filterSection, setFilterSection] = useState('');
  
  const [formData, setFormData] = useState({
    section: 'about',
    title: '',
    content: '',
    image_url: '',
    display_order: 0,
    is_active: true
  });

  const { data, isLoading } = useQuery(
    ['admin-profile', filterSection],
    () => profileAPI.getAll(filterSection ? { section: filterSection } : {})
  );

  const profiles = data?.data?.data || [];

  const createMutation = useMutation(
    (dataObj) => profileAPI.create(dataObj),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('admin-profile');
        toast.success('Konten profil berhasil ditambahkan');
        closeModal();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal menambah konten profil');
      }
    }
  );

  const updateMutation = useMutation(
    ({ id, dataObj }) => profileAPI.update(id, dataObj),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('admin-profile');
        toast.success('Konten profil berhasil diperbarui');
        closeModal();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal memperbarui konten profil');
      }
    }
  );

  const deleteMutation = useMutation(
    (id) => profileAPI.delete(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('admin-profile');
        toast.success('Konten profil berhasil dihapus');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal menghapus konten');
      }
    }
  );

  const openModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        section: item.section,
        title: item.title,
        content: item.content,
        image_url: item.image_url || '',
        display_order: item.display_order ?? 0,
        is_active: item.is_active ? true : false
      });
    } else {
      setEditingItem(null);
      setFormData({
        section: 'about',
        title: '',
        content: '',
        image_url: '',
        display_order: profiles.length + 1,
        is_active: true
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error('Judul dan konten harus diisi');
      return;
    }

    if (editingItem) {
      updateMutation.mutate({ id: editingItem.id, dataObj: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (item) => {
    if (window.confirm(`Yakin ingin menghapus bagian "${item.title}"?`)) {
      deleteMutation.mutate(item.id);
    }
  };

  const handleToggleActive = (item) => {
    updateMutation.mutate({
      id: item.id,
      dataObj: {
        ...item,
        is_active: !item.is_active
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Kelola Profil Kelompok</h1>
          <p className="text-gray-600 mt-1">
            Atur informasi tentang kelompok, visi, misi, sejarah, dan struktur organisasi
          </p>
        </div>
        <button
          onClick={() => openModal()}
          className="btn btn-primary inline-flex items-center space-x-2 self-start"
        >
          <Plus className="h-5 w-5" />
          <span>Tambah Konten</span>
        </button>
      </div>

      {/* Filter */}
      <div className="card card-body">
        <div className="flex items-center space-x-4">
          <label className="text-sm font-medium text-gray-700">Filter Bagian:</label>
          <select
            value={filterSection}
            onChange={(e) => setFilterSection(e.target.value)}
            className="input max-w-xs"
          >
            <option value="">Semua Bagian</option>
            {Object.entries(PROFILE_SECTIONS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Content List */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="spinner w-12 h-12"></div>
        </div>
      ) : profiles.length === 0 ? (
        <div className="card card-body text-center py-12">
          <BookOpen className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">Belum ada konten profil. Tambahkan konten pertama!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {profiles.map((item) => (
            <div key={item.id} className="card p-6">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center space-x-2">
                    <span className="badge badge-info uppercase text-xs">
                      {PROFILE_SECTIONS[item.section] || item.section}
                    </span>
                    <span className={`badge ${item.is_active ? 'badge-success' : 'badge-gray'}`}>
                      {item.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                    <span className="text-xs text-gray-400">Urutan: {item.display_order}</span>
                  </div>

                  <h3 className="text-xl font-bold text-gray-900">{item.title}</h3>
                  <p className="text-gray-700 whitespace-pre-line text-sm leading-relaxed">
                    {item.content}
                  </p>

                  {item.image_url && (
                    <div className="mt-3">
                      <img
                        src={getImageUrl(item.image_url)}
                        alt={item.title}
                        className="h-36 w-auto object-cover rounded-lg border"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2 self-start">
                  <button
                    onClick={() => openModal(item)}
                    className="btn btn-secondary inline-flex items-center space-x-1 text-sm py-2"
                  >
                    <Edit2 className="h-4 w-4" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleToggleActive(item)}
                    className="btn btn-outline p-2"
                    title={item.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                  >
                    {item.is_active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => handleDelete(item)}
                    className="btn btn-danger p-2"
                    title="Hapus"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                {editingItem ? 'Edit Konten Profil' : 'Tambah Konten Profil'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Bagian Profil *</label>
                <select
                  name="section"
                  value={formData.section}
                  onChange={handleChange}
                  className="input"
                  required
                >
                  {Object.entries(PROFILE_SECTIONS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Judul *</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  className="input"
                  placeholder="Contoh: Visi Pokdakan Mina Sari"
                  required
                />
              </div>

              <div>
                <label className="label">Isi Konten *</label>
                <textarea
                  name="content"
                  value={formData.content}
                  onChange={handleChange}
                  className="input"
                  rows="4"
                  placeholder="Tuliskan isi informasi di sini..."
                  required
                />
              </div>

              <div>
                <label className="label">URL Gambar (Opsional)</label>
                <input
                  type="text"
                  name="image_url"
                  value={formData.image_url}
                  onChange={handleChange}
                  className="input"
                  placeholder="https://example.com/foto.jpg atau /uploads/..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Urutan Tampilan</label>
                  <input
                    type="number"
                    name="display_order"
                    value={formData.display_order}
                    onChange={handleChange}
                    className="input"
                    min="0"
                  />
                </div>

                <div className="flex items-center space-x-2 pt-8">
                  <input
                    type="checkbox"
                    id="is_active"
                    name="is_active"
                    checked={formData.is_active}
                    onChange={handleChange}
                    className="w-4 h-4 text-primary-600 rounded"
                  />
                  <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                    Aktif (Tampilkan di website)
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={closeModal}
                  className="btn btn-secondary"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={createMutation.isLoading || updateMutation.isLoading}
                >
                  {createMutation.isLoading || updateMutation.isLoading
                    ? 'Menyimpan...'
                    : 'Simpan Konten'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProfile;
