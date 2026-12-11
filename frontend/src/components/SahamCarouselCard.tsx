import React from 'react';
import { Link } from 'react-router-dom';
import type { DashboardSummary } from '../types/contracts';

interface SahamCarouselCardProps {
  portofolio: DashboardSummary['portofolioSahamAktif'];
  totalNilaiPortofolio: number;
  selectedIndex: number;
  onChangeIndex: (newIndex: number) => void;
}

const formatRupiah = (nilai: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(nilai);

export const SahamCarouselCard: React.FC<SahamCarouselCardProps> = ({
  portofolio,
  totalNilaiPortofolio,
  selectedIndex,
  onChangeIndex,
}) => {
  if (!portofolio || portofolio.length === 0) {
    return (
      <div className="bg-white border border-[#E7DCC6] rounded-2xl shadow-sm p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/sprites/semanggi-pot.jpg"
              alt="Portofolio Saham"
              className="w-8 h-8 rounded-lg object-cover border border-[#E7DCC6]"
            />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6257]">
              Portofolio Saham IDX
            </span>
          </div>
          <p className="text-2xl font-extrabold text-[#231F1A] tabular-nums mt-2">
            {formatRupiah(0)}
          </p>
          <p className="text-xs text-[#6B6257] mt-1">
            Belum ada lot saham aktif yang dimiliki.
          </p>
        </div>
        <Link
          to="/investasi"
          className="mt-4 inline-flex items-center justify-center bg-[#F5B700] hover:bg-[#E5A800] text-[#231F1A] font-semibold text-xs px-3 py-2 rounded-xl transition"
        >
          Mulai Beli Saham →
        </Link>
      </div>
    );
  }

  const safeIndex =
    selectedIndex >= 0 && selectedIndex < portofolio.length ? selectedIndex : 0;
  const activeStock = portofolio[safeIndex];
  const isDailyRed = activeStock.persenPerubahan < 0;
  const isProfit = activeStock.profitLossRp >= 0;

  const handlePrev = () => {
    const prev = (safeIndex - 1 + portofolio.length) % portofolio.length;
    onChangeIndex(prev);
  };

  const handleNext = () => {
    const next = (safeIndex + 1) % portofolio.length;
    onChangeIndex(next);
  };

  return (
    <div
      className={`rounded-2xl shadow-sm p-5 border transition-colors flex flex-col justify-between ${
        isDailyRed
          ? 'bg-red-50/70 border-red-300'
          : 'bg-white border-[#E7DCC6]'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/assets/sprites/semanggi-pot.jpg"
              alt="Saham"
              className="w-7 h-7 rounded-lg object-cover border border-[#E7DCC6] shrink-0"
            />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6257] truncate">
              Saham ({safeIndex + 1}/{portofolio.length})
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              disabled={portofolio.length <= 1}
              aria-label="Saham sebelumnya"
              className="w-7 h-7 rounded-lg border border-[#E7DCC6] bg-white hover:bg-[#FAF5E8] disabled:opacity-40 text-[#231F1A] font-bold text-xs flex items-center justify-center transition"
            >
              &lt;
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={portofolio.length <= 1}
              aria-label="Saham berikutnya"
              className="w-7 h-7 rounded-lg border border-[#E7DCC6] bg-white hover:bg-[#FAF5E8] disabled:opacity-40 text-[#231F1A] font-bold text-xs flex items-center justify-center transition"
            >
              &gt;
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <Link
            to={`/saham/${encodeURIComponent(activeStock.kode)}`}
            className="font-extrabold text-lg text-[#231F1A] hover:underline"
          >
            {activeStock.kode.replace('.JK', '')}{' '}
            <span className="text-xs font-medium text-[#6B6257]">
              ({activeStock.jumlahLot} Lot)
            </span>
          </Link>
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full tabular-nums ${
              isDailyRed
                ? 'bg-[#FEE2E2] text-[#DC2626]'
                : 'bg-[#DCFCE7] text-[#15803D]'
            }`}
          >
            {activeStock.persenPerubahan >= 0 ? '+' : ''}
            {activeStock.persenPerubahan.toFixed(2)}%
          </span>
        </div>

        <p className="text-xs text-[#6B6257] truncate">{activeStock.nama}</p>

        <p className="text-xl font-extrabold text-[#231F1A] tabular-nums mt-2">
          {formatRupiah(activeStock.nilaiPasar)}
        </p>

        {portofolio.length > 1 && (
          <div className="flex items-center gap-1.5 mt-2">
            {portofolio.map((item, idx) => (
              <button
                key={item.sahamId}
                type="button"
                onClick={() => onChangeIndex(idx)}
                aria-label={`Pilih ${item.kode}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === safeIndex
                    ? 'w-5 bg-[#F5B700]'
                    : 'w-1.5 bg-[#E7DCC6] hover:bg-[#6B6257]'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mt-3 pt-2.5 border-t border-[#E7DCC6] flex items-center justify-between text-xs">
        <span className="text-[#6B6257]">
          Total:{' '}
          <strong className="text-[#231F1A] tabular-nums">
            {formatRupiah(totalNilaiPortofolio)}
          </strong>
        </span>
        <span
          className={`font-bold tabular-nums ${
            isProfit ? 'text-[#16A34A]' : 'text-[#DC2626]'
          }`}
        >
          {isProfit ? '+' : ''}
          {activeStock.profitLossPersen.toFixed(2)}% P/L
        </span>
      </div>
    </div>
  );
};