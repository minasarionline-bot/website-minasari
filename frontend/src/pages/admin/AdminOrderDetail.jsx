import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-toastify';
import { orderAPI, courierAPI } from '../../utils/api';
import { formatCurrency, formatNumber, formatDateTime, getImageUrl } from '../../utils/formatters';
import { ORDER_STATUS, PAYMENT_STATUS, DELIVERY_METHOD } from '../../utils/constants';
import CourierAssignModal from '../../components/CourierAssignModal';
import {
  ArrowLeft,
  Package,
  User,
  MapPin,
  FileText,
  CheckCircle2,
  Clock,
  Truck,
  Star,
  ChevronRight,
  MessageCircle,
  XCircle,
  AlertCircle,
  Printer,
  PackageCheck
} from 'lucide-react';

const DELIVERY_STEPS = [
  { key: 'confirmed',   label: 'Pesanan\nDiterima',  shortLabel: 'Diterima',       icon: CheckCircle2, color: 'blue' },
  { key: 'processing',  label: 'Diproses',           shortLabel: 'Diproses',       icon: Package,      color: 'orange' },
  { key: 'ready',       label: 'Siap Kirim',         shortLabel: 'Siap Kirim',     icon: Package,      color: 'teal' },
  { key: 'in_delivery', label: 'Sedang\nDikirim',    shortLabel: 'Sedang Dikirim', icon: Truck,        color: 'indigo' },
  { key: 'completed',   label: 'Selesai',            shortLabel: 'Selesai',        icon: Star,         color: 'green' }
];

const PICKUP_STEPS = [
  { key: 'confirmed',  label: 'Pesanan\nDiterima', shortLabel: 'Diterima',   icon: CheckCircle2, color: 'blue' },
  { key: 'processing', label: 'Diproses',          shortLabel: 'Diproses',   icon: Package,      color: 'orange' },
  { key: 'ready',      label: 'Siap Diambil',      shortLabel: 'Siap Ambil', icon: Package,      color: 'teal' },
  { key: 'completed',  label: 'Selesai',           shortLabel: 'Selesai',    icon: Star,         color: 'green' }
];

const STEP_COLORS = {
  blue:   { bg: 'bg-blue-500',   ring: 'ring-blue-200',   text: 'text-blue-700',   light: 'bg-blue-50',   border: 'border-blue-200' },
  orange: { bg: 'bg-orange-500', ring: 'ring-orange-200', text: 'text-orange-700', light: 'bg-orange-50', border: 'border-orange-200' },
  teal:   { bg: 'bg-teal-500',   ring: 'ring-teal-200',   text: 'text-teal-700',   light: 'bg-teal-50',   border: 'border-teal-200' },
  indigo: { bg: 'bg-indigo-500', ring: 'ring-indigo-200', text: 'text-indigo-700', light: 'bg-indigo-50', border: 'border-indigo-200' },
  green:  { bg: 'bg-green-500',  ring: 'ring-green-200',  text: 'text-green-700',  light: 'bg-green-50',  border: 'border-green-200' }
};

const AdminOrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState('');
  const [showNotesFor, setShowNotesFor] = useState(null);
  const [showCourierModal, setShowCourierModal] = useState(false);

  const { data, isLoading } = useQuery(
    ['order-detail', id],
    () => orderAPI.getById(id)
  );
  const order = data?.data?.data;

  const updateStatusMutation = useMutation(
    ({ status, adminNotes }) =>
      orderAPI.updateStatus(id, { order_status: status, notes: adminNotes }),
    {
      onSuccess: (_, vars) => {
        queryClient.invalidateQueries(['order-detail', id]);
        queryClient.invalidateQueries('admin-orders');
        queryClient.invalidateQueries('admin-couriers');
        queryClient.invalidateQueries('dashboard-stats');
        queryClient.invalidateQueries('admin-products');
        toast.success(`Status diubah ke: ${ORDER_STATUS[vars.status]?.label}`);
        setNotes('');
        setShowNotesFor(null);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal memperbarui status');
      }
    }
  );

  const completeDeliveryMutation = useMutation(
    (courierId) => courierAPI.completeDelivery(courierId, {}),
    {
      onSuccess: (res) => {
        queryClient.invalidateQueries(['order-detail', id]);
        queryClient.invalidateQueries('admin-orders');
        queryClient.invalidateQueries('admin-couriers');
        queryClient.invalidateQueries('dashboard-stats');
        toast.success(res.data?.message || 'Pengiriman selesai!');
      },
      onError: (err) => {
        toast.error(err.response?.data?.message || 'Gagal menyelesaikan pengiriman');
      }
    }
  );

  const handleQuickStatus = (targetStatus) => {
    if (targetStatus === 'in_delivery') {
      setShowCourierModal(true);
      return;
    }

    if (showNotesFor === targetStatus) {
      updateStatusMutation.mutate({ status: targetStatus, adminNotes: notes });
    } else {
      setShowNotesFor(targetStatus);
      setNotes('');
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="spinner w-12 h-12" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="card card-body text-center py-16">
        <AlertCircle className="h-12 w-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500">Pesanan tidak ditemukan</p>
      </div>
    );
  }

  const FULFILLMENT_STEPS = order.delivery_method === 'delivery' ? DELIVERY_STEPS : PICKUP_STEPS;
  const currentStepIdx = FULFILLMENT_STEPS.findIndex(s => s.key === order.order_status);
  const isPending = order.order_status === 'pending';
  const isWaitingQueue = order.order_status === 'waiting_delivery';
  const isRejected = ['rejected', 'cancelled'].includes(order.order_status);
  const isPaid = ['PAID', 'paid'].includes(order.payment_status);

  const nextStep = (() => {
    if (isPending || isWaitingQueue) return isPaid ? FULFILLMENT_STEPS[0] : null;
    if (isRejected) return null;
    if (currentStepIdx >= 0 && currentStepIdx < FULFILLMENT_STEPS.length - 1) {
      return FULFILLMENT_STEPS[currentStepIdx + 1];
    }
    return null;
  })();

  const getPaymentBadgeClass = (status) => {
    const map = {
      WAITING_PAYMENT:      'bg-yellow-100 text-yellow-800 border-yellow-200',
      WAITING_VERIFICATION: 'bg-blue-100 text-blue-800 border-blue-200',
      PAID:                 'bg-green-100 text-green-800 border-green-200',
      REJECTED:             'bg-red-100 text-red-800 border-red-200',
      paid:                 'bg-green-100 text-green-800 border-green-200',
    };
    return map[status] || 'bg-gray-100 text-gray-700 border-gray-200';
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <button
            onClick={() => navigate('/admin/pesanan')}
            className="inline-flex items-center space-x-1.5 text-sm text-gray-500 hover:text-gray-900 mb-3 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Daftar Pesanan</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{order.order_code}</h1>
          <p className="text-gray-500 text-sm mt-1">
            Dibuat: {formatDateTime(order.created_at)}
          </p>
        </div>

        <div className="text-right flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="btn btn-secondary text-xs py-1.5 px-3 inline-flex items-center space-x-1.5 print:hidden shadow-sm font-semibold"
            >
              <Printer className="h-3.5 w-3.5 text-gray-600" />
              <span>Cetak Surat Jalan</span>
            </button>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-bold border ${
              isPending ? 'bg-yellow-50 text-yellow-800 border-yellow-200' :
              isWaitingQueue ? 'bg-amber-50 text-amber-800 border-amber-300' :
              isRejected ? 'bg-red-50 text-red-700 border-red-200' :
              order.order_status === 'confirmed' ? 'bg-blue-50 text-blue-800 border-blue-200' :
              order.order_status === 'processing' ? 'bg-orange-50 text-orange-800 border-orange-200' :
              order.order_status === 'ready' ? 'bg-teal-50 text-teal-800 border-teal-200' :
              order.order_status === 'in_delivery' ? 'bg-indigo-50 text-indigo-800 border-indigo-200' :
              order.order_status === 'completed' ? 'bg-green-50 text-green-800 border-green-200' :
              'bg-gray-50 text-gray-700 border-gray-200'
            }`}>
              <span>{ORDER_STATUS[order.order_status]?.icon || '•'}</span>
              {ORDER_STATUS[order.order_status]?.label || order.order_status}
            </span>
          </div>
          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${getPaymentBadgeClass(order.payment_status)}`}>
            {PAYMENT_STATUS[order.payment_status]?.label || order.payment_status}
          </span>
        </div>
      </div>

      {/* Waiting Queue Banner */}
      {isWaitingQueue && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm">Menunggu Antrean Pengiriman</p>
              <p className="text-xs text-amber-800 mt-0.5">
                Pesanan ini masuk antrean pengiriman karena Kurir 1 & Kurir 2 sedang bertugas. Anda dapat langsung menugaskan kurir setelah salah satu kurir berstatus Tersedia.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCourierModal(true)}
            className="btn btn-primary text-xs py-2 px-4 whitespace-nowrap font-bold"
          >
            <Truck className="h-4 w-4" />
            <span>Tugaskan Kurir</span>
          </button>
        </div>
      )}

      {/* Fulfillment Status Tracker */}
      {!isRejected && (
        <div className="card bg-white border border-gray-200">
          <div className="p-5 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <Package className="h-5 w-5 text-primary-600" />
              Alur Status Pemenuhan Pesanan
            </h2>
          </div>

          <div className="p-5">
            <div className="relative flex items-start justify-between gap-2">
              {FULFILLMENT_STEPS.map((step, idx) => {
                const isDone = currentStepIdx > idx;
                const isCurrent = currentStepIdx === idx;
                const isNext = nextStep?.key === step.key;
                const sc = STEP_COLORS[step.color];
                const Icon = step.icon;

                return (
                  <div key={step.key} className="flex-1 flex flex-col items-center relative">
                    {idx > 0 && (
                      <div className={`absolute top-5 right-1/2 w-full h-0.5 -translate-y-1/2 ${
                        isDone || isCurrent ? 'bg-primary-500' : 'bg-gray-200'
                      }`} />
                    )}

                    <div className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                      isDone    ? 'bg-primary-600 border-primary-600 text-white' :
                      isCurrent ? `${sc.bg} border-transparent text-white ring-4 ${sc.ring}` :
                      isNext    ? 'bg-white border-dashed border-gray-300 text-gray-400' :
                      'bg-white border-gray-200 text-gray-300'
                    }`}>
                      {isDone ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                    </div>

                    <div className="mt-2 text-center">
                      <p className={`text-xs font-semibold leading-tight whitespace-pre-line ${
                        isCurrent ? sc.text : isDone ? 'text-primary-700' : 'text-gray-400'
                      }`}>
                        {step.label}
                      </p>
                      {isCurrent && (
                        <span className="mt-1 inline-block text-[10px] font-bold bg-primary-100 text-primary-700 px-1.5 py-0.5 rounded-full">
                          Sekarang
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Action Buttons */}
            <div className="mt-6 pt-5 border-t border-gray-100">
              {(isPending || isWaitingQueue) && !isPaid && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-yellow-50 border border-yellow-200 text-sm text-yellow-800">
                  <Clock className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>Pesanan masih menunggu pembayaran dari pelanggan. Konfirmasi tersedia setelah pembayaran terverifikasi.</span>
                </div>
              )}

              {(isPending || isWaitingQueue) && isPaid && (
                <div className="space-y-3">
                  <p className="text-sm text-gray-600 font-medium">Pembayaran telah diterima. Konfirmasi pesanan:</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleQuickStatus('confirmed')}
                      disabled={updateStatusMutation.isLoading}
                      className="btn btn-primary text-sm font-bold flex items-center gap-2"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Terima Pesanan
                    </button>
                    <button
                      onClick={() => handleQuickStatus('rejected')}
                      disabled={updateStatusMutation.isLoading}
                      className="btn bg-red-100 text-red-700 hover:bg-red-200 border border-red-200 text-sm font-bold flex items-center gap-2"
                    >
                      <XCircle className="h-4 w-4" />
                      Tolak Pesanan
                    </button>
                  </div>
                </div>
              )}

              {!isPending && !isWaitingQueue && !isRejected && nextStep && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleQuickStatus(nextStep.key)}
                      disabled={updateStatusMutation.isLoading}
                      className={`btn text-sm font-bold flex items-center gap-2 ${
                        nextStep.key === 'completed'
                          ? 'bg-green-600 hover:bg-green-700 text-white'
                          : 'btn-primary'
                      }`}
                    >
                      <nextStep.icon className="h-4 w-4" />
                      {nextStep.key === 'in_delivery' ? 'Pilih Kurir & Kirim Pesanan' : `Lanjut ke: ${nextStep.shortLabel}`}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>

                    {currentStepIdx > 0 && (
                      <button
                        onClick={() => handleQuickStatus(FULFILLMENT_STEPS[currentStepIdx - 1].key)}
                        disabled={updateStatusMutation.isLoading}
                        className="btn btn-secondary text-sm text-gray-600 flex items-center gap-1.5"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Mundur ke: {FULFILLMENT_STEPS[currentStepIdx - 1].shortLabel}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {order.order_status === 'completed' && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 border border-green-200 text-sm text-green-800 font-medium">
                  <Star className="h-4 w-4" />
                  Pesanan ini telah selesai. 🎉
                </div>
              )}

              {showNotesFor && (
                <div className="mt-3 p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
                  <p className="text-sm font-semibold text-gray-700">
                    Catatan untuk status <span className="text-primary-700">"{ORDER_STATUS[showNotesFor]?.label}"</span> (opsional):
                  </p>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    className="input w-full text-sm"
                    rows={2}
                    placeholder="Contoh: Benih sedang dikemas, siap kirim besok pagi..."
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => updateStatusMutation.mutate({ status: showNotesFor, adminNotes: notes })}
                      disabled={updateStatusMutation.isLoading}
                      className="btn btn-primary text-sm"
                    >
                      {updateStatusMutation.isLoading ? 'Menyimpan...' : '✓ Konfirmasi Ubah Status'}
                    </button>
                    <button onClick={() => { setShowNotesFor(null); setNotes(''); }} className="btn btn-secondary text-sm">
                      Batal
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {isRejected && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3">
          <XCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-red-800">Pesanan Ditolak / Dibatalkan</p>
            {(order.cancel_reason || order.admin_notes) && (
              <p className="text-sm text-red-700 mt-1">Catatan: {order.cancel_reason || order.admin_notes}</p>
            )}
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {/* Customer Info */}
          <div className="card card-body">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b">
              <User className="h-5 w-5 text-primary-600" />
              <h2 className="font-semibold text-gray-900">Informasi Pelanggan</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Nama</p>
                <p className="font-medium text-gray-900 mt-0.5">{order.customer_name}</p>
              </div>
              <div>
                <p className="text-gray-500">No. WhatsApp</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="font-medium text-gray-900">{order.customer_phone}</p>
                  <a
                    href={`https://wa.me/62${(order.customer_phone || '').replace(/^0/, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-green-100 text-green-700 text-xs font-semibold hover:bg-green-200 transition-colors"
                  >
                    <MessageCircle className="h-3 w-3" />
                    Chat
                  </a>
                </div>
              </div>
              <div className="sm:col-span-2">
                <p className="text-gray-500">Alamat</p>
                <p className="font-medium text-gray-900 mt-0.5">{order.customer_address}</p>
              </div>
            </div>
          </div>

          {/* Delivery & Courier Info */}
          <div className="card card-body">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b">
              <MapPin className="h-5 w-5 text-primary-600" />
              <h2 className="font-semibold text-gray-900">Informasi Pengiriman & Kurir</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Metode</p>
                <p className="font-medium text-gray-900 mt-0.5">{DELIVERY_METHOD[order.delivery_method]}</p>
              </div>
              {order.requested_date && (
                <div>
                  <p className="text-gray-500">Tanggal Permintaan</p>
                  <p className="font-medium text-gray-900 mt-0.5">{formatDateTime(order.requested_date)}</p>
                </div>
              )}
              {order.courier_name && (
                <div>
                  <p className="text-gray-500">Kurir Bertugas</p>
                  <p className="font-bold text-indigo-700 mt-0.5">
                    {order.courier_name} {order.courier_phone ? `(${order.courier_phone})` : ''}
                  </p>
                </div>
              )}
              {order.assigned_at && (
                <div>
                  <p className="text-gray-500">Mulai Dikirim</p>
                  <p className="font-medium text-gray-900 mt-0.5">{formatDateTime(order.assigned_at)}</p>
                </div>
              )}
              {order.delivery_address && (
                <div className="sm:col-span-2">
                  <p className="text-gray-500">Alamat Pengiriman</p>
                  <p className="font-medium text-gray-900 mt-0.5">{order.delivery_address}</p>
                </div>
              )}
              {order.notes && (
                <div className="sm:col-span-2">
                  <p className="text-gray-500">Catatan Pelanggan</p>
                  <p className="font-medium text-gray-900 mt-0.5">{order.notes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Items */}
          <div className="card card-body">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b">
              <Package className="h-5 w-5 text-primary-600" />
              <h2 className="font-semibold text-gray-900">Rincian Produk</h2>
            </div>
            <div className="space-y-3">
              {order.items?.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center py-2.5 border-b border-gray-100 last:border-0">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{item.product_name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {formatNumber(item.quantity)} ekor × {formatCurrency(item.price_per_unit)}
                    </p>
                  </div>
                  <p className="font-semibold text-gray-900">{formatCurrency(item.subtotal)}</p>
                </div>
              ))}
              <div className="flex justify-between pt-2 font-bold text-base">
                <span>Total</span>
                <span className="text-primary-600">{formatCurrency(order.final_amount || order.total_price)}</span>
              </div>
            </div>
          </div>

          {/* History Timeline */}
          {order.history && order.history.length > 0 && (
            <div className="card card-body">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b">
                <FileText className="h-5 w-5 text-primary-600" />
                <h2 className="font-semibold text-gray-900">Riwayat Status</h2>
              </div>
              <div className="relative space-y-0">
                {order.history.map((item, idx) => (
                  <div key={idx} className="flex gap-4 pb-5 last:pb-0 relative">
                    {idx < order.history.length - 1 && (
                      <div className="absolute left-3.5 top-7 bottom-0 w-px bg-gray-200" />
                    )}
                    <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold border-2 z-10 ${
                      idx === order.history.length - 1
                        ? 'bg-primary-600 border-primary-600 text-white'
                        : 'bg-white border-gray-300 text-gray-400'
                    }`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-gray-900">
                        {item.status_type === 'payment' ? 'Pembayaran' : 'Status Pesanan'}:{' '}
                        <span className="text-primary-700">
                          {ORDER_STATUS[item.new_status]?.label || PAYMENT_STATUS[item.new_status]?.label || item.new_status}
                        </span>
                      </p>
                      {item.notes && <p className="text-xs text-gray-600 mt-0.5">{item.notes}</p>}
                      <div className="flex gap-3 mt-1">
                        {item.changed_by_name && (
                          <span className="text-xs text-gray-400">oleh {item.changed_by_name}</span>
                        )}
                        <span className="text-xs text-gray-400">{formatDateTime(item.changed_at)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="space-y-5">
          {/* Courier Completion Card if in_delivery */}
          {order.order_status === 'in_delivery' && order.courier_id && (
            <div className="card card-body bg-indigo-50/70 border border-indigo-200 space-y-3">
              <div className="flex items-center gap-2 font-bold text-indigo-900">
                <Truck className="h-5 w-5 text-indigo-600" />
                <span>Pengiriman Berlangsung</span>
              </div>
              <p className="text-xs text-indigo-800">
                Pesanan sedang dibawa oleh <strong>{order.courier_name}</strong>. Klik tombol di bawah jika pesanan sudah sampai untuk menyelesaikan pesanan & membebaskan kurir.
              </p>
              <button
                type="button"
                disabled={completeDeliveryMutation.isLoading}
                onClick={() => completeDeliveryMutation.mutate(order.courier_id)}
                className="btn btn-success w-full text-xs py-2.5 font-bold"
              >
                <PackageCheck className="h-4 w-4" />
                <span>{completeDeliveryMutation.isLoading ? 'Memproses...' : 'Selesaikan Pengiriman & Bebaskan Kurir'}</span>
              </button>
            </div>
          )}

          {/* Payment Status */}
          <div className="card card-body">
            <h3 className="font-semibold text-gray-900 mb-3">Status Pembayaran</h3>
            <span className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold border w-full justify-center ${getPaymentBadgeClass(order.payment_status)}`}>
              {PAYMENT_STATUS[order.payment_status]?.label || order.payment_status}
            </span>

            {order.payment_status === 'WAITING_VERIFICATION' && (
              <Link
                to="/admin/pembayaran"
                className="mt-3 btn btn-primary w-full text-xs py-2 justify-center font-bold"
              >
                → Buka Halaman Verifikasi
              </Link>
            )}

            {order.payments && order.payments.length > 0 && (
              <div className="mt-4 pt-4 border-t space-y-3">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Bukti Transfer</p>
                {order.payments.map((p, idx) => (
                  <div key={idx} className="space-y-1">
                    <a
                      href={getImageUrl(p.payment_proof_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block relative rounded-xl overflow-hidden border border-gray-200 group"
                    >
                      <img
                        src={getImageUrl(p.payment_proof_url)}
                        alt="Bukti Transfer"
                        className="w-full h-36 object-cover transition-transform group-hover:scale-105"
                      />
                    </a>
                    <p className="text-xs text-gray-500">Upload: {formatDateTime(p.created_at || p.upload_date)}</p>
                    {p.notes && <p className="text-xs text-gray-600">📝 {p.notes}</p>}
                    {p.rejection_reason && (
                      <p className="text-xs text-red-600 font-semibold">✗ Alasan tolak: {p.rejection_reason}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {order.admin_notes && (
            <div className="card card-body">
              <h3 className="font-semibold text-gray-900 mb-2">Catatan Admin</h3>
              <p className="text-sm text-gray-700 leading-relaxed">{order.admin_notes}</p>
            </div>
          )}

          {/* Manual Status Override */}
          <div className="card card-body">
            <h3 className="font-semibold text-gray-900 mb-3">Ubah Status Manual</h3>
            <div className="space-y-2">
              {FULFILLMENT_STEPS.map(step => (
                <button
                  key={step.key}
                  onClick={() => handleQuickStatus(step.key)}
                  disabled={updateStatusMutation.isLoading || order.order_status === step.key}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold border transition-all text-left ${
                    order.order_status === step.key
                      ? `${STEP_COLORS[step.color].light} ${STEP_COLORS[step.color].border} ${STEP_COLORS[step.color].text} cursor-default`
                      : 'bg-white border-gray-200 text-gray-700 hover:border-primary-300 hover:bg-primary-50'
                  }`}
                >
                  <step.icon className="h-4 w-4 flex-shrink-0" />
                  <span>{ORDER_STATUS[step.key]?.label}</span>
                  {order.order_status === step.key && (
                    <span className="ml-auto text-xs font-bold">✓ Aktif</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="card card-body">
            <h3 className="font-semibold text-gray-900 mb-3">Pintasan</h3>
            <div className="space-y-2">
              <Link to="/admin/pembayaran" className="btn btn-secondary w-full text-sm justify-center">
                Halaman Pembayaran
              </Link>
              <Link to="/admin/pesanan" className="btn btn-secondary w-full text-sm justify-center">
                Semua Pesanan
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Penugasan Kurir */}
      {showCourierModal && (
        <CourierAssignModal
          target={{
            id: order.id,
            order_ids: [order.id],
            order_codes: [order.order_code],
            customer_name: order.customer_name
          }}
          onClose={() => setShowCourierModal(false)}
        />
      )}
    </div>
  );
};

export default AdminOrderDetail;
