import { useQuery } from 'react-query';
import { Link } from 'react-router-dom';
import { orderAPI } from '../../utils/api';
import { formatCurrency, formatNumber, formatDateTime } from '../../utils/formatters';
import { ORDER_STATUS } from '../../utils/constants';
import CourierStatusWidget from '../../components/CourierStatusWidget';
import { ShoppingCart, DollarSign, Package, CheckCircle, Clock, Truck, AlertTriangle } from 'lucide-react';

const AdminDashboard = () => {
  const { data, isLoading } = useQuery('dashboard-stats', orderAPI.getDashboardStats, {
    refetchInterval: 15000
  });

  const stats = data?.data?.data;

  const statCards = [
    {
      title: 'Total Pesanan',
      value: stats?.total_orders || 0,
      icon: ShoppingCart,
      color: 'bg-blue-500'
    },
    {
      title: 'Menunggu Konfirmasi',
      value: stats?.pending_orders || 0,
      icon: Clock,
      color: 'bg-yellow-500'
    },
    {
      title: 'Sedang Diproses / Dikirim',
      value: stats?.processing_orders || 0,
      icon: Truck,
      color: 'bg-purple-500'
    },
    {
      title: 'Selesai',
      value: stats?.completed_orders || 0,
      icon: CheckCircle,
      color: 'bg-green-500'
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">Ringkasan data, ketersediaan kurir & stok bibit</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="spinner w-12 h-12"></div>
        </div>
      ) : (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {statCards.map((stat, index) => (
              <div key={index} className="card card-body">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">{stat.title}</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">
                      {stat.value}
                    </p>
                  </div>
                  <div className={`${stat.color} p-3 rounded-lg`}>
                    <stat.icon className="h-6 w-6 text-white" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Courier Availability Indicator (Max 2 Couriers) */}
          <CourierStatusWidget />

          {/* Low / Empty Stock Alert */}
          {stats?.low_stock_products && stats.low_stock_products.length > 0 && (
            <div className="card p-5 bg-rose-50/70 border border-rose-200 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-rose-900 font-bold">
                  <AlertTriangle className="h-5 w-5 text-rose-600" />
                  <span>Peringatan Ketersediaan Stok Bibit (Pemasok)</span>
                </div>
                <Link to="/admin/produk" className="btn btn-secondary text-xs py-1.5 px-3 font-semibold">
                  Kelola Stok Produk →
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {stats.low_stock_products.map((prod) => (
                  <div key={prod.id} className="p-3 rounded-xl bg-white border border-rose-200/80 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-gray-900">{prod.name}</p>
                      <p className="text-gray-500">Ukuran {prod.size}</p>
                    </div>
                    <span className={`badge ${prod.stok <= 0 || prod.status_ketersediaan === 'Kosong' ? 'badge-danger' : 'badge-pending'}`}>
                      {prod.stok <= 0 || prod.status_ketersediaan === 'Kosong'
                        ? 'Kosong'
                        : `${formatNumber(prod.stok)} ekor`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Revenue Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card card-body">
              <div className="flex items-center space-x-2 mb-4">
                <DollarSign className="h-5 w-5 text-primary-600" />
                <h3 className="text-lg font-semibold">Pendapatan Hari Ini</h3>
              </div>
              <p className="text-3xl font-bold text-primary-600">
                {formatCurrency(stats?.revenue_today || 0)}
              </p>
            </div>

            <div className="card card-body">
              <div className="flex items-center space-x-2 mb-4">
                <DollarSign className="h-5 w-5 text-primary-600" />
                <h3 className="text-lg font-semibold">Pendapatan Bulan Ini</h3>
              </div>
              <p className="text-3xl font-bold text-primary-600">
                {formatCurrency(stats?.revenue_month || 0)}
              </p>
            </div>
          </div>

          {/* Recent Orders */}
          <div className="card">
            <div className="card-body">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Pesanan Terbaru</h3>
                <Link to="/admin/pesanan" className="text-sm font-semibold text-primary-600 hover:underline">
                  Lihat Semua Pesanan →
                </Link>
              </div>

              {stats?.recent_orders && stats.recent_orders.length > 0 ? (
                <div className="table-responsive">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Kode Pesanan</th>
                        <th>Pelanggan</th>
                        <th>Jumlah</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Kurir</th>
                        <th>Tanggal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recent_orders.map((order) => (
                        <tr key={order.id}>
                          <td className="font-medium">
                            <Link to={`/admin/pesanan/${order.id}`} className="text-primary-700 hover:underline">
                              {order.order_code}
                            </Link>
                          </td>
                          <td>{order.customer_name}</td>
                          <td>{formatNumber(order.total_quantity)} ekor</td>
                          <td>{formatCurrency(order.total_price)}</td>
                          <td>
                            <span className={`badge ${ORDER_STATUS[order.order_status]?.badge || 'badge-gray'}`}>
                              {ORDER_STATUS[order.order_status]?.icon} {ORDER_STATUS[order.order_status]?.label || order.order_status}
                            </span>
                          </td>
                          <td className="text-xs text-gray-600">
                            {order.courier_name || '-'}
                          </td>
                          <td className="text-sm text-gray-600">
                            {formatDateTime(order.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">Belum ada pesanan</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
