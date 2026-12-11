import React from 'react';
import { Link } from 'react-router-dom';
import type { DashboardSummary } from '../types/contracts';

interface RedAlertBannerProps {
  adaSahamMerah: boolean;
  sahamMerahHariIni: DashboardSummary['sahamMerahHariIni'];
}

const formatRupiah = (nilai: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(nilai);

export const RedAlertBanner: React.FC<RedAlertBannerProps> = ({
  adaSahamMerah,
  sahamMerahHariIni,
}) => {
  if (!adaSahamMerah || sahamMerahHariIni.length === 0) {
    return null;
  }

  return (
    <div
      role="alert"
      className="bg-[#DC2626] text-white rounded-xl border-2 border-red-300 shadow-sm p-4"
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-start gap-3">
          <img
            src="/assets/sprites/alarm-merah.jpg"
            alt="Alarm Merah"
            className="w-10 h-10 rounded-lg object-cover border border-red-200 animate-pulse shrink-0"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold tracking-wide uppercase text-sm">
                Peringatan Saham Merah Hari Ini ({sahamMerahHariIni.length} Emiten Turun)
              </span>
              <span className="text-xs bg-white text-[#DC2626] font-bold px-2 py-0.5 rounded-full animate-pulse">
                LIVE ALERT
              </span>
            </div>
            <p className="text-sm text-red-100 mt-1">
              Terdeteksi penurunan harga pasar pada saham berikut. Segera evaluasi posisi portofolio Anda.
            </p>
          </div>
        </div>

        <Link
          to="/investasi"
          className="self-start md:self-center shrink-0 bg-white text-[#DC2626] hover:bg-red-50 font-semibold text-xs px-3.5 py-2 rounded-lg transition"
        >
          Cek Portofolio →
        </Link>
      </div>

      <div className="mt-3 pt-3 border-t border-red-400/50 flex flex-wrap gap-2">
        {sahamMerahHariIni.map((saham) => (
          <Link
            key={saham.sahamId}
            to={`/saham/${encodeURIComponent(saham.kode)}`}
            className="inline-flex items-center gap-2 bg-red-900/50 hover:bg-red-900/70 border border-red-300/40 rounded-lg px-3 py-1.5 text-xs transition"
          >
            <span className="font-bold">{saham.kode.replace('.JK', '')}</span>
            <span className="tabular-nums text-red-100">
              {formatRupiah(saham.hargaTerakhir)}
            </span>
            <span className="font-bold bg-white text-[#DC2626] px-1.5 py-0.5 rounded tabular-nums">
              {saham.persenPerubahan.toFixed(2)}%
            </span>
            {saham.dimilikiDiPortofolio && (
              <span className="text-[11px] bg-amber-300 text-[#231F1A] font-semibold px-1.5 py-0.5 rounded">
                Punya {saham.jumlahLot} Lot
              </span>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
};