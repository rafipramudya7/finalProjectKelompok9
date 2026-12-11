import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  History,
  LineChart,
  Plus,
  RefreshCw,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlarmMerahSprite,
  CelenganSprite,
  HeroSceneSprite,
  PetiHartaSprite,
  PixelCloverIcon,
  SemanggiSprite,
} from '../components/PixelIcons';
import { ApiClientError, apiFetch, formatRupiah, formatTanggalWaktu } from '../lib/api';
import type {
  DompetTabungan,
  PaginationMeta,
  PortofolioSaham,
  Saham,
  TipeTransaksiSaham,
  TujuanDanaSaham,
} from '../types/contracts';

type ArahTransfer = 'CELENGAN_KE_INVESTASI' | 'INVESTASI_KE_CELENGAN';

interface PortofolioItem extends PortofolioSaham {
  updatedAt?: string;
  nilaiPasar: number;
  modalAwal: number;
  profitLossRp: number;
  profitLossPersen: number;
  isMerah: boolean;
}

interface TransaksiSahamItem {
  id: number;
  sahamId: number;
  dompetId: number;
  tipe: TipeTransaksiSaham;
  tujuanDana: TujuanDanaSaham;
  jumlahLot: number;
  hargaPerLembar: number;
  totalNominal: number;
  createdAt: string;
  saham: Saham;
}

interface FeedbackBanner {
  type: 'success' | 'error';
  message: string;
}

const LEMBAR_PER_LOT = 100;

function extractFieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiClientError)) return {};
  const map: Record<string, string> = {};
  for (const item of err.errors) {
    if (!map[item.field]) {
      map[item.field] = item.message;
    }
  }
  return map;
}

