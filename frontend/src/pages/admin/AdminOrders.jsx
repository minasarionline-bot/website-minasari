import { useState, Fragment } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { orderAPI } from '../../utils/api';
import { formatCurrency, formatNumber, formatDateTime } from '../../utils/formatters';
import { ORDER_STATUS, PAYMENT_STATUS } from '../../utils/constants';
import { exportOrdersReportCSV } from '../../utils/csvExporter';
import CourierStatusWidget from '../../components/CourierStatusWidget';
import CourierAssignModal from '../../components/CourierAssignModal';
import {
  Search,
  Filter,
  Eye,
  ChevronRight,
  ChevronDown,
  Download,
  CheckCircle2,
  Package,
  Truck,
  Star,
  Clock,
  XCircle,
  Layers
} from 'lucide-react';

const ORDER_BADGE = {
  pending:          'bg-yellow-50 text-yellow-800 border-yellow-200',
  waiting_delivery: 'bg-amber-50 text-amber-800 border-amber-300',
  confirmed:        'bg-blue-50 text-blue-800 border-blue-200',
  processing:       'bg-orange-50 text-orange-800 border-orange-200',
  ready:            'bg-teal-50 text-teal-800 border-teal-200',
  in_delivery:      'bg-indigo-50 text-indigo-800 border-indigo-200',
  completed:        'bg-green-50 text-green-800 border-green-200',
  rejected:         'bg-red-50 text-red-700 border-red-200',
  cancelled:        'bg-gray-50 text-gray-600 border-gray-200',
};

const PAYMENT_BADGE = {
  WAITING_PAYMENT:      'bg-gray-50 text-gray-600 border-gray-200',
  WAITING_VERIFICATION: 'bg-blue-50 text-blue-700 border-blue-200',
  PAID:                 'bg-green-50 text-green-700 border-green-200',
  REJECTED:             'bg-red-50 text-red-700 border-red-200',
  paid:                 'bg-green-50 text-green-700 border-green-200',
};

const FULFILLMENT_STEPS = [
  { key: 'confirmed',   label: 'Pesanan Diterima',  icon: CheckCircle2 },
  { key: 'processing',  label: 'Diproses',          icon: Package },
  { key: 'ready',       label: 'Siap Kirim / Ambil', icon: Package },
  { key: 'in_delivery', label: 'Sedang Dikirim',    icon: Truck },
  { key: 'completed',   label: 'Selesai',           icon: Star },
];

