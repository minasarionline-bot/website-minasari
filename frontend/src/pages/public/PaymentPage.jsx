import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from 'react-query';
import { toast } from 'react-toastify';
import { orderAPI, paymentAPI, settingsAPI } from '../../utils/api';
import { formatCurrency, formatNumber, formatDateTime, getImageUrl } from '../../utils/formatters';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { 
  CreditCard, 
  Building2, 
  Upload, 
  CheckCircle2,
  Clock, 
  Copy, 
  Check,
  Download,
  AlertCircle,
  FileText,
  X,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  ExternalLink,
  ChevronRight,
  Fish,
  Printer,
  MessageCircle
} from 'lucide-react';

const BANK_ACCOUNTS = [
  {
    id: 'bca',
    bank: 'Bank BCA',
    code: '014',
    accountNumber: '0462749447',
    accountName: 'Pokdakan Mina Sari',
    badge: 'Rekening Resmi',
    color: 'from-blue-600 to-blue-800'
  }
];

const PaymentPage = () => {
  const { orderCode } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [transferGuideTab, setTransferGuideTab] = useState('sesama'); // 'sesama' | 'va' | 'antar_bank'
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState(null);
  const [isPdf, setIsPdf] = useState(false);
  const [fileError, setFileError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [senderName, setSenderName] = useState('');
  const [senderBank, setSenderBank] = useState('');
  const [notes, setNotes] = useState('');
  const [showReuploadForm, setShowReuploadForm] = useState(false);

  // Countdown timer state
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0, isExpired: false });

  // Fetch order detail
  const { data: orderData, isLoading, refetch } = useQuery(
    ['order-payment-detail', orderCode],
    () => orderAPI.getByCode(orderCode),
    {
      enabled: !!orderCode,
      refetchInterval: 10000, // Poll every 10s to see if admin approved
      onError: () => {
        toast.error('Pesanan tidak ditemukan');
        navigate('/cek-pesanan');
      }
    }
  );

  // Fetch site settings for dynamic WhatsApp contact
  const { data: settingsData } = useQuery('site-settings', settingsAPI.get, {
    staleTime: 1000 * 60 * 10
  });
  const settings = settingsData?.data?.data || {};
  const rawPhone = settings.contact_whatsapp || '081234567890';
  const cleanPhone = rawPhone.replace(/\D/g, '').replace(/^0/, '62');

  const handlePrint = () => {
    window.print();
  };

  const order = orderData?.data?.data;
  const latestPayment = order?.payment || (order?.payments && order.payments[0]) || null;
  const paymentStatus = order?.payment_status || 'WAITING_PAYMENT';

  // Normalize status
  const isPaid = paymentStatus === 'PAID' || paymentStatus === 'paid';
  const isWaitingVerification = paymentStatus === 'WAITING_VERIFICATION' || paymentStatus === 'pending_verify';
  const isRejected = paymentStatus === 'REJECTED' || paymentStatus === 'rejected';
  const isWaitingPayment = !isPaid && !isWaitingVerification && !isRejected;

  // Unique code & total calculations
  const uniqueCode = order?.unique_code || 0;
  const basePrice = parseFloat(order?.total_price || 0);
  const totalWithCode = basePrice + uniqueCode;

  // Nominal to pay (always Transfer Bank BCA with unique code)
  const displayAmount = totalWithCode;

  // Calculate expiration date (24h)
  const expirationDate = useMemo(() => {
    if (!order) return null;
    if (order.expires_at) return new Date(order.expires_at);
    if (order.created_at) {
      const d = new Date(order.created_at);
      d.setHours(d.getHours() + 24);
      return d;
    }
    return new Date(Date.now() + 24 * 60 * 60 * 1000);
  }, [order]);

  // Countdown timer effect
  useEffect(() => {
    if (!expirationDate) return;

    const updateCountdown = () => {
      const now = new Date().getTime();
      const difference = expirationDate.getTime() - now;

      if (difference <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0, isExpired: true });
      } else {
        const hours = Math.floor(difference / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);
        setTimeLeft({ hours, minutes, seconds, isExpired: false });
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [expirationDate]);

  // Copy helper with feedback
  const handleCopy = (text, key, message = 'Berhasil disalin!') => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success(message);
    setTimeout(() => setCopiedKey(''), 2500);
  };

  // File change with strict 2MB & format validation
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setFileError('');

    if (!file) {
      setProofFile(null);
      setProofPreview(null);
      setIsPdf(false);
      return;
    }

    // Max 2MB (2,097,152 bytes)
    if (file.size > 2 * 1024 * 1024) {
      const err = `Ukuran file terlalu besar (${(file.size / (1024 * 1024)).toFixed(2)} MB). Maksimal 2MB.`;
      setFileError(err);
      toast.error(err);
      e.target.value = '';
      return;
    }

    // Supported formats
    const allowedExtensions = ['jpg', 'jpeg', 'png', 'pdf'];
    const fileExt = file.name.split('.').pop().toLowerCase();
    const isImage = ['image/jpeg', 'image/jpg', 'image/png'].includes(file.type) || ['jpg', 'jpeg', 'png'].includes(fileExt);
    const isPdfFile = file.type === 'application/pdf' || fileExt === 'pdf';

    if (!isImage && !isPdfFile) {
      const err = 'Format file tidak didukung. Harap unggah format JPG, PNG, atau PDF.';
      setFileError(err);
      toast.error(err);
      e.target.value = '';
      return;
    }

    setProofFile(file);
    setIsPdf(isPdfFile);

    if (isImage) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProofPreview(reader.result);
      };
      reader.readAsDataURL(file);
    } else {
      setProofPreview(null);
    }
  };

  const removeSelectedFile = () => {
    setProofFile(null);
    setProofPreview(null);
    setIsPdf(false);
    setFileError('');
  };

  // Submit confirmation proof
  const handleSubmitProof = async (e) => {
    e.preventDefault();

    if (!proofFile) {
      toast.error('Silakan pilih file bukti pembayaran terlebih dahulu');
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('order_id', order.id);
      formData.append('order_code', order.order_code);
      formData.append('payment_method', 'bank_transfer');
      formData.append('sender_bank', senderBank);
      formData.append('sender_name', senderName);
      formData.append('transfer_amount', displayAmount);
      formData.append('unique_code', uniqueCode);
      formData.append('payment_proof', proofFile);
      if (notes) formData.append('notes', notes);

      await paymentAPI.upload(formData);

      toast.success('Bukti pembayaran berhasil dikirim! Menunggu verifikasi admin.');
      setProofFile(null);
      setProofPreview(null);
      setIsPdf(false);
      setShowReuploadForm(false);
      queryClient.invalidateQueries(['order-payment-detail', orderCode]);
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Gagal mengirim bukti pembayaran. Coba lagi.');
    } finally {
      setUploading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar />
        <div className="flex-grow flex items-center justify-center py-24">
          <div className="text-center space-y-4">
            <div className="spinner w-12 h-12 mx-auto"></div>
            <p className="text-sm text-gray-500 font-medium">Memuat rincian pembayaran pesanan...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!order) return null;

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/70 selection:bg-primary-500 selection:text-white">
      <Navbar />

      {/* Hero Header */}
      <section className="bg-gradient-to-b from-primary-50/80 via-white to-gray-50 py-10 sm:py-12 border-b border-gray-100">
        <div className="container-custom max-w-5xl text-center space-y-3">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-primary-100/80 text-primary-800 text-xs font-semibold border border-primary-200/60 shadow-sm">
            <ShieldCheck className="h-4 w-4 text-primary-600" />
            <span>Pembayaran Resmi Pokdakan Mina Sari</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Instruksi & Konfirmasi Pembayaran
          </h1>
          <p className="text-gray-600 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Selesaikan transfer sesuai rincian tagihan di bawah ini dan unggah bukti transfer agar pesanan bibit Anda dapat segera diproses.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-grow py-8 sm:py-12">
        <div className="container-custom max-w-5xl space-y-8">

          {/* Status Alert Banner */}
          {isPaid && (
            <div className="card p-6 bg-emerald-50 border-emerald-200 shadow-sm text-emerald-900 animate-fadeIn">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-md">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="badge badge-success text-xs font-bold uppercase tracking-wider">
                      Lunas & Terverifikasi
                    </span>
                    <h3 className="text-lg sm:text-xl font-bold mt-1">
                      Pembayaran Anda Telah Disetujui Admin!
                    </h3>
                    <p className="text-xs sm:text-sm text-emerald-700 mt-0.5">
                      Bibit lele Anda sedang disiapkan sesuai standar karantina dan oksigen. Anda dapat melacak perkembangan pesanan.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="btn btn-secondary px-4 py-2.5 text-xs sm:text-sm font-semibold inline-flex items-center space-x-1.5 shadow-sm"
                  >
                    <Printer className="h-4 w-4" />
                    <span>Cetak Nota</span>
                  </button>
                  <Link
                    to="/cek-pesanan"
                    state={{ orderCode: order.order_code }}
                    className="btn btn-success px-5 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap shadow-sm inline-flex items-center space-x-1"
                  >
                    <span>Pantau Status Pengiriman</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {isWaitingVerification && !showReuploadForm && (
            <div className="card p-6 bg-sky-50 border-sky-200 shadow-sm text-sky-950 animate-fadeIn">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center space-x-4">
                  <div className="w-12 h-12 rounded-2xl bg-sky-600 text-white flex items-center justify-center flex-shrink-0 shadow-md animate-pulse">
                    <Clock className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="badge badge-info text-xs font-bold uppercase tracking-wider">
                      Menunggu Verifikasi
                    </span>
                    <h3 className="text-lg sm:text-xl font-bold mt-1">
                      Bukti Pembayaran Berhasil Diunggah
                    </h3>
                    <p className="text-xs sm:text-sm text-sky-800 mt-0.5">
                      Admin Pokdakan Mina Sari sedang mencocokkan mutasi rekening BCA Anda (maksimal 1x24 jam kerja).
                    </p>
                    {latestPayment?.payment_proof_url && (
                      <p className="text-xs text-sky-700 mt-2 flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5" />
                        <span>File bukti tersimpan di sistem. Diunggah pada: {formatDateTime(latestPayment.created_at || latestPayment.upload_date)}</span>
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                      `Halo Admin Pokdakan Mina Sari, saya telah mengunggah bukti pembayaran untuk pesanan *${order.order_code}* an. *${order.customer_name}* sebesar *${formatCurrency(displayAmount)}*. Mohon bantuannya untuk diverifikasi. Terima kasih!`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3.5 py-2 font-bold inline-flex items-center space-x-1.5 shadow-sm"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Konfirmasi via WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="btn bg-white hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs px-3.5 py-2 font-semibold inline-flex items-center space-x-1.5"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Cetak Invoice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReuploadForm(true)}
                    className="btn bg-white hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs px-3.5 py-2 font-semibold"
                  >
                    Ganti Bukti
                  </button>
                </div>
              </div>
            </div>
          )}

          {isRejected && !showReuploadForm && (
            <div className="card p-6 bg-rose-50 border-rose-200 shadow-sm text-rose-950 animate-fadeIn">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center flex-shrink-0 shadow-md">
                    <AlertCircle className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <span className="badge badge-danger text-xs font-bold uppercase tracking-wider">
                      Pembayaran Ditolak
                    </span>
                    <h3 className="text-lg sm:text-xl font-bold">
                      Verifikasi Pembayaran Ditolak oleh Admin
                    </h3>
                    <div className="p-3 bg-white/80 rounded-xl border border-rose-200 text-xs sm:text-sm text-rose-900 font-medium">
                      <span className="font-bold">Alasan Penolakan: </span>
                      {order.admin_notes || latestPayment?.rejection_reason || 'Bukti transfer tidak sesuai atau tidak valid.'}
                    </div>
                    <p className="text-xs text-rose-700">
                      Silakan periksa kembali mutasi rekening Anda dan unggah bukti transfer yang valid di bawah ini.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReuploadForm(true)}
                  className="btn btn-danger text-xs px-5 py-2.5 font-bold shadow-sm whitespace-nowrap"
                >
                  Unggah Bukti Baru
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: Metode Pembayaran (Tabs QRIS & Transfer Bank) (7 cols) */}
            <div className="lg:col-span-7 space-y-6">

              {/* Deadline & Countdown Banner */}
              <div className={`card p-5 sm:p-6 border shadow-sm transition-all ${
                timeLeft.isExpired 
                  ? 'bg-rose-50/70 border-rose-200' 
                  : 'bg-gradient-to-r from-amber-50/80 via-white to-amber-50/40 border-amber-200/80'
              }`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2 text-xs font-bold text-amber-800 uppercase tracking-wider">
                      <Clock className="h-4 w-4 text-amber-600 animate-spin-slow" />
                      <span>Batas Waktu Pembayaran (1x24 Jam)</span>
                    </div>
                    <p className="text-xs text-gray-500">
                      Jatuh tempo: <strong className="text-gray-800">{formatDateTime(expirationDate)}</strong>
                    </p>
                  </div>

                  {/* Countdown Blocks */}
                  {!timeLeft.isExpired ? (
                    <div className="flex items-center space-x-2 self-start sm:self-auto">
                      <div className="px-3 py-2 rounded-xl bg-white border border-amber-200 shadow-sm text-center min-w-[54px]">
                        <span className="block text-xl font-extrabold text-amber-900 font-mono">
                          {String(timeLeft.hours).padStart(2, '0')}
                        </span>
                        <span className="text-[10px] text-gray-400 font-medium uppercase">Jam</span>
                      </div>
                      <span className="text-amber-600 font-bold">:</span>
                      <div className="px-3 py-2 rounded-xl bg-white border border-amber-200 shadow-sm text-center min-w-[54px]">
                        <span className="block text-xl font-extrabold text-amber-900 font-mono">
                          {String(timeLeft.minutes).padStart(2, '0')}
                        </span>
                        <span className="text-[10px] text-gray-400 font-medium uppercase">Menit</span>
                      </div>
                      <span className="text-amber-600 font-bold">:</span>
                      <div className="px-3 py-2 rounded-xl bg-white border border-amber-200 shadow-sm text-center min-w-[54px]">
                        <span className="block text-xl font-extrabold text-amber-900 font-mono">
                          {String(timeLeft.seconds).padStart(2, '0')}
                        </span>
                        <span className="text-[10px] text-gray-400 font-medium uppercase">Detik</span>
                      </div>
                    </div>
                  ) : (
                    <span className="badge badge-danger text-xs font-bold py-1.5 px-3">
                      Waktu Transfer Kadaluarsa
                    </span>
                  )}
                </div>
              </div>

              {/* Payment Method: Transfer Bank BCA */}
              <div className="card p-6 sm:p-8 border border-gray-100 bg-white shadow-sm space-y-6">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-gray-100">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Pembayaran Transfer Bank BCA</h2>
                    <p className="text-xs text-gray-500 mt-0.5">Mendukung transfer sesama BCA, Virtual Account / E-Wallet, dan transfer dari bank lain</p>
                  </div>
                  <span className="badge bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold px-3 py-1.5 flex items-center space-x-1.5">
                    <Building2 className="h-3.5 w-3.5" />
                    <span>Bank BCA</span>
                  </span>
                </div>

                <div className="space-y-6 animate-fadeIn">
                    
                    {/* Unique Code Highlight Box */}
                    <div className="p-5 rounded-2xl bg-gradient-to-br from-primary-50/90 via-white to-primary-100/40 border-2 border-primary-300 shadow-sm">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <span className="text-xs font-bold text-primary-800 uppercase tracking-wider block">
                            Total Tagihan Transfer Bank
                          </span>
                          <div className="flex items-baseline space-x-2 mt-1">
                            <span className="text-3xl sm:text-4xl font-extrabold text-primary-900 tracking-tight font-mono">
                              {formatCurrency(totalWithCode)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-secondary-100 border border-secondary-300 text-secondary-900 font-extrabold text-xs">
                              3-Digit Kode Unik: +{uniqueCode}
                            </span>
                            <span className="text-[11px] text-gray-500">
                              (Harga bibit: {formatCurrency(basePrice)})
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopy(totalWithCode.toString(), 'total-amount', 'Nominal transfer lengkap disalin!')}
                          className="btn btn-secondary text-xs px-3.5 py-2 font-bold shadow-sm whitespace-nowrap flex items-center gap-1.5"
                        >
                          {copiedKey === 'total-amount' ? (
                            <>
                              <Check className="h-4 w-4 text-emerald-600" />
                              <span className="text-emerald-700">Tersalin!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-4 w-4 text-gray-500" />
                              <span>Salin Nominal</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="mt-3.5 pt-3 border-t border-primary-200/60 flex items-start space-x-2 text-xs text-primary-900 leading-relaxed">
                        <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                        <p>
                          <strong>PENTING:</strong> Mohon transfer <strong>tepat hingga 3 digit terakhir ({uniqueCode})</strong> untuk memudahkan sistem membedakan dan mempercepat verifikasi pesanan Anda.
                        </p>
                      </div>
                    </div>

                    {/* Destination Accounts List */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-gray-900">Rekening Tujuan Resmi Pokdakan Mina Sari:</h3>

                      <div className="grid grid-cols-1 gap-3.5">
                        {BANK_ACCOUNTS.map((acc) => (
                          <div
                            key={acc.id}
                            className="p-4 sm:p-5 rounded-2xl bg-white border border-gray-200 hover:border-primary-400 transition-all shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="flex items-start space-x-3.5">
                              <div className="w-12 h-12 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center font-bold text-primary-700 text-sm shadow-inner flex-shrink-0">
                                {acc.bank.replace('Bank ', '')}
                              </div>
                              <div>
                                <div className="flex items-center space-x-2">
                                  <h4 className="font-extrabold text-gray-900 text-base">{acc.bank}</h4>
                                  <span className="badge bg-gray-100 text-gray-700 text-[10px]">
                                    Kode Bank: {acc.code}
                                  </span>
                                </div>
                                <p className="font-mono font-black text-xl text-primary-800 tracking-wider mt-0.5">
                                  {acc.accountNumber}
                                </p>
                                <p className="text-xs text-gray-500 mt-0.5 font-medium">
                                  a.n. <strong className="text-gray-800">{acc.accountName}</strong>
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleCopy(acc.accountNumber, `acc-${acc.id}`, `Nomor rekening ${acc.bank} disalin!`)}
                              className="btn btn-secondary text-xs px-4 py-2 font-bold shadow-sm whitespace-nowrap self-end sm:self-center flex items-center gap-1.5"
                            >
                              {copiedKey === `acc-${acc.id}` ? (
                                <>
                                  <Check className="h-4 w-4 text-emerald-600" />
                                  <span className="text-emerald-700">Tersalin!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-4 w-4 text-gray-500" />
                                  <span>Salin Rekening</span>
                                </>
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Step-by-Step Instructions with 3 Tabs */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-gray-50 border border-gray-200/80 text-xs text-gray-600 space-y-4">
                      <p className="font-bold text-gray-900 flex items-center space-x-1.5 text-sm">
                        <HelpCircle className="h-4 w-4 text-primary-600" />
                        <span>Panduan Cara Transfer ke Bank BCA:</span>
                      </p>

                      {/* 3 Guide Tabs */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1 rounded-xl bg-gray-200/70">
                        <button
                          type="button"
                          onClick={() => setTransferGuideTab('sesama')}
                          className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                            transferGuideTab === 'sesama'
                              ? 'bg-white text-primary-800 shadow-sm'
                              : 'text-gray-600 hover:text-gray-900'
                          }`}
                        >
                          Sesama Bank BCA
                        </button>
                        <button
                          type="button"
                          onClick={() => setTransferGuideTab('va')}
                          className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                            transferGuideTab === 'va'
                              ? 'bg-white text-primary-800 shadow-sm'
                              : 'text-gray-600 hover:text-gray-900'
                          }`}
                        >
                          Virtual Account / E-Wallet
                        </button>
                        <button
                          type="button"
                          onClick={() => setTransferGuideTab('antar_bank')}
                          className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                            transferGuideTab === 'antar_bank'
                              ? 'bg-white text-primary-800 shadow-sm'
                              : 'text-gray-600 hover:text-gray-900'
                          }`}
                        >
                          Transfer dari Bank Lain
                        </button>
                      </div>

                      {transferGuideTab === 'sesama' && (
                        <ol className="list-decimal list-inside space-y-1.5 pl-1 leading-relaxed">
                          <li>Buka aplikasi <strong>BCA Mobile (m-BCA)</strong>, <strong>myBCA</strong>, <strong>KlikBCA</strong>, atau kunjungi <strong>ATM BCA</strong> terdekat.</li>
                          <li>Pilih menu <strong>m-Transfer</strong> &gt; <strong>Antar Rekening BCA</strong> (daftarkan rekening terlebih dahulu jika baru pertama kali).</li>
                          <li>Masukkan nomor rekening tujuan BCA: <strong className="font-mono text-gray-900">1234567890</strong>.</li>
                          <li>Pastikan nama penerima yang muncul adalah <strong>Pokdakan Mina Sari</strong>.</li>
                          <li>Masukkan nominal transfer sebesar <strong className="text-primary-800 font-bold">{formatCurrency(totalWithCode)}</strong> (wajib tepat hingga 3 digit terakhir).</li>
                          <li>Masukkan PIN BCA Anda, lalu simpan bukti transfer untuk diunggah di formulir bawah.</li>
                        </ol>
                      )}

                      {transferGuideTab === 'va' && (
                        <ol className="list-decimal list-inside space-y-1.5 pl-1 leading-relaxed">
                          <li>Buka aplikasi m-Banking atau E-Wallet yang mendukung transfer ke rekening bank (<strong>BCA Virtual Account / GoPay / OVO / DANA / ShopeePay / Flip</strong>).</li>
                          <li>Pilih menu <strong>Transfer ke Rekening Bank</strong> atau <strong>BCA Virtual Account</strong>.</li>
                          <li>Pilih bank tujuan <strong>Bank BCA (Kode Bank: 014)</strong>, lalu masukkan nomor rekening <strong className="font-mono text-gray-900">1234567890</strong> (atau awali dengan kode <strong className="font-mono">014</strong> jika diminta format kode + rekening).</li>
                          <li>Pastikan nama penerima tertera <strong>Pokdakan Mina Sari</strong>.</li>
                          <li>Masukkan nominal tepat sebesar <strong className="text-primary-800 font-bold">{formatCurrency(totalWithCode)}</strong> (termasuk kode unik 3 digit).</li>
                          <li>Selesaikan transaksi dan simpan screenshot/struk bukti pembayaran untuk diunggah di bawah.</li>
                        </ol>
                      )}

                      {transferGuideTab === 'antar_bank' && (
                        <ol className="list-decimal list-inside space-y-1.5 pl-1 leading-relaxed">
                          <li>Buka aplikasi m-Banking bank lain (<strong>BRImo, Livin' by Mandiri, BNI Mobile, BSI Mobile</strong>, dll) atau kunjungi ATM jaringan Bersama/PRIMA.</li>
                          <li>Pilih menu <strong>Transfer Antar Bank</strong> / <strong>Transfer ke Bank Lain</strong> (disarankan pilih metode transfer <strong>BI-FAST</strong> agar biaya admin lebih hemat).</li>
                          <li>Pilih bank tujuan <strong>Bank BCA</strong> (jika lewat ATM, masukkan kode bank <strong className="font-mono text-gray-900">014</strong> diikuti nomor rekening <strong className="font-mono text-gray-900">1234567890</strong>).</li>
                          <li>Pastikan nama penerima adalah <strong>Pokdakan Mina Sari</strong>.</li>
                          <li>Masukkan nominal transfer tepat sebesar <strong className="text-primary-800 font-bold">{formatCurrency(totalWithCode)}</strong>.</li>
                          <li>Konfirmasi PIN dan simpan struk / bukti transaksi untuk diunggah pada formulir konfirmasi di bawah.</li>
                        </ol>
                      )}
                    </div>
                  </div>
              </div>

              {/* FORM KONFIRMASI PEMBAYARAN */}
              {(isWaitingPayment || isRejected || showReuploadForm) && (
                <div className="card p-6 sm:p-8 border border-gray-100 bg-white shadow-sm space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Form Konfirmasi Pembayaran</h2>
                      <p className="text-xs text-gray-500 mt-0.5">Unggah bukti transfer Anda untuk diverifikasi oleh admin</p>
                    </div>
                    {showReuploadForm && (
                      <button
                        type="button"
                        onClick={() => setShowReuploadForm(false)}
                        className="text-xs text-gray-500 hover:text-gray-800 p-1"
                      >
                        Batal
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleSubmitProof} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Nama Pemilik Rekening / Pengirim */}
                      <div>
                        <label className="label">Nama Pemilik Rekening / Pengirim *</label>
                        <input
                          type="text"
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder="Contoh: Budi Santoso"
                          className="input"
                          required
                        />
                        <p className="text-[11px] text-gray-400 mt-1">Nama yang tertera pada rekening transfer</p>
                      </div>

                      {/* Bank Asal / E-wallet */}
                      <div>
                        <label className="label">Bank / E-Wallet Asal Pengirim *</label>
                        <input
                          type="text"
                          value={senderBank}
                          onChange={(e) => setSenderBank(e.target.value)}
                          placeholder="Contoh: BCA / BRI / GoPay / Mandiri"
                          className="input"
                          required
                        />
                        <p className="text-[11px] text-gray-400 mt-1">Metode yang Anda pakai untuk transfer</p>
                      </div>
                    </div>

                    {/* File Upload Area */}
                    <div>
                      <label className="label">
                        Unggah Bukti Transfer (JPG, PNG, atau PDF, Max 2MB) *
                      </label>

                      {!proofFile ? (
                        <div className="mt-1">
                          <label className="flex flex-col items-center justify-center w-full h-44 border-2 border-dashed border-gray-300 hover:border-primary-500 rounded-2xl cursor-pointer bg-gray-50/50 hover:bg-primary-50/20 transition-all p-6 text-center group">
                            <Upload className="h-10 w-10 text-gray-400 group-hover:text-primary-600 mb-2 transition-colors" />
                            <p className="text-sm font-semibold text-gray-700 group-hover:text-primary-800">
                              Klik untuk memilih file bukti transfer
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              Format didukung: JPG, JPEG, PNG, PDF (Maksimal 2MB)
                            </p>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/jpg,application/pdf"
                              onChange={handleFileChange}
                              className="hidden"
                            />
                          </label>
                        </div>
                      ) : (
                        /* Pratinjau / Preview Area */
                        <div className="mt-2 p-4 rounded-2xl border-2 border-primary-300 bg-primary-50/30 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-primary-800 flex items-center gap-1.5">
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              <span>File Siap Dikirim</span>
                            </span>
                            <button
                              type="button"
                              onClick={removeSelectedFile}
                              className="text-xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1 p-1"
                              title="Hapus file ini"
                            >
                              <X className="h-4 w-4" />
                              <span>Ganti File</span>
                            </button>
                          </div>

                          {/* Image Preview */}
                          {proofPreview && !isPdf && (
                            <div className="max-h-60 rounded-xl overflow-hidden border border-gray-200 bg-white flex items-center justify-center p-1">
                              <img
                                src={proofPreview}
                                alt="Pratinjau Bukti Pembayaran"
                                className="max-h-56 w-auto object-contain rounded-lg"
                              />
                            </div>
                          )}

                          {/* PDF Preview Card */}
                          {isPdf && (
                            <div className="p-4 rounded-xl bg-white border border-gray-200 flex items-center space-x-3.5">
                              <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                                PDF
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-gray-900 truncate">
                                  {proofFile.name}
                                </p>
                                <p className="text-xs text-gray-500">
                                  Dokumen PDF ({(proofFile.size / 1024).toFixed(0)} KB)
                                </p>
                              </div>
                            </div>
                          )}

                          <div className="text-xs text-gray-500 flex items-center justify-between">
                            <span>Nama: <strong>{proofFile.name}</strong></span>
                            <span>Ukuran: <strong>{(proofFile.size / (1024 * 1024)).toFixed(2)} MB</strong></span>
                          </div>
                        </div>
                      )}

                      {fileError && (
                        <p className="error-text mt-1.5 text-xs text-rose-600 font-medium">
                          {fileError}
                        </p>
                      )}
                    </div>

                    {/* Catatan Tambahan */}
                    <div>
                      <label className="label">Catatan Tambahan (Opsional)</label>
                      <textarea
                        rows="2"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Contoh: Ditransfer via mobile banking atas nama ayah saya..."
                        className="input"
                      />
                    </div>

                    {/* Submit Button */}
                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={uploading || !proofFile}
                        className="btn btn-primary w-full py-3.5 text-base font-bold shadow-lg shadow-primary-600/25 justify-center"
                      >
                        <Upload className="h-5 w-5" />
                        <span>{uploading ? 'Mengunggah Bukti...' : 'Kirim Bukti Pembayaran'}</span>
                      </button>
                      <p className="text-[11px] text-gray-400 text-center mt-2.5">
                        Pastikan nominal dan foto bukti terlihat jelas agar proses verifikasi dapat disetujui lebih cepat.
                      </p>
                    </div>
                  </form>
                </div>
              )}

            </div>

            {/* Right Column: Rincian Tagihan & Invoice Card (5 cols) */}
            <div className="lg:col-span-5 sticky top-24 space-y-6">
              <div className="card p-6 border border-gray-200/90 shadow-sm bg-white space-y-5">
                
                <div className="pb-4 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] uppercase font-bold text-gray-400 block tracking-wider">
                      Rincian Tagihan
                    </span>
                    <h3 className="text-xl font-black text-gray-900 tracking-tight mt-0.5">
                      {order.order_code}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(order.order_code, 'order-code', 'Kode pesanan disalin!')}
                    className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1 font-semibold"
                    title="Salin Kode Pesanan"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{copiedKey === 'order-code' ? 'Tersalin' : 'Salin'}</span>
                  </button>
                </div>

                {/* Customer Details */}
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Pemesan:</span>
                    <span className="font-bold text-gray-900">{order.customer_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">WhatsApp:</span>
                    <span className="font-semibold text-gray-800">{order.customer_phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Metode Ambil:</span>
                    <span className="font-semibold text-gray-800 capitalize">
                      {order.delivery_method === 'pickup' ? 'Ambil Langsung di Kolam' : 'Kirim Antar Kolam (Jateng)'}
                    </span>
                  </div>
                </div>

                {/* Ordered Items Breakdown */}
                <div className="space-y-3">
                  <p className="text-xs font-bold text-gray-700 uppercase tracking-wider">Detail Bibit Lele:</p>
                  
                  <div className="divide-y divide-gray-100 max-h-56 overflow-y-auto pr-1 text-xs">
                    {order.items?.map((item, idx) => (
                      <div key={idx} className="py-2.5 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-gray-900">{item.product_name}</p>
                          <p className="text-gray-500 text-[11px]">
                            {formatNumber(item.quantity)} ekor × {formatCurrency(item.price_per_unit)}
                          </p>
                        </div>
                        <span className="font-extrabold text-gray-800">
                          {formatCurrency(item.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totals Breakdown */}
                <div className="pt-4 border-t-2 border-gray-100 space-y-2.5 text-xs sm:text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Total Bibit ({formatNumber(order.total_quantity)} ekor)</span>
                    <span className="font-semibold text-gray-900">{formatCurrency(basePrice)}</span>
                  </div>

                  <div className="flex justify-between text-secondary-800 font-semibold bg-secondary-50 p-2 rounded-lg border border-secondary-200/60">
                    <span>Kode Unik Verifikasi:</span>
                    <span>+{uniqueCode}</span>
                  </div>

                  <div className="flex justify-between items-baseline pt-3 border-t border-gray-100">
                    <div>
                      <span className="font-black text-gray-900 text-sm block">Total Tagihan Final:</span>
                      <span className="text-[11px] text-gray-400 font-normal">
                        Termasuk 3 digit kode unik
                      </span>
                    </div>
                    <span className="text-2xl font-black text-primary-700 tracking-tight font-mono">
                      {formatCurrency(displayAmount)}
                    </span>
                  </div>
                </div>

                {/* Quick Link to Status Tracking & Print Invoice */}
                <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="btn btn-secondary w-full text-xs font-semibold py-2 justify-center inline-flex items-center space-x-1.5"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Cetak Nota / Invoice</span>
                  </button>
                  <Link
                    to="/cek-pesanan"
                    state={{ orderCode: order.order_code }}
                    className="btn bg-gray-100 hover:bg-gray-200 text-gray-700 w-full text-xs font-semibold py-2 justify-center inline-flex items-center space-x-1.5"
                  >
                    <span>Lacak Pesanan</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>

              </div>

              {/* Security & Assistance Assurance Box */}
              <div className="p-4 rounded-2xl bg-primary-50/70 border border-primary-200/60 text-xs text-gray-600 space-y-2.5">
                <div className="flex items-center space-x-2 font-bold text-primary-900">
                  <ShieldCheck className="h-4 w-4 text-primary-700" />
                  <span>Jaminan Transaksi Resmi Pokdakan</span>
                </div>
                <p className="leading-relaxed">
                  Semua transaksi transfer Bank BCA langsung masuk ke rekening pengurus resmi Pokdakan Mina Sari tanpa perantara pihak ketiga.
                </p>
                <div className="pt-1">
                  <a
                    href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                      `Halo Admin Pokdakan Mina Sari, saya butuh bantuan mengenai pembayaran pesanan *${order.order_code}* a/n *${order.customer_name}*.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 w-full text-xs font-bold py-2 justify-center inline-flex items-center space-x-1.5 transition-colors"
                  >
                    <MessageCircle className="h-4 w-4 text-emerald-600" />
                    <span>Butuh Bantuan? Chat WhatsApp Admin</span>
                  </a>
                </div>
              </div>

            </div>

          </div>

        </div>
      </main>

      <Footer />
    </div>
  );
};

export default PaymentPage;