function formatPersen(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function InvestasiPage() {
  // Data utama
  const [dompet, setDompet] = useState<DompetTabungan | null>(null);
  const [portofolio, setPortofolio] = useState<PortofolioItem[]>([]);
  const [sahamList, setSahamList] = useState<Saham[]>([]);
  const [riwayat, setRiwayat] = useState<TransaksiSahamItem[]>([]);
  const [riwayatMeta, setRiwayatMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 8,
    total: 0,
    totalPages: 1,
  });

  // Loading & Error global
  const [loadingMain, setLoadingMain] = useState(true);
  const [mainError, setMainError] = useState<string | null>(null);
  const [loadingRiwayat, setLoadingRiwayat] = useState(true);
  const [riwayatError, setRiwayatError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);

  // Form Transfer Dompet
  const [arahTransfer, setArahTransfer] = useState<ArahTransfer>('CELENGAN_KE_INVESTASI');
  const [nominalTransfer, setNominalTransfer] = useState<string>('500000');
  const [submittingTransfer, setSubmittingTransfer] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [transferFieldErrors, setTransferFieldErrors] = useState<Record<string, string>>({});

  // Form Beli Saham
  const [selectedSahamId, setSelectedSahamId] = useState<string>('');
  const [beliLot, setBeliLot] = useState<string>('1');
  const [submittingBeli, setSubmittingBeli] = useState(false);
  const [beliError, setBeliError] = useState<string | null>(null);
  const [beliFieldErrors, setBeliFieldErrors] = useState<Record<string, string>>({});

  // Form Mini Tambah Emiten .JK Baru
  const [showAddEmiten, setShowAddEmiten] = useState(false);
  const [kodeBaru, setKodeBaru] = useState<string>('');
  const [submittingEmiten, setSubmittingEmiten] = useState(false);
  const [emitenError, setEmitenError] = useState<string | null>(null);
  const [emitenFieldErrors, setEmitenFieldErrors] = useState<Record<string, string>>({});

  // Modal Jual Saham
  const [jualTarget, setJualTarget] = useState<PortofolioItem | null>(null);
  const [jualLot, setJualLot] = useState<string>('1');
  const [jualTujuan, setJualTujuan] = useState<TujuanDanaSaham>('CELENGAN');
  const [submittingJual, setSubmittingJual] = useState(false);
  const [jualError, setJualError] = useState<string | null>(null);
  const [jualFieldErrors, setJualFieldErrors] = useState<Record<string, string>>({});

  // Kontrol Sync & Simulasi Demo
  const [syncingHarga, setSyncingHarga] = useState(false);
  const [simulasiKode, setSimulasiKode] = useState<string>('');
  const [simulasiPersen, setSimulasiPersen] = useState<string>('-4.25');
  const [submittingSimulasi, setSubmittingSimulasi] = useState(false);
  const [simulasiError, setSimulasiError] = useState<string | null>(null);
  const [simulasiFieldErrors, setSimulasiFieldErrors] = useState<Record<string, string>>({});

  // Filter & Pagination Riwayat Order
  const [filterTipe, setFilterTipe] = useState<string>('');
  const [filterSahamId, setFilterSahamId] = useState<string>('');
  const [riwayatPage, setRiwayatPage] = useState<number>(1);

  const fetchMainData = useCallback(async () => {
    setLoadingMain(true);
    setMainError(null);
    try {
      const [dompetRes, portoRes, sahamRes] = await Promise.all([
        apiFetch<DompetTabungan>('/dompet'),
        apiFetch<PortofolioItem[]>('/investasi/portofolio'),
        apiFetch<Saham[]>('/saham'),
      ]);

      setDompet(dompetRes.data);
      setPortofolio(portoRes.data);
      setSahamList(sahamRes.data);

      if (sahamRes.data.length > 0) {
        setSelectedSahamId((prev) =>
          prev && sahamRes.data.some((s) => String(s.id) === prev)
            ? prev
            : String(sahamRes.data[0].id)
        );
        setSimulasiKode((prev) =>
          prev && sahamRes.data.some((s) => s.kode === prev)
            ? prev
            : sahamRes.data[0].kode
        );
      }
    } catch (err) {
      setMainError(
        err instanceof Error ? err.message : 'Gagal memuat data dompet, portofolio, dan saham IDX'
      );
    } finally {
      setLoadingMain(false);
    }
  }, []);

  const fetchRiwayat = useCallback(async () => {
    setLoadingRiwayat(true);
    setRiwayatError(null);
    try {
      const params = new URLSearchParams({
        page: String(riwayatPage),
        limit: '8',
      });
      if (filterTipe) params.set('tipe', filterTipe);
      if (filterSahamId) params.set('sahamId', filterSahamId);

      const res = await apiFetch<TransaksiSahamItem[]>(
        `/investasi/transaksi?${params.toString()}`
      );
      setRiwayat(res.data);
      if (res.meta) {
        setRiwayatMeta(res.meta);
      }
    } catch (err) {
      setRiwayatError(
        err instanceof Error ? err.message : 'Gagal memuat riwayat order beli/jual saham'
      );
    } finally {
      setLoadingRiwayat(false);
    }
  }, [riwayatPage, filterTipe, filterSahamId]);

  useEffect(() => {
    void fetchMainData();
  }, [fetchMainData]);

  useEffect(() => {
    void fetchRiwayat();
  }, [fetchRiwayat]);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchMainData(), fetchRiwayat()]);
  }, [fetchMainData, fetchRiwayat]);

  // Ringkasan kalkulasi portofolio
  const ringkasanPortofolio = useMemo(() => {
    let totalNilaiPasar = 0;
    let totalModalAwal = 0;
    let jumlahMerah = 0;

    for (const item of portofolio) {
      totalNilaiPasar += item.nilaiPasar;
      totalModalAwal += item.modalAwal;
      if (item.isMerah) jumlahMerah += 1;
    }

    const totalProfitLossRp = totalNilaiPasar - totalModalAwal;
    const totalProfitLossPersen =
      totalModalAwal > 0 ? (totalProfitLossRp / totalModalAwal) * 100 : 0;

    return {
      totalNilaiPasar,
      totalModalAwal,
      totalProfitLossRp,
      totalProfitLossPersen,
      jumlahMerah,
    };
  }, [portofolio]);

  const selectedSaham = useMemo(
    () => sahamList.find((s) => String(s.id) === selectedSahamId) ?? null,
    [sahamList, selectedSahamId]
  );

  const parsedBeliLot = Number(beliLot);
  const estimasiBiayaBeli =
    selectedSaham && Number.isFinite(parsedBeliLot) && parsedBeliLot > 0
      ? parsedBeliLot * LEMBAR_PER_LOT * selectedSaham.hargaTerakhir
      : 0;
  const maxLotBisaDibeli =
    selectedSaham && dompet && selectedSaham.hargaTerakhir > 0
      ? Math.floor(dompet.saldoInvestasi / (LEMBAR_PER_LOT * selectedSaham.hargaTerakhir))
      : 0;

  const parsedJualLot = Number(jualLot);
  const estimasiHasilJual =
    jualTarget && Number.isFinite(parsedJualLot) && parsedJualLot > 0
      ? parsedJualLot * LEMBAR_PER_LOT * jualTarget.saham.hargaTerakhir
      : 0;

  const saldoSumberTransfer =
    dompet === null
      ? 0
      : arahTransfer === 'CELENGAN_KE_INVESTASI'
        ? dompet.saldoCelengan
        : dompet.saldoInvestasi;

  const handleToggleArah = () => {
    setArahTransfer((prev) =>
      prev === 'CELENGAN_KE_INVESTASI' ? 'INVESTASI_KE_CELENGAN' : 'CELENGAN_KE_INVESTASI'
    );
    setTransferError(null);
    setTransferFieldErrors({});
  };

  const handleTransfer = async (e: FormEvent) => {
    e.preventDefault();
    setTransferError(null);
    setTransferFieldErrors({});
    setFeedback(null);

    const parsedNominal = Number(nominalTransfer);
    if (!nominalTransfer.trim() || Number.isNaN(parsedNominal)) {
      setTransferFieldErrors({ nominal: 'Nominal transfer harus berupa angka yang valid' });
      return;
    }

    setSubmittingTransfer(true);
    try {
      const res = await apiFetch<DompetTabungan>('/dompet/transfer', {
        method: 'POST',
        body: JSON.stringify({
          arah: arahTransfer,
          nominal: parsedNominal,
        }),
      });

      setDompet({
        id: res.data.id,
        saldoCelengan: res.data.saldoCelengan,
        saldoInvestasi: res.data.saldoInvestasi,
        updatedAt: res.data.updatedAt,
      });
      setFeedback({ type: 'success', message: res.message });
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      setTransferFieldErrors(fieldErrs);
      setTransferError(err instanceof Error ? err.message : 'Transfer dompet gagal');
    } finally {
      setSubmittingTransfer(false);
    }
  };

  const handleBeliSaham = async (e: FormEvent) => {
    e.preventDefault();
    setBeliError(null);
    setBeliFieldErrors({});
    setFeedback(null);

    if (!selectedSahamId) {
      setBeliFieldErrors({ sahamId: 'Pilih emiten saham IDX terlebih dahulu' });
      return;
    }

    setSubmittingBeli(true);
    try {
      const res = await apiFetch<{
        dompet: DompetTabungan;
      }>('/investasi/beli', {
        method: 'POST',
        body: JSON.stringify({
          sahamId: Number(selectedSahamId),
          jumlahLot: Number(beliLot),
        }),
      });

      setFeedback({ type: 'success', message: res.message });
      setBeliLot('1');
      setRiwayatPage(1);
      await refreshAll();
    } catch (err) {
      setBeliFieldErrors(extractFieldErrors(err));
      setBeliError(err instanceof Error ? err.message : 'Order beli saham gagal');
    } finally {
      setSubmittingBeli(false);
    }
  };

  const handleTambahEmiten = async (e: FormEvent) => {
    e.preventDefault();
    setEmitenError(null);
    setEmitenFieldErrors({});
    setFeedback(null);

    if (!kodeBaru.trim()) {
      setEmitenFieldErrors({ kode: 'Kode emiten wajib diisi (contoh: BRIS.JK)' });
      return;
    }

    setSubmittingEmiten(true);
    try {
      const res = await apiFetch<Saham>('/saham', {
        method: 'POST',
        body: JSON.stringify({ kode: kodeBaru.trim().toUpperCase() }),
      });
      setFeedback({ type: 'success', message: res.message });
      setKodeBaru('');
      setShowAddEmiten(false);
      await fetchMainData();
      setSelectedSahamId(String(res.data.id));
      setSimulasiKode(res.data.kode);
    } catch (err) {
      setEmitenFieldErrors(extractFieldErrors(err));
      setEmitenError(err instanceof Error ? err.message : 'Gagal menambahkan emiten baru');
    } finally {
      setSubmittingEmiten(false);
    }
  };

  const openJualModal = (item: PortofolioItem) => {
    setJualTarget(item);
    setJualLot('1');
    setJualTujuan('CELENGAN');
    setJualError(null);
    setJualFieldErrors({});
  };

  const handleJualSaham = async (e: FormEvent) => {
    e.preventDefault();
    if (!jualTarget) return;

    setJualError(null);
    setJualFieldErrors({});
    setFeedback(null);

    setSubmittingJual(true);
    try {
      const res = await apiFetch<{ dompet: DompetTabungan }>('/investasi/jual', {
        method: 'POST',
        body: JSON.stringify({
          sahamId: jualTarget.sahamId,
          jumlahLot: Number(jualLot),
          tujuanDana: jualTujuan,
        }),
      });

      setFeedback({ type: 'success', message: res.message });
      setJualTarget(null);
      setRiwayatPage(1);
      await refreshAll();
    } catch (err) {
      setJualFieldErrors(extractFieldErrors(err));
      setJualError(err instanceof Error ? err.message : 'Order jual saham gagal');
    } finally {
      setSubmittingJual(false);
    }
  };

  const handleSyncHarga = async () => {
    setSyncingHarga(true);
    setFeedback(null);
    try {
      const res = await apiFetch<unknown>('/saham/sync?force=true', {
        method: 'POST',
      });
      setFeedback({
        type: 'success',
        message: res.message || 'Sinkronisasi harga saham IDX selesai',
      });
      await fetchMainData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Sinkronisasi harga saham gagal',
      });
    } finally {
      setSyncingHarga(false);
    }
  };

  const handleSimulasiHarga = async (e: FormEvent) => {
    e.preventDefault();
    setSimulasiError(null);
    setSimulasiFieldErrors({});
    setFeedback(null);

    if (!simulasiKode) {
      setSimulasiFieldErrors({ kode: 'Pilih emiten untuk disimulasikan' });
      return;
    }

    const persenNum = Number(simulasiPersen);
    if (!simulasiPersen.trim() || !Number.isFinite(persenNum)) {
      setSimulasiFieldErrors({
        persenPerubahan: 'Persentase perubahan harus berupa angka yang valid',
      });
      return;
    }

    setSubmittingSimulasi(true);
    try {
      const res = await apiFetch<Saham>(
        `/saham/${encodeURIComponent(simulasiKode)}/simulasi`,
        {
          method: 'POST',
          body: JSON.stringify({ persenPerubahan: persenNum }),
        }
      );

      setFeedback({
        type: 'success',
        message: `${res.message} — ${res.data.kode} kini ${formatRupiah(res.data.hargaTerakhir)} (${formatPersen(res.data.persenPerubahan)})`,
      });
      await fetchMainData();
    } catch (err) {
      setSimulasiFieldErrors(extractFieldErrors(err));
      setSimulasiError(err instanceof Error ? err.message : 'Simulasi harga saham gagal');
    } finally {
      setSubmittingSimulasi(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <section className="pixel-card-ivory flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-[#D4BC8E] bg-white p-1.5">
            <SemanggiSprite className="h-9 w-9" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight text-[#231F1A] sm:text-2xl">
                Celengan &amp; Investasi Saham IDX
              </h1>
              {ringkasanPortofolio.jumlahMerah > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-[#FEE2E2] px-2.5 py-0.5 text-xs font-bold text-[#DC2626] tabular-nums">
                  <AlarmMerahSprite className="h-4 w-4" />
                  <span>{ringkasanPortofolio.jumlahMerah} Saham Merah</span>
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-[#6B6257]">
              Transfer dana Celengan ↔ Saldo Investasi, beli saham IDX, dan cairkan hasil jual
              kembali ke Celengan.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleSyncHarga()}
            disabled={syncingHarga || loadingMain}
            className="pixel-btn-gold inline-flex items-center gap-2 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${syncingHarga ? 'animate-spin' : ''}`} />
            <span>{syncingHarga ? 'Menyinkronkan...' : 'Sync Harga IDX'}</span>
          </button>
          <button
            type="button"
            onClick={() => void refreshAll()}
            disabled={loadingMain}
            className="pixel-btn-subtle inline-flex items-center gap-1.5 px-3.5 py-2 text-sm disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loadingMain ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {/* Banner Feedback Sukses / Error */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start justify-between gap-3 rounded-xl border-2 px-4 py-3 text-sm font-semibold ${
            feedback.type === 'success'
              ? 'border-green-300 bg-[#DCFCE7] text-[#15803D]'
              : 'border-red-300 bg-[#FEE2E2] text-[#991B1B]'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlarmMerahSprite className="h-5 w-5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded p-0.5 hover:bg-black/5"
            aria-label="Tutup notifikasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Error State Utama */}
      {mainError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-red-300 bg-[#FEE2E2] p-4 text-sm text-[#991B1B]"
        >
          <div>
            <p className="font-bold">Gagal Memuat Data Investasi</p>
            <p className="mt-0.5">{mainError}</p>
          </div>
          <button
            type="button"
            onClick={() => void fetchMainData()}
            className="rounded-lg border border-red-400 bg-white px-3 py-1.5 text-xs font-bold text-[#991B1B] hover:bg-red-50"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* 1. KARTU DOMPET & TRANSFER */}
      <section className="pixel-card overflow-hidden">
        <div className="h-1.5 bg-[#F5B700]" />
        <div className="p-5 sm:p-6">
          {loadingMain && !dompet ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_1fr]">
                <div className="h-28 animate-pulse rounded-xl bg-[#EFE6D5]" />
                <div className="hidden h-10 w-10 self-center animate-pulse rounded-full bg-[#EFE6D5] md:block" />
                <div className="h-28 animate-pulse rounded-xl bg-[#EFE6D5]" />
              </div>
              <div className="h-14 animate-pulse rounded-xl bg-[#EFE6D5]" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
                {/* Box Kiri: Saldo Celengan */}
                <div
                  className={`rounded-xl border-2 p-4 transition-colors ${
                    arahTransfer === 'CELENGAN_KE_INVESTASI'
                      ? 'border-[#D49415] bg-[#FFFDF4]'
                      : 'border-[#E7DCC6] bg-[#FAF5E8]/50'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <CelenganSprite className="h-14 w-14 shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#6B6257]">
                          Saldo Celengan
                        </span>
                        {arahTransfer === 'CELENGAN_KE_INVESTASI' && (
                          <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#92400E]">
                            SUMBER
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-2xl font-extrabold text-[#231F1A] tabular-nums sm:text-3xl">
                        {formatRupiah(dompet?.saldoCelengan ?? 0)}
                      </p>
                      <p className="mt-0.5 text-xs text-[#6B6257]">
                        Tabungan surplus bulanan &amp; hasil cair jual saham
                      </p>
                    </div>
                  </div>
                </div>

                {/* Tombol Tukar Arah */}
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={handleToggleArah}
                    title="Tukar arah transfer"
                    className="pixel-btn-subtle inline-flex h-11 w-11 items-center justify-center rounded-full text-[#92400E] hover:bg-[#FEF3C7]"
                  >
                    <ArrowLeftRight className="h-5 w-5" />
                  </button>
                </div>

                {/* Box Kanan: Saldo Investasi */}
                <div
                  className={`rounded-xl border-2 p-4 transition-colors ${
                    arahTransfer === 'INVESTASI_KE_CELENGAN'
                      ? 'border-[#16A34A] bg-[#F7FDF9]'
                      : 'border-[#E7DCC6] bg-[#FAF5E8]/50'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <PetiHartaSprite className="h-14 w-14 shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#6B6257]">
                          Saldo Investasi
                        </span>
                        {arahTransfer === 'INVESTASI_KE_CELENGAN' && (
                          <span className="rounded bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-bold text-[#15803D]">
                            SUMBER
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-2xl font-extrabold text-[#231F1A] tabular-nums sm:text-3xl">
                        {formatRupiah(dompet?.saldoInvestasi ?? 0)}
                      </p>
                      <p className="mt-0.5 text-xs text-[#6B6257]">
                        Dana siap pakai untuk membeli saham IDX
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Strip Ringkasan Total Aset */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E7DCC6] bg-[#FAF5E8]/70 px-4 py-2 text-xs text-[#6B6257]">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>
                    Total Nilai Portofolio:{' '}
                    <strong className="text-[#231F1A] tabular-nums">
                      {formatRupiah(ringkasanPortofolio.totalNilaiPasar)}
                    </strong>
                  </span>
                  <span>
                    Total Kekayaan (Dompet + Saham):{' '}
                    <strong className="text-[#231F1A] tabular-nums">
                      {formatRupiah(
                        (dompet?.saldoCelengan ?? 0) +
                          (dompet?.saldoInvestasi ?? 0) +
                          ringkasanPortofolio.totalNilaiPasar
                      )}
                    </strong>
                  </span>
                </div>
                {dompet?.updatedAt && (
                  <span className="tabular-nums">
                    Update dompet: {formatTanggalWaktu(dompet.updatedAt)}
                  </span>
                )}
              </div>

              {/* Form Transfer Cepat */}
              <form
                onSubmit={handleTransfer}
                className="mt-5 border-t-2 border-dashed border-[#E7DCC6] pt-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-lg border-2 border-[#D4BC8E] bg-[#FAF5E8] p-1 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setArahTransfer('CELENGAN_KE_INVESTASI');
                        setTransferError(null);
                        setTransferFieldErrors({});
                      }}
                      className={`rounded-md px-3 py-1.5 transition-colors ${
                        arahTransfer === 'CELENGAN_KE_INVESTASI'
                          ? 'bg-[#F5B700] text-[#231F1A] shadow-sm'
                          : 'text-[#6B6257] hover:text-[#231F1A]'
                      }`}
                    >
                      Celengan → Investasi
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setArahTransfer('INVESTASI_KE_CELENGAN');
                        setTransferError(null);
                        setTransferFieldErrors({});
                      }}
                      className={`rounded-md px-3 py-1.5 transition-colors ${
                        arahTransfer === 'INVESTASI_KE_CELENGAN'
                          ? 'bg-[#F5B700] text-[#231F1A] shadow-sm'
                          : 'text-[#6B6257] hover:text-[#231F1A]'
                      }`}
                    >
                      Investasi → Celengan
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-[#6B6257]">Nominal cepat:</span>
                    {[100000, 250000, 500000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setNominalTransfer(String(preset));
                          setTransferError(null);
                          setTransferFieldErrors({});
                        }}
                        className="rounded-md border border-[#D4BC8E] bg-[#FFFDF4] px-2 py-1 font-semibold text-[#6B6257] tabular-nums hover:border-[#4A2B18] hover:text-[#231F1A]"
                      >
                        {formatRupiah(preset)}
                      </button>
                    ))}
                    {saldoSumberTransfer > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setNominalTransfer(String(saldoSumberTransfer));
                          setTransferError(null);
                          setTransferFieldErrors({});
                        }}
                        className="rounded-md border border-[#D4BC8E] bg-[#FEF3C7] px-2 py-1 font-bold text-[#92400E] hover:border-[#4A2B18]"
                      >
                        Maks
                      </button>
                    )}
                  </div>
                </div>

                {transferError && (
                  <div
                    role="alert"
                    className="mt-3 rounded-lg border-2 border-red-300 bg-[#FEE2E2] px-3.5 py-2.5 text-sm font-medium text-[#991B1B]"
                  >
                    {transferError}
                  </div>
                )}

                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="flex-1">
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-[#6B6257]">
                        Rp
                      </span>
                      <input
                        type="number"
                        step="any"
                        value={nominalTransfer}
                        onChange={(e) => {
                          setNominalTransfer(e.target.value);
                          setTransferFieldErrors({});
                        }}
                        placeholder="Masukkan nominal transfer"
                        aria-label="Nominal transfer dompet"
                        className={`w-full rounded-md border-2 bg-[#FFFDF4] py-2 pl-10 pr-3 text-sm font-semibold tabular-nums focus:outline-none ${
                          transferFieldErrors.nominal
                            ? 'border-red-400 focus:border-red-600'
                            : 'border-[#D4BC8E] focus:border-[#4A2B18]'
                        }`}
                      />
                    </div>
                    {transferFieldErrors.nominal ? (
                      <p className="mt-1 text-xs font-semibold text-[#DC2626]">
                        {transferFieldErrors.nominal}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-[#6B6257] tabular-nums">
                        Saldo sumber tersedia: <strong>{formatRupiah(saldoSumberTransfer)}</strong>
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submittingTransfer}
                    className="pixel-btn-gold inline-flex items-center justify-center gap-2 px-5 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>
                      {submittingTransfer
                        ? 'Memproses...'
                        : arahTransfer === 'CELENGAN_KE_INVESTASI'
                          ? 'Transfer ke Investasi'
                          : 'Transfer ke Celengan'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </section>

      {/* 2. GRID UTAMA: PORTOFOLIO (KIRI) + BELI SAHAM & SIMULASI DEMO (KANAN) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* KOLOM KIRI: PORTOFOLIO SAHAM SAYA */}
        <section className="pixel-card flex flex-col p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#EFE6D5] pb-4">
            <div className="flex items-center gap-2.5">
              <SemanggiSprite className="h-9 w-9 shrink-0" />
              <div>
                <h2 className="text-lg font-extrabold text-[#231F1A]">Portofolio Saham Saya</h2>
                <p className="text-xs text-[#6B6257]">
                  Kepemilikan aktif (1 lot = 100 lembar) &amp; unrealized Profit/Loss real-time
                </p>
              </div>
            </div>

            {portofolio.length > 0 && (
              <div className="text-right tabular-nums">
                <p className="text-xs font-semibold text-[#6B6257]">Total Unrealized P/L</p>
                <p
                  className={`text-sm font-extrabold ${
                    ringkasanPortofolio.totalProfitLossRp >= 0
                      ? 'text-[#16A34A]'
                      : 'text-[#DC2626]'
                  }`}
                >
                  {ringkasanPortofolio.totalProfitLossRp >= 0 ? '+' : ''}
                  {formatRupiah(ringkasanPortofolio.totalProfitLossRp)} (
                  {formatPersen(ringkasanPortofolio.totalProfitLossPersen)})
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 flex-1">
            {loadingMain ? (
              <div className="space-y-3">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="h-28 animate-pulse rounded-xl bg-[#EFE6D5]" />
                ))}
              </div>
            ) : portofolio.length === 0 ? (
              /* Empty State Portofolio */
              <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#EBD89B] bg-[#FFFDF4] px-6 py-10 text-center">
                <HeroSceneSprite className="h-28 w-auto opacity-85" />
                <h3 className="mt-3 text-base font-extrabold text-[#231F1A]">
                  Belum Ada Saham di Portofolio
                </h3>
                <p className="mt-1 max-w-sm text-xs text-[#6B6257]">
                  Transfer sebagian dana Celengan ke Saldo Investasi, lalu beli emiten IDX pilihanmu
                  melalui form Beli Saham di sebelah kanan.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {portofolio.map((item) => {
                  const isProfit = item.profitLossRp >= 0;
                  return (
                    <article
                      key={item.id}
                      className={`rounded-xl border-2 p-4 transition-colors ${
                        item.isMerah
                          ? 'border-red-300 bg-[#FFF8F8]'
                          : 'border-[#E7DCC6] bg-[#FFFDF8]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-extrabold text-[#231F1A]">
                              {item.saham.kode}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                                item.isMerah
                                  ? 'bg-[#FEE2E2] text-[#DC2626]'
                                  : 'bg-[#DCFCE7] text-[#15803D]'
                              }`}
                            >
                              {item.isMerah ? (
                                <TrendingDown className="h-3.5 w-3.5" />
                              ) : (
                                <TrendingUp className="h-3.5 w-3.5" />
                              )}
                              <span>{formatPersen(item.saham.persenPerubahan)}</span>
                            </span>
                            {item.isMerah && (
                              <span className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                                Merah Hari Ini
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs font-medium text-[#6B6257]">
                            {item.saham.nama}
                            {item.saham.sektor ? ` · ${item.saham.sektor}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/saham/${encodeURIComponent(item.saham.kode)}`}
                            className="pixel-btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                          >
                            <LineChart className="h-3.5 w-3.5" />
                            <span>Lihat Grafik</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => openJualModal(item)}
                            className="pixel-btn-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                          >
                            <span>Jual → Celengan</span>
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-[#EFE6D5] bg-white px-3 py-2.5 text-xs sm:grid-cols-4">
                        <div>
                          <span className="block text-[11px] text-[#6B6257]">Kepemilikan</span>
                          <strong className="mt-0.5 block text-sm text-[#231F1A] tabular-nums">
                            {item.jumlahLot} Lot
                          </strong>
                          <span className="text-[11px] text-[#6B6257] tabular-nums">
                            ({(item.jumlahLot * LEMBAR_PER_LOT).toLocaleString('id-ID')} lbr)
                          </span>
                        </div>

                        <div>
                          <span className="block text-[11px] text-[#6B6257]">Avg / Terakhir</span>
                          <strong className="mt-0.5 block text-sm text-[#231F1A] tabular-nums">
                            {formatRupiah(item.saham.hargaTerakhir)}
                          </strong>
                          <span className="text-[11px] text-[#6B6257] tabular-nums">
                            Avg {formatRupiah(item.hargaRataRata)}
                          </span>
                        </div>

                        <div>
                          <span className="block text-[11px] text-[#6B6257]">Nilai Pasar</span>
                          <strong className="mt-0.5 block text-sm text-[#231F1A] tabular-nums">
                            {formatRupiah(item.nilaiPasar)}
                          </strong>
                          <span className="text-[11px] text-[#6B6257] tabular-nums">
                            Modal {formatRupiah(item.modalAwal)}
                          </span>
                        </div>

                        <div>
                          <span className="block text-[11px] text-[#6B6257]">Unrealized P/L</span>
                          <strong
                            className={`mt-0.5 block text-sm tabular-nums ${
                              isProfit ? 'text-[#16A34A]' : 'text-[#DC2626]'
                            }`}
                          >
                            {isProfit ? '+' : ''}
                            {formatRupiah(item.profitLossRp)}
                          </strong>
                          <span
                            className={`text-[11px] font-bold tabular-nums ${
                              isProfit ? 'text-[#15803D]' : 'text-[#DC2626]'
                            }`}
                          >
                            {formatPersen(item.profitLossPersen)}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* KOLOM KANAN: FORM BELI SAHAM + TAMBAH EMITEN + SIMULASI DEMO */}
        <div className="space-y-6 lg:col-span-5">
          {/* Form Beli Saham IDX */}
          <section className="pixel-card p-5">
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#EFE6D5] pb-3.5">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-[#15803D]" />
                <div>
                  <h2 className="text-base font-extrabold text-[#231F1A]">Beli Saham IDX</h2>
                  <p className="text-xs text-[#6B6257]">
                    Menggunakan Saldo Investasi (1 lot = 100 lembar)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddEmiten((prev) => !prev);
                  setEmitenError(null);
                  setEmitenFieldErrors({});
                }}
                className="pixel-btn-subtle inline-flex items-center gap-1 px-2.5 py-1 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Emiten .JK</span>
              </button>
            </div>

            {/* Form Mini Tambah Emiten .JK Baru */}
            {showAddEmiten && (
              <form
                onSubmit={handleTambahEmiten}
                className="mt-3.5 rounded-xl border-2 border-[#EBD89B] bg-[#FFFDF4] p-3.5"
              >
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-extrabold text-[#92400E]">
                    Tambah Emiten IDX Baru (Yahoo Finance)
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddEmiten(false)}
                    className="rounded p-0.5 text-[#6B6257] hover:bg-black/5"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {emitenError && (
                  <div className="mb-2 rounded-lg border border-red-300 bg-[#FEE2E2] px-2.5 py-1.5 text-xs text-[#991B1B]">
                    {emitenError}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={kodeBaru}
                    onChange={(e) => {
                      setKodeBaru(e.target.value);
                      setEmitenFieldErrors({});
                    }}
                    placeholder="Contoh: BRIS.JK"
                    className="flex-1 rounded-md border-2 border-[#D4BC8E] bg-white px-2.5 py-1.5 text-xs font-semibold uppercase focus:border-[#4A2B18] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submittingEmiten}
                    className="pixel-btn-gold px-3 py-1.5 text-xs disabled:opacity-60"
                  >
                    {submittingEmiten ? 'Mencari...' : 'Tambah'}
                  </button>
                </div>
                {emitenFieldErrors.kode && (
                  <p className="mt-1 text-xs font-semibold text-[#DC2626]">
                    {emitenFieldErrors.kode}
                  </p>
                )}
              </form>
            )}

            <form onSubmit={handleBeliSaham} className="mt-4 space-y-3.5">
              {beliError && (
                <div
                  role="alert"
                  className="rounded-lg border-2 border-red-300 bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-semibold text-[#991B1B]"
                >
                  {beliError}
                </div>
              )}

              <div>
                <label
                  htmlFor="select-saham-beli"
                  className="mb-1 block text-xs font-bold text-[#6B6257]"
                >
                  Pilih Emiten Saham IDX
                </label>
                <select
                  id="select-saham-beli"
                  value={selectedSahamId}
                  onChange={(e) => {
                    setSelectedSahamId(e.target.value);
                    setBeliError(null);
                    setBeliFieldErrors({});
                  }}
                  disabled={loadingMain || sahamList.length === 0}
                  className="w-full rounded-md border-2 border-[#D4BC8E] bg-[#FFFDF4] px-3 py-2 text-sm font-semibold text-[#231F1A] focus:border-[#4A2B18] focus:outline-none"
                >
                  {sahamList.length === 0 ? (
                    <option value="">Daftar saham belum tersedia</option>
                  ) : (
                    sahamList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.kode} — {s.nama} ({formatRupiah(s.hargaTerakhir)} |{' '}
                        {formatPersen(s.persenPerubahan)})
                      </option>
                    ))
                  )}
                </select>
                {beliFieldErrors.sahamId && (
                  <p className="mt-1 text-xs font-semibold text-[#DC2626]">
                    {beliFieldErrors.sahamId}
                  </p>
                )}
              </div>

              {selectedSaham && (
                <div className="flex items-center justify-between rounded-lg border border-[#E7DCC6] bg-[#FAF5E8]/70 px-3 py-2 text-xs">
                  <div>
                    <span className="font-bold text-[#231F1A]">{selectedSaham.kode}</span>
                    <span className="ml-2 text-[#6B6257] tabular-nums">
                      {formatRupiah(selectedSaham.hargaTerakhir)}/lbr
                    </span>
                  </div>
                  <span
                    className={`font-bold tabular-nums ${
                      selectedSaham.persenPerubahan < 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'
                    }`}
                  >
                    {formatPersen(selectedSaham.persenPerubahan)}
                  </span>
                </div>
              )}

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="input-lot-beli"
                    className="text-xs font-bold text-[#6B6257]"
                  >
                    Jumlah Lot
                  </label>
                  <div className="flex items-center gap-1">
                    {[1, 2, 5].map((lotPreset) => (
                      <button
                        key={lotPreset}
                        type="button"
                        onClick={() => {
                          setBeliLot(String(lotPreset));
                          setBeliError(null);
                          setBeliFieldErrors({});
                        }}
                        className="rounded border border-[#D4BC8E] bg-[#FFFDF4] px-2 py-0.5 text-[11px] font-bold text-[#6B6257] hover:border-[#4A2B18] hover:text-[#231F1A]"
                      >
                        {lotPreset} Lot
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  id="input-lot-beli"
                  type="number"
                  step="1"
                  value={beliLot}
                  onChange={(e) => {
                    setBeliLot(e.target.value);
                    setBeliFieldErrors({});
                  }}
                  placeholder="Minimal 1 lot"
                  className={`w-full rounded-md border-2 bg-[#FFFDF4] px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none ${
                    beliFieldErrors.jumlahLot
                      ? 'border-red-400 focus:border-red-600'
                      : 'border-[#D4BC8E] focus:border-[#4A2B18]'
                  }`}
                />
                {beliFieldErrors.jumlahLot ? (
                  <p className="mt-1 text-xs font-semibold text-[#DC2626]">
                    {beliFieldErrors.jumlahLot}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[#6B6257] tabular-nums">
                    Maksimal lot dengan saldo saat ini: <strong>{maxLotBisaDibeli} lot</strong>
                  </p>
                )}
              </div>

              {/* Estimasi Biaya */}
              <div
                className={`rounded-xl border-2 p-3 text-xs ${
                  dompet && estimasiBiayaBeli > dompet.saldoInvestasi
                    ? 'border-red-300 bg-[#FEE2E2]/60 text-[#991B1B]'
                    : 'border-[#EBD89B] bg-[#FFFDF4] text-[#231F1A]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6B6257]">Estimasi Biaya Total</span>
                  <span className="text-base font-extrabold tabular-nums">
                    {formatRupiah(estimasiBiayaBeli)}
                  </span>
                </div>
                {selectedSaham && parsedBeliLot > 0 && (
                  <p className="mt-1 text-[11px] text-[#6B6257] tabular-nums">
                    {parsedBeliLot} lot × 100 lembar × {formatRupiah(selectedSaham.hargaTerakhir)}
                  </p>
                )}
                {dompet && estimasiBiayaBeli > dompet.saldoInvestasi && (
                  <p className="mt-1 text-[11px] font-bold text-[#DC2626]">
                    Melebihi Saldo Investasi ({formatRupiah(dompet.saldoInvestasi)})
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submittingBeli || !selectedSaham}
                className="w-full rounded-md border-2 border-[#14532D] bg-[#16A34A] px-4 py-2.5 text-sm font-extrabold text-white shadow-[2px_2px_0_#14532D] transition-colors hover:bg-[#15803D] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submittingBeli ? 'Memproses Order Beli...' : 'Beli Saham Sekarang'}
              </button>
            </form>
          </section>

          {/* Panel Simulasi Harga Demo */}
          <section className="pixel-card-ivory p-5">
            <div className="flex items-center gap-2 border-b-2 border-[#EFE6D5] pb-3">
              <FlaskConical className="h-5 w-5 text-[#B45309]" />
              <div>
                <h2 className="text-base font-extrabold text-[#231F1A]">
                  Simulasi Harga Saham (Mode Demo)
                </h2>
                <p className="text-xs text-[#6B6257]">
                  Uji skenario saham turun/merah menyala atau naik saat bursa BEI tutup
                </p>
              </div>
            </div>

            <form onSubmit={handleSimulasiHarga} className="mt-3.5 space-y-3">
              {simulasiError && (
                <div
                  role="alert"
                  className="rounded-lg border-2 border-red-300 bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#991B1B]"
                >
                  {simulasiError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="select-saham-simulasi"
                    className="mb-1 block text-xs font-bold text-[#6B6257]"
                  >
                    Emiten Target
                  </label>
                  <select
                    id="select-saham-simulasi"
                    value={simulasiKode}
                    onChange={(e) => setSimulasiKode(e.target.value)}
                    disabled={sahamList.length === 0}
                    className="w-full rounded-md border-2 border-[#D4BC8E] bg-white px-2.5 py-2 text-xs font-bold text-[#231F1A] focus:border-[#4A2B18] focus:outline-none"
                  >
                    {sahamList.map((s) => (
                      <option key={s.id} value={s.kode}>
                        {s.kode} ({formatPersen(s.persenPerubahan)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="input-persen-simulasi"
                    className="mb-1 block text-xs font-bold text-[#6B6257]"
                  >
                    Perubahan (%)
                  </label>
                  <input
                    id="input-persen-simulasi"
                    type="number"
                    step="0.05"
                    value={simulasiPersen}
                    onChange={(e) => {
                      setSimulasiPersen(e.target.value);
                      setSimulasiFieldErrors({});
                    }}
                    placeholder="-4.25"
                    className="w-full rounded-md border-2 border-[#D4BC8E] bg-white px-2.5 py-2 text-xs font-bold tabular-nums focus:border-[#4A2B18] focus:outline-none"
                  />
                  {simulasiFieldErrors.persenPerubahan && (
                    <p className="mt-1 text-[11px] font-semibold text-[#DC2626]">
                      {simulasiFieldErrors.persenPerubahan}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSimulasiPersen('-4.25')}
                  className="rounded-md border border-red-300 bg-[#FEE2E2] px-2.5 py-1 text-[11px] font-bold text-[#DC2626] tabular-nums hover:bg-red-200/70"
                >
                  Merah -4.25%
                </button>
                <button
                  type="button"
                  onClick={() => setSimulasiPersen('-2.50')}
                  className="rounded-md border border-red-300 bg-[#FEE2E2] px-2.5 py-1 text-[11px] font-bold text-[#DC2626] tabular-nums hover:bg-red-200/70"
                >
                  Turun -2.50%
                </button>
                <button
                  type="button"
                  onClick={() => setSimulasiPersen('2.50')}
                  className="rounded-md border border-green-300 bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-bold text-[#15803D] tabular-nums hover:bg-green-200/70"
                >
                  Hijau +2.50%
                </button>
              </div>

              <button
                type="submit"
                disabled={submittingSimulasi || !simulasiKode}
                className="pixel-btn-subtle w-full py-2 text-xs font-extrabold text-[#4A2B18] disabled:opacity-60"
              >
                {submittingSimulasi ? 'Menerapkan Simulasi...' : 'Terapkan Simulasi Harga'}
              </button>
            </form>
          </section>
        </div>
      </div>

      {/* 3. RIWAYAT ORDER BELI/JUAL SAHAM */}
      <section className="pixel-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#EFE6D5] pb-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[#92400E]" />
            <div>
              <h2 className="text-lg font-extrabold text-[#231F1A]">
                Riwayat Order Beli / Jual Saham
              </h2>
              <p className="text-xs text-[#6B6257]">
                Catatan seluruh transaksi saham beserta tujuan dana (Celengan / Saldo Investasi)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter tipe transaksi saham"
              value={filterTipe}
              onChange={(e) => {
                setFilterTipe(e.target.value);
                setRiwayatPage(1);
              }}
              className="rounded-md border-2 border-[#D4BC8E] bg-[#FFFDF4] px-3 py-1.5 text-xs font-bold text-[#231F1A] focus:border-[#4A2B18] focus:outline-none"
            >
              <option value="">Semua Tipe</option>
              <option value="BELI">BELI</option>
              <option value="JUAL">JUAL</option>
            </select>

            <select
              aria-label="Filter emiten saham"
              value={filterSahamId}
              onChange={(e) => {
                setFilterSahamId(e.target.value);
                setRiwayatPage(1);
              }}
              className="rounded-md border-2 border-[#D4BC8E] bg-[#FFFDF4] px-3 py-1.5 text-xs font-bold text-[#231F1A] focus:border-[#4A2B18] focus:outline-none"
            >
              <option value="">Semua Emiten</option>
              {sahamList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.kode}
                </option>
              ))}
            </select>
          </div>
        </div>

        {riwayatError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border-2 border-red-300 bg-[#FEE2E2] px-4 py-3 text-sm text-[#991B1B]"
          >
            {riwayatError}
          </div>
        )}

        <div className="mt-4">
          {loadingRiwayat ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4].map((idx) => (
                <div key={idx} className="h-12 animate-pulse rounded-lg bg-[#EFE6D5]" />
              ))}
            </div>
          ) : riwayat.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#EBD89B] bg-[#FFFDF4] px-6 py-8 text-center">
              <HeroSceneSprite className="h-24 w-auto opacity-80" />
              <p className="mt-2 text-sm font-extrabold text-[#231F1A]">
                Belum Ada Riwayat Transaksi Saham
              </p>
              <p className="mt-0.5 text-xs text-[#6B6257]">
                Order beli atau jual saham yang kamu jalankan akan otomatis tercatat di sini.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b-2 border-[#E7DCC6] text-xs uppercase tracking-wider text-[#6B6257]">
                      <th className="py-2.5 pr-3 font-bold">Waktu</th>
                      <th className="px-3 py-2.5 font-bold">Saham</th>
                      <th className="px-3 py-2.5 font-bold">Tipe</th>
                      <th className="px-3 py-2.5 font-bold">Tujuan / Sumber Dana</th>
                      <th className="px-3 py-2.5 text-right font-bold">Lot</th>
                      <th className="px-3 py-2.5 text-right font-bold">Harga / Lembar</th>
                      <th className="py-2.5 pl-3 text-right font-bold">Total Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE6D5]">
                    {riwayat.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#FFFDF4]">
                        <td className="whitespace-nowrap py-3 pr-3 text-xs text-[#6B6257] tabular-nums">
                          {formatTanggalWaktu(tx.createdAt)}
                        </td>
                        <td className="px-3 py-3">
                          <Link
                            to={`/saham/${encodeURIComponent(tx.saham.kode)}`}
                            className="font-extrabold text-[#231F1A] hover:text-[#B45309] hover:underline"
                          >
                            {tx.saham.kode}
                          </Link>
                          <span className="block text-xs text-[#6B6257]">{tx.saham.nama}</span>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-extrabold ${
                              tx.tipe === 'BELI'
                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                : 'bg-[#FEF3C7] text-[#92400E]'
                            }`}
                          >
                            <PixelCloverIcon className="h-3.5 w-3.5" />
                            <span>{tx.tipe}</span>
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-block rounded-md border px-2 py-0.5 text-xs font-bold ${
                              tx.tujuanDana === 'CELENGAN'
                                ? 'border-[#EBD89B] bg-[#FFFDF4] text-[#92400E]'
                                : 'border-[#C7D9AE] bg-[#F4FAEE] text-[#15803D]'
                            }`}
                          >
                            {tx.tujuanDana === 'CELENGAN' ? 'CELENGAN' : 'SALDO_INVESTASI'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-bold text-[#231F1A] tabular-nums">
                          {tx.jumlahLot} lot
                        </td>
                        <td className="px-3 py-3 text-right text-xs font-semibold text-[#6B6257] tabular-nums">
                          {formatRupiah(tx.hargaPerLembar)}
                        </td>
                        <td className="py-3 pl-3 text-right font-extrabold text-[#231F1A] tabular-nums">
                          {formatRupiah(tx.totalNominal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE6D5] pt-3 text-xs text-[#6B6257]">
                <span className="tabular-nums">
                  Halaman <strong className="text-[#231F1A]">{riwayatMeta.page}</strong> dari{' '}
                  <strong className="text-[#231F1A]">{riwayatMeta.totalPages}</strong> · Total{' '}
                  <strong className="text-[#231F1A]">{riwayatMeta.total}</strong> order
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRiwayatPage((p) => Math.max(1, p - 1))}
                    disabled={riwayatMeta.page <= 1}
                    className="pixel-btn-subtle inline-flex items-center gap-1 px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Sebelumnya</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRiwayatPage((p) => Math.min(riwayatMeta.totalPages, p + 1))
                    }
                    disabled={riwayatMeta.page >= riwayatMeta.totalPages}
                    className="pixel-btn-subtle inline-flex items-center gap-1 px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>Berikutnya</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* MODAL JUAL SAHAM */}
      {jualTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#231F1A]/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-jual-title"
        >
          <div className="pixel-card w-full max-w-md p-5">
            <div className="flex items-start justify-between gap-3 border-b-2 border-[#EFE6D5] pb-3">
              <div>
                <h3 id="modal-jual-title" className="text-lg font-extrabold text-[#231F1A]">
                  Jual Saham {jualTarget.saham.kode}
                </h3>
                <p className="text-xs text-[#6B6257]">
                  {jualTarget.saham.nama} · Dimiliki{' '}
                  <strong className="tabular-nums">{jualTarget.jumlahLot} lot</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setJualTarget(null)}
                className="rounded-md p-1 text-[#6B6257] hover:bg-[#FAF5E8]"
                aria-label="Tutup modal jual"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleJualSaham} className="mt-4 space-y-4">
              {jualError && (
                <div
                  role="alert"
                  className="rounded-lg border-2 border-red-300 bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#991B1B]"
                >
                  {jualError}
                </div>
              )}

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor="input-lot-jual" className="text-xs font-bold text-[#6B6257]">
                    Jumlah Lot Dijual
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setJualLot('1');
                        setJualFieldErrors({});
                      }}
                      className="rounded border border-[#D4BC8E] bg-[#FFFDF4] px-2 py-0.5 text-[11px] font-bold text-[#6B6257] hover:border-[#4A2B18]"
                    >
                      1 Lot
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setJualLot(String(jualTarget.jumlahLot));
                        setJualFieldErrors({});
                      }}
                      className="rounded border border-[#D4BC8E] bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-[#92400E] hover:border-[#4A2B18]"
                    >
                      Semua ({jualTarget.jumlahLot} Lot)
                    </button>
                  </div>
                </div>
                <input
                  id="input-lot-jual"
                  type="number"
                  step="1"
                  value={jualLot}
                  onChange={(e) => {
                    setJualLot(e.target.value);
                    setJualFieldErrors({});
                  }}
                  className={`w-full rounded-md border-2 bg-[#FFFDF4] px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none ${
                    jualFieldErrors.jumlahLot
                      ? 'border-red-400 focus:border-red-600'
                      : 'border-[#D4BC8E] focus:border-[#4A2B18]'
                  }`}
                />
                {jualFieldErrors.jumlahLot ? (
                  <p className="mt-1 text-xs font-semibold text-[#DC2626]">
                    {jualFieldErrors.jumlahLot}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[#6B6257] tabular-nums">
                    Harga jual per lembar: {formatRupiah(jualTarget.saham.hargaTerakhir)} ·
                    Tersedia {jualTarget.jumlahLot} lot
                  </p>
                )}
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-bold text-[#6B6257]">
                  Tujuan Hasil Penjualan
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setJualTujuan('CELENGAN')}
                    className={`flex items-center gap-2 rounded-xl border-2 p-3 text-left transition-colors ${
                      jualTujuan === 'CELENGAN'
                        ? 'border-[#4A2B18] bg-[#FFFDF4] shadow-[2px_2px_0_#D4BC8E]'
                        : 'border-[#E7DCC6] bg-white hover:border-[#D4BC8E]'
                    }`}
                  >
                    <CelenganSprite className="h-8 w-8 shrink-0" />
                    <div>
                      <span className="block text-xs font-extrabold text-[#231F1A]">
                        Celengan
                      </span>
                      <span className="block text-[10px] text-[#6B6257]">
                        Kembali ke tabungan
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setJualTujuan('SALDO_INVESTASI')}
                    className={`flex items-center gap-2 rounded-xl border-2 p-3 text-left transition-colors ${
                      jualTujuan === 'SALDO_INVESTASI'
                        ? 'border-[#4A2B18] bg-[#F4FAEE] shadow-[2px_2px_0_#C7D9AE]'
                        : 'border-[#E7DCC6] bg-white hover:border-[#D4BC8E]'
                    }`}
                  >
                    <PetiHartaSprite className="h-8 w-8 shrink-0" />
                    <div>
                      <span className="block text-xs font-extrabold text-[#231F1A]">
                        Saldo Investasi
                      </span>
                      <span className="block text-[10px] text-[#6B6257]">
                        Siap beli saham lain
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              <div className="rounded-xl border-2 border-[#EBD89B] bg-[#FFFDF4] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#6B6257]">Estimasi Dana Masuk</span>
                  <span className="text-base font-extrabold text-[#15803D] tabular-nums">
                    +{formatRupiah(estimasiHasilJual)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#6B6257]">
                  Masuk ke{' '}
                  <strong>
                    {jualTujuan === 'CELENGAN' ? 'Saldo Celengan' : 'Saldo Investasi'}
                  </strong>
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setJualTarget(null)}
                  className="pixel-btn-subtle px-4 py-2 text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingJual}
                  className="pixel-btn-gold px-4 py-2 text-xs disabled:opacity-60"
                >
                  {submittingJual ? 'Memproses Jual...' : 'Konfirmasi Jual'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
