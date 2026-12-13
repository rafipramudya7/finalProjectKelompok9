import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatRupiah } from '../lib/api';

export interface SahamChartPoint {
  tanggal: string;
  harga: number;
}

interface SahamChartProps {
  kode: string;
  points: SahamChartPoint[];
  isMerah: boolean;
  height?: number;
}

export function SahamChart({ kode, points, isMerah, height = 280 }: SahamChartProps) {
  if (points.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-dashed border-[#E7DCC6] bg-[#FFFDF4] px-4 text-center text-sm text-[#6B6257]"
        style={{ height }}
      >
        Belum ada data histori harga untuk {kode}.
      </div>
    );
  }

  const stroke = isMerah ? '#DC2626' : '#16A34A';
  const fill = isMerah ? '#FEE2E2' : '#DCFCE7';

  return (
    <div aria-label={`Grafik harga ${kode} satu bulan terakhir`} role="img">
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={points} margin={{ top: 12, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid stroke="#EFE6D5" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="tanggal"
            tick={{ fontSize: 11, fill: '#6B6257' }}
            tickFormatter={(value: string) =>
              new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
              })
            }
            tickLine={false}
            axisLine={{ stroke: '#E7DCC6' }}
            minTickGap={24}
            interval="preserveStartEnd"
          />
          <YAxis
            width={72}
            domain={['auto', 'auto']}
            tick={{ fontSize: 11, fill: '#6B6257' }}
            tickFormatter={(value: number) => `Rp ${value.toLocaleString('id-ID')}`}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            formatter={(value) => [formatRupiah(Number(value)), 'Harga']}
            labelFormatter={(label) =>
              new Date(`${String(label)}T00:00:00`).toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })
            }
            contentStyle={{
              border: '1px solid #E7DCC6',
              borderRadius: 12,
              boxShadow: '0 4px 12px rgba(35, 31, 26, 0.08)',
            }}
          />
          <Area
            type="stepAfter"
            dataKey="harga"
            name={kode}
            stroke={stroke}
            strokeWidth={2.5}
            fill={fill}
            fillOpacity={0.75}
            activeDot={{ r: 5, strokeWidth: 0, fill: stroke }}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
