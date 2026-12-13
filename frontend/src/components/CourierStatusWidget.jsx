import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-toastify';
import { courierAPI } from '../utils/api';
import { formatNumber } from '../utils/formatters';
import { Truck, CheckCircle2, Clock, AlertTriangle, PackageCheck } from 'lucide-react';

const CourierStatusWidget = ({ compact = false }) => {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery(
    'admin-couriers',
    () => courierAPI.getAll(),
    { refetchInterval: 10000 }
  );

  const couriers = data?.data?.data || [];
  const summary = data?.data?.summary || {
    total: 2,
    available_count: 0,
    busy_count: 0,
    all_busy: false,
    waiting_queue_count: 0
  };

  const completeMutation = useMutation(
    (courierId) => courierAPI.completeDelivery(courierId, {}),
    {
      onSuccess: (res) => {
        queryClient.invalidateQueries('admin-couriers');
        queryClient.invalidateQueries('admin-orders');
        queryClient.invalidateQueries('dashboard-stats');
        toast.success(res.data?.message || 'Pengiriman selesai. Kurir kini Tersedia.');
      },
      onError: (err) => {
        toast.error(err.response?.data?.message || 'Gagal menyelesaikan pengiriman');
      }
    }
  );

  const handleComplete = (courier) => {
    if (window.confirm(`Tandai pengiriman oleh ${courier.name} sudah selesai dan kembalikan status ke Tersedia?`)) {
      completeMutation.mutate(courier.id);
    }
  };

  return (
    <div className={`card border border-gray-200 bg-white ${compact ? 'p-4' : 'p-6'} space-y-4`}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary-50 text-primary-700 flex items-center justify-center">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-base">
              Status Ketersediaan Kurir (Maks. 2 Pengirim)
            </h3>
            <p className="text-xs text-gray-500">
              {summary.available_count} Tersedia • {summary.busy_count} Sedang Mengirim
              {summary.waiting_queue_count > 0 && ` • ${summary.waiting_queue_count} Pesanan Menunggu Antrean`}
            </p>
          </div>
        </div>

        {summary.all_busy && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span>Semua Kurir Sedang Mengirim (Antrean Aktif)</span>
          </span>
        )}
      </div>

      {summary.all_busy && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
          <Clock className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <span>
            Kedua pengirim sedang bertugas. Pesanan pengiriman baru otomatis berstatus{' '}
            <strong>Menunggu Antrean Pengiriman</strong> hingga salah satu kurir selesai mengirim.
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="py-4 flex justify-center">
          <div className="spinner w-6 h-6"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {couriers.map((courier) => {
            const isAvailable = courier.status === 'Tersedia';
            const activeOrders = courier.active_orders || [];

            return (
              <div
                key={courier.id}
                className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                  isAvailable
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-orange-50/60 border-orange-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-gray-900 text-sm sm:text-base">
                        {courier.name}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          isAvailable
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-orange-100 text-orange-800 border-orange-300 animate-pulse'
                        }`}
                      >
                        {isAvailable ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Tersedia</span>
                          </>
                        ) : (
                          <>
                            <Truck className="h-3 w-3" />
                            <span>Sedang Mengirim</span>
                          </>
                        )}
                      </span>
                    </div>
                    {courier.phone && (
                      <p className="text-xs text-gray-500 mt-0.5">{courier.phone}</p>
                    )}
                  </div>

                  {!isAvailable && (
                    <button
                      type="button"
                      onClick={() => handleComplete(courier)}
                      disabled={completeMutation.isLoading}
                      className="btn btn-success text-xs py-1.5 px-3 font-bold whitespace-nowrap"
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      <span>Selesaikan Pengiriman</span>
                    </button>
                  )}
                </div>

                {!isAvailable && activeOrders.length > 0 ? (
                  <div className="bg-white/90 rounded-lg p-2.5 border border-orange-200/70 text-xs space-y-1">
                    {activeOrders.map((ord) => (
                      <div key={ord.id} className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-primary-700">{ord.order_code}</span>
                        <span className="text-gray-700 truncate">{ord.customer_name}</span>
                        <span className="text-gray-500 whitespace-nowrap">
                          {formatNumber(ord.total_quantity)} ekor
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-emerald-700 font-medium">
                    Siap menerima penugasan pengiriman baru.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CourierStatusWidget;
