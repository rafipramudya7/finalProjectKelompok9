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
      className="group relative flex min-h-screen w-full cursor-pointer select-none flex-col items-center justify-between overflow-hidden bg-[#299AE8] pt-28 text-center sm:pt-28 md:pt-32"
    >
      {/* Latar Belakang Dunia Pixel Hutan & Platform (Bebas Teks) */}
      <img
        src="/assets/sprites/welcome-bg-pixel.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-bottom"
      />

      {/* Bintang Sparkle Pixel di Langit */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="animate-sparkle-twinkle absolute left-[24%] top-[28%]">
          <PixelSparkleIcon className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
        <div
          className="animate-sparkle-twinkle absolute right-[25%] top-[26%]"
          style={{ animationDelay: '0.6s' }}
        >
          <PixelSparkleIcon className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
        <div
          className="animate-sparkle-twinkle absolute left-[34%] top-[44%]"
          style={{ animationDelay: '1.2s' }}
        >
          <PixelSparkleIcon className="h-3.5 w-3.5" />
        </div>
        <div
          className="animate-sparkle-twinkle absolute right-[33%] top-[42%]"
          style={{ animationDelay: '1.6s' }}
        >
          <PixelSparkleIcon className="h-3.5 w-3.5" />
        </div>
      </div>

      {/* Koin Emas & Semanggi Mengambang di Atas Platform Hutan */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="animate-coin-mini absolute left-[12%] top-[44%] sm:left-[18%]">
          <MiniGoldCoinSprite className="h-8 w-8 drop-shadow-[0_4px_6px_rgba(30,20,11,0.28)] sm:h-11 sm:w-11" />
        </div>
        <div
          className="animate-coin-mini absolute left-[28%] top-[36%] hidden sm:block"
          style={{ animationDelay: '0.5s' }}
        >
          <MiniGoldCoinSprite className="h-9 w-9 drop-shadow-[0_4px_6px_rgba(30,20,11,0.28)] sm:h-11 sm:w-11" />
        </div>
        <div
          className="animate-coin-mini absolute right-[13%] top-[47%] sm:right-[19%]"
          style={{ animationDelay: '0.9s' }}
        >
          <MiniGoldCoinSprite className="h-8 w-8 drop-shadow-[0_4px_6px_rgba(30,20,11,0.28)] sm:h-11 sm:w-11" />
        </div>
        <div
          className="animate-coin-mini absolute right-[30%] top-[40%] hidden sm:block"
          style={{ animationDelay: '1.3s' }}
        >
          <MiniGoldCoinSprite className="h-9 w-9 drop-shadow-[0_4px_6px_rgba(30,20,11,0.28)] sm:h-11 sm:w-11" />
        </div>

        <div className="animate-clover-drift absolute bottom-[34%] left-[21%] hidden md:block">
          <CloverPixelSprite className="h-10 w-10 drop-shadow-[0_4px_6px_rgba(22,56,20,0.25)]" />
        </div>
        <div
          className="animate-clover-drift absolute bottom-[36%] right-[21%] hidden md:block"
          style={{ animationDelay: '1.1s' }}
        >
          <CloverPixelSprite className="h-10 w-10 drop-shadow-[0_4px_6px_rgba(22,56,20,0.25)]" />
        </div>
      </div>

      {/* Judul & Subjudul di Tengah Atas Langit Biru */}
      <div className="relative z-10 mx-auto max-w-3xl px-4">
        <h1 className="text-3xl font-extrabold uppercase tracking-tight text-[#1E140B] drop-shadow-[0_2px_0_rgba(255,255,255,0.75)] sm:text-4xl md:text-[44px] md:leading-tight">
          SAKUSANGU: TABUNG &amp; INVESTASI
        </h1>
        <p className="mt-2 text-lg font-extrabold text-[#1E140B] drop-shadow-[0_2px_0_rgba(255,255,255,0.7)] sm:text-2xl">
          Mulai Catat Sangu &amp; Celenganmu!
        </p>
        <p className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-bold text-[#1E140B] drop-shadow-[0_1.5px_0_rgba(255,255,255,0.75)] transition-transform duration-200 group-hover:translate-y-0.5 sm:text-base">
          <span>Klik banner untuk masuk ke Dashboard Utama</span>
          <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
        </p>
      </div>

      {/* Panggung Celengan Babi di Atas Rumput Hutan Pixel */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center justify-end px-4 pb-[13vh] sm:pb-[14vh] md:pb-[15vh]">
        {/* Koin Raksasa Mengambang di Atas Celengan */}
        <div className="relative flex flex-col items-center">
          <div className="animate-coin-bob relative z-20 -mb-2 transition-transform duration-300 group-hover:translate-y-2">
            <GiantGoldCoinSprite className="h-24 w-24 drop-shadow-[0_8px_14px_rgba(30,20,11,0.3)] sm:h-32 sm:w-32" />
          </div>

          <div
            aria-hidden="true"
            className="animate-sparkle-twinkle pointer-events-none absolute -left-8 top-10"
          >
            <PixelSparkleIcon className="h-4 w-4" />
          </div>
          <div
            aria-hidden="true"
            className="animate-sparkle-twinkle pointer-events-none absolute -right-8 top-14"
            style={{ animationDelay: '0.8s' }}
          >
            <PixelSparkleIcon className="h-4 w-4" />
          </div>
        </div>

        {/* Maskot Celengan Babi Pixel + Bayangan Rumput */}
        <div className="relative flex flex-col items-center">
          <div className="animate-piggy-gentle relative z-10 transition-transform duration-300 group-hover:scale-[1.03]">
            <WelcomePiggySprite className="h-auto w-52 sm:w-64 md:w-72 drop-shadow-[0_6px_10px_rgba(22,56,20,0.22)]" />
          </div>
          <div
            aria-hidden="true"
            className="-mt-2.5 h-3.5 w-44 rounded-full bg-[#163814]/40 blur-[3px] sm:w-52"
          />
        </div>
      </div>
    </section>
  );
}
