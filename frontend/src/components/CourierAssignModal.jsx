import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-toastify';
import { courierAPI, orderAPI } from '../utils/api';
import { Truck, CheckCircle2, AlertTriangle, X } from 'lucide-react';

const CourierAssignModal = ({ target, onClose, onSuccess }) => {
  const queryClient = useQueryClient();
  const [selectedCourierId, setSelectedCourierId] = useState(null);
  const [notes, setNotes] = useState('');

  const { data, isLoading } = useQuery('admin-couriers', () => courierAPI.getAll());
  const couriers = data?.data?.data || [];
  const summary = data?.data?.summary || { all_busy: false, available_count: 0 };

  const assignMutation = useMutation(
    ({ primaryId, orderIds, courierId, noteText }) =>
      orderAPI.assignCourier(primaryId, {
        courier_id: courierId,
        order_ids: orderIds,
        notes: noteText
      }),
    {
      onSuccess: (res) => {
        queryClient.invalidateQueries('admin-couriers');
        queryClient.invalidateQueries('admin-orders');
        queryClient.invalidateQueries('dashboard-stats');
        queryClient.invalidateQueries(['order-detail']);
        toast.success(res.data?.message || 'Kurir berhasil ditugaskan!');
        if (onSuccess) onSuccess();
        onClose();
      },
      onError: (err) => {
        toast.error(err.response?.data?.message || 'Gagal menugaskan kurir');
      }
    }
  );

  if (!target) return null;

  const orderIds = target.order_ids || [target.id];
  const orderCodesLabel = target.order_codes?.join(', ') || target.order_code;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedCourierId) {
      toast.error('Silakan pilih kurir yang berstatus Tersedia');
      return;
    }
    assignMutation.mutate({
      primaryId: orderIds[0],
      orderIds,
      courierId: selectedCourierId,
      noteText: notes
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between pb-3 border-b border-gray-100">
          <div>
            <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
              <Truck className="h-5 w-5 text-primary-600" />
              <span>Pilih Kurir Pengiriman</span>
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Pesanan: <strong className="text-primary-700">{orderCodesLabel}</strong> ({target.customer_name})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isLoading ? (
          <div className="py-8 flex justify-center">
            <div className="spinner w-8 h-8"></div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {summary.all_busy && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <span>Semua Kurir Sedang Mengirim</span>
                </p>
                <p>
                  Kurir 1 dan Kurir 2 saat ini sedang bertugas. Pesanan tidak dapat ditugaskan ke kurir dan harus menunggu antrean pengiriman sampai salah satu kurir menyelesaikan pengiriman.
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              <label className="label">Daftar Kurir Toko (Maks. 2 Pengirim)</label>
              {couriers.map((courier) => {
                const isAvailable = courier.status === 'Tersedia';
                const isSelected = selectedCourierId === courier.id;

                return (
                  <label
                    key={courier.id}
                    className={`block p-4 rounded-xl border-2 transition-all ${
                      !isAvailable
                        ? 'bg-gray-50 border-gray-200 opacity-60 cursor-not-allowed'
                        : isSelected
                        ? 'bg-primary-50/70 border-primary-600 cursor-pointer'
                        : 'bg-white border-gray-200 hover:border-primary-300 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="courier_choice"
                          disabled={!isAvailable}
                          checked={isSelected}
                          onChange={() => setSelectedCourierId(courier.id)}
                          className="text-primary-600"
                        />
                        <div>
                          <p className="font-bold text-gray-900 text-sm">{courier.name}</p>
                          {courier.current_order ? (
                            <p className="text-xs text-orange-700">
                              Mengirim: {courier.current_order.order_code} ({courier.current_order.customer_name})
                            </p>
                          ) : (
                            <p className="text-xs text-emerald-700">Siap ditugaskan</p>
                          )}
                        </div>
                      </div>
                      <span
                        className={`badge text-[11px] ${
                          isAvailable ? 'badge-success' : 'badge-pending'
                        }`}
                      >
                        {isAvailable ? '✓ Tersedia' : '🚚 Sedang Mengirim'}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>

            <div>
              <label className="label">Catatan Pengiriman (Opsional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input text-sm"
                placeholder="Contoh: Berangkat pukul 08.00 WIB, bawa oksigen cadangan"
              />
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={onClose}
                className="btn btn-secondary flex-1"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={summary.all_busy || !selectedCourierId || assignMutation.isLoading}
                className="btn btn-primary flex-1 font-bold"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{assignMutation.isLoading ? 'Memproses...' : 'Tugaskan & Kirim'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default CourierAssignModal;
