import { Link } from 'react-router-dom';
import { HeroSceneSprite } from '../components/PixelIcons';

export function DashboardPage() {
  return (
    <div className="rounded-2xl border border-[#EBD89B] bg-[#FFFDF4] p-8 shadow-sm">
      <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
        <div className="space-y-3">
          <span className="inline-block rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#92400E]">
            Halaman Anggota 5 — Dashboard Monitoring
          </span>
          <h1 className="text-2xl font-extrabold text-[#231F1A]">
            Dashboard Monitoring SakuSangu
          </h1>
          <p className="max-w-xl text-sm text-[#6B6257]">
            Pondasi frontend &amp; backend sudah siap. Anggota 5 akan melengkapi halaman ini dengan
            Banner Merah Menyala, Kartu Saham IDX Geser, Pie Chart Alokasi, dan Auto-Polling 10 detik.
          </p>
          <div className="pt-2">
            <Link
              to="/periode"
              className="inline-flex items-center rounded-xl bg-[#F5B700] px-4 py-2 text-sm font-semibold text-[#231F1A] hover:bg-[#E5A800]"
            >
              Kelola Periode &amp; Alokasi →
            </Link>
          </div>
        </div>
        <HeroSceneSprite />
      </div>
    </div>
  );
}
