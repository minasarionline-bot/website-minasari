import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Calculator, 
  Fish, 
  Package, 
  Clock, 
  TrendingUp, 
  ArrowRight, 
  CheckCircle2, 
  Scale, 
  Waves,
  Sparkles
} from 'lucide-react';
import { formatCurrency, formatNumber } from '../utils/formatters';

const AquacultureCalculator = () => {
  const navigate = useNavigate();
  const [fishCount, setFishCount] = useState(3000);
  const [selectedSize, setSelectedSize] = useState('3.5'); // '3.5' | '4.6'

  // Presets
  const presets = [3000, 5000, 7000, 10000];

  // Calculation parameters
  const calculations = useMemo(() => {
    const qty = Math.max(1000, parseInt(fishCount) || 3000);
    const unitPrice = selectedSize === '3.5' ? 200 : 250;
    const seedCost = qty * unitPrice;
    
    // Survival rate assumption 90% (Standar Lele Mutiara Grade A)
    const sr = 0.90;
    const harvestedFish = Math.round(qty * sr);
    
    // Target panen: rata-rata 9 ekor per kg (110 gram/ekor)
    const fishPerKg = 9;
    const harvestTonnageKg = Math.round(harvestedFish / fishPerKg);
    
    // FCR (Feed Conversion Ratio) Lele Mutiara = 1.05
    const fcr = 1.05;
    const totalFeedKg = Math.round(harvestTonnageKg * fcr);
    const feedSacks = (totalFeedKg / 30).toFixed(1); // 1 sak = 30kg
    
    // Masa pemeliharaan
    const daysToHarvest = selectedSize === '3.5' ? '70 - 75 Hari' : '60 - 65 Hari';
    
    // Rekomendasi kolam terpal bulat (kepadatan 150-200 ekor/m3, tinggi air 0.8m)
    let poolRecommendation = '';
    if (qty <= 3000) {
      poolRecommendation = '2 Unit Kolam Bulat D3 (Diameter 3m) atau 1 Kolam Kotak 3×4m';
    } else if (qty <= 5000) {
      poolRecommendation = '2 Unit Kolam Bulat D4 (Diameter 4m) atau 1 Kolam Kotak 4×6m';
    } else if (qty <= 7500) {
      poolRecommendation = '3 Unit Kolam Bulat D4 (Diameter 4m) atau 1 Kolam Kotak 5×8m';
    } else {
      poolRecommendation = '4 - 5 Unit Kolam Bulat D4 atau 2 Kolam Kotak 5×10m';
    }

    // Estimasi omset pasar lele konsumsi (Rp 23.000 / kg rata-rata Jawa Tengah)
    const marketPricePerKg = 23000;
    const estimatedGrossRevenue = harvestTonnageKg * marketPricePerKg;

    return {
      qty,
      unitPrice,
      seedCost,
      harvestedFish,
      harvestTonnageKg,
      totalFeedKg,
      feedSacks,
      daysToHarvest,
      poolRecommendation,
      estimatedGrossRevenue
    };
  }, [fishCount, selectedSize]);

  const handleOrderRedirect = () => {
    navigate(`/pesan?qty=${calculations.qty}&size=${selectedSize}`);
  };

  return (
    <div className="card overflow-hidden border border-primary-200 shadow-xl bg-white">
      {/* Header Banner */}
      <div className="p-6 sm:p-8 bg-gradient-to-r from-primary-900 via-primary-800 to-emerald-900 text-white relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none"></div>
        
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-secondary-300 text-xs font-semibold backdrop-blur-sm mb-3">
            <Calculator className="h-3.5 w-3.5" />
            <span>Simulasi Budidaya Cerdas</span>
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Kalkulator Kebutuhan Kolam, Pakan & Estimasi Panen
          </h3>
          <p className="text-white/80 text-sm mt-2 leading-relaxed max-w-2xl">
            Hitung perkiraan luas kolam yang dibutuhkan, sak pakan pelet yang harus disiapkan, hingga proyeksi tonase panen lele mutiara Anda.
          </p>
        </div>
      </div>

      <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Inputs (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Input Jumlah Bibit */}
          <div>
            <label className="label text-sm font-bold text-gray-800 flex justify-between">
              <span>Target Jumlah Tebar Bibit</span>
              <span className="text-primary-700 font-extrabold">{formatNumber(calculations.qty)} Ekor</span>
            </label>

            {/* Slider */}
            <input
              type="range"
              min="1000"
              max="20000"
              step="500"
              value={fishCount}
              onChange={(e) => setFishCount(e.target.value)}
              className="w-full accent-primary-600 h-2 bg-gray-200 rounded-lg cursor-pointer"
            />

            {/* Quick buttons */}
            <div className="flex flex-wrap gap-2 mt-3">
              {presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setFishCount(preset)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    calculations.qty === preset
                      ? 'bg-primary-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {formatNumber(preset)} ekor
                </button>
              ))}
            </div>
            <p className="text-[11px] text-gray-400 mt-2">
              *Minimal pemesanan resmi Pokdakan Mina Sari adalah 3.000 ekor.
            </p>
          </div>

          {/* Pilih Ukuran Bibit */}
          <div>
            <label className="label text-sm font-bold text-gray-800">
              Pilih Ukuran Benih Lele Mutiara
            </label>
            <div className="grid grid-cols-2 gap-3 mt-1.5">
              <button
                type="button"
                onClick={() => setSelectedSize('3.5')}
                className={`p-3.5 rounded-2xl border-2 text-left transition-all ${
                  selectedSize === '3.5'
                    ? 'border-primary-600 bg-primary-50/60 shadow-sm'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-gray-900">Ukuran 3,5 cm</span>
                  {selectedSize === '3.5' && <CheckCircle2 className="h-4 w-4 text-primary-600" />}
                </div>
                <p className="text-xs text-primary-700 font-bold mt-1">Rp 200 /ekor</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Pemeliharaan 70-75 hari</p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedSize('4.6')}
                className={`p-3.5 rounded-2xl border-2 text-left transition-all ${
                  selectedSize === '4.6'
                    ? 'border-primary-600 bg-primary-50/60 shadow-sm'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-gray-900">Ukuran 4,6 cm</span>
                  {selectedSize === '4.6' && <CheckCircle2 className="h-4 w-4 text-primary-600" />}
                </div>
                <p className="text-xs text-primary-700 font-bold mt-1">Rp 250 /ekor</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Pemeliharaan 60-65 hari</p>
              </button>
            </div>
          </div>

          {/* Biaya Bibit Awal */}
          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Estimasi Biaya Bibit Awal</p>
              <p className="text-xl font-extrabold text-primary-700">
                {formatCurrency(calculations.seedCost)}
              </p>
            </div>
            <span className="badge badge-info text-xs">
              {formatNumber(calculations.qty)} ekor
            </span>
          </div>
        </div>

        {/* Right Output Dashboard (7 cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Box 1: Kolam */}
            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 flex flex-col justify-between">
              <div>
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center mb-2 shadow-sm">
                  <Waves className="h-4 w-4" />
                </div>
                <p className="text-xs font-bold uppercase text-blue-800 tracking-wide">Rekomendasi Kolam</p>
                <p className="text-sm font-extrabold text-gray-900 mt-1 leading-snug">
                  {calculations.poolRecommendation}
                </p>
              </div>
              <p className="text-[11px] text-gray-500 mt-2">Kepadatan tebar ideal 150-200 ekor/m³</p>
            </div>

            {/* Box 2: Pakan */}
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col justify-between">
              <div>
                <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center mb-2 shadow-sm">
                  <Scale className="h-4 w-4" />
                </div>
                <p className="text-xs font-bold uppercase text-amber-800 tracking-wide">Estimasi Total Pakan</p>
                <p className="text-xl font-extrabold text-gray-900 mt-1">
                  ~{formatNumber(calculations.totalFeedKg)} kg
                  <span className="text-xs font-normal text-gray-600 ml-1">({calculations.feedSacks} Sak @30kg)</span>
                </p>
              </div>
              <p className="text-[11px] text-gray-500 mt-2">FCR rata-rata efisien 1.05</p>
            </div>

            {/* Box 3: Panen */}
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col justify-between">
              <div>
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-2 shadow-sm">
                  <Fish className="h-4 w-4" />
                </div>
                <p className="text-xs font-bold uppercase text-emerald-800 tracking-wide">Estimasi Tonase Panen</p>
                <p className="text-xl font-extrabold text-emerald-800 mt-1">
                  ~{formatNumber(calculations.harvestTonnageKg)} kg
                </p>
              </div>
              <p className="text-[11px] text-gray-500 mt-2">~{formatNumber(calculations.harvestedFish)} ekor hidup (SR 90%)</p>
            </div>

            {/* Box 4: Omset */}
            <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 flex flex-col justify-between">
              <div>
                <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center mb-2 shadow-sm">
                  <TrendingUp className="h-4 w-4" />
                </div>
                <p className="text-xs font-bold uppercase text-purple-800 tracking-wide">Proyeksi Omset Panen</p>
                <p className="text-xl font-extrabold text-purple-900 mt-1">
                  {formatCurrency(calculations.estimatedGrossRevenue)}
                </p>
              </div>
              <p className="text-[11px] text-gray-500 mt-2">Acuan harga konsumsi Rp 23.000/kg</p>
            </div>
          </div>

          {/* CTA Redirect to Order */}
          <div className="pt-2">
            <button
              onClick={handleOrderRedirect}
              className="w-full btn btn-primary py-3.5 text-sm sm:text-base font-bold shadow-lg shadow-primary-600/30 flex items-center justify-center space-x-2 transition-all hover:scale-[1.01]"
            >
              <Package className="h-5 w-5" />
              <span>Pesan {formatNumber(calculations.qty)} Ekor Bibit ({selectedSize} cm) Sekarang</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <p className="text-center text-[11px] text-gray-400 mt-2">
              Jumlah dan ukuran di atas akan otomatis terisi di halaman formulir pemesanan.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AquacultureCalculator;
