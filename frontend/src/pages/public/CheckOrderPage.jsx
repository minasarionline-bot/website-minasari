import { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { orderAPI } from '../../utils/api';
import { formatCurrency, formatNumber, formatDateTime, getStatusBadgeClass } from '../../utils/formatters';
import { ORDER_STATUS, PAYMENT_STATUS, DELIVERY_METHOD } from '../../utils/constants';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { 
  Search, 
  Package, 
  CreditCard, 
  Truck, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Copy, 
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Store,
  Printer,
  MessageCircle
} from 'lucide-react';

const TRACKING_STEPS = [
  { key: 'pending',     label: 'Menunggu Konfirmasi', desc: 'Pesanan Anda sudah masuk' },
  { key: 'confirmed',   label: 'Pesanan Diterima',    desc: 'Admin telah menerima pesanan' },
  { key: 'processing',  label: 'Diproses',            desc: 'Benih sedang disiapkan & dikemas' },
  { key: 'ready',       label: 'Siap Kirim / Ambil',  desc: 'Paket siap dikirim atau diambil' },
  { key: 'in_delivery', label: 'Sedang Dikirim',      desc: 'Kurir dalam perjalanan ke kolam' },
  { key: 'completed',   label: 'Selesai',             desc: 'Pesanan telah selesai' }
];

const getStepIndex = (status) => {
  switch (status) {
    case 'pending':
    case 'waiting_delivery': return 0;
    case 'confirmed':        return 1;
    case 'processing':       return 2;
    case 'ready':
    case 'ready_pickup':
    case 'ready_delivery':   return 3;
    case 'in_delivery':      return 4;
    case 'received':
    case 'completed':        return 5;
    case 'rejected':
    case 'cancelled':        return -1;
    default:                 return 0;
  }
};

const CheckOrderPage = () => {
  const location = useLocation();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      order_code: location.state?.orderCode || '',
      customer_phone: ''
    }
  });

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const response = await orderAPI.check(data);
      setOrder(response.data.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Pesanan tidak ditemukan. Pastikan kode dan nomor telepon sesuai.');
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    toast.success('Kode pesanan disalin ke clipboard');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const currentStep = order ? getStepIndex(order.order_status) : 0;
  const isRejected = ['rejected', 'cancelled'].includes(order?.order_status);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/60">
      <Navbar />

      {/* Header Banner */}
      <section className="bg-gradient-to-b from-primary-50/70 via-white to-gray-50 py-12 sm:py-16 border-b border-gray-100">
        <div className="container-custom text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-primary-100/80 text-primary-800 text-xs font-semibold border border-primary-200/60 shadow-sm">
            <span>Lacak Transaksi Anda</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900">
            Cek Status Pesanan
          </h1>
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
            Masukkan kode pesanan dan nomor WhatsApp yang terdaftar untuk melacak status pemrosesan dan pengiriman benih lele Anda.
          </p>
        </div>
      </section>

      {/* Main Container */}
      <main className="flex-grow py-12">
        <div className="container-custom max-w-4xl space-y-8">
          
          {/* Search Card */}
          <div className="card p-6 sm:p-8 border border-gray-100 bg-white shadow-sm">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center space-x-2">
              <Search className="h-5 w-5 text-primary-600" />
              <span>Pencarian Status Pesanan</span>
            </h2>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Kode Pesanan *</label>
                  <input
                    {...register('order_code', { required: 'Kode pesanan harus diisi' })}
                    className={`input font-mono ${errors.order_code ? 'input-error' : ''}`}
                    placeholder="Contoh: ORD-20261105-001"
                  />
                  {errors.order_code && (
                    <p className="error-text">{errors.order_code.message}</p>
                  )}
                </div>

                <div>
                  <label className="label">Nomor WhatsApp Terdaftar *</label>
                  <input
                    {...register('customer_phone', { required: 'Nomor WhatsApp harus diisi' })}
                    className={`input ${errors.customer_phone ? 'input-error' : ''}`}
                    placeholder="Contoh: 081234567890"
                  />
                  {errors.customer_phone && (
                    <p className="error-text">{errors.customer_phone.message}</p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full py-3 text-sm font-bold shadow-md shadow-primary-600/20 justify-center"
              >
                <Search className="h-4 w-4" />
                <span>{loading ? 'Mencari Data Pesanan...' : 'Lacak Status Pesanan'}</span>
              </button>
            </form>
          </div>

          {/* Result Card */}
          {order && (
            <div className="space-y-6 animate-fadeIn">
              {/* Order Status & Stepper */}
              <div className="card p-6 sm:p-8 border border-gray-100 bg-white">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-gray-100">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs uppercase font-bold text-gray-400">Kode Pesanan</span>
                      <button
                        type="button"
                        onClick={() => copyCode(order.order_code)}
                        className="text-xs text-primary-600 hover:text-primary-700 flex items-center space-x-1"
                        title="Salin Kode"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{copiedCode ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    </div>
                    <h3 className="text-2xl font-black text-gray-900 tracking-tight mt-0.5">
                      {order.order_code}
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">
                      Waktu Pemesanan: {formatDateTime(order.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={handlePrint}
                      className="btn btn-secondary text-xs py-1.5 px-3 inline-flex items-center space-x-1.5 print:hidden shadow-sm"
                      title="Cetak Nota Pesanan"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Cetak Nota</span>
                    </button>
                    <span className={`badge ${getStatusBadgeClass(order.order_status, 'order')} text-sm py-1.5 px-4`}>
                      {ORDER_STATUS[order.order_status]?.label || order.order_status}
                    </span>
                  </div>
                </div>

                {/* Visual Progress Stepper (if not rejected) */}
                {!isRejected ? (
                  <div className="pt-8 pb-4">
                    <div className="relative">
                      {/* Connecting Line */}
                      <div className="hidden sm:block absolute top-4 left-6 right-6 h-1 bg-gray-200 -z-0">
                        <div
                          className="h-full bg-primary-600 transition-all duration-500"
                          style={{ width: `${(currentStep / (TRACKING_STEPS.length - 1)) * 100}%` }}
                        ></div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-6 gap-4 relative z-10">
                        {TRACKING_STEPS.map((step, idx) => {
                          const isDone = idx < currentStep;
                          const isCurrent = idx === currentStep;
                          return (
                            <div key={step.key} className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors flex-shrink-0 ${
                                  isDone
                                    ? 'bg-primary-600 text-white'
                                    : isCurrent
                                    ? 'bg-primary-600 text-white ring-4 ring-primary-100 animate-pulse'
                                    : 'bg-gray-100 text-gray-400'
                                }`}
                              >
                                {isDone ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                              </div>
                              <span
                                className={`text-xs font-semibold ${
                                  isCurrent
                                    ? 'text-primary-700 font-bold'
                                    : isDone
                                    ? 'text-gray-800'
                                    : 'text-gray-400'
                                }`}
                              >
                                {step.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
                    <p className="font-bold">Pesanan Dibatalkan / Ditolak</p>
                    <p className="text-xs mt-1">
                      {order.cancel_reason || order.admin_notes || 'Silakan hubungi admin melalui WhatsApp untuk informasi lebih lanjut.'}
                    </p>
                  </div>
                )}

                {order.order_status === 'waiting_delivery' && (
                  <div className="mt-4 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm">
                    <p className="font-bold">Menunggu Antrean Pengiriman</p>
                    <p className="mt-0.5">
                      Kedua kurir kami sedang bertugas mengirim pesanan lain. Pesanan Anda masuk antrean prioritas dan akan langsung dikirim begitu kurir tersedia.
                    </p>
                  </div>
                )}
              </div>

              {/* Order Info & Items */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Details Column (2 cols) */}
                <div className="md:col-span-2 space-y-6">
                  {/* Items Card */}
                  <div className="card p-6 border border-gray-100 bg-white">
                    <h4 className="font-bold text-gray-900 mb-4 pb-2 border-b flex items-center space-x-2">
                      <Package className="h-4 w-4 text-primary-600" />
                      <span>Rincian Bibit Lele</span>
                    </h4>

                    <div className="divide-y divide-gray-100">
                      {order.items?.map((item, idx) => (
                        <div key={idx} className="py-3 flex items-center justify-between">
                          <div>
                            <p className="font-bold text-gray-900 text-sm">{item.product_name}</p>
                            <p className="text-xs text-gray-500">
                              {formatNumber(item.quantity)} ekor × {formatCurrency(item.price_per_unit)}
                            </p>
                          </div>
                          <span className="font-bold text-gray-900 text-sm">
                            {formatCurrency(item.subtotal)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 border-t-2 border-gray-100 flex items-center justify-between text-base">
                      <span className="font-bold text-gray-900">Total Biaya ({formatNumber(order.total_quantity)} ekor)</span>
                      <span className="text-xl font-extrabold text-primary-700">
                        {formatCurrency(order.total_price)}
                      </span>
                    </div>
                  </div>

                  {/* Delivery Info */}
                  <div className="card p-6 border border-gray-100 bg-white space-y-3">
                    <h4 className="font-bold text-gray-900 pb-2 border-b flex items-center space-x-2">
                      <Truck className="h-4 w-4 text-primary-600" />
                      <span>Informasi Pengiriman</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-xs text-gray-400">Penerima</p>
                        <p className="font-semibold text-gray-900">{order.customer_name}</p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400">Nomor WhatsApp</p>
                        <p className="font-semibold text-gray-900">{order.customer_phone}</p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400">Metode Pengambilan</p>
                        <p className="font-semibold text-gray-900">
                          {DELIVERY_METHOD[order.delivery_method] || order.delivery_method}
                        </p>
                      </div>

                      {order.requested_date && (
                        <div>
                          <p className="text-xs text-gray-400">Permintaan Tanggal</p>
                          <p className="font-semibold text-gray-900">{formatDateTime(order.requested_date)}</p>
                        </div>
                      )}
                    </div>

                    <div className="pt-2">
                      <p className="text-xs text-gray-400">Alamat Kolam</p>
                      <p className="text-sm text-gray-800 mt-0.5">{order.customer_address}</p>
                    </div>

                    {order.courier_name && (
                      <div>
                        <p className="text-xs text-gray-400">Kurir Pengantar</p>
                        <p className="font-semibold text-primary-700 mt-0.5">{order.courier_name}</p>
                      </div>
                    )}

                    {order.delivery_address && (
                      <div>
                        <p className="text-xs text-gray-400">Catatan Titik Kirim</p>
                        <p className="text-sm text-gray-800 mt-0.5">{order.delivery_address}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Payment Card & Actions (1 col) */}
                <div className="space-y-6">
                  <div className="card p-6 border border-gray-100 bg-white space-y-4">
                    <h4 className="font-bold text-gray-900 pb-2 border-b flex items-center space-x-2">
                      <CreditCard className="h-4 w-4 text-primary-600" />
                      <span>Status Pembayaran</span>
                    </h4>

                    <div className="text-center py-2">
                      <span className={`badge ${getStatusBadgeClass(order.payment_status, 'payment')} py-2 px-4 text-sm w-full text-center justify-center font-bold`}>
                        {PAYMENT_STATUS[order.payment_status]?.label || order.payment_status}
                      </span>
                    </div>

                    {(order.payment_status === 'WAITING_PAYMENT' || order.payment_status === 'unpaid') && (
                      <div className="space-y-3 pt-2">
                        <p className="text-xs text-gray-500 leading-relaxed">
                          Pesanan Anda belum dibayar. Silakan lakukan pembayaran via Transfer Bank BCA dan unggah bukti transfer.
                        </p>
                        <Link
                          to={`/pembayaran/${order.order_code}`}
                          className="btn btn-primary w-full text-xs py-3 justify-center shadow-md font-bold"
                        >
                          <span>Instruksi Bayar / Upload Bukti</span>
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </div>
                    )}

                    {(order.payment_status === 'WAITING_VERIFICATION' || order.payment_status === 'pending_verify') && (
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs leading-relaxed space-y-1.5">
                        <p className="font-bold flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          <span>Menunggu Verifikasi Admin</span>
                        </p>
                        <p>
                          Bukti pembayaran telah diterima sistem dan sedang dalam antrean verifikasi manual admin.
                        </p>
                        <Link
                          to={`/pembayaran/${order.order_code}`}
                          className="text-[11px] font-bold text-amber-900 underline block pt-1"
                        >
                          Lihat detail konfirmasi pembayaran &gt;
                        </Link>
                      </div>
                    )}

                    {(order.payment_status === 'PAID' || order.payment_status === 'paid') && (
                      <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs leading-relaxed flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <span>Pembayaran lunas terverifikasi. Benih segera disiapkan untuk pengiriman/pengambilan.</span>
                      </div>
                    )}

                    {(order.payment_status === 'REJECTED' || order.payment_status === 'rejected') && (
                      <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs leading-relaxed space-y-2">
                        <p className="font-bold flex items-center gap-1">
                          <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
                          <span>Pembayaran Ditolak</span>
                        </p>
                        <p>
                          {order.admin_notes || 'Bukti transfer tidak valid atau belum masuk ke rekening kami.'}
                        </p>
                        <Link
                          to={`/pembayaran/${order.order_code}`}
                          className="btn btn-danger w-full text-xs py-2 justify-center font-bold"
                        >
                          <span>Unggah Bukti Baru</span>
                        </Link>
                      </div>
                    )}
                  </div>

                  {/* Help Card */}
                  <div className="card p-5 bg-gradient-to-br from-primary-50 to-white border border-primary-100 text-xs text-gray-600 space-y-2">
                    <h5 className="font-bold text-primary-900">Perlu Bantuan?</h5>
                    <p className="leading-relaxed">
                      Hubungi tim customer service Pokdakan Mina Sari untuk konfirmasi jadwal atau perubahan pesanan.
                    </p>
                    <a
                      href={`https://wa.me/6281234567890?text=Halo%20Mina%20Sari,%20saya%20ingin%20menanyakan%20pesanan%20dengan%20kode%20${order.order_code}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary w-full text-xs font-semibold justify-center py-2 mt-1"
                    >
                      <span>Chat CS WhatsApp</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CheckOrderPage;
