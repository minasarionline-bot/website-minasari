import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { productAPI, orderAPI } from '../../utils/api';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import { MIN_ORDER_QUANTITY, isProductUnavailable } from '../../utils/constants';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import {
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Truck,
  Store,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Info,
  LogIn,
  UserPlus,
  ShieldAlert
} from 'lucide-react';

const DRAFT_CART_KEY = 'minasari_draft_order_items';

const OrderPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isCustomer, isAdmin } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const { data: productsData, isLoading: productsLoading } = useQuery('products-order', () =>
    productAPI.getAll({ active_only: true })
  );

  const products = productsData?.data?.data || [];

  const { register, handleSubmit, watch, setValue, getValues, formState: { errors } } = useForm({
    defaultValues: {
      delivery_method: 'pickup',
      customer_name: '',
      customer_phone: '',
      customer_address: ''
    }
  });

  const deliveryMethod = watch('delivery_method');

  // Auto-fill profil pelanggan saat sudah login
  useEffect(() => {
    if (isCustomer && user) {
      if (!getValues('customer_name') && user.full_name) {
        setValue('customer_name', user.full_name);
      }
      if (!getValues('customer_phone') && user.phone) {
        setValue('customer_phone', user.phone);
      }
      if (!getValues('customer_address') && user.address) {
        setValue('customer_address', user.address);
      }
    }
  }, [isCustomer, user, setValue, getValues]);

  // Pulihkan keranjang draft atau produk yang dipilih dari halaman katalog/kalkulator
  useEffect(() => {
    if (products.length > 0 && items.length === 0) {
      const savedDraft = sessionStorage.getItem(DRAFT_CART_KEY);
      if (savedDraft) {
        try {
          const parsed = JSON.parse(savedDraft);
          const restored = parsed
            .map(d => {
              const prod = products.find(p => p.id === d.product_id);
              if (!prod || isProductUnavailable(prod)) return null;
              return {
                product_id: prod.id,
                product: prod,
                quantity: Math.min(Number(d.quantity) || 1000, Number(prod.stok || 0))
              };
            })
            .filter(Boolean);
          if (restored.length > 0) {
            setItems(restored);
            return;
          }
        } catch {
          sessionStorage.removeItem(DRAFT_CART_KEY);
        }
      }

      const searchParams = new URLSearchParams(location.search);
      const queryQty = parseInt(searchParams.get('qty'), 10) || 3000;
      const querySize = searchParams.get('size');

      let target = null;
      if (querySize) {
        target = products.find(p => p.size?.includes(querySize) || p.size?.includes(querySize.replace('.', ',')));
      } else if (location.state?.selectedProductId) {
        target = products.find(p => p.id === location.state.selectedProductId);
      }

      if (target && !isProductUnavailable(target)) {
        const cappedQty = Math.min(Math.max(MIN_ORDER_QUANTITY, queryQty), Number(target.stok || 0));
        if (cappedQty > 0) {
          setItems([{
            product_id: target.id,
            product: target,
            quantity: cappedQty
          }]);
        }
      }
    }
  }, [products, location.state, location.search]);

  // Simpan draft item ke sessionStorage agar tidak hilang saat pelanggan diarahkan ke Login/Daftar
  useEffect(() => {
    if (items.length > 0) {
      sessionStorage.setItem(
        DRAFT_CART_KEY,
        JSON.stringify(items.map(i => ({ product_id: i.product_id, quantity: i.quantity })))
      );
    } else {
      sessionStorage.removeItem(DRAFT_CART_KEY);
    }
  }, [items]);

  const addItem = (product) => {
    if (isProductUnavailable(product)) {
      toast.error('Stok bibit ini sedang habis / menunggu pemasok.');
      return;
    }

    const existing = items.find(i => i.product_id === product.id);
    if (existing) {
      toast.info('Produk ini sudah ada di daftar pesanan Anda.');
      return;
    }

    const currentTotal = getTotalQuantity();
    const needed = Math.max(1000, MIN_ORDER_QUANTITY - currentTotal);
    const maxStock = Number(product.stok || 0);
    const initialQty = Math.min(needed, maxStock);

    if (initialQty <= 0) {
      toast.error('Stok produk tidak tersedia.');
      return;
    }

    setItems([...items, {
      product_id: product.id,
      product: product,
      quantity: initialQty
    }]);
  };

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity < 0) return;
    if (newQuantity === 0) {
      removeItem(productId);
      return;
    }

    const item = items.find(i => i.product_id === productId);
    const maxStock = Number(item?.product?.stok ?? 0);

    if (newQuantity > maxStock) {
      toast.warning(`Stok ${item.product.name} hanya tersisa ${formatNumber(maxStock)} ekor.`);
      setItems(items.map(i =>
        i.product_id === productId ? { ...i, quantity: maxStock } : i
      ));
      return;
    }

    setItems(items.map(i =>
      i.product_id === productId ? { ...i, quantity: newQuantity } : i
    ));
  };

  const addPresetQuantity = (productId, addAmount) => {
    const item = items.find(i => i.product_id === productId);
    if (item) {
      updateQuantity(productId, parseInt(item.quantity || 0, 10) + addAmount);
    }
  };

  const removeItem = (productId) => {
    setItems(items.filter(item => item.product_id !== productId));
  };

  const getTotalQuantity = () => {
    return items.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 0), 0);
  };

  const getTotalPrice = () => {
    return items.reduce((sum, item) =>
      sum + (parseFloat(item.product.price) * (parseInt(item.quantity, 10) || 0)), 0
    );
  };

  const onSubmit = async (data) => {
    if (!isCustomer) {
      toast.error('Silakan masuk atau daftar sebagai Pelanggan terlebih dahulu untuk memesan.');
      return;
    }

    if (items.length === 0) {
      toast.error('Silakan pilih minimal satu jenis bibit lele.');
      return;
    }

    for (const item of items) {
      const maxStock = Number(item.product?.stok ?? 0);
      if (isProductUnavailable(item.product) || item.quantity > maxStock) {
        toast.error(`Jumlah ${item.product.name} melebihi stok tersedia (${formatNumber(maxStock)} ekor).`);
        return;
      }
    }

    const totalQty = getTotalQuantity();
    if (totalQty < MIN_ORDER_QUANTITY) {
      toast.error(`Total pesanan minimal ${formatNumber(MIN_ORDER_QUANTITY)} ekor.`);
      return;
    }

    setLoading(true);

    try {
      const orderData = {
        ...data,
        items: items.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity
        }))
      };

      const response = await orderAPI.create(orderData);
      const created = response.data.data;

      sessionStorage.removeItem(DRAFT_CART_KEY);
      sessionStorage.setItem('payment_order_code', created.order_code);
      sessionStorage.setItem('payment_customer_phone', data.customer_phone);

      if (created.queued_for_delivery) {
        toast.info('Pesanan dibuat & masuk status "Menunggu Antrean Pengiriman" karena kedua kurir sedang bertugas.');
      } else {
        toast.success('Pesanan berhasil dibuat! Mengalihkan ke pembayaran...');
      }

      setTimeout(() => {
        navigate(`/pembayaran/${created.order_code}`);
      }, 1200);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Gagal membuat pesanan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const totalQty = getTotalQuantity();
  const totalPrice = getTotalPrice();
  const isMinimumMet = totalQty >= MIN_ORDER_QUANTITY;
  const progressPercent = Math.min(100, Math.round((totalQty / MIN_ORDER_QUANTITY) * 100));

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/60">
      <Navbar />

      {/* Hero Header */}
      <section className="bg-gradient-to-b from-primary-50/70 via-white to-gray-50 py-12 sm:py-16 border-b border-gray-100">
        <div className="container-custom text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-primary-100/80 text-primary-800 text-xs font-semibold border border-primary-200/60 shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-primary-600" />
            <span>Formulir Pemesanan Online</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900">
            Pesan Bibit Lele Mutiara
          </h1>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
            Pilih varian ukuran bibit yang diinginkan, lengkapi data kontak Anda, dan pilih metode pengiriman atau ambil langsung di kolam.
          </p>
        </div>
      </section>

      {/* Main Order Form */}
      <main className="flex-grow py-10 sm:py-14">
        <div className="container-custom space-y-6">
          {/* Customer Auth Prompt Banner */}
          {!isCustomer && (
            <div className="card p-5 sm:p-6 bg-amber-50/90 border border-amber-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start space-x-3">
                <ShieldAlert className="h-6 w-6 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-amber-950 text-sm sm:text-base">
                    {isAdmin
                      ? 'Anda Sedang Login sebagai Admin'
                      : 'Masuk atau Daftar Akun Pelanggan untuk Memesan'}
                  </h3>
                  <p className="text-xs sm:text-sm text-amber-800 mt-0.5">
                    {isAdmin
                      ? 'Pemesanan bibit hanya dapat dilakukan menggunakan akun pelanggan.'
                      : 'Dengan akun pelanggan, pesanan Anda tersimpan otomatis di menu Pesanan Saya dan dapat diubah/dibatalkan sebelum dikirim.'}
                  </p>
                </div>
              </div>
              {!isAdmin && (
                <div className="flex items-center gap-2.5 flex-shrink-0">
                  <Link
                    to="/masuk"
                    state={{ from: '/pesan' }}
                    className="btn btn-primary text-xs sm:text-sm py-2 px-4 font-bold"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Masuk</span>
                  </Link>
                  <Link
                    to="/daftar"
                    state={{ from: '/pesan' }}
                    className="btn btn-secondary text-xs sm:text-sm py-2 px-4 font-bold"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Daftar Baru</span>
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column (8 cols) */}
              <div className="lg:col-span-8 space-y-8">
                {/* Section 1: Product Selection */}
                <div className="card p-6 sm:p-8 border border-gray-100 bg-white">
                  <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center font-bold">
                        1
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-gray-900">Pilih Ukuran Bibit</h2>
                        <p className="text-xs text-gray-500">Klik bibit untuk menambahkan ke daftar pesanan</p>
                      </div>
                    </div>
                  </div>

                  {productsLoading ? (
                    <div className="flex justify-center py-10">
                      <div className="spinner w-8 h-8"></div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {products.map((product) => {
                        const isAdded = items.some(i => i.product_id === product.id);
                        const unavailable = isProductUnavailable(product);
                        return (
                          <div
                            key={product.id}
                            className={`p-5 rounded-2xl border-2 transition-all flex flex-col justify-between ${
                              isAdded
                                ? 'border-primary-500 bg-primary-50/40 shadow-sm'
                                : !unavailable
                                ? 'border-gray-200 hover:border-primary-300 bg-white'
                                : 'border-gray-100 bg-gray-50 opacity-75'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3 mb-3">
                              <div>
                                <span className="text-[11px] font-bold uppercase tracking-wider text-primary-600">
                                  {product.type}
                                </span>
                                <h3 className="font-bold text-gray-900 text-base mt-0.5">
                                  {product.name}
                                </h3>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                  <span className="badge bg-gray-100 text-gray-700 text-xs">
                                    Ukuran: {product.size}
                                  </span>
                                  {!unavailable && (
                                    <span className="text-xs font-semibold text-emerald-700">
                                      Stok: {formatNumber(product.stok || 0)} ekor
                                    </span>
                                  )}
                                </div>
                              </div>
                              <span className={`badge ${!unavailable ? 'badge-success' : 'badge-danger'} text-[11px] text-center`}>
                                {!unavailable ? 'Tersedia' : 'Stok Habis / Menunggu Pemasok'}
                              </span>
                            </div>

                            <div className="pt-3 border-t border-gray-100 flex items-center justify-between mt-auto">
                              <div>
                                <p className="text-[11px] text-gray-400">Harga per Ekor</p>
                                <p className="text-xl font-extrabold text-primary-700">
                                  {formatCurrency(product.price)}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => addItem(product)}
                                disabled={unavailable || isAdded}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                  isAdded
                                    ? 'bg-primary-600 text-white cursor-default'
                                    : unavailable
                                    ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                    : 'btn-primary'
                                }`}
                              >
                                {isAdded ? '✓ Terpilih' : unavailable ? 'Stok Habis' : '+ Tambah'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Selected Items List with Quantity Controls */}
                  {items.length > 0 && (
                    <div className="mt-8 pt-6 border-t border-gray-100 space-y-4">
                      <h3 className="font-bold text-gray-900 text-sm flex items-center justify-between">
                        <span>Bibit yang Anda Pesan ({items.length} item)</span>
                        <span className="text-xs font-normal text-gray-500">Atur jumlah ekor per ukuran</span>
                      </h3>

                      <div className="space-y-3">
                        {items.map((item) => {
                          const maxStock = Number(item.product?.stok ?? 0);
                          return (
                            <div
                              key={item.product_id}
                              className="p-4 sm:p-5 rounded-2xl bg-gray-50 border border-gray-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                            >
                              <div className="flex-1">
                                <h4 className="font-bold text-gray-900 text-base">{item.product.name}</h4>
                                <p className="text-xs text-gray-500">
                                  {formatCurrency(item.product.price)} /ekor • Ukuran {item.product.size} •{' '}
                                  <span className="text-emerald-700 font-semibold">
                                    Stok: {formatNumber(maxStock)} ekor
                                  </span>
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.product_id, item.quantity - 500)}
                                  className="w-8 h-8 rounded-lg bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 flex items-center justify-center font-bold"
                                  title="Kurangi 500"
                                >
                                  <Minus className="h-4 w-4" />
                                </button>

                                <div className="relative">
                                  <input
                                    type="number"
                                    value={item.quantity}
                                    onChange={(e) => updateQuantity(item.product_id, parseInt(e.target.value, 10) || 0)}
                                    className="w-28 text-center py-1.5 px-2 font-bold text-gray-900 bg-white border border-gray-300 rounded-lg text-sm"
                                    step="100"
                                    min="100"
                                    max={maxStock}
                                  />
                                  <span className="absolute right-2 top-2 text-[10px] text-gray-400 pointer-events-none">ekor</span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.product_id, item.quantity + 500)}
                                  className="w-8 h-8 rounded-lg bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 flex items-center justify-center font-bold"
                                  title="Tambah 500"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => addPresetQuantity(item.product_id, 1000)}
                                  className="px-2 py-1 text-xs rounded-lg bg-white border border-gray-200 text-primary-700 hover:bg-primary-50 font-semibold"
                                >
                                  +1.000
                                </button>

                                <button
                                  type="button"
                                  onClick={() => removeItem(item.product_id)}
                                  className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors ml-1"
                                  title="Hapus dari pesanan"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>

                              <div className="text-right sm:min-w-[120px]">
                                <p className="text-xs text-gray-400">Subtotal</p>
                                <p className="font-extrabold text-primary-700 text-base">
                                  {formatCurrency(item.product.price * item.quantity)}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Section 2: Customer Data Form */}
                <div className="card p-6 sm:p-8 border border-gray-100 bg-white">
                  <div className="flex items-center space-x-3 mb-6 pb-4 border-b border-gray-100">
                    <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center font-bold">
                      2
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Data Pemesan & Pengiriman</h2>
                      <p className="text-xs text-gray-500">Informasi penerima dan alamat kolam tujuan</p>
                    </div>
                  </div>

                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="label">Nama Lengkap Pemesan *</label>
                        <input
                          {...register('customer_name', { required: 'Nama lengkap wajib diisi' })}
                          className={`input ${errors.customer_name ? 'input-error' : ''}`}
                          placeholder="Contoh: Budi Santoso"
                        />
                        {errors.customer_name && (
                          <p className="error-text">{errors.customer_name.message}</p>
                        )}
                      </div>

                      <div>
                        <label className="label">Nomor WhatsApp Aktif *</label>
                        <input
                          {...register('customer_phone', {
                            required: 'Nomor WhatsApp wajib diisi',
                            pattern: {
                              value: /^(\+62|62|0)[0-9]{8,13}$/,
                              message: 'Format nomor tidak valid (contoh: 081234567890)'
                            }
                          })}
                          className={`input ${errors.customer_phone ? 'input-error' : ''}`}
                          placeholder="081234567890"
                        />
                        {errors.customer_phone && (
                          <p className="error-text">{errors.customer_phone.message}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="label">Alamat Lengkap / Lokasi Kolam *</label>
                      <textarea
                        {...register('customer_address', { required: 'Alamat wajib diisi' })}
                        className={`input ${errors.customer_address ? 'input-error' : ''}`}
                        rows="2.5"
                        placeholder="Nama jalan, RT/RW, Dusun, Kelurahan, Kecamatan, Kabupaten..."
                      />
                      {errors.customer_address && (
                        <p className="error-text">{errors.customer_address.message}</p>
                      )}
                    </div>

                    {/* Delivery Method Selector */}
                    <div>
                      <label className="label">Metode Pengambilan *</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label
                          className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start space-x-3 ${
                            deliveryMethod === 'pickup'
                              ? 'border-primary-600 bg-primary-50/50'
                              : 'border-gray-200 hover:border-gray-300 bg-white'
                          }`}
                        >
                          <input
                            {...register('delivery_method')}
                            type="radio"
                            value="pickup"
                            className="mt-1 text-primary-600"
                          />
                          <div>
                            <div className="flex items-center space-x-1.5 font-bold text-gray-900">
                              <Store className="h-4 w-4 text-primary-600" />
                              <span>Ambil Langsung (Pickup)</span>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                              Ambil bibit langsung di kolam Pokdakan Mina Sari Jawa Tengah.
                            </p>
                          </div>
                        </label>

                        <label
                          className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start space-x-3 ${
                            deliveryMethod === 'delivery'
                              ? 'border-primary-600 bg-primary-50/50'
                              : 'border-gray-200 hover:border-gray-300 bg-white'
                          }`}
                        >
                          <input
                            {...register('delivery_method')}
                            type="radio"
                            value="delivery"
                            className="mt-1 text-primary-600"
                          />
                          <div>
                            <div className="flex items-center space-x-1.5 font-bold text-gray-900">
                              <Truck className="h-4 w-4 text-primary-600" />
                              <span>Pengiriman Antar Kolam</span>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                              Dikirim beroksigen standar aman ke lokasi kolam Anda (Jateng).
                            </p>
                          </div>
                        </label>
                      </div>
                    </div>

                    {deliveryMethod === 'delivery' && (
                      <div className="p-4 rounded-2xl bg-primary-50/40 border border-primary-200/50 space-y-2">
                        <label className="label">Alamat Detail Titik Pengiriman Kolam *</label>
                        <textarea
                          {...register('delivery_address', {
                            required: deliveryMethod === 'delivery' ? 'Alamat titik pengiriman wajib diisi' : false
                          })}
                          className={`input ${errors.delivery_address ? 'input-error' : ''}`}
                          rows="2.5"
                          placeholder="Patokan lokasi kolam / akses kendaraan truk pengantar bibit..."
                        />
                        {errors.delivery_address && (
                          <p className="error-text">{errors.delivery_address.message}</p>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="label">Estimasi Tanggal Pengambilan/Kirim</label>
                        <input
                          {...register('requested_date')}
                          type="date"
                          className="input"
                          min={new Date().toISOString().split('T')[0]}
                        />
                        <p className="text-[11px] text-gray-400 mt-1">
                          Opsional. Tanggal akan dikonfirmasi admin via WhatsApp.
                        </p>
                      </div>

                      <div>
                        <label className="label">Catatan Tambahan (Opsional)</label>
                        <input
                          {...register('notes')}
                          className="input"
                          placeholder="Contoh: Titik temu di depan balai desa"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Order Summary & Progress (4 cols) */}
              <div className="lg:col-span-4 sticky top-24 space-y-6">
                <div className="card p-6 border border-gray-200 shadow-sm bg-white">
                  <h3 className="font-extrabold text-lg text-gray-900 mb-4 pb-3 border-b flex items-center justify-between">
                    <span>Ringkasan Pesanan</span>
                    <ShoppingBag className="h-5 w-5 text-primary-600" />
                  </h3>

                  {/* Minimum Order Meter */}
                  <div className="mb-6 p-4 rounded-2xl bg-gray-50 border border-gray-100 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className={isMinimumMet ? 'text-emerald-700' : 'text-gray-700'}>
                        Kebutuhan Minimal Order
                      </span>
                      <span className={isMinimumMet ? 'text-emerald-700 font-bold' : 'text-primary-700'}>
                        {formatNumber(totalQty)} / {formatNumber(MIN_ORDER_QUANTITY)} ekor
                      </span>
                    </div>

                    <div className="w-full bg-gray-200 h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 rounded-full ${
                          isMinimumMet
                            ? 'bg-emerald-500'
                            : 'bg-gradient-to-r from-primary-500 to-amber-500'
                        }`}
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>

                    {isMinimumMet ? (
                      <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5 pt-1">
                        <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-emerald-600" />
                        <span>Syarat minimal pesanan terpenuhi!</span>
                      </p>
                    ) : (
                      <p className="text-xs text-amber-700 flex items-center gap-1.5 pt-1">
                        <AlertCircle className="h-4 w-4 flex-shrink-0 text-amber-600" />
                        <span>
                          Kurang <strong>{formatNumber(MIN_ORDER_QUANTITY - totalQty)}</strong> ekor lagi untuk checkout.
                        </span>
                      </p>
                    )}
                  </div>

                  {/* Calculation Details */}
                  <div className="space-y-3 text-sm pb-4 border-b border-gray-100">
                    <div className="flex justify-between text-gray-600">
                      <span>Total Jumlah Bibit</span>
                      <span className="font-bold text-gray-900">{formatNumber(totalQty)} ekor</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Metode</span>
                      <span className="font-medium text-gray-900 capitalize">
                        {deliveryMethod === 'pickup' ? 'Ambil Langsung' : 'Kirim ke Kolam'}
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline pt-2">
                      <span className="font-bold text-gray-900">Total Biaya</span>
                      <span className="text-2xl font-extrabold text-primary-700">
                        {formatCurrency(totalPrice)}
                      </span>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-4 space-y-3">
                    {isCustomer ? (
                      <button
                        type="submit"
                        disabled={!isMinimumMet || loading || items.length === 0}
                        className="btn btn-primary w-full py-3.5 text-base font-bold shadow-lg shadow-primary-600/25 justify-center"
                      >
                        <ShoppingBag className="h-5 w-5" />
                        <span>{loading ? 'Memproses Pesanan...' : 'Lanjutkan ke Pembayaran'}</span>
                      </button>
                    ) : (
                      <Link
                        to="/masuk"
                        state={{ from: '/pesan' }}
                        className="btn btn-primary w-full py-3.5 text-base font-bold shadow-lg shadow-primary-600/25 justify-center"
                      >
                        <LogIn className="h-5 w-5" />
                        <span>Masuk Pelanggan untuk Checkout</span>
                      </Link>
                    )}

                    <p className="text-[11px] text-gray-400 text-center leading-relaxed">
                      Setelah submit, Anda akan mendapatkan kode pesanan dan nomor rekening Bank BCA resmi Pokdakan Mina Sari.
                    </p>
                  </div>
                </div>

                {/* Assurance Card */}
                <div className="p-4 rounded-2xl bg-primary-50/70 border border-primary-100 text-xs text-gray-600 space-y-2">
                  <div className="flex items-center space-x-2 font-bold text-primary-800">
                    <Info className="h-4 w-4 text-primary-600" />
                    <span>Jaminan Pelayanan Mina Sari</span>
                  </div>
                  <p className="leading-relaxed">
                    Pesanan Anda dapat dikelola melalui menu <strong>Pesanan Saya</strong> atau dilacak setiap saat di <strong>Cek Pesanan</strong>.
                  </p>
                </div>
              </div>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default OrderPage;
