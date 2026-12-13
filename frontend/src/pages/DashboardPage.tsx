import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { apiFetch } from '../lib/api';
import type {
  DashboardSummary,
  SahamHistoriPoint,
  StatusPeriode,
} from '../types/contracts';
import { RedAlertBanner } from '../components/RedAlertBanner';
import { AlokasiPieChart } from '../components/AlokasiPieChart';
import { SahamCarouselCard } from '../components/SahamCarouselCard';
import { WelcomeHero } from '../components/WelcomeHero';
import {
  CelenganSprite,
  CloverPixelSprite,
  GiantGoldCoinSprite,
  MiniGoldCoinSprite,
  PixelSparkleIcon,
  WelcomePiggySprite,
} from '../components/PixelIcons';
import { PriceTagBadge } from '../components/PriceTagBadge';

const NAMA_BULAN_SINGKAT = [
  '',
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const LABEL_STATUS: Record<StatusPeriode, string> = {
  DRAFT: 'Draft',
  AKTIF: 'Aktif',
  SELESAI_SURPLUS: 'Selesai (Surplus)',
  SELESAI_DEFISIT: 'Selesai (Defisit)',
  DIBATALKAN: 'Dibatalkan',
};

const formatRupiah = (nilai: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(nilai);

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim().length > 0) {
      return msg;
    }
  }
  return fallback;
};

