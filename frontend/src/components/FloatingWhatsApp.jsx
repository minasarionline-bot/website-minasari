import { useState } from 'react';
import { useQuery } from 'react-query';
import { settingsAPI } from '../utils/api';
import { MessageCircle, X, Sparkles } from 'lucide-react';

const FloatingWhatsApp = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { data: settingsData } = useQuery('site-settings', settingsAPI.get, {
    staleTime: 1000 * 60 * 10
  });

  const settings = settingsData?.data?.data || {};
  const rawPhone = settings.contact_whatsapp || '081234567890';
  const cleanPhone = rawPhone.replace(/\D/g, '').replace(/^0/, '62');

  const defaultMessage = encodeURIComponent(
    'Halo Admin Pokdakan Mina Sari, saya tertarik dengan bibit lele mutiara dan ingin konsultasi mengenai ketersediaan stok & pemesanan.'
  );
  const waUrl = `https://wa.me/${cleanPhone}?text=${defaultMessage}`;

  return (
    <div className="fixed bottom-6 right-6 z-40 print:hidden flex flex-col items-end">
      {/* Pop-up bubble prompt */}
      {isOpen && (
        <div className="mb-3 w-72 sm:w-80 rounded-2xl bg-white shadow-2xl border border-gray-100 p-4 animate-scaleUp text-gray-800">
          <div className="flex items-start justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center space-x-2.5">
              <div className="relative">
                <div className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white"></span>
              </div>
              <div>
                <p className="font-bold text-sm text-gray-900 leading-tight">Admin Pokdakan Mina Sari</p>
                <p className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Online - Siap Melayani
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="py-3 text-xs text-gray-600 leading-relaxed space-y-2">
            <p>
              👋 Ada pertanyaan mengenai <strong>ukuran bibit</strong>, <strong>ongkos kirim</strong>, atau <strong>jadwal tebar</strong>?
            </p>
            <p className="text-[11px] text-gray-500 bg-gray-50 p-2 rounded-xl border border-gray-100">
              Tim Pokdakan siap membantu konsultasi budidaya lele Anda langsung via WhatsApp.
            </p>
          </div>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full btn bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 rounded-xl shadow-md flex items-center justify-center space-x-2 transition-all hover:scale-[1.02]"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Mulai Chat WhatsApp</span>
          </a>
        </div>
      )}

      {/* Floating button */}
      <div className="flex items-center space-x-2">
        {!isOpen && (
          <button
            onClick={() => setIsOpen(true)}
            className="hidden sm:inline-flex items-center space-x-1.5 bg-white text-gray-700 text-xs font-semibold px-3 py-2 rounded-full shadow-lg border border-gray-200 hover:bg-gray-50 transition-all hover:scale-105"
          >
            <Sparkles className="h-3.5 w-3.5 text-secondary-500" />
            <span>Tanya Admin Bibit Lele</span>
          </button>
        )}

        <button
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Chat WhatsApp"
          className="relative w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shadow-xl shadow-emerald-600/30 transition-all duration-300 hover:scale-110 active:scale-95"
        >
          {isOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <>
              <MessageCircle className="h-7 w-7" />
              {/* Green ping animation */}
              <span className="absolute -top-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-white"></span>
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default FloatingWhatsApp;
