import { KeyboardEvent } from 'react';
import {
  CloverPixelSprite,
  GiantGoldCoinSprite,
  MiniGoldCoinSprite,
  PixelSparkleIcon,
  WelcomePiggySprite,
} from './PixelIcons';

interface WelcomeHeroProps {
  onEnterDashboard: () => void;
}

export function WelcomeHero({ onEnterDashboard }: WelcomeHeroProps) {
  function handleKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onEnterDashboard();
    }
  }

  return (
    <section
      role="button"
      tabIndex={0}
      onClick={onEnterDashboard}
      onKeyDown={handleKeyDown}
      aria-label="Klik banner untuk masuk ke Dashboard Utama SakuSangu"
      className="group relative flex min-h-[calc(100vh-64px)] w-full cursor-pointer select-none flex-col items-center justify-between overflow-hidden bg-[#FFF6DE] pt-10 text-center md:pt-14"
    >
      {/* Latar Belakang Wave Sunset Berlapis (Sesuai Mockup Welcome) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 760"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id="topLeftSunGlow" cx="12%" cy="15%" r="55%">
            <stop offset="0%" stopColor="#FFE174" />
            <stop offset="60%" stopColor="#FFF0B4" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFF6DE" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1440" height="760" fill="#FFF6DE" />
        <rect width="1440" height="760" fill="url(#topLeftSunGlow)" />

        {/* Gelombang Persik & Oranye Sisi Kiri */}
        <path
          d="M0 320 C 190 365, 290 525, 580 570 C 890 615, 1180 410, 1440 245 L 1440 760 L 0 760 Z"
          fill="#F9C17B"
          opacity="0.72"
        />
        <path
          d="M0 400 C 215 445, 315 615, 625 655 C 940 695, 1170 435, 1440 275 L 1440 760 L 0 760 Z"
          fill="#F5A664"
          opacity="0.88"
        />
        <path
          d="M0 515 C 210 545, 305 685, 585 715 C 885 745, 1140 500, 1440 360 L 1440 760 L 0 760 Z"
          fill="#EF8D54"
          opacity="0.78"
        />

        {/* Pita Wave Coral, Kuning Emas, & Hijau Mint-Teal (Sisi Kanan Bawah) */}
        <path
          d="M1440 235 C 1220 265, 1085 450, 825 565 C 580 672, 340 660, 130 760 L 1440 760 Z"
          fill="#EC775A"
        />
        <path
          d="M1440 345 C 1230 355, 1080 510, 835 615 C 615 708, 390 705, 210 760 L 1440 760 Z"
          fill="#ECC461"
        />
        <path
          d="M1440 445 C 1245 445, 1110 565, 895 660 C 715 738, 520 738, 345 760 L 1440 760 Z"
          fill="#97C993"
        />
        <path
          d="M1440 515 C 1275 510, 1160 605, 975 695 C 825 760, 680 755, 540 760 L 1440 760 Z"
          fill="#3E9E89"
        />

        {/* Jari-jari Lengkungan Segar di Pinggir Bawah Tengah */}
        <path
          d="M190 760 C 315 620, 445 555, 595 570 C 480 620, 395 685, 325 760 Z"
          fill="#FFF0B8"
          opacity="0.35"
        />
      </svg>

      {/* Bintang Sparkle Pixel Tersebar */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="animate-sparkle-twinkle absolute left-[16%] top-[34%]">
          <PixelSparkleIcon className="h-5 w-5" />
        </div>
        <div
          className="animate-sparkle-twinkle absolute left-[11%] top-[44%]"
          style={{ animationDelay: '0.7s' }}
        >
          <PixelSparkleIcon className="h-3.5 w-3.5" />
        </div>
        <div
          className="animate-sparkle-twinkle absolute left-[14%] bottom-[22%]"
          style={{ animationDelay: '1.3s' }}
        >
          <PixelSparkleIcon className="h-4 w-4" />
        </div>
        <div
          className="animate-sparkle-twinkle absolute right-[13%] top-[36%]"
          style={{ animationDelay: '0.4s' }}
        >
          <PixelSparkleIcon className="h-4 w-4" />
        </div>
        <div
          className="animate-sparkle-twinkle absolute right-[19%] bottom-[28%]"
          style={{ animationDelay: '1.1s' }}
        >
          <PixelSparkleIcon className="h-5 w-5" />
        </div>
        <div
          className="animate-sparkle-twinkle absolute right-[14%] bottom-[14%]"
          style={{ animationDelay: '1.7s' }}
        >
          <PixelSparkleIcon className="h-3.5 w-3.5" />
        </div>
      </div>

      {/* Judul & Subjudul di Tengah Atas */}
      <div className="relative z-10 mx-auto max-w-3xl px-4">
        <h1 className="text-3xl font-extrabold uppercase tracking-tight text-[#3B1E0D] sm:text-4xl md:text-[42px] md:leading-tight">
          SAKUSANGU: TABUNG &amp; INVESTASI
        </h1>
        <p className="mt-2 text-lg font-extrabold text-[#3B1E0D] sm:text-2xl">
          Mulai Catat Sangu &amp; Celenganmu!
        </p>
        <p className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#4A2B18] transition-transform duration-200 group-hover:translate-y-0.5 sm:text-base">
          <span>Klik banner untuk masuk ke Dashboard Utama</span>
          <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
        </p>
      </div>

      {/* Panggung Karakter Pixel di Bagian Bawah Banner */}
      <div className="relative z-10 mt-6 flex w-full max-w-3xl flex-col items-center justify-end px-4 pt-4">
        {/* Glow Emas Halus di Belakang Koin */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-2 h-44 w-44 rounded-full bg-[#FFE675]/60 blur-2xl"
        />

        {/* Daun Semanggi Mengambang + Jejak Angin */}
        <div
          aria-hidden="true"
          className="animate-clover-drift pointer-events-none absolute left-[12%] top-[24%] sm:left-[22%]"
        >
          <CloverPixelSprite className="h-11 w-11 sm:h-14 sm:w-14" />
        </div>
        <div
          aria-hidden="true"
          className="animate-clover-drift pointer-events-none absolute bottom-10 left-[6%] sm:left-[14%]"
          style={{ animationDelay: '1.2s' }}
        >
          <CloverPixelSprite className="h-9 w-9 sm:h-11 sm:w-11" />
        </div>
        <div
          aria-hidden="true"
          className="animate-clover-drift pointer-events-none absolute right-[14%] top-[10%] sm:right-[23%]"
          style={{ animationDelay: '0.6s' }}
        >
          <CloverPixelSprite className="h-10 w-10 sm:h-12 sm:w-12" />
        </div>
        <div
          aria-hidden="true"
          className="animate-clover-drift pointer-events-none absolute bottom-12 right-[10%] sm:right-[18%]"
          style={{ animationDelay: '1.8s' }}
        >
          <CloverPixelSprite className="h-11 w-11 sm:h-14 sm:w-14" />
        </div>

        {/* Koin Raksasa Berlogo Babi Mengambang di Atas Celengan */}
        <div className="relative flex flex-col items-center">
          <div className="animate-coin-bob relative z-20 -mb-3 transition-transform duration-300 group-hover:translate-y-2">
            <GiantGoldCoinSprite className="h-28 w-28 drop-shadow-[0_6px_12px_rgba(217,119,6,0.28)] sm:h-36 sm:w-36" />
          </div>

          {/* Koin Mini Terbang di Kanan Slot */}
          <div
            aria-hidden="true"
            className="animate-coin-mini pointer-events-none absolute -right-12 top-16 z-20 sm:-right-16"
          >
            <MiniGoldCoinSprite className="h-7 w-7 sm:h-9 sm:w-9" />
          </div>
          <div
            aria-hidden="true"
            className="animate-coin-mini pointer-events-none absolute -right-5 top-28 z-20 sm:-right-7"
            style={{ animationDelay: '0.9s' }}
          >
            <MiniGoldCoinSprite className="h-6 w-6 sm:h-8 sm:w-8" />
          </div>

          {/* Sparkles di sekitar koin */}
          <div
            aria-hidden="true"
            className="animate-sparkle-twinkle pointer-events-none absolute -left-8 top-12"
          >
            <PixelSparkleIcon className="h-4 w-4" />
          </div>
          <div
            aria-hidden="true"
            className="animate-sparkle-twinkle pointer-events-none absolute -left-5 top-28"
            style={{ animationDelay: '0.8s' }}
          >
            <PixelSparkleIcon className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* Maskot Celengan Babi Pixel (Gerak Halus & Bersih Tanpa Tombol) */}
        <div className="animate-piggy-gentle relative z-10 -mb-1 transition-transform duration-300 group-hover:scale-[1.03]">
          <WelcomePiggySprite className="h-auto w-56 sm:w-72 md:w-80" />
        </div>
      </div>
    </section>
  );
}
