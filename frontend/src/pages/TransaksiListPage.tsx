import { Link } from 'react-router-dom';
import { KoinEmasSprite } from '../components/PixelIcons';

export function TransaksiListPage() {
  return (
    <div className="rounded-2xl border border-[#E7DCC6] bg-white p-8 shadow-sm">
      <div className="flex items-center gap-3">
        <KoinEmasSprite className="h-10 w-10" />
        <div>
          <span className="inline-block rounded-full bg-[#FEF3C7] px-3 py-0.5 text-xs font-bold text-[#92400E]">
            Halaman Anggota 2
          </span>
          <h1 className="mt-1 text-xl font-bold text-[#231F1A]">
            Daftar &amp; Catat Transaksi Keuangan
          </h1>
        </div>
      </div>
      <p className="mt-3 text-sm text-[#6B6257]">
        Halaman ini dikerjakan oleh Anggota 2 (Pencarian, filter multi-kriteria, pagination,
        Pengeluaran, Pemasukan Dadakan, dan Alarm Over-Budget).
      </p>
      <Link
        to="/periode"
        className="mt-4 inline-block text-sm font-semibold text-[#B45309] hover:underline"
      >
        ← Kembali ke Periode Bulanan
      </Link>
    </div>
  );
}
