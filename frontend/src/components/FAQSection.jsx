import { useState } from 'react';
import { HelpCircle, ChevronDown, CheckCircle2 } from 'lucide-react';

const faqs = [
  {
    q: 'Berapa minimal jumlah pemesanan bibit lele di Mina Sari?',
    a: 'Minimal pemesanan adalah 3.000 ekor. Batasan ini dirancang untuk memastikan efisiensi ruang kemasan jeriken/kantong beroksigen standar dan menjaga stabilitas daya hidup benih selama proses pengantaran.'
  },
  {
    q: 'Apakah ada garansi benih hidup saat pengiriman sampai ke kolam?',
    a: 'Tentu. Pokdakan Mina Sari menerapkan standar bio-security dan pengemasan beroksigen murni. Kami selalu menambahkan ekstra benih (bonus cadangan 2-5%) pada setiap pesanan. Jika ada kendala kematian abnormal saat pengiriman, sertakan video unboxing untuk klaim kompensasi.'
  },
  {
    q: 'Wilayah mana saja yang dijangkau pengiriman?',
    a: 'Kami melayani pengiriman ke berbagai kabupaten/kota di Jawa Tengah dan sekitarnya menggunakan armada roda dua khusus pengiriman benih maupun mobil pick-up. Anda juga sangat dipersilakan datang dan mengambil bibit langsung di fasilitas kolam kami.'
  },
  {
    q: 'Bagaimana langkah aklimatisasi awal saat benih baru tiba?',
    a: 'Apungkan wadah benih di kolam selama 15-20 menit agar suhu air seimbang. Campurkan air kolam secara bertahap ke dalam wadah benih, kemudian biarkan bibit berenang keluar sendiri ke kolam. Jangan beri pakan pada 12-24 jam pertama agar bibit tidak kembung dan dapat beradaptasi.'
  },
  {
    q: 'Bagaimana metode pembayaran dan proses verifikasinya?',
    a: 'Pembayaran dilakukan melalui Transfer Bank BCA (dengan kode unik 3 digit otomatis) yang mendukung transfer sesama BCA, Virtual Account / E-Wallet, maupun transfer dari bank lain. Setelah Anda mengunggah bukti transfer melalui halaman pembayaran, admin kami akan mencocokkan dan memperbarui status pesanan menjadi Lunas (PAID).'
  }
];

const FAQSection = () => {
  const [openIndex, setOpenIndex] = useState(0); // first item open by default

  const toggle = (idx) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section className="py-20 bg-gray-50/70 border-t border-gray-100">
      <div className="container-custom max-w-4xl">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs uppercase font-bold text-primary-600 tracking-wider bg-primary-100/60 px-3.5 py-1 rounded-full border border-primary-200/50">
            Pusat Informasi
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-3 mb-3">
            Pertanyaan yang Sering Diajukan
          </h2>
          <p className="text-gray-600 text-sm sm:text-base">
            Pelajari hal penting seputar pemesanan, pengiriman, dan panduan tebar benih lele mutiara.
          </p>
        </div>

        <div className="space-y-3.5">
          {faqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className={`rounded-2xl border transition-all duration-200 overflow-hidden bg-white ${
                  isOpen
                    ? 'border-primary-300 shadow-md ring-1 ring-primary-100'
                    : 'border-gray-200 hover:border-gray-300 shadow-sm'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  className="w-full py-4 px-6 text-left flex items-center justify-between gap-4 font-bold text-gray-900 transition-colors"
                >
                  <span className="text-sm sm:text-base flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg bg-primary-50 text-primary-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                      Q{idx + 1}
                    </span>
                    {item.q}
                  </span>
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180 bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </div>
                </button>

                {isOpen && (
                  <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-gray-600 leading-relaxed border-t border-gray-100/60 bg-gray-50/40">
                    <p>{item.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
