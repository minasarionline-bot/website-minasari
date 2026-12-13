import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-toastify';
import { productAPI } from '../../utils/api';
import { formatCurrency, formatNumber, formatDateTime, getImageUrl } from '../../utils/formatters';
import { isProductUnavailable } from '../../utils/constants';
import {
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  X,
  PackagePlus,
  RefreshCw,
  History
} from 'lucide-react';

const AdminProducts = () => {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    type: '',
    size: '',
    price: '',
    stok: '0',
    status_ketersediaan: 'Tersedia',
    description: '',
    is_active: true
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  // Stock Modal state
  const [stockModalProduct, setStockModalProduct] = useState(null);
  const [stockForm, setStockForm] = useState({
    mode: 'add',
    quantity: '',
    supplier_name: '',
    notes: ''
  });

  const { data, isLoading } = useQuery('admin-products', () => productAPI.getAll());
  const products = data?.data?.data || [];

  const { data: stockLogsData, isLoading: logsLoading } = useQuery(
    ['product-stock-logs', stockModalProduct?.id],
    () => productAPI.getStockLogs(stockModalProduct.id),
    { enabled: !!stockModalProduct }
  );
  const stockLogs = stockLogsData?.data?.data || [];

  const invalidateProducts = () => {
    queryClient.invalidateQueries('admin-products');
    queryClient.invalidateQueries('products');
    queryClient.invalidateQueries('products-order');
    queryClient.invalidateQueries('home-products');
    queryClient.invalidateQueries('dashboard-stats');
  };

  const createMutation = useMutation(
    (formDataObj) => productAPI.create(formDataObj),
    {
      onSuccess: () => {
        invalidateProducts();
        toast.success('Produk berhasil ditambahkan');
        closeModal();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal menambah produk');
      }
    }
  );

  const updateMutation = useMutation(
    ({ id, formDataObj }) => productAPI.update(id, formDataObj),
    {
      onSuccess: () => {
        invalidateProducts();
        toast.success('Produk berhasil diperbarui');
        closeModal();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal memperbarui produk');
      }
    }
  );

  const stockMutation = useMutation(
    ({ id, payload }) => productAPI.updateStock(id, payload),
    {
      onSuccess: (res) => {
        invalidateProducts();
        queryClient.invalidateQueries(['product-stock-logs', stockModalProduct?.id]);
        toast.success(res.data?.message || 'Stok berhasil diperbarui');
        setStockModalProduct(null);
        setStockForm({ mode: 'add', quantity: '', supplier_name: '', notes: '' });
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal memperbarui stok');
      }
    }
  );

  const availabilityMutation = useMutation(
    ({ id, status_ketersediaan }) => productAPI.toggleAvailability(id, { status_ketersediaan }),
    {
      onSuccess: (res) => {
        invalidateProducts();
        toast.success(res.data?.message || 'Status ketersediaan diperbarui');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal mengubah ketersediaan');
      }
    }
  );

  const deleteMutation = useMutation(
    (id) => productAPI.delete(id),
    {
      onSuccess: () => {
        invalidateProducts();
        toast.success('Produk berhasil dihapus');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal menghapus produk');
      }
    }
  );

  const toggleStatusMutation = useMutation(
    (id) => productAPI.toggleStatus(id),
    {
      onSuccess: () => {
        invalidateProducts();
        toast.success('Status aktif produk berhasil diubah');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal mengubah status');
      }
    }
  );

  const openModal = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name,
        type: product.type,
        size: product.size,
        price: product.price,
        stok: String(product.stok ?? 0),
        status_ketersediaan: product.status_ketersediaan || (product.stock_available ? 'Tersedia' : 'Kosong'),
        description: product.description || '',
        is_active: Boolean(product.is_active)
      });
      setImagePreview(product.image_url ? getImageUrl(product.image_url) : null);
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        type: 'Lele Mutiara',
        size: '',
        price: '',
        stok: '10000',
        status_ketersediaan: 'Tersedia',
        description: '',
        is_active: true
      });
      setImagePreview(null);
    }
    setImageFile(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
    setImageFile(null);
    setImagePreview(null);
  };

  const openStockModal = (product) => {
    setStockModalProduct(product);
    setStockForm({
      mode: 'add',
      quantity: '',
      supplier_name: '',
      notes: ''
    });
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

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericStock = Math.max(0, parseInt(formData.stok, 10) || 0);
    const effectiveAvailability = numericStock === 0 ? 'Kosong' : formData.status_ketersediaan;

    const formDataObj = new FormData();
    formDataObj.append('name', formData.name);
    formDataObj.append('type', formData.type);
    formDataObj.append('size', formData.size);
    formDataObj.append('price', formData.price);
    formDataObj.append('stok', String(numericStock));
    formDataObj.append('status_ketersediaan', effectiveAvailability);
    formDataObj.append('stock_available', String(effectiveAvailability === 'Tersedia' && numericStock > 0));
    formDataObj.append('description', formData.description);
    formDataObj.append('is_active', String(formData.is_active));

    if (imageFile) {
      formDataObj.append('image', imageFile);
    }

    if (editingProduct) {
      updateMutation.mutate({ id: editingProduct.id, formDataObj });
    } else {
      createMutation.mutate(formDataObj);
    }
  };

  const handleStockSubmit = (e) => {
    e.preventDefault();
    if (!stockModalProduct) return;
    const qty = parseInt(stockForm.quantity, 10);
    if (isNaN(qty) || qty < 0) {
      toast.error('Masukkan jumlah stok yang valid (angka >= 0)');
      return;
    }

    stockMutation.mutate({
      id: stockModalProduct.id,
      payload: {
        mode: stockForm.mode,
        quantity: qty,
        supplier_name: stockForm.supplier_name || undefined,
        notes: stockForm.notes || undefined
      }
    });
  };

  const handleQuickAvailability = (product) => {
    const nextStatus = product.status_ketersediaan === 'Tersedia' ? 'Kosong' : 'Tersedia';
    availabilityMutation.mutate({ id: product.id, status_ketersediaan: nextStatus });
  };

  const handleDelete = (product) => {
    if (window.confirm(`Apakah Anda yakin ingin menghapus produk "${product.name}"?`)) {
      deleteMutation.mutate(product.id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Kelola Produk & Stok Pemasok</h1>
          <p className="text-gray-600 mt-1">
            Manajemen katalog bibit lele, stok masuk dari pemasok, dan status ketersediaan
          </p>
        </div>
        <button
          onClick={() => openModal()}
          className="btn btn-primary inline-flex items-center space-x-2 self-start sm:self-auto"
        >
          <Plus className="h-5 w-5" />
          <span>Tambah Produk</span>
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="spinner w-12 h-12"></div>
        </div>
      ) : products.length === 0 ? (
        <div className="card card-body text-center py-12">
          <p className="text-gray-500">Belum ada produk. Tambahkan produk pertama Anda!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => {
            const unavailable = isProductUnavailable(product);
            return (
              <div key={product.id} className="card overflow-hidden flex flex-col">
                {product.image_url && (
                  <img
                    src={getImageUrl(product.image_url)}
                    alt={product.name}
                    className="w-full h-48 object-cover"
                  />
                )}
                <div className="card-body flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <h3 className="text-lg font-bold text-gray-900">{product.name}</h3>
                      <span className={`badge ${product.is_active ? 'badge-success' : 'badge-gray'}`}>
                        {product.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-sm text-gray-600">
                      <p><span className="font-medium">Jenis:</span> {product.type}</p>
                      <p><span className="font-medium">Ukuran:</span> {product.size}</p>
                      <div className="flex items-center justify-between pt-2 pb-1">
                        <span className="font-medium text-gray-700">Stok Aktual:</span>
                        <span className={`font-extrabold text-base ${Number(product.stok || 0) > 0 ? 'text-primary-700' : 'text-rose-600'}`}>
                          {formatNumber(product.stok || 0)} ekor
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-700">Ketersediaan:</span>
                        <span className={`badge ${!unavailable ? 'badge-success' : 'badge-danger'} text-xs`}>
                          {!unavailable ? 'Tersedia' : 'Kosong / Menunggu Pemasok'}
                        </span>
                      </div>
                    </div>

                    <p className="text-2xl font-bold text-primary-600 mt-4">
                      {formatCurrency(product.price)}
                      <span className="text-sm font-normal text-gray-500"> /ekor</span>
                    </p>
                  </div>

                  {/* Quick Supplier Stock & Availability Controls */}
                  <div className="space-y-2 pt-3 border-t border-gray-100">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openStockModal(product)}
                        className="btn bg-primary-50 hover:bg-primary-100 text-primary-800 border border-primary-200 text-xs py-2 font-bold"
                      >
                        <PackagePlus className="h-4 w-4" />
                        <span>Stok Pemasok</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickAvailability(product)}
                        disabled={availabilityMutation.isLoading}
                        className={`btn text-xs py-2 font-bold border ${
                          product.status_ketersediaan === 'Tersedia'
                            ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>
                          {product.status_ketersediaan === 'Tersedia' ? 'Set Kosong' : 'Set Tersedia'}
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => openModal(product)}
                        className="btn btn-secondary flex-1 flex items-center justify-center space-x-1 text-xs py-2"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => toggleStatusMutation.mutate(product.id)}
                        className="btn btn-outline flex items-center justify-center px-3 py-2"
                        title={product.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                      >
                        {product.is_active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => handleDelete(product)}
                        className="btn btn-danger flex items-center justify-center px-3 py-2"
                        title="Hapus"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Produk */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                {editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Nama Produk *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="input"
                  placeholder="Contoh: Bibit Lele Mutiara 3,5 cm"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Jenis Lele *</label>
                  <input
                    type="text"
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    className="input"
                    placeholder="Contoh: Lele Mutiara"
                    required
                  />
                </div>

                <div>
                  <label className="label">Ukuran *</label>
                  <input
                    type="text"
                    name="size"
                    value={formData.size}
                    onChange={handleChange}
                    className="input"
                    placeholder="Contoh: 3,5 cm"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="label">Harga per Ekor (Rp) *</label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    className="input"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>

                <div>
                  <label className="label">Jumlah Stok (Ekor) *</label>
                  <input
                    type="number"
                    name="stok"
                    value={formData.stok}
                    onChange={handleChange}
                    className="input"
                    min="0"
                    required
                  />
                </div>

                <div>
                  <label className="label">Status Ketersediaan</label>
                  <select
                    name="status_ketersediaan"
                    value={Number(formData.stok) <= 0 ? 'Kosong' : formData.status_ketersediaan}
                    onChange={handleChange}
                    disabled={Number(formData.stok) <= 0}
                    className="input"
                  >
                    <option value="Tersedia">Tersedia</option>
                    <option value="Kosong">Kosong</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Deskripsi</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  className="input"
                  rows="3"
                  placeholder="Deskripsi produk..."
                />
              </div>

              <div>
                <label className="label">Foto Produk</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="input"
                />
                {imagePreview && (
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="mt-2 w-full h-48 object-cover rounded-lg"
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
                  Produk Aktif di Katalog
                </label>
              </div>

              <div className="flex items-center space-x-3 pt-4 border-t">
                <button type="button" onClick={closeModal} className="btn btn-secondary flex-1">
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isLoading || updateMutation.isLoading}
                  className="btn btn-primary flex-1"
                >
                  {createMutation.isLoading || updateMutation.isLoading
                    ? 'Menyimpan...'
                    : editingProduct
                    ? 'Update Produk'
                    : 'Tambah Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Update Stok Pemasok */}
      {stockModalProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                  <PackagePlus className="h-5 w-5 text-primary-600" />
                  <span>Kelola Stok: {stockModalProduct.name}</span>
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Stok saat ini: <strong className="text-primary-700">{formatNumber(stockModalProduct.stok || 0)} ekor</strong> ({stockModalProduct.status_ketersediaan})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStockModalProduct(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleStockSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-gray-100">
                <button
                  type="button"
                  onClick={() => setStockForm(f => ({ ...f, mode: 'add' }))}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${
                    stockForm.mode === 'add' ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-600'
                  }`}
                >
                  + Stok Masuk (Pemasok)
                </button>
                <button
                  type="button"
                  onClick={() => setStockForm(f => ({ ...f, mode: 'set' }))}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${
                    stockForm.mode === 'set' ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-600'
                  }`}
                >
                  Atur Total Stok Langsung
                </button>
              </div>

              <div>
                <label className="label">
                  {stockForm.mode === 'add' ? 'Jumlah Bibit Masuk dari Pemasok (ekor) *' : 'Total Stok Baru (ekor) *'}
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={stockForm.quantity}
                  onChange={(e) => setStockForm(f => ({ ...f, quantity: e.target.value }))}
                  className="input font-bold"
                  placeholder="Contoh: 10000"
                />
                {stockForm.mode === 'add' && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {[1000, 5000, 10000, 25000].map(preset => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setStockForm(f => ({
                          ...f,
                          quantity: String((parseInt(f.quantity, 10) || 0) + preset)
                        }))}
                        className="px-2.5 py-1 rounded-lg bg-primary-50 text-primary-700 hover:bg-primary-100 text-xs font-semibold border border-primary-200"
                      >
                        +{formatNumber(preset)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">Nama Pemasok (Opsional)</label>
                  <input
                    type="text"
                    value={stockForm.supplier_name}
                    onChange={(e) => setStockForm(f => ({ ...f, supplier_name: e.target.value }))}
                    className="input text-sm"
                    placeholder="Contoh: Mitra Hatchery Klaten"
                  />
                </div>
                <div>
                  <label className="label">Catatan (Opsional)</label>
                  <input
                    type="text"
                    value={stockForm.notes}
                    onChange={(e) => setStockForm(f => ({ ...f, notes: e.target.value }))}
                    className="input text-sm"
                    placeholder="Contoh: Pasokan pagi hari grade A"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStockModalProduct(null)}
                  className="btn btn-secondary flex-1"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={stockMutation.isLoading}
                  className="btn btn-primary flex-1 font-bold"
                >
                  {stockMutation.isLoading ? 'Menyimpan...' : 'Simpan Stok'}
                </button>
              </div>
            </form>

            {/* Riwayat Stok */}
            <div className="pt-4 border-t border-gray-100 space-y-2">
              <p className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <History className="h-3.5 w-3.5 text-primary-600" />
                <span>Riwayat Mutasi Stok Terbaru</span>
              </p>
              {logsLoading ? (
                <p className="text-xs text-gray-400">Memuat riwayat...</p>
              ) : stockLogs.length === 0 ? (
                <p className="text-xs text-gray-400">Belum ada riwayat mutasi stok tercatat.</p>
              ) : (
                <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                  {stockLogs.map(log => (
                    <div key={log.id} className="p-2.5 rounded-xl bg-gray-50 border border-gray-100 text-xs flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-gray-800 capitalize">{log.change_type.replace('_', ' ')}</span>
                        {log.supplier_name && <span className="text-primary-700 ml-1.5">({log.supplier_name})</span>}
                        {log.notes && <p className="text-gray-500 text-[11px]">{log.notes}</p>}
                        <p className="text-gray-400 text-[10px]">{formatDateTime(log.created_at)}</p>
                      </div>
                      <div className="text-right whitespace-nowrap">
                        <span className={`font-bold ${log.quantity_change > 0 ? 'text-emerald-700' : log.quantity_change < 0 ? 'text-rose-600' : 'text-gray-600'}`}>
                          {log.quantity_change > 0 ? `+${formatNumber(log.quantity_change)}` : formatNumber(log.quantity_change)}
                        </span>
                        <p className="text-[10px] text-gray-400">
                          {formatNumber(log.stock_before)} → {formatNumber(log.stock_after)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
