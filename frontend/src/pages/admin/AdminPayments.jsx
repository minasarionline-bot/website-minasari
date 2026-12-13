import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { paymentAPI } from '../../utils/api';
import { formatCurrency, formatDateTime, getImageUrl, getStatusBadgeClass } from '../../utils/formatters';
import { 
  Check, 
  X, 
  Eye, 
  ZoomIn, 
  Search, 
  Filter, 
  CreditCard, 
  Building2, 
  MessageCircle, 
  FileText, 
  Download, 
  ExternalLink,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Clock,
  ShieldCheck
} from 'lucide-react';

const AdminPayments = () => {
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState('WAITING_VERIFICATION'); // 'WAITING_VERIFICATION' | 'PAID' | 'REJECTED' | 'all'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [verifyModalOpen, setVerifyModalOpen] = useState(false); // 'approve' | 'reject' | false
  const [rejectionReason, setRejectionReason] = useState('');

  // Fetch all payment confirmations with status and search filter
  const { data, isLoading, refetch, isFetching } = useQuery(
    ['admin-payments', selectedStatus, searchQuery],
    () => paymentAPI.getAll({
      status: selectedStatus,
      search: searchQuery || undefined
    }),
    {
      keepPreviousData: true,
      refetchInterval: 15000 // Poll every 15s for new payments
    }
  );

  const payments = data?.data?.data || [];
  const counts = data?.data?.counts || { waiting_count: 0, paid_count: 0, rejected_count: 0, total_count: 0 };

  // Verify mutation (Approve / Reject)
  const verifyMutation = useMutation(
    ({ id, status, reason }) => paymentAPI.verify(id, {
      verification_status: status,
      rejection_reason: reason
    }),
    {
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries('admin-payments');
        queryClient.invalidateQueries('pending-payments');
        toast.success(
          variables.status === 'PAID' || variables.status === 'approved'
            ? 'Pembayaran berhasil disetujui (PAID)!'
            : 'Pembayaran telah ditolak (REJECTED).'
        );
        closeModals();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Gagal memverifikasi pembayaran');
      }
    }
  );

  const openImageModal = (payment) => {
    setSelectedPayment(payment);
    setImageModalOpen(true);
  };

  const openVerifyModal = (payment, isApprove) => {
    setSelectedPayment(payment);
    setVerifyModalOpen(isApprove ? 'approve' : 'reject');
    setRejectionReason(payment.rejection_reason || '');
  };

  const closeModals = () => {
    setSelectedPayment(null);
    setImageModalOpen(false);
    setVerifyModalOpen(false);
    setRejectionReason('');
  };

  const handleVerifySubmit = (status) => {
    if (status === 'REJECTED' && !rejectionReason.trim()) {
      toast.error('Alasan penolakan harus diisi!');
      return;
    }

    verifyMutation.mutate({
      id: selectedPayment.id,
      status,
      reason: status === 'REJECTED' ? rejectionReason : null
    });
  };

  // Helper check if file is PDF
  const isPdfFile = (url, fileType) => {
    if (fileType && fileType.includes('pdf')) return true;
    if (url && url.toLowerCase().endsWith('.pdf')) return true;
    return false;
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Verifikasi Pembayaran Manual
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Kelola dan verifikasi bukti transfer pelanggan via Transfer Bank BCA
          </p>
        </div>

        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="btn btn-secondary text-xs sm:text-sm flex items-center space-x-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-3">
        <button
          onClick={() => setSelectedStatus('WAITING_VERIFICATION')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all ${
            selectedStatus === 'WAITING_VERIFICATION'
              ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>Menunggu Verifikasi</span>
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
            selectedStatus === 'WAITING_VERIFICATION' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
          }`}>
            {counts.waiting_count || 0}
          </span>
        </button>

        <button
          onClick={() => setSelectedStatus('PAID')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all ${
            selectedStatus === 'PAID'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Disetujui (PAID)</span>
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
            selectedStatus === 'PAID' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
          }`}>
            {counts.paid_count || 0}
          </span>
        </button>

        <button
          onClick={() => setSelectedStatus('REJECTED')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all ${
            selectedStatus === 'REJECTED'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <X className="h-4 w-4" />
          <span>Ditolak (REJECTED)</span>
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
            selectedStatus === 'REJECTED' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-800'
          }`}>
            {counts.rejected_count || 0}
          </span>
        </button>

        <button
          onClick={() => setSelectedStatus('all')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2 transition-all ${
            selectedStatus === 'all'
              ? 'bg-gray-900 text-white shadow-md'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <span>Semua Transaksi</span>
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
            selectedStatus === 'all' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'
          }`}>
            {counts.total_count || 0}
          </span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="card p-4 border border-gray-100 bg-white shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="h-4 w-4 absolute left-3.5 top-3 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode pesanan (ORD-...), nama pemesan, nomor HP, atau nama pengirim..."
            className="input pl-10 text-xs sm:text-sm w-full"
          />
        </div>
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="btn btn-secondary text-xs px-3 py-2 whitespace-nowrap"
          >
            Reset Pencarian
          </button>
        )}
      </div>

      {/* TABEL DAFTAR PEMBAYARAN */}
      <div className="card border border-gray-100 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <div className="spinner w-10 h-10"></div>
            <p className="text-xs text-gray-400">Memuat data pembayaran...</p>
          </div>
        ) : payments.length === 0 ? (
          <div className="text-center py-16 px-4 space-y-3">
            <div className="w-16 h-16 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
              <CreditCard className="h-8 w-8" />
            </div>
            <h3 className="text-base font-bold text-gray-800">
              Tidak Ada Pembayaran {selectedStatus === 'WAITING_VERIFICATION' ? 'yang Menunggu Verifikasi' : ''}
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              {searchQuery 
                ? 'Tidak ditemukan data pembayaran yang cocok dengan kata kunci pencarian Anda.' 
                : 'Semua konfirmasi transfer telah diproses atau belum ada bukti baru yang diunggah.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-4">Tanggal Unggah</th>
                  <th className="py-3.5 px-4">Pesanan & Pelanggan</th>
                  <th className="py-3.5 px-4">Metode & Rekening</th>
                  <th className="py-3.5 px-4">Total Ditransfer</th>
                  <th className="py-3.5 px-4 text-center">Bukti Transfer</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-center">Aksi Verifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map((p) => {
                  const isQris = p.payment_method === 'qris';
                  const pdf = isPdfFile(p.payment_proof_url, p.file_type);
                  const isWaiting = p.status === 'WAITING_VERIFICATION' || p.status === 'pending';
                  const isApprv = p.status === 'PAID' || p.status === 'approved';
                  const isRej = p.status === 'REJECTED' || p.status === 'rejected';

                  return (
                    <tr key={p.id} className="hover:bg-gray-50/60 transition-colors">
                      {/* 1. Tanggal */}
                      <td className="py-4 px-4 whitespace-nowrap text-gray-600">
                        <span className="font-semibold block text-gray-900">
                          {formatDateTime(p.created_at || p.upload_date)}
                        </span>
                        <span className="text-[11px] text-gray-400">ID #{p.id}</span>
                      </td>

                      {/* 2. Pesanan & Pelanggan */}
                      <td className="py-4 px-4">
                        <div className="space-y-0.5">
                          <Link
                            to={`/admin/pesanan/${p.order_id}`}
                            className="font-mono font-bold text-primary-700 hover:text-primary-800 hover:underline block"
                          >
                            {p.order_code}
                          </Link>
                          <p className="font-bold text-gray-900">{p.customer_name}</p>
                          <a
                            href={`https://wa.me/62${(p.customer_phone || '').replace(/^0+/, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-emerald-700 hover:text-emerald-800 flex items-center gap-1 font-medium"
                          >
                            <MessageCircle className="h-3 w-3" />
                            <span>{p.customer_phone}</span>
                          </a>
                        </div>
                      </td>

                      {/* 3. Metode & Pengirim */}
                      <td className="py-4 px-4">
                        <div className="space-y-1">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            isQris 
                              ? 'bg-rose-50 text-rose-700 border border-rose-200' 
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}>
                            {isQris ? <CreditCard className="h-3 w-3" /> : <Building2 className="h-3 w-3" />}
                            <span>{isQris ? 'QRIS Statis' : 'Transfer Bank'}</span>
                          </span>

                          <div className="text-xs">
                            <span className="text-gray-500">A.n: </span>
                            <strong className="text-gray-900">{p.sender_name || p.customer_name || '-'}</strong>
                          </div>

                          {p.sender_bank && (
                            <p className="text-[11px] text-gray-500">Bank: {p.sender_bank}</p>
                          )}
                        </div>
                      </td>

                      {/* 4. Total Ditransfer */}
                      <td className="py-4 px-4">
                        <div>
                          <span className="font-mono font-extrabold text-base text-gray-900 block">
                            {formatCurrency(p.transfer_amount || p.total_price)}
                          </span>
                          {p.unique_code > 0 && (
                            <span className="text-[10px] text-secondary-800 bg-secondary-100 px-1.5 py-0.5 rounded font-bold">
                              Kode Unik: +{p.unique_code}
                            </span>
                          )}
                          {p.notes && (
                            <p className="text-[11px] text-gray-500 italic mt-1 max-w-xs truncate" title={p.notes}>
                              "{p.notes}"
                            </p>
                          )}
                        </div>
                      </td>

                      {/* 5. Bukti Transfer Thumbnail */}
                      <td className="py-4 px-4 text-center">
                        <div className="inline-flex flex-col items-center">
                          {pdf ? (
                            <button
                              type="button"
                              onClick={() => openImageModal(p)}
                              className="w-14 h-14 rounded-xl bg-rose-50 border border-rose-200 flex flex-col items-center justify-center text-rose-700 hover:bg-rose-100 transition-colors shadow-sm"
                              title="Klik untuk membuka dokumen PDF"
                            >
                              <FileText className="h-6 w-6" />
                              <span className="text-[9px] font-bold mt-0.5">PDF</span>
                            </button>
                          ) : (
                            <div 
                              onClick={() => openImageModal(p)}
                              className="relative group w-14 h-14 rounded-xl overflow-hidden border border-gray-200 cursor-pointer shadow-sm bg-gray-100"
                              title="Klik untuk perbesar bukti transfer"
                            >
                              <img
                                src={getImageUrl(p.payment_proof_url)}
                                alt="Bukti Transfer"
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <ZoomIn className="h-4 w-4" />
                              </div>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => openImageModal(p)}
                            className="text-[11px] text-primary-600 hover:text-primary-800 font-bold mt-1 flex items-center gap-1"
                          >
                            <Eye className="h-3 w-3" />
                            <span>Lihat</span>
                          </button>
                        </div>
                      </td>

                      {/* 6. Status */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="space-y-1">
                          {isWaiting && (
                            <span className="badge badge-pending text-xs font-bold py-1 px-3">
                              Menunggu Verifikasi
                            </span>
                          )}
                          {isApprv && (
                            <span className="badge badge-success text-xs font-bold py-1 px-3">
                              Disetujui (PAID)
                            </span>
                          )}
                          {isRej && (
                            <span className="badge badge-danger text-xs font-bold py-1 px-3">
                              Ditolak (REJECTED)
                            </span>
                          )}

                          {p.verified_at && (
                            <p className="text-[10px] text-gray-400">
                              Oleh: {p.verified_by_name || 'Admin'}
                            </p>
                          )}
                          {p.rejection_reason && (
                            <p className="text-[11px] text-rose-600 font-medium max-w-xs truncate" title={p.rejection_reason}>
                              Alasan: {p.rejection_reason}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* 7. Aksi Verifikasi */}
                      <td className="py-4 px-4 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            type="button"
                            onClick={() => openVerifyModal(p, true)}
                            disabled={verifyMutation.isLoading || isApprv}
                            className={`p-2 rounded-xl font-bold text-xs flex items-center space-x-1 transition-all ${
                              isApprv
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'btn-success text-white shadow-sm'
                            }`}
                            title="Terima / Setujui Pembayaran"
                          >
                            <Check className="h-4 w-4" />
                            <span>Terima</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openVerifyModal(p, false)}
                            disabled={verifyMutation.isLoading || isRej}
                            className={`p-2 rounded-xl font-bold text-xs flex items-center space-x-1 transition-all ${
                              isRej
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'btn-danger text-white shadow-sm'
                            }`}
                            title="Tolak Pembayaran"
                          >
                            <X className="h-4 w-4" />
                            <span>Tolak</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL ZOOM BUKTI PEMBAYARAN */}
      {imageModalOpen && selectedPayment && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn"
          onClick={closeModals}
        >
          <div 
            className="relative bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh] animate-scaleUp"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center font-bold">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-gray-900 text-base">
                    Bukti Pembayaran: {selectedPayment.order_code}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {selectedPayment.customer_name} • {selectedPayment.customer_phone}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeModals}
                className="w-9 h-9 rounded-full bg-gray-200 hover:bg-gray-300 text-gray-700 flex items-center justify-center transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content (Image or PDF Viewer) */}
            <div className="flex-1 overflow-auto bg-gray-900 flex items-center justify-center p-4 min-h-[350px]">
              {isPdfFile(selectedPayment.payment_proof_url, selectedPayment.file_type) ? (
                <div className="bg-white p-8 rounded-2xl text-center space-y-4 max-w-md shadow-xl">
                  <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
                    <FileText className="h-8 w-8" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-base">Dokumen Bukti Transfer PDF</h4>
                    <p className="text-xs text-gray-500 mt-1">
                      File diunggah dalam format PDF. Klik tombol di bawah untuk membuka dan memeriksa dokumen.
                    </p>
                  </div>
                  <a
                    href={getImageUrl(selectedPayment.payment_proof_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary text-xs px-5 py-2.5 inline-flex items-center space-x-2"
                  >
                    <span>Buka Dokumen PDF di Tab Baru</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              ) : (
                <img
                  src={getImageUrl(selectedPayment.payment_proof_url)}
                  alt="Bukti Transfer Resolusi Penuh"
                  className="max-h-[65vh] w-auto object-contain rounded-lg shadow-lg"
                />
              )}
            </div>

            {/* Footer with Details & Actions */}
            <div className="p-4 sm:p-5 bg-white border-t border-gray-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-gray-400">Nominal Transfer Tercatat</p>
                <p className="text-xl font-extrabold text-primary-700 font-mono">
                  {formatCurrency(selectedPayment.transfer_amount || selectedPayment.total_price)}
                </p>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Pengirim: <strong>{selectedPayment.sender_name || selectedPayment.customer_name}</strong> ({selectedPayment.sender_bank || 'Transfer Bank'})
                </p>
              </div>

              <div className="flex items-center space-x-2 self-end sm:self-auto">
                <a
                  href={getImageUrl(selectedPayment.payment_proof_url)}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary text-xs px-3.5 py-2 flex items-center gap-1.5"
                >
                  <Download className="h-4 w-4" />
                  <span>Unduh File</span>
                </a>

                {selectedPayment.status === 'WAITING_VERIFICATION' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setImageModalOpen(false);
                        openVerifyModal(selectedPayment, true);
                      }}
                      className="btn btn-success text-xs px-4 py-2 font-bold flex items-center gap-1.5"
                    >
                      <Check className="h-4 w-4" />
                      <span>Terima</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setImageModalOpen(false);
                        openVerifyModal(selectedPayment, false);
                      }}
                      className="btn btn-danger text-xs px-4 py-2 font-bold flex items-center gap-1.5"
                    >
                      <X className="h-4 w-4" />
                      <span>Tolak</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL VERIFIKASI (TERIMA / TOLAK) */}
      {verifyModalOpen && selectedPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-scaleUp">
            
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white ${
                verifyModalOpen === 'approve' ? 'bg-emerald-600' : 'bg-rose-600'
              }`}>
                {verifyModalOpen === 'approve' ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  {verifyModalOpen === 'approve' ? 'Konfirmasi Terima Pembayaran' : 'Tolak Pembayaran Pelanggan'}
                </h3>
                <p className="text-xs text-gray-500">Kode Pesanan: {selectedPayment.order_code}</p>
              </div>
            </div>

            {/* Order Summary Pill */}
            <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-500">Nama Pelanggan:</span>
                <span className="font-bold text-gray-900">{selectedPayment.customer_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Nominal Tagihan:</span>
                <span className="font-mono font-extrabold text-primary-700">
                  {formatCurrency(selectedPayment.transfer_amount || selectedPayment.total_price)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Metode:</span>
                <span className="font-semibold text-gray-800 capitalize">
                  {selectedPayment.payment_method === 'qris' ? 'QRIS Statis' : 'Transfer Bank Manual'}
                </span>
              </div>
            </div>

            {verifyModalOpen === 'approve' ? (
              <div className="space-y-4">
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  Apakah Anda yakin ingin <strong>menyetujui</strong> bukti transfer ini?
                  Status pembayaran pesanan akan otomatis berubah menjadi <span className="text-emerald-700 font-bold">PAID (Lunas)</span> dan pesanan masuk ke tahap penyiapan bibit.
                </p>

                <div className="flex items-center space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModals}
                    className="btn btn-secondary flex-1 text-xs sm:text-sm"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVerifySubmit('PAID')}
                    disabled={verifyMutation.isLoading}
                    className="btn btn-success flex-1 text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/20"
                  >
                    {verifyMutation.isLoading ? 'Memproses...' : 'Ya, Setujui Pembayaran'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="label">
                    Alasan Penolakan Pembayaran *
                  </label>
                  <textarea
                    rows="3"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Contoh: Nominal transfer kurang dari tagihan, bukti transfer buram, mutasi belum masuk ke rekening, dll."
                    className="input text-xs sm:text-sm"
                    required
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    Catatan ini akan ditampilkan kepada pelanggan di halaman pembayaran dan cek pesanan.
                  </p>
                </div>

                <div className="flex items-center space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModals}
                    className="btn btn-secondary flex-1 text-xs sm:text-sm"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVerifySubmit('REJECTED')}
                    disabled={verifyMutation.isLoading || !rejectionReason.trim()}
                    className="btn btn-danger flex-1 text-xs sm:text-sm font-bold shadow-md shadow-rose-600/20"
                  >
                    {verifyMutation.isLoading ? 'Memproses...' : 'Tolak Pembayaran'}
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPayments;
