import { Link, useParams } from 'react-router-dom';
import { SemanggiSprite } from '../components/PixelIcons';

export function SahamDetailPage() {
  const { kode } = useParams();

  return (
    <div className="rounded-2xl border border-[#E7DCC6] bg-white p-8 shadow-sm">
      <div className="flex items-center gap-3">
        <SemanggiSprite className="h-10 w-10" />
        <div>
          <span className="inline-block rounded-full bg-[#FEF3C7] px-3 py-0.5 text-xs font-bold text-[#92400E]">
            Halaman Anggota 4
          </span>
          <h1 className="mt-1 text-xl font-bold text-[#231F1A]">
            Detail &amp; Grafik Saham IDX: {kode || 'BBCA.JK'}
          </h1>
        </div>
      </div>
      <p className="mt-3 text-sm text-[#6B6257]">
        Halaman ini dikerjakan oleh Anggota 4 (Grafik pergerakan harga 1 bulan terakhir via
        yahoo-finance2 dengan tipe tangga stepAfter).
      </p>
      <Link
        to="/investasi"
        className="mt-4 inline-block text-sm font-semibold text-[#B45309] hover:underline"
      >
        ← Kembali ke Investasi
      </Link>
    </div>
  );
}
