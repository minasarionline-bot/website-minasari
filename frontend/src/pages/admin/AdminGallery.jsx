import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-toastify';
import { galleryAPI } from '../../utils/api';
import { getImageUrl } from '../../utils/formatters';
import { Plus, Edit2, Trash2, Eye, EyeOff, X, Image as ImageIcon } from 'lucide-react';

const CATEGORIES = {
  kegiatan: 'Kegiatan',
  dokumentasi: 'Dokumentasi',
  produk: 'Produk'
};

const AdminGallery = () => {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [filterCategory, setFilterCategory] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'kegiatan',
    display_order: 0,
    is_active: true
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  // Fetch gallery
  const { data, isLoading } = useQuery(
    ['admin-gallery', filterCategory],
    () => galleryAPI.getAll({ category: filterCategory })
  );
  const gallery = data?.data?.data || [];

  // Create mutation
  const createMutation = useMutation(
    (formDataObj) => galleryAPI.create(formDataObj),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('admin-gallery');
        toast.success('Foto berhasil ditambahkan');
        closeModal();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal menambah foto');
      }
    }
  );

  // Update mutation
  const updateMutation = useMutation(
    ({ id, formDataObj }) => galleryAPI.update(id, formDataObj),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('admin-gallery');
        toast.success('Foto berhasil diperbarui');
        closeModal();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal memperbarui foto');
      }
    }
  );

  // Delete mutation
  const deleteMutation = useMutation(
    (id) => galleryAPI.delete(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('admin-gallery');
        toast.success('Foto berhasil dihapus');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal menghapus foto');
      }
    }
  );

  // Toggle status mutation
  const toggleStatusMutation = useMutation(
    (id) => galleryAPI.toggleStatus(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('admin-gallery');
        toast.success('Status foto berhasil diubah');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal mengubah status');
      }
    }
  );

  const openModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        title: item.title,
        description: item.description || '',
        category: item.category,
        display_order: item.display_order,
        is_active: item.is_active
      });
      setImagePreview(item.image_url ? getImageUrl(item.image_url) : null);
    } else {
      setEditingItem(null);
      setFormData({
        title: '',
        description: '',
        category: 'kegiatan',
        display_order: 0,
        is_active: true
      });
      setImagePreview(null);
    }
    setImageFile(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    setImageFile(null);
    setImagePreview(null);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5242880) {
        toast.error('Ukuran file maksimal 5MB');
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formDataObj = new FormData();
    formDataObj.append('title', formData.title);
    formDataObj.append('description', formData.description);
    formDataObj.append('category', formData.category);
    formDataObj.append('display_order', formData.display_order);
    formDataObj.append('is_active', formData.is_active);
    
    if (imageFile) {
      formDataObj.append('image', imageFile);
    } else if (!editingItem) {
      toast.error('Foto harus diupload');
      return;
    }

    if (editingItem) {
      updateMutation.mutate({ id: editingItem.id, formDataObj });
    } else {
      createMutation.mutate(formDataObj);
    }
  };

  const handleDelete = (item) => {
    if (window.confirm(`Apakah Anda yakin ingin menghapus foto "${item.title}"?`)) {
      deleteMutation.mutate(item.id);
    }
  };

  const handleToggleStatus = (item) => {
    toggleStatusMutation.mutate(item.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Galeri Foto</h1>
          <p className="text-gray-600 mt-1">Kelola foto kegiatan, dokumentasi, dan produk</p>
        </div>
        <button
          onClick={() => openModal()}
          className="btn btn-primary inline-flex items-center space-x-2"
        >
          <Plus className="h-5 w-5" />
          <span>Tambah Foto</span>
        </button>
      </div>

      {/* Filter */}
      <div className="card card-body">
        <div className="flex items-center space-x-4">
          <label className="text-sm font-medium text-gray-700">Filter Kategori:</label>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="input"
          >
            <option value="">Semua Kategori</option>
            {Object.entries(CATEGORIES).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="spinner w-12 h-12"></div>
        </div>
      ) : gallery.length === 0 ? (
        <div className="card card-body text-center py-12">
          <ImageIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">Belum ada foto. Tambahkan foto pertama Anda!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {gallery.map((item) => (
            <div key={item.id} className="card overflow-hidden group">
              <div className="relative">
                <img
                  src={getImageUrl(item.image_url)}
                  alt={item.title}
                  className="w-full h-48 object-cover"
                />
                <div className="absolute top-2 right-2">
                  <span className={`badge ${item.is_active ? 'badge-success' : 'badge-gray'}`}>
                    {item.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <span className="absolute bottom-2 left-2 badge badge-info">
                  {CATEGORIES[item.category]}
                </span>
              </div>
              
              <div className="card-body">
                <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                  {item.title}
                </h3>
                {item.description && (
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {item.description}
                  </p>
                )}

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => openModal(item)}
                    className="btn btn-secondary flex-1 flex items-center justify-center space-x-1 text-sm py-2"
                  >
                    <Edit2 className="h-4 w-4" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleToggleStatus(item)}
                    className="btn btn-outline flex items-center justify-center px-3 py-2"
                    title={item.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                  >
                    {item.is_active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => handleDelete(item)}
                    className="btn btn-danger flex items-center justify-center px-3 py-2"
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
                {editingItem ? 'Edit Foto' : 'Tambah Foto Baru'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Judul Foto *</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  className="input"
                  placeholder="Contoh: Kegiatan Panen Lele"
                  required
                />
              </div>

              <div>
                <label className="label">Deskripsi</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  className="input"
                  rows="3"
                  placeholder="Deskripsi foto..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Kategori *</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="input"
                    required
                  >
                    {Object.entries(CATEGORIES).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label">Urutan Tampil</label>
                  <input
                    type="number"
                    name="display_order"
                    value={formData.display_order}
                    onChange={handleChange}
                    className="input"
                    min="0"
                  />
                </div>
              </div>

              <div>
                <label className="label">Foto *</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="input"
                  required={!editingItem}
                />
                {imagePreview && (
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="mt-2 w-full h-64 object-cover rounded-lg"
                  />
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Format: JPG, PNG. Maksimal 5MB
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="is_active"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleChange}
                  className="w-4 h-4 text-primary-600 rounded"
                />
                <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                  Foto Aktif (tampil di website)
                </label>
              </div>

              <div className="flex items-center space-x-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={closeModal}
                  className="btn btn-secondary flex-1"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isLoading || updateMutation.isLoading}
                  className="btn btn-primary flex-1"
                >
                  {createMutation.isLoading || updateMutation.isLoading
                    ? 'Menyimpan...'
                    : editingItem
                    ? 'Update Foto'
                    : 'Tambah Foto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminGallery;