const AdminOrders = () => {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({ status: '', payment_status: '', search: '' });
  const [groupedMode, setGroupedMode] = useState(true);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [page, setPage] = useState(0);
  const [quickStatusOrder, setQuickStatusOrder] = useState(null);
  const [courierTarget, setCourierTarget] = useState(null);
  const limit = 20;

  const { data, isLoading } = useQuery(
    ['admin-orders', filters, page, groupedMode],
    () => orderAPI.getAll({
      ...filters,
      grouped: groupedMode ? 'true' : 'false',
      limit,
      offset: page * limit
    })
  );
  const orders = data?.data?.data || [];
  const pagination = data?.data?.pagination || { total: 0, raw_total: 0 };

  const updateStatusMutation = useMutation(
    ({ id, status, order_ids }) => orderAPI.updateStatus(id, { order_status: status, order_ids }),
    {
      onSuccess: (_, vars) => {
        queryClient.invalidateQueries('admin-orders');
        queryClient.invalidateQueries('admin-couriers');
        queryClient.invalidateQueries('dashboard-stats');
        queryClient.invalidateQueries('admin-products');
        toast.success(`Status diubah: ${ORDER_STATUS[vars.status]?.label}`);
        setQuickStatusOrder(null);
      },
      onError: err => toast.error(err.response?.data?.message || 'Gagal mengubah status')
    }
  );

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
    setPage(0);
  };

  const clearFilters = () => {
    setFilters({ status: '', payment_status: '', search: '' });
    setPage(0);
  };

  const toggleGroupExpand = (groupKey) => {
    setExpandedGroups(prev => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };

  const handleQuickStepClick = (orderRow, stepKey) => {
    const childIds = (orderRow.child_orders || [orderRow]).map(o => o.id);
    if (stepKey === 'in_delivery') {
      setQuickStatusOrder(null);
      setCourierTarget({
        id: orderRow.id,
        order_ids: childIds,
        order_codes: orderRow.order_codes || [orderRow.order_code],
        customer_name: orderRow.customer_name
      });
      return;
    }
    updateStatusMutation.mutate({
      id: orderRow.id,
      status: stepKey,
      order_ids: childIds
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Kelola Pesanan</h1>
          <p className="text-gray-600 mt-1">
            Manajemen pesanan terkonsolidasi per pelanggan/hari, antrean kurir & status pemenuhan
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setGroupedMode(g => !g);
              setPage(0);
            }}
            className={`btn text-xs sm:text-sm inline-flex items-center gap-1.5 border ${
              groupedMode
                ? 'bg-primary-50 text-primary-800 border-primary-300 font-bold'
                : 'btn-secondary'
            }`}
            title="Gabungkan pesanan aktif pelanggan yang sama pada hari yang sama"
          >
            <Layers className="h-4 w-4" />
            <span>{groupedMode ? 'Gabung Harian: Aktif' : 'Tampilan Baris Terpisah'}</span>
          </button>
          <button
            onClick={() => exportOrdersReportCSV({ orders, dateFilter: filters })}
            disabled={orders.length === 0}
            className="btn btn-outline inline-flex items-center gap-2 text-sm shadow-sm"
            title="Download CSV Pesanan"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV ({orders.length})</span>
          </button>
        </div>
      </div>

      {/* Status Ketersediaan 2 Kurir */}
      <CourierStatusWidget compact />

      {/* Status Quick Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => { setFilters(f => ({ ...f, status: '' })); setPage(0); }}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
            filters.status === '' ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
          }`}
        >
          Semua
        </button>
        <button
          onClick={() => { setFilters(f => ({ ...f, status: 'pending' })); setPage(0); }}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 ${
            filters.status === 'pending' ? ORDER_BADGE.pending : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          Menunggu
        </button>
        <button
          onClick={() => { setFilters(f => ({ ...f, status: 'waiting_delivery' })); setPage(0); }}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 ${
            filters.status === 'waiting_delivery' ? ORDER_BADGE.waiting_delivery : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
          }`}
        >
          🚦 Antrean Pengiriman
        </button>
        {FULFILLMENT_STEPS.map(s => (
          <button
            key={s.key}
            onClick={() => { setFilters(f => ({ ...f, status: s.key })); setPage(0); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 ${
              filters.status === s.key
                ? `${ORDER_BADGE[s.key]} border-current`
                : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
            }`}
          >
            <s.icon className="h-3.5 w-3.5" />
            {s.label}
          </button>
        ))}
        <button
          onClick={() => { setFilters(f => ({ ...f, payment_status: f.payment_status === 'WAITING_VERIFICATION' ? '' : 'WAITING_VERIFICATION' })); setPage(0); }}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
            filters.payment_status === 'WAITING_VERIFICATION'
              ? 'bg-blue-50 text-blue-800 border-blue-200'
              : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
          }`}
        >
          💳 Perlu Verifikasi
        </button>
      </div>

      {/* Filters */}
      <div className="card card-body">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="label">Cari Pesanan</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                name="search"
                value={filters.search}
                onChange={handleFilterChange}
                placeholder="Kode / Nama / No. HP..."
                className="input pl-10"
              />
            </div>
          </div>
          <div>
            <label className="label">Status Pesanan</label>
            <select name="status" value={filters.status} onChange={handleFilterChange} className="input">
              <option value="">Semua Status</option>
              <option value="pending">⏳ Menunggu Konfirmasi</option>
              <option value="waiting_delivery">🚦 Menunggu Antrean Pengiriman</option>
              <option value="confirmed">✓ Pesanan Diterima</option>
              <option value="processing">🐟 Diproses</option>
              <option value="ready">📦 Siap Kirim / Ambil</option>
              <option value="in_delivery">🚚 Sedang Dikirim</option>
              <option value="completed">🎉 Selesai</option>
              <option value="cancelled">✗ Dibatalkan</option>
              <option value="rejected">✗ Ditolak</option>
            </select>
          </div>
          <div>
            <label className="label">Status Pembayaran</label>
            <select name="payment_status" value={filters.payment_status} onChange={handleFilterChange} className="input">
              <option value="">Semua Pembayaran</option>
              <option value="WAITING_PAYMENT">Menunggu Pembayaran</option>
              <option value="WAITING_VERIFICATION">Menunggu Verifikasi</option>
              <option value="PAID">Pembayaran Diterima</option>
              <option value="REJECTED">Pembayaran Ditolak</option>
            </select>
          </div>
          <div className="flex items-end">
            <button onClick={clearFilters} className="btn btn-secondary w-full flex items-center justify-center gap-2">
              <Filter className="h-4 w-4" />
              Reset Filter
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex justify-center py-16"><div className="spinner w-12 h-12" /></div>
      ) : orders.length === 0 ? (
        <div className="card card-body text-center py-16">
          <Package className="h-12 w-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">Tidak ada pesanan ditemukan</p>
          <p className="text-gray-400 text-sm mt-1">Coba ubah filter atau cari dengan kata kunci lain</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500 font-medium">
            Menampilkan <span className="text-gray-900 font-bold">{pagination.total}</span> baris
            {groupedMode && pagination.raw_total > pagination.total && (
              <span className="text-primary-700 ml-1">
                (terkonsolidasi dari {pagination.raw_total} transaksi)
              </span>
            )}
          </p>

          <div className="card overflow-visible">
            <div className="overflow-x-auto">
              <table className="table w-full">
                <thead>
                  <tr>
                    <th>Kode Pesanan</th>
                    <th>Pelanggan</th>
                    <th>Rincian Bibit</th>
                    <th>Total</th>
                    <th>Status & Kurir</th>
                    <th>Pembayaran</th>
                    <th>Tanggal</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(order => {
                    const rowKey = order.group_key || order.id;
                    const isExpanded = !!expandedGroups[rowKey];
                    const canAssignCourier =
                      order.delivery_method === 'delivery' &&
                      ['confirmed', 'processing', 'ready', 'waiting_delivery'].includes(order.order_status);

                    return (
                      <Fragment key={rowKey}>
                        <tr className="hover:bg-gray-50/70 transition-colors">
                          <td>
                            <div className="space-y-1">
                              <span className="font-bold text-primary-600 text-sm block">
                                {order.order_code}
                              </span>
                              {order.is_consolidated && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary-100 text-primary-800 border border-primary-200">
                                  <Layers className="h-3 w-3" />
                                  Gabungan {order.consolidated_count} Pesanan Hari Ini
                                </span>
                              )}
                            </div>
                          </td>
                          <td>
                            <p className="font-medium text-gray-900 text-sm">{order.customer_name}</p>
                            <p className="text-xs text-gray-400">{order.customer_phone}</p>
                            <span className="text-[11px] text-gray-500">
                              {order.delivery_method === 'delivery' ? '🚚 Antar Kolam' : '🏪 Ambil Sendiri'}
                            </span>
                          </td>
                          <td className="text-xs text-gray-700 max-w-xs">
                            <p className="font-bold text-sm text-gray-900">
                              {formatNumber(order.total_quantity)} ekor
                            </p>
                            {order.items_detail && (
                              <p className="text-gray-500 whitespace-normal line-clamp-2 mt-0.5">
                                {order.items_detail}
                              </p>
                            )}
                          </td>
                          <td className="font-semibold text-sm text-gray-900">
                            {formatCurrency(order.final_amount || order.total_price)}
                          </td>
                          <td>
                            <div className="space-y-1.5">
                              <div className="relative">
                                <button
                                  onClick={() => setQuickStatusOrder(quickStatusOrder === rowKey ? null : rowKey)}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all hover:shadow-sm cursor-pointer ${ORDER_BADGE[order.order_status] || 'bg-gray-50 text-gray-600 border-gray-200'}`}
                                >
                                  <span>{ORDER_STATUS[order.order_status]?.icon || '•'}</span>
                                  {ORDER_STATUS[order.order_status]?.label || order.order_status}
                                  <ChevronRight className="h-3 w-3 opacity-60" />
                                </button>

                                {quickStatusOrder === rowKey && (
                                  <div className="absolute top-full left-0 mt-1 z-30 bg-white border border-gray-200 rounded-xl shadow-xl p-1 min-w-[210px]">
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wide px-2 py-1">Ubah Status ke:</p>
                                    {FULFILLMENT_STEPS.filter(s => s.key !== 'in_delivery' || order.delivery_method === 'delivery').map(s => (
                                      <button
                                        key={s.key}
                                        disabled={order.order_status === s.key || updateStatusMutation.isLoading}
                                        onClick={() => handleQuickStepClick(order, s.key)}
                                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-left transition-colors ${
                                          order.order_status === s.key
                                            ? 'bg-primary-50 text-primary-700 cursor-default'
                                            : 'text-gray-700 hover:bg-gray-100'
                                        }`}
                                      >
                                        <s.icon className="h-3.5 w-3.5" />
                                        {s.label}
                                        {order.order_status === s.key && <span className="ml-auto text-primary-600">✓</span>}
                                      </button>
                                    ))}
                                    <div className="border-t mt-1 pt-1">
                                      <button
                                        onClick={() => setQuickStatusOrder(null)}
                                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-100"
                                      >
                                        <XCircle className="h-3.5 w-3.5" />
                                        Tutup
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>

                              {order.courier_name && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700">
                                  <Truck className="h-3 w-3" />
                                  {order.courier_name}
                                </span>
                              )}

                              {canAssignCourier && (
                                <button
                                  type="button"
                                  onClick={() => setCourierTarget({
                                    id: order.id,
                                    order_ids: (order.child_orders || [order]).map(c => c.id),
                                    order_codes: order.order_codes || [order.order_code],
                                    customer_name: order.customer_name
                                  })}
                                  className="block text-[11px] font-bold text-primary-700 hover:text-primary-900 underline"
                                >
                                  + Tugaskan Kurir & Kirim
                                </button>
                              )}
                            </div>
                          </td>
                          <td>
                            <span className={`inline-flex items-center px-2 py-1 rounded-lg text-xs font-semibold border ${PAYMENT_BADGE[order.payment_status] || 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                              {PAYMENT_STATUS[order.payment_status]?.label || order.payment_status}
                            </span>
                          </td>
                          <td className="text-xs text-gray-500 whitespace-nowrap">
                            {formatDateTime(order.created_at)}
                          </td>
                          <td>
                            <div className="flex items-center gap-1.5">
                              {order.is_consolidated ? (
                                <button
                                  type="button"
                                  onClick={() => toggleGroupExpand(rowKey)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors"
                                >
                                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                  <span>{order.consolidated_count} Transaksi</span>
                                </button>
                              ) : (
                                <Link
                                  to={`/admin/pesanan/${order.id}`}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary-50 text-primary-700 border border-primary-200 hover:bg-primary-100 transition-colors"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Detail
                                </Link>
                              )}
                            </div>
                          </td>
                        </tr>

                        {/* Sub-rows untuk pesanan terkonsolidasi */}
                        {order.is_consolidated && isExpanded && (
                          <tr key={`${rowKey}_sub`} className="bg-primary-50/30">
                            <td colSpan={8} className="px-6 py-4">
                              <div className="space-y-2">
                                <p className="text-xs font-bold text-primary-900">
                                  Rincian {order.consolidated_count} Pesanan Tergabung ({order.customer_name}):
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                  {order.child_orders.map((child) => (
                                    <div
                                      key={child.id}
                                      className="p-3 rounded-xl bg-white border border-primary-200/70 flex items-center justify-between gap-3 text-xs"
                                    >
                                      <div className="space-y-0.5">
                                        <div className="flex items-center gap-2">
                                          <span className="font-mono font-bold text-primary-700">{child.order_code}</span>
                                          <span className={`badge text-[10px] py-0.5 px-2 ${ORDER_BADGE[child.order_status] || 'badge-gray'}`}>
                                            {ORDER_STATUS[child.order_status]?.label || child.order_status}
                                          </span>
                                        </div>
                                        <p className="text-gray-600">{child.items_detail}</p>
                                        <p className="text-gray-400">
                                          {formatNumber(child.total_quantity)} ekor • {formatCurrency(child.final_amount || child.total_price)} •{' '}
                                          {PAYMENT_STATUS[child.payment_status]?.label || child.payment_status}
                                        </p>
                                      </div>
                                      <Link
                                        to={`/admin/pesanan/${child.id}`}
                                        className="btn btn-secondary text-xs py-1.5 px-2.5 whitespace-nowrap"
                                      >
                                        <Eye className="h-3.5 w-3.5" />
                                        Detail
                                      </Link>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {pagination.total > limit && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {page * limit + 1}–{Math.min((page + 1) * limit, pagination.total)} dari {pagination.total} baris
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="btn btn-secondary btn-sm"
                >
                  ← Sebelumnya
                </button>
                <span className="text-sm text-gray-600 font-medium">
                  {page + 1} / {Math.ceil(pagination.total / limit)}
                </span>
                <button
                  onClick={() => setPage(p => p + 1)}
                  disabled={(page + 1) * limit >= pagination.total}
                  className="btn btn-secondary btn-sm"
                >
                  Selanjutnya →
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Overlay to close quick-status dropdown */}
      {quickStatusOrder && (
        <div className="fixed inset-0 z-20" onClick={() => setQuickStatusOrder(null)} />
      )}

      {/* Modal Penugasan Kurir */}
      {courierTarget && (
        <CourierAssignModal
          target={courierTarget}
          onClose={() => setCourierTarget(null)}
        />
      )}
    </div>
  );
};

export default AdminOrders;
