import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SahamChart } from '../components/SahamChart';
import { SemanggiSprite } from '../components/PixelIcons';
import { ApiClientError, apiFetch, formatRupiah } from '../lib/api';
import type { PortofolioSaham, Saham, SahamHistoriPoint } from '../types/contracts';

interface SahamHistoryResponse {
  kode: string;
  nama: string;
  hargaTerakhir: number;
  persenPerubahan: number;
  points: SahamHistoriPoint[];
  source?: string;
}

interface PortofolioItem extends PortofolioSaham {
  nilaiPasar: number;
  profitLossRp: number;
  profitLossPersen: number;
  isMerah: boolean;
}

function formatPersen(value: number): string {
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
}

export function SahamDetailPage() {
  const { kode: routeKode } = useParams<{ kode: string }>();
  const kodeInput = routeKode?.trim().toUpperCase() ?? '';
  const kode = kodeInput && !kodeInput.endsWith('.JK') ? `${kodeInput}.JK` : kodeInput;
  const [saham, setSaham] = useState<Saham | null>(null);
  const [history, setHistory] = useState<SahamHistoryResponse | null>(null);
  const [portofolio, setPortofolio] = useState<PortofolioItem[]>([]);
  const [portfolioError, setPortfolioError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadSaham() {
      setLoading(true);
      setError(null);
      setNotFound(false);
      setPortfolioError(null);

      if (!kode) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const [stocksResult, historyResult, portfolioResult] = await Promise.allSettled([
        apiFetch<Saham[]>(`/saham?search=${encodeURIComponent(kode)}`),
        apiFetch<SahamHistoryResponse>(
          `/saham/${encodeURIComponent(kode)}/histori?range=1mo`
        ),
        apiFetch<PortofolioItem[]>('/investasi/portofolio'),
      ]);

      if (!active) return;

      if (stocksResult.status === 'rejected' || historyResult.status === 'rejected') {
        const requestError: unknown =
          historyResult.status === 'rejected'
            ? historyResult.reason
            : stocksResult.status === 'rejected'
              ? stocksResult.reason
              : new Error('Gagal memuat detail saham');
        if (requestError instanceof ApiClientError && requestError.status === 404) {
          setNotFound(true);
        } else {
          setError(
            requestError instanceof Error ? requestError.message : 'Gagal memuat detail saham'
          );
        }
        setLoading(false);
        return;
      }

      const foundStock = stocksResult.value.data.find(
        (item) => item.kode.toUpperCase() === kode
      );
      if (!foundStock) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setSaham(foundStock);
      setHistory(historyResult.value.data);
      if (portfolioResult.status === 'fulfilled') {
        setPortofolio(portfolioResult.value.data);
      } else {
        setPortofolio([]);
        setPortfolioError(
          portfolioResult.reason instanceof Error
            ? portfolioResult.reason.message
            : 'Data kepemilikan saham tidak dapat dimuat'
        );
      }
      setLoading(false);
    }

    void loadSaham();
    return () => {
      active = false;
    };
  }, [kode, reloadKey]);

  const points = useMemo(
    () =>
      (history?.points ?? [])
        .map((point) => ({
          tanggal: point.tanggal,
          harga: point.harga ?? point.close,
        }))
        .filter((point) => Number.isFinite(point.harga)),
    [history]
  );

  const stockPortfolio = portofolio.find((item) => item.sahamId === saham?.id);
  const highestPrice = history?.points.length
    ? Math.max(...history.points.map((point) => point.high))
    : null;
  const lowestPrice = history?.points.length
    ? Math.min(...history.points.map((point) => point.low))
    : null;
  const monthChange = points.length > 1 && points[0].harga !== 0
    ? ((points[points.length - 1].harga - points[0].harga) / points[0].harga) * 100
    : null;
  const isMerah = (saham?.persenPerubahan ?? history?.persenPerubahan ?? 0) < 0;

  async function syncPrices() {
    setSyncing(true);
    setSyncError(null);
    try {
      await apiFetch('/saham/sync?force=true', { method: 'POST' });
      setReloadKey((current) => current + 1);
    } catch (syncFailure) {
      setSyncError(
        syncFailure instanceof Error ? syncFailure.message : 'Gagal menyinkronkan harga saham'
      );
    } finally {
      setSyncing(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-5" aria-label="Memuat detail saham" aria-busy="true">
        <div className="h-48 animate-pulse rounded-2xl border border-[#E7DCC6] bg-white" />
        <div className="h-80 animate-pulse rounded-2xl border border-[#E7DCC6] bg-white" />
      </div>
    );
  }

  if (notFound) {
    return (
      <section className="rounded-2xl border border-[#EBD89B] bg-[#FFFDF4] p-8 text-center shadow-sm">
        <SemanggiSprite className="mx-auto h-14 w-14" />
        <h1 className="mt-4 text-xl font-extrabold text-[#231F1A]">Saham tidak ditemukan</h1>
        <p className="mt-2 text-sm text-[#6B6257]">
          Kode {kode || routeKode || 'saham'} belum terdaftar pada daftar emiten IDX.
        </p>
        <Link
          to="/investasi"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F5B700] px-4 py-2 text-sm font-semibold text-[#231F1A] hover:bg-[#E5A800]"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Investasi
        </Link>
      </section>
    );
  }

  if (error || !saham || !history) {
    return (
      <section className="rounded-2xl border border-red-300 bg-[#FEE2E2] p-5 text-[#991B1B]">
        <h1 className="font-bold">Detail saham gagal dimuat</h1>
        <p className="mt-1 text-sm">{error || 'Data saham tidak tersedia.'}</p>
        <button
          type="button"
          onClick={() => setReloadKey((current) => current + 1)}
          className="mt-4 rounded-xl border border-red-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-red-50"
        >
          Coba lagi
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <Link
        to="/investasi"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#8A5A00] hover:text-[#5C3B00]"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Investasi
      </Link>

      <section className="rounded-2xl border border-[#EBD89B] bg-[#FFFDF4] p-5 shadow-sm sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <SemanggiSprite className="h-12 w-12 shrink-0" />
            <div>
              <span className="inline-flex rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#92400E]">
                Saham IDX
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-[#231F1A]">{saham.kode}</h1>
              <p className="mt-1 text-sm font-semibold text-[#6B6257]">{saham.nama}</p>
              <p className="mt-1 text-xs text-[#8A8175]">{saham.sektor || 'Sektor belum tersedia'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void syncPrices()}
            disabled={syncing}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#D99B00] bg-white px-4 py-2.5 text-sm font-semibold text-[#6B4A00] transition-colors hover:bg-[#FEF3C7] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Menyinkronkan...' : 'Sync Harga Terbaru'}
          </button>
        </div>

        <div className="mt-6 grid gap-3 border-t border-[#E7DCC6] pt-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6B6257]">
              Harga per lembar
            </p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums text-[#231F1A]">
              {formatRupiah(saham.hargaTerakhir)}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6B6257]">
              Perubahan hari ini
            </p>
            <p
              className={`mt-2 inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold tabular-nums ${
                isMerah ? 'bg-[#FEE2E2] text-[#DC2626]' : 'bg-[#DCFCE7] text-[#15803D]'
              }`}
            >
              {isMerah ? <ArrowDownRight className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
              {formatRupiah(saham.perubahanHarian)} ({formatPersen(saham.persenPerubahan)})
            </p>
          </div>
        </div>
        {syncError && (
          <p role="alert" className="mt-4 rounded-xl border border-red-300 bg-[#FEE2E2] p-3 text-sm text-[#991B1B]">
            {syncError}
          </p>
        )}
      </section>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]">
        <article className="rounded-2xl border border-[#E7DCC6] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <SemanggiSprite className="h-9 w-9" />
              <div>
                <h2 className="text-lg font-extrabold text-[#231F1A]">
                  Grafik 1 Bulan — {saham.kode}
                </h2>
                <p className="mt-0.5 text-xs text-[#6B6257]">
                  Harga penutupan harian selama satu bulan terakhir
                </p>
              </div>
            </div>
            {monthChange !== null && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
                  monthChange < 0 ? 'bg-[#FEE2E2] text-[#DC2626]' : 'bg-[#DCFCE7] text-[#15803D]'
                }`}
              >
                {formatPersen(monthChange)} bulan ini
              </span>
            )}
          </div>
          <div className="mt-5">
            <SahamChart kode={saham.kode} points={points} isMerah={isMerah} height={300} />
          </div>
          {history.source === 'database-fallback' && (
            <p className="mt-3 text-xs text-[#8A8175]">
              Yahoo Finance tidak menyediakan histori saat ini; grafik menggunakan data demo dari database.
            </p>
          )}
        </article>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-[#E7DCC6] bg-white p-5 shadow-sm">
            <h2 className="text-base font-extrabold text-[#231F1A]">Statistik 1 Bulan</h2>
            <dl className="mt-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-sm text-[#6B6257]">Harga tertinggi</dt>
                <dd className="font-bold tabular-nums text-[#231F1A]">
                  {highestPrice === null ? '—' : formatRupiah(highestPrice)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-sm text-[#6B6257]">Harga terendah</dt>
                <dd className="font-bold tabular-nums text-[#231F1A]">
                  {lowestPrice === null ? '—' : formatRupiah(lowestPrice)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#EFE6D5] pt-3">
                <dt className="text-sm text-[#6B6257]">Lot dimiliki</dt>
                <dd className="font-bold tabular-nums text-[#231F1A]">
                  {stockPortfolio ? `${stockPortfolio.jumlahLot} lot` : 'Belum dimiliki'}
                </dd>
              </div>
            </dl>
            {portfolioError && (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-[#92400E]">
                Kepemilikan belum dapat dimuat: {portfolioError}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-[#EBD89B] bg-[#FFFDF4] p-5 shadow-sm">
            <h2 className="text-base font-extrabold text-[#231F1A]">Aksi Saham</h2>
            <p className="mt-2 text-sm leading-6 text-[#6B6257]">
              Buka halaman investasi untuk membeli {saham.kode} atau mengelola saham yang kamu miliki.
            </p>
            <Link
              to="/investasi"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5B700] px-4 py-2.5 text-sm font-semibold text-[#231F1A] transition-colors hover:bg-[#E5A800]"
            >
              Beli / Jual di Investasi
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        </aside>
      </section>
    </div>
  );
}