export const DashboardPage: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [simulating, setSimulating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedStockIdx, setSelectedStockIdx] = useState<number>(0);
  const [selectedWatchlistIdx, setSelectedWatchlistIdx] = useState<number>(0);
  const [historiPoints, setHistoriPoints] = useState<
    Array<{ tanggal: string; harga: number }>
  >([]);
  const [markingNotifId, setMarkingNotifId] = useState<number | null>(null);

  const summaryAbortRef = useRef<AbortController | null>(null);
  const dashboardSectionRef = useRef<HTMLDivElement | null>(null);

  const handleEnterDashboard = useCallback(() => {
    const el = dashboardSectionRef.current;
    if (!el) return;
    const targetTop = Math.ceil(el.getBoundingClientRect().top + window.scrollY) + 2;
    window.scrollTo({
      top: targetTop,
      behavior: 'smooth',
    });
  }, []);

  const fetchDashboard = useCallback(
    async (mode: 'initial' | 'manual' | 'polling' = 'polling') => {
      if (summaryAbortRef.current) {
        summaryAbortRef.current.abort();
      }
      const controller = new AbortController();
      summaryAbortRef.current = controller;

      if (mode === 'initial') setLoading(true);
      if (mode === 'manual') setRefreshing(true);

      try {
        const res = await apiFetch<DashboardSummary>('/dashboard/summary', {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setSummary(res.data);
          setError(null);
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        setError(getErrorMessage(err, 'Gagal memuat ringkasan dashboard.'));
      } finally {
        if (!controller.signal.aborted) {
          if (mode === 'initial') setLoading(false);
          if (mode === 'manual') setRefreshing(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    fetchDashboard('initial');
    const interval = setInterval(() => {
      fetchDashboard('polling');
    }, 10000);

    return () => {
      clearInterval(interval);
      if (summaryAbortRef.current) {
        summaryAbortRef.current.abort();
      }
    };
  }, [fetchDashboard]);

  const portofolio = summary?.portofolioSahamAktif ?? [];
  const watchlistGrafik = summary?.grafikSahamBulanIni ?? [];

  const activeStock =
    portofolio.length > 0
      ? portofolio[selectedStockIdx % portofolio.length]
      : null;

  const fallbackGrafik =
    (activeStock &&
      watchlistGrafik.find((g) => g.kode === activeStock.kode)) ||
    (watchlistGrafik.length > 0
      ? watchlistGrafik[selectedWatchlistIdx % watchlistGrafik.length]
      : null);

  const selectedKode = activeStock?.kode || fallbackGrafik?.kode || null;

  useEffect(() => {
    const controller = new AbortController();
    if (!selectedKode) {
      setHistoriPoints([]);
      return;
    }

    apiFetch<SahamHistoriPoint[] | { points: SahamHistoriPoint[] }>(
      `/saham/${encodeURIComponent(selectedKode)}/histori?range=1mo`,
      { signal: controller.signal }
    )
      .then((res) => {
        const rawPoints = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.points)
            ? res.data.points
            : [];

        if (!controller.signal.aborted && rawPoints.length > 0) {
          setHistoriPoints(
            rawPoints.map((pt) => ({
              tanggal: pt.tanggal,
              harga: pt.harga ?? pt.close,
            }))
          );
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setHistoriPoints([]);
        }
      });

    return () => {
      controller.abort();
    };
  }, [selectedKode]);

  const handleTandaiDibaca = async (notifId: number) => {
    setMarkingNotifId(notifId);
    try {
      await apiFetch(`/notifikasi/${notifId}/baca`, { method: 'PATCH' });
      await fetchDashboard('polling');
    } catch {
    } finally {
      setMarkingNotifId(null);
    }
  };

  const handleSimulasiMerah = async () => {
    const targetKode = selectedKode || 'BBCA.JK';
    setSimulating(true);
    try {
      await apiFetch(`/saham/${encodeURIComponent(targetKode)}/simulasi`, {
        method: 'POST',
        body: JSON.stringify({ persenPerubahan: -3.75 }),
      });
      await fetchDashboard('manual');
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Gagal menjalankan simulasi saham merah.'));
    } finally {
      setSimulating(false);
    }
  };

  const chartPoints =
    historiPoints.length > 0 ? historiPoints : fallbackGrafik?.points ?? [];
  const activePersenPerubahan =
    activeStock?.persenPerubahan ?? fallbackGrafik?.persenPerubahan ?? 0;
  const activeNamaEmiten =
    activeStock?.nama ?? fallbackGrafik?.nama ?? 'Belum ada saham';
  const isChartRed = activePersenPerubahan < 0;
  const chartStrokeColor = isChartRed ? '#DC2626' : '#16A34A';

  return (
    <div>
      <WelcomeHero onEnterDashboard={handleEnterDashboard} />

      <div
        ref={dashboardSectionRef}
        id="dashboard-utama"
        className="relative z-10 mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6"
      >
        {loading && !summary ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-24 bg-white/80 border border-[#E7DCC6] rounded-2xl" />
            <div className="h-40 bg-[#FFFDF4] border border-[#EBD89B] rounded-2xl" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-36 bg-white/80 border border-[#E7DCC6] rounded-2xl"
                />
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="h-72 bg-white/80 border border-[#E7DCC6] rounded-2xl" />
              <div className="h-72 bg-white/80 border border-[#E7DCC6] rounded-2xl" />
            </div>
          </div>
        ) : error && !summary ? (
          <div className="bg-white border border-red-300 rounded-2xl p-6 text-center max-w-lg mx-auto my-8">
            <p className="text-base font-bold text-[#DC2626]">
              Terjadi Kesalahan Memuat Dashboard
            </p>
            <p className="text-sm text-[#6B6257] mt-1">{error}</p>
            <button
              type="button"
              onClick={() => fetchDashboard('initial')}
              className="mt-4 bg-[#F5B700] hover:bg-[#E5A800] text-[#231F1A] font-semibold text-sm px-4 py-2 rounded-xl transition"
            >
              Coba Muat Ulang
            </button>
          </div>
        ) : !summary ? null : (
          <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#231F1A]">
            Dashboard Keuangan & Portofolio
          </h1>
          <p className="text-sm text-[#6B6257]">
            Ringkasan sangu bulanan, celengan, dan pergerakan saham IDX
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center gap-2 text-xs text-[#6B6257] bg-white border border-[#E7DCC6] px-3 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-ping" />
            <span>
              Auto-Update 10s ·{' '}
              <strong className="text-[#231F1A] tabular-nums">
                {new Date(summary.lastUpdated).toLocaleTimeString('id-ID')}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={() => fetchDashboard('manual')}
            disabled={refreshing}
            className="text-xs font-semibold bg-white hover:bg-[#FFFDF4] border border-[#E7DCC6] text-[#231F1A] px-3 py-1.5 rounded-full transition disabled:opacity-50"
          >
            {refreshing ? 'Menyegarkan...' : '↻ Sync Sekarang'}
          </button>

          {!summary.adaSahamMerah && (
            <button
              type="button"
              onClick={handleSimulasiMerah}
              disabled={simulating}
              className="text-xs font-semibold bg-red-50 hover:bg-red-100 border border-red-200 text-[#DC2626] px-3 py-1.5 rounded-full transition disabled:opacity-50"
            >
              {simulating ? 'Simulasi...' : 'Simulasi Saham Turun'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 text-xs px-4 py-2.5 rounded-xl">
          Peringatan sinkronisasi: {error} (menampilkan data terakhir)
        </div>
      )}

      <RedAlertBanner
        adaSahamMerah={summary.adaSahamMerah}
        sahamMerahHariIni={summary.sahamMerahHariIni}
      />

      {(() => {
        const periode = summary.periodeAktif;
        const totalDana = periode
          ? Math.max(1, periode.sanguBulanan + periode.totalPemasukanTambahan)
          : 1;
        const persenSisa = periode
          ? Math.max(0, Math.min(100, (periode.sisaDana / totalDana) * 100))
          : 0;
        const totalSegmen = 36;
        const terisiSegmen = Math.round((persenSisa / 100) * totalSegmen);
        const isLow = periode ? periode.sisaDana <= 0 || persenSisa < 15 : false;

        return (
          <div className="pixel-card-ivory relative overflow-hidden p-5 sm:p-6">
            {/* Latar Belakang Wave Hangat Sisi Kanan Card */}
            <svg
              aria-hidden="true"
              viewBox="0 0 640 240"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-y-0 right-0 h-full w-full opacity-55 md:w-[62%] md:opacity-95"
            >
              <path
                d="M110 240 C 175 185, 220 95, 365 75 C 480 60, 565 18, 640 0 L 640 240 Z"
                fill="#FCEAC0"
              />
              <path
                d="M190 240 C 265 180, 325 130, 455 108 C 545 92, 600 45, 640 16 L 640 240 Z"
                fill="#F9CC84"
                opacity="0.72"
              />
              <path
                d="M325 240 C 405 188, 470 158, 555 142 C 600 133, 625 105, 640 78 L 640 240 Z"
                fill="#F2AE6B"
                opacity="0.58"
              />
            </svg>

            <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="min-w-0 flex-1 max-w-xl">
                {periode ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#231F1A] sm:text-base">
                        Sisa Sangu Bulan Ini · {NAMA_BULAN_SINGKAT[periode.bulan]}{' '}
                        {periode.tahun}
                      </p>
                      <Link
                        to={`/periode/${periode.id}`}
                        className="text-xs font-bold text-[#B45309] hover:underline"
                      >
                        Detail Periode →
                      </Link>
                    </div>

                    <p
                      className={`mt-1 text-3xl font-extrabold tracking-tight tabular-nums sm:text-[42px] sm:leading-tight ${
                        periode.sisaDana < 0 ? 'text-[#DC2626]' : 'text-[#1C1611]'
                      }`}
                    >
                      {formatRupiah(periode.sisaDana)}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-2">
                      <div>
                        <p className="text-xs font-medium text-[#6B6257]">Sangu</p>
                        <p className="text-sm font-extrabold text-[#231F1A] tabular-nums sm:text-base">
                          {formatRupiah(periode.sanguBulanan)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#6B6257]">Tambahan</p>
                        <p className="text-sm font-extrabold text-[#16A34A] tabular-nums sm:text-base">
                          +{formatRupiah(periode.totalPemasukanTambahan)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#6B6257]">Terpakai</p>
                        <p className="text-sm font-bold text-[#6B6257] tabular-nums sm:text-base">
                          {formatRupiah(periode.totalPengeluaran)}
                        </p>
                      </div>
                    </div>

                    {/* Progress Capsule Segmen Pixel */}
                    <div
                      aria-label={`Sisa sangu ${Math.round(persenSisa)}%`}
                      className="mt-4 flex h-3.5 w-full gap-[2px] overflow-hidden rounded-full border-[1.5px] border-[#4A2B18] bg-[#F5E6C8] p-[2px]"
                    >
                      {Array.from({ length: totalSegmen }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-full flex-1 rounded-[2px] transition-colors ${
                            idx < terisiSegmen
                              ? isLow
                                ? 'bg-gradient-to-b from-[#F87171] to-[#DC2626]'
                                : 'bg-gradient-to-b from-[#FAD155] to-[#E59819]'
                              : 'bg-transparent'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-base font-extrabold text-[#231F1A]">
                      Belum Ada Periode Bulan Aktif
                    </p>
                    <p className="text-xs text-[#6B6257]">
                      Buat atau aktifkan periode bulanan terlebih dahulu untuk mulai mencatat
                      pengeluaran dan memantau alokasi anggaran.
                    </p>
                    <Link
                      to="/periode"
                      className="pixel-btn-gold inline-flex items-center px-4 py-2 text-xs"
                    >
                      Kelola Periode Bulanan →
                    </Link>
                  </div>
                )}
              </div>

              {/* Ilustrasi Babi Pixel + Koin & Semanggi di Sisi Kanan */}
              <div className="relative flex h-40 w-full shrink-0 items-center justify-center md:h-44 md:w-[340px]">
                {/* Sparkle Pixel */}
                <div className="animate-sparkle-twinkle pointer-events-none absolute left-4 bottom-12">
                  <PixelSparkleIcon className="h-3.5 w-3.5" />
                </div>
                <div
                  className="animate-sparkle-twinkle pointer-events-none absolute right-5 top-10"
                  style={{ animationDelay: '0.7s' }}
                >
                  <PixelSparkleIcon className="h-3.5 w-3.5" />
                </div>
                <div
                  className="animate-sparkle-twinkle pointer-events-none absolute right-7 bottom-7"
                  style={{ animationDelay: '1.3s' }}
                >
                  <PixelSparkleIcon className="h-3 w-3" />
                </div>

                {/* Semanggi Mengambang */}
                <div className="animate-clover-drift pointer-events-none absolute left-14 top-4 sm:left-20 md:left-12">
                  <CloverPixelSprite className="h-7 w-7 sm:h-8 sm:w-8" />
                </div>
                <div
                  className="animate-clover-drift pointer-events-none absolute left-12 bottom-3 sm:left-16 md:left-10"
                  style={{ animationDelay: '1.1s' }}
                >
                  <CloverPixelSprite className="h-7 w-7 sm:h-8 sm:w-8" />
                </div>
                <div
                  className="animate-clover-drift pointer-events-none absolute right-2 top-16 sm:right-6 md:right-2"
                  style={{ animationDelay: '0.5s' }}
                >
                  <CloverPixelSprite className="h-7 w-7 sm:h-8 sm:w-8" />
                </div>

                {/* Koin Mini Mengambang */}
                <div className="animate-coin-mini pointer-events-none absolute left-4 top-16 sm:left-10 md:left-3">
                  <MiniGoldCoinSprite className="h-7 w-7 drop-shadow-[0_2px_4px_rgba(146,64,14,0.22)]" />
                </div>
                <div
                  className="animate-coin-mini pointer-events-none absolute right-10 top-5 sm:right-14 md:right-8"
                  style={{ animationDelay: '0.9s' }}
                >
                  <MiniGoldCoinSprite className="h-7 w-7 drop-shadow-[0_2px_4px_rgba(146,64,14,0.22)]" />
                </div>

                {/* Centerpiece Babi + Koin Jatuh ke Slot */}
                <div className="relative flex flex-col items-center pt-2">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 60 16"
                    className="pointer-events-none mb-0.5 h-3 w-12 opacity-70"
                    fill="none"
                  >
                    <path
                      d="M12 13 C 14 6, 19 3, 25 2"
                      stroke="#D99B38"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M48 13 C 46 6, 41 3, 35 2"
                      stroke="#D99B38"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="animate-coin-bob relative z-20 -mb-3">
                    <GiantGoldCoinSprite className="h-11 w-11 drop-shadow-[0_3px_6px_rgba(146,64,14,0.28)] sm:h-12 sm:w-12" />
                  </div>
                  <div className="animate-piggy-gentle relative z-10">
                    <WelcomePiggySprite className="h-auto w-28 sm:w-32 md:w-36" />
                  </div>
                  <div
                    aria-hidden="true"
                    className="-mt-2 h-2.5 w-24 rounded-full bg-[#C8843C]/35 blur-[2px] sm:w-28"
                  />
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E7DCC6] rounded-2xl shadow-sm p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <CelenganSprite className="w-9 h-9" alt="Celengan" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                Saldo Celengan
              </span>
            </div>
            <p className="text-2xl font-extrabold text-[#231F1A] tabular-nums mt-2">
              {formatRupiah(summary.dompet.saldoCelengan)}
            </p>
            <p className="text-xs text-[#6B6257] mt-1">
              Tabungan akumulatif sisa tutup bulan & hasil jual saham
            </p>
          </div>

          <div className="mt-4 pt-2.5 border-t border-[#E7DCC6]">
            <Link
              to="/investasi"
              className="text-xs font-semibold text-[#B45309] hover:underline"
            >
              Transfer ke Investasi →
            </Link>
          </div>
        </div>

        <div className="bg-white border border-[#E7DCC6] rounded-2xl shadow-sm p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/sprites/peti-harta.jpg"
                alt="Saldo Investasi"
                className="w-8 h-8 rounded-lg object-cover border border-[#E7DCC6]"
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6B6257]">
                Saldo Investasi
              </span>
            </div>
            <p className="text-2xl font-extrabold text-[#16A34A] tabular-nums mt-2">
              {formatRupiah(summary.dompet.saldoInvestasi)}
            </p>
            <p className="text-xs text-[#6B6257] mt-1">
              Dana siap pakai untuk membeli lot saham IDX
            </p>
          </div>

          <div className="mt-4 pt-2.5 border-t border-[#E7DCC6]">
            <Link
              to="/investasi"
              className="inline-flex items-center justify-center w-full bg-[#F5B700] hover:bg-[#E5A800] text-[#231F1A] font-semibold text-xs py-2 rounded-xl transition"
            >
              + Beli / Jual Saham
            </Link>
          </div>
        </div>

        <SahamCarouselCard
          portofolio={summary.portofolioSahamAktif}
          totalNilaiPortofolio={summary.dompet.totalNilaiPortofolio}
          selectedIndex={selectedStockIdx}
          onChangeIndex={setSelectedStockIdx}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AlokasiPieChart
          alokasiProgress={summary.periodeAktif?.alokasiProgress ?? []}
          periodeAktifId={summary.periodeAktif?.id ?? null}
        />

        <div className="bg-white border border-[#E7DCC6] rounded-2xl shadow-sm p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#231F1A]">
                Indeks & Pergerakan Saham Bulan Ini
              </h3>
              {selectedKode ? (
                <Link
                  to={`/saham/${encodeURIComponent(selectedKode)}`}
                  className="text-xs text-[#B45309] hover:underline font-medium"
                >
                  {selectedKode} — {activeNamaEmiten} →
                </Link>
              ) : (
                <p className="text-xs text-[#6B6257]">
                  Belum ada emiten saham terpilih
                </p>
              )}
            </div>

            {selectedKode && (
              <div className="flex items-center gap-2">
                {portofolio.length > 1 && (
                  <select
                    value={selectedStockIdx % portofolio.length}
                    onChange={(e) => setSelectedStockIdx(Number(e.target.value))}
                    aria-label="Pilih saham portofolio"
                    className="text-xs bg-[#FAF5E8] border border-[#E7DCC6] rounded-lg px-2 py-1 text-[#231F1A] font-semibold"
                  >
                    {portofolio.map((item, idx) => (
                      <option key={item.sahamId} value={idx}>
                        {item.kode.replace('.JK', '')}
                      </option>
                    ))}
                  </select>
                )}

                {portofolio.length === 0 && watchlistGrafik.length > 1 && (
                  <select
                    value={selectedWatchlistIdx % watchlistGrafik.length}
                    onChange={(e) =>
                      setSelectedWatchlistIdx(Number(e.target.value))
                    }
                    aria-label="Pilih saham watchlist"
                    className="text-xs bg-[#FAF5E8] border border-[#E7DCC6] rounded-lg px-2 py-1 text-[#231F1A] font-semibold"
                  >
                    {watchlistGrafik.map((item, idx) => (
                      <option key={item.kode} value={idx}>
                        {item.kode.replace('.JK', '')}
                      </option>
                    ))}
                  </select>
                )}

                <PriceTagBadge
                  variant={isChartRed ? 'danger' : 'success'}
                  size="sm"
                  className="tabular-nums"
                >
                  {activePersenPerubahan >= 0 ? '+' : ''}
                  {activePersenPerubahan.toFixed(2)}%
                </PriceTagBadge>
              </div>
            )}
          </div>

          {chartPoints.length > 0 ? (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartPoints}>
                  <defs>
                    <linearGradient id="sahamGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor={chartStrokeColor}
                        stopOpacity={0.25}
                      />
                      <stop
                        offset="95%"
                        stopColor={chartStrokeColor}
                        stopOpacity={0.0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE7D6" />
                  <XAxis
                    dataKey="tanggal"
                    tick={{ fontSize: 11, fill: '#6B6257' }}
                    tickFormatter={(val: string) => val.slice(5)}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
                    tick={{ fontSize: 11, fill: '#6B6257' }}
                    width={60}
                  />
                  <Tooltip
                    formatter={(val) => {
                      const numVal =
                        typeof val === 'number' ? val : Number(val ?? 0);
                      return [formatRupiah(numVal), 'Harga'];
                    }}
                    contentStyle={{
                      backgroundColor: '#FFFDF4',
                      borderColor: '#E7DCC6',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="stepAfter"
                    dataKey="harga"
                    stroke={chartStrokeColor}
                    strokeWidth={2.5}
                    fill="url(#sahamGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-xs text-[#6B6257]">
              Data historis saham 1 bulan belum tersedia.
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E7DCC6] rounded-2xl shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-[#231F1A]">
              Alarm Over-Budget Belum Dibaca
            </h3>
            <PriceTagBadge variant="danger" size="sm" className="tabular-nums">
              {summary.notifikasiOverBudgetBelumDibaca.length} Alarm
            </PriceTagBadge>
          </div>

          {summary.notifikasiOverBudgetBelumDibaca.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#DCFCE7]/50 border border-[#DCFCE7] text-xs text-[#15803D]">
              Aman! Tidak ada pengeluaran yang melebihi batas alokasi anggaran.
            </div>
          ) : (
            <ul className="space-y-2.5 max-h-[210px] overflow-y-auto">
              {summary.notifikasiOverBudgetBelumDibaca.map((notif) => (
                <li
                  key={notif.id}
                  className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#DC2626]">
                      {notif.pesan}
                    </p>
                    <p className="text-[11px] text-[#6B6257] mt-0.5">
                      {new Date(notif.createdAt).toLocaleString('id-ID')}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTandaiDibaca(notif.id)}
                    disabled={markingNotifId === notif.id}
                    className="text-[11px] font-semibold bg-white border border-red-200 text-[#DC2626] hover:bg-red-100 disabled:opacity-50 px-2.5 py-1 rounded-lg shrink-0 transition"
                  >
                    {markingNotifId === notif.id ? '...' : 'Tandai Dibaca'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-[#E7DCC6] rounded-2xl shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-[#231F1A]">
              Rekap Periode Bulanan per Status
            </h3>
            <Link
              to="/periode"
              className="text-xs font-semibold text-[#B45309] hover:underline"
            >
              Semua Periode →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {summary.rekapPeriodePerStatus.map((item) => (
              <div
                key={item.status}
                className="p-3 rounded-xl bg-[#FAF5E8] border border-[#E7DCC6]"
              >
                <p className="text-[11px] font-medium text-[#6B6257]">
                  {LABEL_STATUS[item.status]}
                </p>
                <p className="text-xl font-extrabold text-[#231F1A] tabular-nums mt-0.5">
                  {item.jumlah}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;