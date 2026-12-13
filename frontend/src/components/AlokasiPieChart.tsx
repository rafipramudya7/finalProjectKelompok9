import React from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import type { DashboardSummary } from '../types/contracts';
import { PriceTagBadge } from './PriceTagBadge';

interface AlokasiPieChartProps {
  alokasiProgress: NonNullable<DashboardSummary['periodeAktif']>['alokasiProgress'];
  periodeAktifId?: number | null;
}

const formatRupiah = (nilai: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(nilai);

export const AlokasiPieChart: React.FC<AlokasiPieChartProps> = ({
  alokasiProgress,
  periodeAktifId,
}) => {
  if (!alokasiProgress || alokasiProgress.length === 0) {
    return (
      <div className="bg-white border border-[#E7DCC6] rounded-2xl shadow-sm p-5 flex flex-col items-center justify-center min-h-[280px] text-center">
        <p className="text-sm font-semibold text-[#231F1A]">
          Belum Ada Alokasi Kategori
        </p>
        <p className="text-xs text-[#6B6257] mt-1 max-w-xs">
          Atur pembagian anggaran pada periode aktif untuk melihat proporsi pengeluaran tiap kategori.
        </p>
        <Link
          to={periodeAktifId ? `/periode/${periodeAktifId}` : '/periode'}
          className="mt-4 inline-flex items-center bg-[#F5B700] hover:bg-[#E5A800] text-[#231F1A] font-semibold text-xs px-4 py-2 rounded-xl transition"
        >
          {periodeAktifId ? 'Atur Alokasi Sekarang →' : 'Kelola Periode Bulanan →'}
        </Link>
      </div>
    );
  }

  const chartData = alokasiProgress.map((item) => ({
    name: item.kategoriNama,
    value: item.batasAlokasi,
    terpakai: item.terpakai,
    persenTerpakai: item.persenTerpakai,
    isOverBudget: item.isOverBudget,
    warna: item.warna || '#F5B700',
  }));

  return (
    <div className="bg-white border border-[#E7DCC6] rounded-2xl shadow-sm p-5">
      <div className="mb-3">
        <h3 className="text-base font-bold text-[#231F1A]">
          Diagram Alokasi Anggaran
        </h3>
        <p className="text-xs text-[#6B6257]">
          Proporsi pos anggaran & tingkat pemakaian bulan aktif
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={84}
                paddingAngle={3}
              >
                {chartData.map((entry, idx) => (
                  <Cell
                    key={`cell-${idx}`}
                    fill={entry.isOverBudget ? '#DC2626' : entry.warna}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, _name, item) => {
                  const numVal = typeof value === 'number' ? value : Number(value ?? 0);
                  const payload = item?.payload as
                    | { name?: string; terpakai?: number }
                    | undefined;
                  return [
                    `${formatRupiah(numVal)} (Terpakai: ${formatRupiah(
                      payload?.terpakai ?? 0
                    )})`,
                    payload?.name ?? 'Kategori',
                  ];
                }}
                contentStyle={{
                  backgroundColor: '#FFFDF4',
                  borderColor: '#E7DCC6',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
          {alokasiProgress.map((item) => {
            const badgeVariant = item.isOverBudget
              ? 'danger'
              : item.persenTerpakai >= 80
              ? 'amber'
              : 'success';

            return (
              <div
                key={item.alokasiId}
                className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#FAF5E8]/70 border border-[#E7DCC6]/70"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-sm shrink-0"
                    style={{
                      backgroundColor: item.isOverBudget ? '#DC2626' : item.warna,
                    }}
                  />
                  <div className="truncate">
                    <p className="text-xs font-semibold text-[#231F1A] truncate">
                      {item.kategoriNama}
                    </p>
                    <p className="text-[11px] text-[#6B6257] tabular-nums">
                      {formatRupiah(item.terpakai)} / {formatRupiah(item.batasAlokasi)}
                    </p>
                  </div>
                </div>

                <PriceTagBadge
                  variant={badgeVariant}
                  size="sm"
                  className="shrink-0 tabular-nums"
                >
                  {item.persenTerpakai.toFixed(0)}%
                </PriceTagBadge>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};