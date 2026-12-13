import { useState } from 'react';
import { useQuery } from 'react-query';
import { reportAPI } from '../../utils/api';
import { formatCurrency, formatNumber, formatDate, formatDateTime } from '../../utils/formatters';
import { ORDER_STATUS, PAYMENT_STATUS, DELIVERY_METHOD } from '../../utils/constants';
import { exportUnifiedMasterReportCSV } from '../../utils/csvExporter';
import { 
  TrendingUp, 
  DollarSign, 
  Package, 
  ShoppingCart, 
  Printer, 
  Download, 
  Filter,
  CheckCircle2,
  FileSpreadsheet,
  Clock,
  Layers,
  Sparkles
} from 'lucide-react';

const AdminReports = () => {
  const [dateFilter, setDateFilter] = useState({
    start_date: '',
    end_date: '',
    group_by: 'day'
  });
  const [viewTab, setViewTab] = useState('all'); // 'all' | 'products' | 'sales' | 'orders'

  // Fetch sales report
  const { data: salesData, isLoading: salesLoading } = useQuery(
    ['reports-sales', dateFilter],
    () => reportAPI.getSales({
      start_date: dateFilter.start_date || undefined,
      end_date: dateFilter.end_date || undefined,
      group_by: dateFilter.group_by
    })
  );

  // Fetch product sales report
  const { data: productsData, isLoading: productsLoading } = useQuery(
    ['reports-products', dateFilter],
    () => reportAPI.getProducts({
      start_date: dateFilter.start_date || undefined,
      end_date: dateFilter.end_date || undefined
    })
  );

  // Fetch summary report
  const { data: summaryData, isLoading: summaryLoading } = useQuery(
    ['reports-summary', dateFilter],
    () => reportAPI.getSummary({
      start_date: dateFilter.start_date || undefined,
      end_date: dateFilter.end_date || undefined
    })
  );

  // Fetch full orders report
  const { data: ordersData, isLoading: ordersLoading } = useQuery(
    ['reports-orders', dateFilter],
    () => reportAPI.getOrders({
      start_date: dateFilter.start_date || undefined,
      end_date: dateFilter.end_date || undefined
    })
  );

  const sales = salesData?.data?.data || [];
  const productStats = productsData?.data?.data || [];
  const summary = summaryData?.data?.data || {};
  const orders = ordersData?.data?.data || [];
  const isAnyLoading = salesLoading || productsLoading || summaryLoading || ordersLoading;

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setDateFilter(prev => ({ ...prev, [name]: value }));
  };

  const setPreset = (preset) => {
    const today = new Date();
    const formatDateStr = (d) => d.toISOString().split('T')[0];

    if (preset === 'today') {
      const dateStr = formatDateStr(today);
      setDateFilter({ start_date: dateStr, end_date: dateStr, group_by: 'day' });
    } else if (preset === '7days') {
      const past = new Date();
      past.setDate(today.getDate() - 7);
      setDateFilter({ start_date: formatDateStr(past), end_date: formatDateStr(today), group_by: 'day' });
    } else if (preset === 'month') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      setDateFilter({ start_date: formatDateStr(firstDay), end_date: formatDateStr(today), group_by: 'day' });
    } else if (preset === 'year') {
      const firstDay = new Date(today.getFullYear(), 0, 1);
      setDateFilter({ start_date: formatDateStr(firstDay), end_date: formatDateStr(today), group_by: 'month' });
    } else {
      setDateFilter({ start_date: '', end_date: '', group_by: 'day' });
    }
  };

  // Single unified master export
  const handleExportAll = () => {
    exportUnifiedMasterReportCSV({
      sales,
      productStats,
      orders,
      summary,
      dateFilter
    });
  };

  const handlePrint = () => {
    window.print();
  };

  // Calculations for KPI & footers
  const totalRevenue = summary.total_revenue ?? sales.reduce((acc, s) => acc + parseFloat(s.total_revenue || 0), 0);
  const paidRevenue = summary.paid_revenue ?? sales.reduce((acc, s) => acc + parseFloat(s.paid_revenue || 0), 0);
  const totalFish = summary.total_fish ?? sales.reduce((acc, s) => acc + parseInt(s.total_fish || 0), 0);
  const totalOrders = summary.total_orders ?? sales.reduce((acc, s) => acc + parseInt(s.total_orders || 0), 0);
  const totalCompletedOrders = sales.reduce((acc, s) => acc + parseInt(s.completed_orders || 0), 0);

  // Products totals
  const totalSoldFish = productStats.reduce((acc, p) => acc + parseInt(p.total_quantity_sold || 0), 0);
  const totalProductRevenue = productStats.reduce((acc, p) => acc + parseFloat(p.total_revenue || 0), 0);
  const totalProductOrders = productStats.reduce((acc, p) => acc + parseInt(p.order_count || 0), 0);

  // Orders totals
  const totalOrdersQty = orders.reduce((acc, o) => acc + parseInt(o.total_quantity || 0), 0);
  const totalOrdersAmount = orders.reduce((acc, o) => acc + parseFloat(o.final_amount || o.total_price || 0), 0);

  return (
    <div className="space-y-8">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Laporan Rekapitulasi Bisnis
            </h1>
            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-100 text-primary-800 border border-primary-200">
              Terpadu
            </span>
          </div>
          <p className="text-gray-600 text-sm mt-1">
            Rekapitulasi komprehensif performa produk, penjualan berkala, dan buku besar transaksi
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <button
            onClick={handleExportAll}
            disabled={isAnyLoading}
            className="btn btn-primary inline-flex items-center space-x-2.5 px-4 py-2.5 shadow-md shadow-primary-600/20 text-sm font-bold transition-all hover:scale-[1.02]"
            title="Download Satu File Laporan Lengkap (CSV)"
          >
            <Download className="h-4 w-4" />
            <span>Export Laporan Lengkap (CSV)</span>
          </button>

          <button
            onClick={handlePrint}
            className="btn btn-secondary inline-flex items-center space-x-2 px-3.5 py-2.5 text-sm font-semibold"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak</span>
          </button>
        </div>
      </div>

      {/* ── Filter Card ── */}
      <div className="card card-body print:hidden space-y-4 border border-gray-200/80 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 font-bold text-gray-800 text-sm">
            <Filter className="h-4 w-4 text-primary-600" />
            <span>Parameter Filter Periode Laporan</span>
          </div>
          <span className="text-xs text-gray-500">
            Mempengaruhi seluruh tabel dan data ekspor
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          <div>
            <label className="label text-xs font-semibold text-gray-700">Tanggal Mulai</label>
            <input
              type="date"
              name="start_date"
              value={dateFilter.start_date}
              onChange={handleFilterChange}
              className="input text-sm"
            />
          </div>

          <div>
            <label className="label text-xs font-semibold text-gray-700">Tanggal Akhir</label>
            <input
              type="date"
              name="end_date"
              value={dateFilter.end_date}
              onChange={handleFilterChange}
              className="input text-sm"
            />
          </div>

          <div>
            <label className="label text-xs font-semibold text-gray-700">Grup Penjualan Berkala</label>
            <select
              name="group_by"
              value={dateFilter.group_by}
              onChange={handleFilterChange}
              className="input text-sm"
            >
              <option value="day">Harian (Per Tanggal)</option>
              <option value="month">Bulanan</option>
              <option value="year">Tahunan</option>
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <span className="text-xs text-gray-500 mb-1 font-medium">Preset Cepat:</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setPreset('today')}
                className="px-2.5 py-1 text-xs font-semibold bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 transition-colors"
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() => setPreset('7days')}
                className="px-2.5 py-1 text-xs font-semibold bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 transition-colors"
              >
                7 Hari
              </button>
              <button
                type="button"
                onClick={() => setPreset('month')}
                className="px-2.5 py-1 text-xs font-semibold bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-700 transition-colors"
              >
                Bulan Ini
              </button>
              <button
                type="button"
                onClick={() => setPreset('all')}
                className="px-2.5 py-1 text-xs font-semibold bg-primary-50 text-primary-700 hover:bg-primary-100 border border-primary-200 rounded-lg transition-colors"
              >
                Semua
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── KPI Summary Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="card p-5 bg-white border border-gray-200/90 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Total Nilai Transaksi</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-1">
              {formatCurrency(totalRevenue)}
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">Akumulasi nilai pesanan masuk</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-primary-50 border border-primary-100 text-primary-700 flex items-center justify-center flex-shrink-0">
            <DollarSign className="h-6 w-6" />
          </div>
        </div>

        {/* Card 2 */}
        <div className="card p-5 bg-white border border-gray-200/90 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">Pendapatan Terbayar</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">
              {formatCurrency(paidRevenue)}
            </p>
            <p className="text-[11px] text-emerald-600/70 mt-0.5">Lunas terverifikasi (PAID)</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <TrendingUp className="h-6 w-6" />
          </div>
        </div>

        {/* Card 3 */}
        <div className="card p-5 bg-white border border-gray-200/90 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Bibit Lele Terjual</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-1">
              {formatNumber(totalFish)} <span className="text-sm font-semibold text-gray-500">ekor</span>
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">Volume keluar dari kolam</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0">
            <Package className="h-6 w-6" />
          </div>
        </div>

        {/* Card 4 */}
        <div className="card p-5 bg-white border border-gray-200/90 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-purple-600">Total Transaksi</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-1">
              {formatNumber(totalOrders)} <span className="text-sm font-semibold text-gray-500">order</span>
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">{totalCompletedOrders} pesanan selesai</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center flex-shrink-0">
            <ShoppingCart className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* ── View Filter Navigation ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-b border-gray-200 print:hidden">
        <div className="flex space-x-1 sm:space-x-2">
          <button
            onClick={() => setViewTab('all')}
            className={`py-2.5 px-4 font-bold text-xs sm:text-sm rounded-t-xl transition-all flex items-center space-x-2 ${
              viewTab === 'all'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200 border-b-0'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Semua Laporan (Tampilan Lengkap)</span>
          </button>

          <button
            onClick={() => setViewTab('products')}
            className={`py-2.5 px-4 font-bold text-xs sm:text-sm rounded-t-xl transition-all flex items-center space-x-2 ${
              viewTab === 'products'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200 border-b-0'
            }`}
          >
            <Package className="h-4 w-4" />
            <span>Performa Produk</span>
          </button>

          <button
            onClick={() => setViewTab('sales')}
            className={`py-2.5 px-4 font-bold text-xs sm:text-sm rounded-t-xl transition-all flex items-center space-x-2 ${
              viewTab === 'sales'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200 border-b-0'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Rekapitulasi Berkala</span>
          </button>

          <button
            onClick={() => setViewTab('orders')}
            className={`py-2.5 px-4 font-bold text-xs sm:text-sm rounded-t-xl transition-all flex items-center space-x-2 ${
              viewTab === 'orders'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200 border-b-0'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Rincian Transaksi</span>
          </button>
        </div>

        <span className="text-xs text-gray-500 font-medium pb-2">
          File CSV otomatis menggabungkan seluruh tabel di bawah ini
        </span>
      </div>

      {/* =================================================================== */}
      {/* TABEL 1: PERFORMA PENJUALAN PRODUK BIBIT LELE                       */}
      {/* =================================================================== */}
      {(viewTab === 'all' || viewTab === 'products') && (
        <div className="card overflow-hidden border border-gray-200 shadow-sm bg-white">
          <div className="p-4 sm:p-5 border-b border-gray-100 bg-gradient-to-r from-gray-50 via-white to-primary-50/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                <Package className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-gray-900 text-base">
                  1. Performa Penjualan per Produk Bibit
                </h3>
                <p className="text-xs text-gray-500">
                  Rincian distribusi volume ekor, frekuensi order, dan kontribusi omset per variasi ukuran
                </p>
              </div>
            </div>
            <span className="badge bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold self-start sm:self-center">
              {productStats.length} Variasi Produk
            </span>
          </div>

          {productsLoading ? (
            <div className="flex justify-center py-12"><div className="spinner w-10 h-10"></div></div>
          ) : productStats.length === 0 ? (
            <div className="p-10 text-center text-gray-500 text-sm">
              Tidak ada riwayat penjualan produk pada periode yang dipilih.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table w-full text-sm">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200 text-gray-700">
                    <th className="w-12 text-center py-3">No</th>
                    <th className="py-3">Nama Produk</th>
                    <th className="py-3">Kategori & Ukuran</th>
                    <th className="text-right py-3">Harga Terkini</th>
                    <th className="text-center py-3">Frekuensi Order</th>
                    <th className="text-right py-3">Total Ekor Terjual</th>
                    <th className="text-right py-3">Kontribusi Pendapatan</th>
                    <th className="text-right py-3 pr-5">Porsi Omset</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {productStats.map((prod, idx) => {
                    const prodRev = parseFloat(prod.total_revenue || 0);
                    const share = totalProductRevenue > 0 ? ((prodRev / totalProductRevenue) * 100).toFixed(1) : 0;
                    return (
                      <tr key={prod.id || idx} className="hover:bg-primary-50/30 transition-colors">
                        <td className="text-center text-xs text-gray-400 font-semibold">{idx + 1}</td>
                        <td>
                          <span className="font-bold text-gray-900">{prod.name}</span>
                        </td>
                        <td>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-700 mr-1.5">
                            {prod.type}
                          </span>
                          <span className="text-xs text-gray-600 font-semibold">{prod.size}</span>
                        </td>
                        <td className="text-right font-medium text-gray-800">{formatCurrency(prod.current_price)}</td>
                        <td className="text-center font-semibold text-gray-800">{prod.order_count || 0} kali</td>
                        <td className="text-right font-extrabold text-primary-700">
                          {formatNumber(prod.total_quantity_sold || 0)} <span className="text-xs font-normal text-gray-500">ekor</span>
                        </td>
                        <td className="text-right font-extrabold text-gray-900">
                          {formatCurrency(prod.total_revenue || 0)}
                        </td>
                        <td className="text-right font-semibold text-xs text-gray-600 pr-5">
                          <span className="inline-block px-2 py-0.5 rounded-full bg-gray-100 font-bold">
                            {share}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-gray-100/90 font-extrabold border-t-2 border-gray-300 text-gray-900">
                  <tr>
                    <td colSpan={4} className="py-3.5 px-4 text-center uppercase tracking-wider text-xs text-gray-700">
                      TOTAL KESELURUHAN PRODUK
                    </td>
                    <td className="text-center py-3.5">{totalProductOrders} kali</td>
                    <td className="text-right py-3.5 text-primary-800">{formatNumber(totalSoldFish)} ekor</td>
                    <td className="text-right py-3.5 text-gray-900">{formatCurrency(totalProductRevenue)}</td>
                    <td className="text-right py-3.5 pr-5 text-xs">100%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TABEL 2: REKAPITULASI PENJUALAN BERKALA (TIMELINE)                  */}
      {/* =================================================================== */}
      {(viewTab === 'all' || viewTab === 'sales') && (
        <div className="card overflow-hidden border border-gray-200 shadow-sm bg-white">
          <div className="p-4 sm:p-5 border-b border-gray-100 bg-gradient-to-r from-gray-50 via-white to-blue-50/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-gray-900 text-base">
                  2. Rekapitulasi Penjualan Berkala (Timeline)
                </h3>
                <p className="text-xs text-gray-500">
                  Akumulasi omset kotor, nilai terbayar lunas, dan rasio penyelesaian per periode
                </p>
              </div>
            </div>
            <span className="badge bg-blue-50 text-blue-800 border border-blue-200 text-xs font-bold self-start sm:self-center">
              {sales.length} Baris Waktu
            </span>
          </div>

          {salesLoading ? (
            <div className="flex justify-center py-12"><div className="spinner w-10 h-10"></div></div>
          ) : sales.length === 0 ? (
            <div className="p-10 text-center text-gray-500 text-sm">
              Tidak ada data penjualan berkala pada periode yang dipilih.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table w-full text-sm">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200 text-gray-700">
                    <th className="w-12 text-center py-3">No</th>
                    <th className="py-3">Periode Tanggal</th>
                    <th className="text-center py-3">Pesanan Masuk</th>
                    <th className="text-right py-3">Bibit Terjual</th>
                    <th className="text-right py-3">Total Nilai Transaksi</th>
                    <th className="text-right py-3">Terbayar Lunas (PAID)</th>
                    <th className="text-center py-3 pr-5">Pesanan Selesai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sales.map((row, idx) => (
                    <tr key={idx} className="hover:bg-primary-50/30 transition-colors">
                      <td className="text-center text-xs text-gray-400 font-semibold">{idx + 1}</td>
                      <td className="font-bold text-gray-900">{row.date}</td>
                      <td className="text-center font-semibold text-gray-800">{row.total_orders} order</td>
                      <td className="text-right font-medium text-gray-800">{formatNumber(row.total_fish || 0)} ekor</td>
                      <td className="text-right font-bold text-gray-900">
                        {formatCurrency(row.total_revenue || 0)}
                      </td>
                      <td className="text-right font-bold text-emerald-600">
                        {formatCurrency(row.paid_revenue || 0)}
                      </td>
                      <td className="text-center pr-5">
                        <span className="badge badge-success text-xs font-bold px-2 py-0.5">
                          {row.completed_orders || 0} selesai
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-100/90 font-extrabold border-t-2 border-gray-300 text-gray-900">
                  <tr>
                    <td colSpan={2} className="py-3.5 px-4 text-center uppercase tracking-wider text-xs text-gray-700">
                      TOTAL REKAPITULASI BERKALA
                    </td>
                    <td className="text-center py-3.5">{totalOrders} order</td>
                    <td className="text-right py-3.5 text-primary-800">{formatNumber(totalFish)} ekor</td>
                    <td className="text-right py-3.5 text-gray-900">{formatCurrency(totalRevenue)}</td>
                    <td className="text-right py-3.5 text-emerald-700">{formatCurrency(paidRevenue)}</td>
                    <td className="text-center py-3.5 pr-5 text-emerald-700">{totalCompletedOrders} selesai</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TABEL 3: BUKU BESAR RINCIAN TRANSAKSI SELURUH PESANAN               */}
      {/* =================================================================== */}
      {(viewTab === 'all' || viewTab === 'orders') && (
        <div className="card overflow-hidden border border-gray-200 shadow-sm bg-white">
          <div className="p-4 sm:p-5 border-b border-gray-100 bg-gradient-to-r from-gray-50 via-white to-purple-50/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center font-bold">
                <ShoppingCart className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-gray-900 text-base">
                  3. Buku Besar Rincian Transaksi Pesanan
                </h3>
                <p className="text-xs text-gray-500">
                  Data lengkap pembeli, metode pengiriman, jenis bibit, nilai transaksi, dan status pemenuhan
                </p>
              </div>
            </div>
            <span className="badge bg-purple-50 text-purple-800 border border-purple-200 text-xs font-bold self-start sm:self-center">
              {orders.length} Transaksi Terdata
            </span>
          </div>

          {ordersLoading ? (
            <div className="flex justify-center py-12"><div className="spinner w-10 h-10"></div></div>
          ) : orders.length === 0 ? (
            <div className="p-10 text-center text-gray-500 text-sm">
              Tidak ada data transaksi pesanan pada periode yang dipilih.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table w-full text-sm">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200 text-gray-700">
                    <th className="w-12 text-center py-3">No</th>
                    <th className="py-3">Kode Pesanan</th>
                    <th className="py-3">Pelanggan & Kontak</th>
                    <th className="py-3">Pengiriman</th>
                    <th className="py-3">Rincian Bibit</th>
                    <th className="text-right py-3">Total Ekor</th>
                    <th className="text-right py-3">Tagihan Final</th>
                    <th className="text-center py-3">Status Pesanan</th>
                    <th className="text-center py-3">Pembayaran</th>
                    <th className="py-3 pr-5">Tanggal Dibuat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {orders.map((o, idx) => (
                    <tr key={o.order_code || idx} className="hover:bg-primary-50/30 transition-colors">
                      <td className="text-center text-xs text-gray-400 font-semibold">{idx + 1}</td>
                      <td>
                        <span className="font-bold text-primary-700 text-xs sm:text-sm font-mono">
                          {o.order_code}
                        </span>
                      </td>
                      <td>
                        <p className="font-bold text-gray-900">{o.customer_name}</p>
                        <p className="text-xs text-gray-500 font-mono">{o.customer_phone}</p>
                      </td>
                      <td>
                        <span className="badge bg-gray-100 text-gray-700 text-xs font-medium">
                          {DELIVERY_METHOD[o.delivery_method] || o.delivery_method}
                        </span>
                      </td>
                      <td className="text-xs text-gray-700 max-w-xs truncate" title={o.items_detail}>
                        {o.items_detail || '-'}
                      </td>
                      <td className="text-right font-extrabold text-primary-700">
                        {formatNumber(o.total_quantity)} <span className="text-xs font-normal text-gray-500">ekor</span>
                      </td>
                      <td className="text-right font-extrabold text-gray-900">
                        {formatCurrency(o.final_amount || o.total_price)}
                      </td>
                      <td className="text-center">
                        <span className={`badge ${ORDER_STATUS[o.order_status]?.badge || 'badge-gray'} text-xs font-bold`}>
                          {ORDER_STATUS[o.order_status]?.label || o.order_status}
                        </span>
                      </td>
                      <td className="text-center">
                        <span className={`badge ${PAYMENT_STATUS[o.payment_status]?.badge || 'badge-gray'} text-xs font-bold`}>
                          {PAYMENT_STATUS[o.payment_status]?.label || o.payment_status}
                        </span>
                      </td>
                      <td className="text-xs text-gray-500 whitespace-nowrap pr-5 font-mono">
                        {o.created_at}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-100/90 font-extrabold border-t-2 border-gray-300 text-gray-900">
                  <tr>
                    <td colSpan={5} className="py-3.5 px-4 text-center uppercase tracking-wider text-xs text-gray-700">
                      TOTAL SELURUH TRANSAKSI ({orders.length} PESANAN)
                    </td>
                    <td className="text-right py-3.5 text-primary-800">{formatNumber(totalOrdersQty)} ekor</td>
                    <td className="text-right py-3.5 text-gray-900">{formatCurrency(totalOrdersAmount)}</td>
                    <td colSpan={3} className="pr-5"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminReports;
