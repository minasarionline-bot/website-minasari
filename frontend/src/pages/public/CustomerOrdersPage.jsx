import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-toastify';
import { orderAPI } from '../../utils/api';
import { useAuth } from '../../contexts/AuthContext';
import {
  ORDER_STATUS,
  PAYMENT_STATUS,
  DELIVERY_METHOD,
  CUSTOMER_EDITABLE_STATUSES
} from '../../utils/constants';
import { formatCurrency, formatNumber, formatDateTime, getStatusBadgeClass } from '../../utils/formatters';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import {
  ShoppingBag,
  Edit3,
  XCircle,
  Truck,
  CreditCard,
  Clock,
  CheckCircle2,
  AlertTriangle,
  X,
  ClipboardList,
  Lock
} from 'lucide-react';

const CustomerOrdersPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');

  // Edit modal state (hanya estimasi tanggal, metode pengambilan, alamat pengiriman, & catatan)
  const [editingOrder, setEditingOrder] = useState(null);
  const [editNotes, setEditNotes] = useState('');
  const [editDeliveryMethod, setEditDeliveryMethod] = useState('pickup');
  const [editDeliveryAddress, setEditDeliveryAddress] = useState('');
  const [editRequestedDate, setEditRequestedDate] = useState('');

  // Cancel modal state
  const [cancellingOrder, setCancellingOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  const { data: ordersData, isLoading } = useQuery(
    'my-orders',
    () => orderAPI.getMyOrders(),
    { refetchInterval: 15000 }
  );

  const orders = ordersData?.data?.data || [];

  const editMutation = useMutation(
    ({ id, payload }) => orderAPI.updateMyOrder(id, payload),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('my-orders');
        toast.success('Pesanan berhasil diperbarui!');
        setEditingOrder(null);
      },
      onError: (err) => {
        toast.error(err.response?.data?.message || 'Gagal memperbarui pesanan');
      }
    }
  );

  const cancelMutation = useMutation(
    ({ id, reason }) => orderAPI.cancelMyOrder(id, { reason }),
    {
      onSuccess: (res) => {
        queryClient.invalidateQueries('my-orders');
        queryClient.invalidateQueries('products');
        toast.success(res.data?.message || 'Pesanan dibatalkan dan stok dikembalikan');
        setCancellingOrder(null);
        setCancelReason('');
      },
      onError: (err) => {
        toast.error(err.response?.data?.message || 'Gagal membatalkan pesanan');
      }
    }
  );

  const filteredOrders = orders.filter((o) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'active') return CUSTOMER_EDITABLE_STATUSES.includes(o.order_status);
    if (statusFilter === 'shipping') return o.order_status === 'in_delivery';
    if (statusFilter === 'done') return ['completed', 'cancelled', 'rejected'].includes(o.order_status);
    return o.order_status === statusFilter;
  });

  const openEditModal = (order) => {
    setEditingOrder(order);
    setEditNotes(order.notes || '');
    setEditDeliveryMethod(order.delivery_method || 'pickup');
    setEditDeliveryAddress(order.delivery_address || order.customer_address || '');
    setEditRequestedDate(order.requested_date ? String(order.requested_date).slice(0, 10) : '');
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingOrder) return;

    if (editDeliveryMethod === 'delivery' && !editDeliveryAddress.trim()) {
      toast.error('Alamat pengiriman wajib diisi untuk metode pengiriman');
      return;
    }

    editMutation.mutate({
      id: editingOrder.id,
      payload: {
        delivery_method: editDeliveryMethod,
        delivery_address: editDeliveryMethod === 'delivery' ? editDeliveryAddress : null,
        requested_date: editRequestedDate || null,
        notes: editNotes
      }
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/70">
      <Navbar />

      {/* Header */}
      <section className="bg-gradient-to-b from-primary-50/80 via-white to-gray-50 py-10 sm:py-12 border-b border-gray-100">
        <div className="container-custom max-w-5xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-primary-100 text-primary-800 text-xs font-semibold mb-2">
              <ClipboardList className="h-3.5 w-3.5" />
              <span>Akun Pelanggan • {user?.full_name}</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              Riwayat & Kelola Pesanan Saya
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Pantau status pesanan, ubah jadwal/pengambilan/catatan, atau batalkan pesanan sebelum dikirim.
            </p>
          </div>
          <Link to="/pesan" className="btn btn-primary text-sm font-bold self-start sm:self-auto">
            <ShoppingBag className="h-4 w-4" />
            <span>Buat Pesanan Baru</span>
          </Link>
        </div>
      </section>

      <main className="flex-grow py-8 sm:py-10">
        <div className="container-custom max-w-5xl space-y-6">
          {/* Quick Filters */}
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'all', label: `Semua (${orders.length})` },
              { key: 'active', label: `Menunggu / Diproses (${orders.filter(o => CUSTOMER_EDITABLE_STATUSES.includes(o.order_status)).length})` },
              { key: 'shipping', label: `Sedang Dikirim (${orders.filter(o => o.order_status === 'in_delivery').length})` },
              { key: 'done', label: `Selesai / Dibatalkan (${orders.filter(o => ['completed', 'cancelled', 'rejected'].includes(o.order_status)).length})` }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                  statusFilter === tab.key
                    ? 'bg-primary-600 text-white border-primary-600 shadow-sm'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Orders List */}
          {isLoading ? (
            <div className="flex justify-center py-16">
              <div className="spinner w-10 h-10"></div>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="card p-12 text-center bg-white border border-gray-100 space-y-4">
              <ShoppingBag className="h-14 w-14 text-gray-300 mx-auto" />
              <div>
                <h3 className="text-lg font-bold text-gray-800">Belum Ada Pesanan</h3>
                <p className="text-sm text-gray-500 mt-1">
                  Anda belum memiliki riwayat pesanan pada kategori ini.
                </p>
              </div>
              <Link to="/pesan" className="btn btn-primary text-sm inline-flex">
                Pesan Bibit Lele Sekarang
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredOrders.map((order) => {
                const isEditable = CUSTOMER_EDITABLE_STATUSES.includes(order.order_status);
                const statusInfo = ORDER_STATUS[order.order_status] || { label: order.order_status, icon: '•' };
                const paymentInfo = PAYMENT_STATUS[order.payment_status] || { label: order.payment_status };
                const isWaitingPayment = ['WAITING_PAYMENT', 'unpaid', 'REJECTED', 'rejected'].includes(order.payment_status)
                  && !['cancelled', 'rejected'].includes(order.order_status);

                return (
                  <div
                    key={order.id}
                    className="card p-5 sm:p-6 bg-white border border-gray-200/80 shadow-sm space-y-4"
                  >
                    {/* Top Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-extrabold text-base sm:text-lg text-primary-700">
                            {order.order_code}
                          </span>
                          <span className={`badge ${getStatusBadgeClass(order.order_status, 'order')} text-xs`}>
                            {statusInfo.icon} {statusInfo.label}
                          </span>
                          <span className={`badge ${getStatusBadgeClass(order.payment_status, 'payment')} text-xs`}>
                            {paymentInfo.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Dipesan pada: {formatDateTime(order.created_at)} •{' '}
                          <strong>{DELIVERY_METHOD[order.delivery_method] || order.delivery_method}</strong>
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-xs text-gray-400">Total Tagihan ({formatNumber(order.total_quantity)} ekor)</p>
                        <p className="text-xl font-extrabold text-gray-900">
                          {formatCurrency(order.final_amount || order.total_price)}
                        </p>
                      </div>
                    </div>

                    {/* Queue / Courier / Cancel banners */}
                    {order.order_status === 'waiting_delivery' && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
                        <Clock className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                        <span>
                          <strong>Menunggu Antrean Pengiriman:</strong> Kedua kurir toko saat ini sedang mengirim pesanan lain. Pesanan Anda akan segera dijadwalkan begitu salah satu kurir tersedia.
                        </span>
                      </div>
                    )}

                    {order.order_status === 'in_delivery' && (
                      <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs flex items-start gap-2">
                        <Truck className="h-4 w-4 text-sky-600 flex-shrink-0 mt-0.5" />
                        <span>
                          <strong>Sedang Dikirim</strong> oleh{' '}
                          <strong>{order.courier_name || 'Kurir Toko'}</strong>. Pesanan dalam perjalanan ke lokasi Anda.
                        </span>
                      </div>
                    )}

                    {order.order_status === 'cancelled' && (
                      <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-700 text-xs">
                        <strong>Dibatalkan:</strong> {order.cancel_reason || 'Pesanan dibatalkan'}. Stok bibit telah dikembalikan ke katalog.
                      </div>
                    )}

                    {/* Items Breakdown */}
                    <div className="bg-gray-50/70 rounded-xl p-3.5 space-y-2">
                      {(order.items || []).map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs sm:text-sm">
                          <div>
                            <span className="font-semibold text-gray-900">{item.product_name}</span>
                            <span className="text-gray-500 ml-2">
                              ({formatNumber(item.quantity)} ekor × {formatCurrency(item.price_per_unit)})
                            </span>
                          </div>
                          <span className="font-bold text-gray-800">{formatCurrency(item.subtotal)}</span>
                        </div>
                      ))}
                      {order.notes && (
                        <p className="text-xs text-gray-600 pt-2 border-t border-gray-200/60">
                          <strong>Catatan:</strong> {order.notes}
                        </p>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <div className="text-xs text-gray-500 flex items-center gap-1.5">
                        {isEditable ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Masih dapat diubah atau dibatalkan sebelum dikirim.</span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5 text-gray-400" />
                            <span>
                              Pesanan berstatus <strong>{statusInfo.label}</strong> tidak dapat diubah atau dibatalkan.
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isWaitingPayment && (
                          <Link
                            to={`/pembayaran/${order.order_code}`}
                            className="btn btn-primary text-xs py-2 px-3.5 font-bold"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            <span>Bayar / Upload Bukti</span>
                          </Link>
                        )}

                        <Link
                          to="/cek-pesanan"
                          state={{ orderCode: order.order_code }}
                          className="btn btn-secondary text-xs py-2 px-3"
                        >
                          Detail & Lacak
                        </Link>

                        {isEditable && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(order)}
                              className="btn bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs py-2 px-3 font-semibold"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit Pesanan</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setCancellingOrder(order);
                                setCancelReason('');
                              }}
                              className="btn bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs py-2 px-3 font-semibold"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Batalkan Pesanan</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* MODAL EDIT PESANAN (Read-only Bibit, Edit Tanggal, Metode Pengambilan & Catatan) */}
      {editingOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
              <div>
                <h2 className="text-lg font-extrabold text-gray-900">
                  Edit Pesanan {editingOrder.order_code}
                </h2>
                <p className="text-xs text-gray-500">
                  Ubah metode pengambilan, estimasi tanggal, atau catatan tambahan
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-5">
              {/* Rincian Bibit (Read-Only) */}
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-gray-600">
                    Rincian Bibit Dipesan
                  </span>
                  <span className="text-[11px] text-gray-500 flex items-center gap-1">
                    <Lock className="h-3 w-3" /> Tidak dapat diubah
                  </span>
                </div>
                <div className="divide-y divide-gray-200/70">
                  {(editingOrder.items || []).map((item, idx) => (
                    <div key={idx} className="py-1.5 flex items-center justify-between text-xs sm:text-sm">
                      <span className="font-medium text-gray-900">
                        {item.product_name} ({formatNumber(item.quantity)} ekor)
                      </span>
                      <span className="font-bold text-gray-800">{formatCurrency(item.subtotal)}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-gray-200 flex items-center justify-between text-sm font-bold text-primary-700">
                  <span>Total ({formatNumber(editingOrder.total_quantity)} ekor)</span>
                  <span>{formatCurrency(editingOrder.final_amount || editingOrder.total_price)}</span>
                </div>
              </div>

              {/* Delivery Method & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Metode Pengambilan *</label>
                  <select
                    value={editDeliveryMethod}
                    onChange={(e) => setEditDeliveryMethod(e.target.value)}
                    className="input"
                  >
                    <option value="pickup">Ambil Langsung (Pickup)</option>
                    <option value="delivery">Dikirim ke Kolam (Delivery)</option>
                  </select>
                </div>

                <div>
                  <label className="label">Estimasi Tanggal</label>
                  <input
                    type="date"
                    value={editRequestedDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setEditRequestedDate(e.target.value)}
                    className="input"
                  />
                </div>
              </div>

              {editDeliveryMethod === 'delivery' && (
                <div>
                  <label className="label">Alamat Pengiriman *</label>
                  <textarea
                    rows="2"
                    value={editDeliveryAddress}
                    onChange={(e) => setEditDeliveryAddress(e.target.value)}
                    className="input"
                    required
                  />
                </div>
              )}

              <div>
                <label className="label">Catatan Tambahan</label>
                <textarea
                  rows="2.5"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="input"
                  placeholder="Contoh: Kirim pagi hari sebelum jam 9..."
                />
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="btn btn-secondary flex-1"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editMutation.isLoading}
                  className="btn btn-primary flex-1 font-bold"
                >
                  {editMutation.isLoading ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI BATALKAN PESANAN */}
      {cancellingOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-gray-900">
                  Batalkan Pesanan {cancellingOrder.order_code}?
                </h3>
                <p className="text-xs text-gray-600 mt-1">
                  Pesanan yang dibatalkan akan otomatis mengembalikan <strong>{formatNumber(cancellingOrder.total_quantity)} ekor</strong> stok bibit lele ke katalog.
                </p>
              </div>
            </div>

            <div>
              <label className="label">Alasan Pembatalan (Opsional)</label>
              <textarea
                rows="2"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="input text-sm"
                placeholder="Contoh: Kolam belum siap, ingin ganti jadwal..."
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancellingOrder(null)}
                className="btn btn-secondary flex-1"
              >
                Kembali
              </button>
              <button
                type="button"
                disabled={cancelMutation.isLoading}
                onClick={() => cancelMutation.mutate({ id: cancellingOrder.id, reason: cancelReason })}
                className="btn btn-danger flex-1 font-bold"
              >
                {cancelMutation.isLoading ? 'Membatalkan...' : 'Ya, Batalkan Pesanan'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default CustomerOrdersPage;
