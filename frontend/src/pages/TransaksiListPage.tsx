import {
  ArrowRight,
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FilterX,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  AlarmMerahSprite,
  HeroSceneSprite,
  KategoriPixelIcon,
  KoinEmasSprite,
} from '../components/PixelIcons';
import { TransaksiModal, TransaksiQuickForm } from '../components/TransaksiModal';
import { apiFetch, formatNamaBulan, formatRupiah, formatTanggalWaktu } from '../lib/api';
import {
  Kategori,
  NotifikasiItem,
  PaginationMeta,
  PeriodeSummaryItem,
  StatusPeriode,
  Tag,
  TipeTransaksi,
  TransaksiKeuangan,
} from '../types/contracts';

interface TransaksiListItem extends TransaksiKeuangan {
  periode?: {
    id: number;
    bulan: number;
    tahun: number;
    status: StatusPeriode;
  };
}

type SortPreset = 'tanggal_desc' | 'tanggal_asc' | 'nominal_desc' | 'nominal_asc';

const PAGE_LIMIT = 8;

function getPageNumbers(current: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  if (current > 3) pages.push('ellipsis');
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (current < totalPages - 2) pages.push('ellipsis');
  pages.push(totalPages);
  return pages;
}

export function TransaksiListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  // Filter state
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [periodeId, setPeriodeId] = useState<string>('');
  const [tipe, setTipe] = useState<string>('');
  const [kategoriId, setKategoriId] = useState<string>('');
  const [tagId, setTagId] = useState<string>('');
  const [overBudgetOnly, setOverBudgetOnly] = useState<boolean>(
    () => searchParams.get('overBudget') === 'true'
  );
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [sortPreset, setSortPreset] = useState<SortPreset>('tanggal_desc');
  const [page, setPage] = useState<number>(1);

  // Data state
  const [items, setItems] = useState<TransaksiListItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Master filter dropdowns from backend API
  const [periodeList, setPeriodeList] = useState<PeriodeSummaryItem[]>([]);
  const [kategoriList, setKategoriList] = useState<Kategori[]>([]);
  const [tagList, setTagList] = useState<Tag[]>([]);
  const [unreadNotifs, setUnreadNotifs] = useState<NotifikasiItem[]>([]);
  const [markingNotifId, setMarkingNotifId] = useState<number | null>(null);

  // Modal & toast state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalDefaultTipe, setModalDefaultTipe] = useState<TipeTransaksi>('PENGELUARAN');
  const [refreshSignal, setRefreshSignal] = useState<number>(0);
  const [toast, setToast] = useState<{ text: string; isAlert?: boolean } | null>(() => {
    const state = location.state as { flashMessage?: string } | null;
    return state?.flashMessage ? { text: state.flashMessage } : null;
  });

  // Sinkronkan query ?overBudget=true saat klik ikon lonceng di Navbar
  useEffect(() => {
    if (searchParams.get('overBudget') === 'true') {
      setOverBudgetOnly(true);
      setPage(1);
    }
  }, [searchParams]);

  // Debounce search input agar fetch tidak berlebihan saat mengetik
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Load master dropdowns (Periode, Kategori, Tag) & Notifikasi Over-Budget dari backend
  const loadMasterData = useCallback(async (signal?: AbortSignal) => {
    try {
      const [periodeRes, kategoriRes, tagRes, notifRes] = await Promise.all([
        apiFetch<PeriodeSummaryItem[]>('/periode?limit=50&sortBy=tahun&order=desc', { signal }),
        apiFetch<Kategori[]>('/kategori', { signal }),
        apiFetch<Tag[]>('/tag', { signal }),
        apiFetch<NotifikasiItem[]>('/notifikasi?unreadOnly=true', { signal }),
      ]);
      setPeriodeList(periodeRes.data);
      setKategoriList(kategoriRes.data);
      setTagList(tagRes.data);
      setUnreadNotifs(notifRes.data);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      // Error daftar utama tetap ditampilkan di panel utama
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadMasterData(controller.signal);
    return () => controller.abort();
  }, [loadMasterData, refreshSignal]);

  // Load transaksi dengan semua filter, sort, & pagination
  const fetchTransaksi = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const [sortBy, order] = sortPreset.split('_') as ['tanggal' | 'nominal', 'asc' | 'desc'];
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_LIMIT),
          sortBy,
          order,
        });

        if (debouncedSearch) params.set('search', debouncedSearch);
        if (periodeId) params.set('periodeId', periodeId);
        if (tipe) params.set('tipe', tipe);
        if (kategoriId) params.set('kategoriId', kategoriId);
        if (tagId) params.set('tagId', tagId);
        if (overBudgetOnly) params.set('overBudget', 'true');
        if (startDate) params.set('startDate', startDate);
        if (endDate) params.set('endDate', endDate);

        const res = await apiFetch<TransaksiListItem[]>(`/transaksi?${params.toString()}`, {
          signal,
        });
        setItems(res.data);
        if (res.meta) {
          setMeta(res.meta);
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Gagal memuat daftar transaksi');
      } finally {
        setLoading(false);
      }
    },
    [
      page,
      sortPreset,
      debouncedSearch,
      periodeId,
      tipe,
      kategoriId,
      tagId,
      overBudgetOnly,
      startDate,
      endDate,
    ]
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchTransaksi(controller.signal);
    return () => controller.abort();
  }, [fetchTransaksi, refreshSignal]);

  const hasActiveFilter = useMemo(
    () =>
      Boolean(
        debouncedSearch ||
          periodeId ||
          tipe ||
          kategoriId ||
          tagId ||
          overBudgetOnly ||
          startDate ||
          endDate
      ),
    [debouncedSearch, periodeId, tipe, kategoriId, tagId, overBudgetOnly, startDate, endDate]
  );

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setPeriodeId('');
    setTipe('');
    setKategoriId('');
    setTagId('');
    setOverBudgetOnly(false);
    setStartDate('');
    setEndDate('');
    setSortPreset('tanggal_desc');
    setPage(1);
    if (searchParams.has('overBudget')) {
      setSearchParams({}, { replace: true });
    }
  };

  const handleToggleOverBudget = () => {
    const nextValue = !overBudgetOnly;
    setOverBudgetOnly(nextValue);
    setPage(1);
    if (!nextValue && searchParams.has('overBudget')) {
      setSearchParams({}, { replace: true });
    }
  };

  const handleMarkNotifRead = async (notifId: number) => {
    setMarkingNotifId(notifId);
    try {
      await apiFetch(`/notifikasi/${notifId}/baca`, { method: 'PATCH' });
      setUnreadNotifs((prev) => prev.filter((item) => item.id !== notifId));
    } catch {
      // Abaikan jika gagal menandai dibaca
    } finally {
      setMarkingNotifId(null);
    }
  };

  const handleExportCsv = () => {
    if (items.length === 0) return;
    const headers = ['ID', 'Tanggal', 'Tipe', 'Judul', 'Kategori', 'Nominal', 'OverBudget', 'Tags', 'Catatan'];
    const rows = items.map((tx) => [
      String(tx.id),
      new Date(tx.tanggal).toISOString(),
      tx.tipe,
      tx.judul,
      tx.alokasi?.kategori?.nama ?? 'Pemasukan Tambahan',
      String(tx.nominal),
      tx.isOverBudget ? 'YA' : 'TIDAK',
      (tx.tags ?? []).map((t) => `#${t.tag.nama}`).join(' '),
      tx.catatan ?? '',
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sakusangu-transaksi-halaman-${meta.page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleTransaksiCreated = (created: TransaksiKeuangan, message: string) => {
    setToast({
      text: message,
      isAlert: created.isOverBudget,
    });
    setPage(1);
    setRefreshSignal((prev) => prev + 1);
  };

  const activePeriode = useMemo(
    () => periodeList.find((p) => p.status === 'AKTIF') ?? null,
    [periodeList]
  );

  const rangeStart = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const rangeEnd = Math.min(meta.total, meta.page * meta.limit);

  return (
    <div className="space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <KoinEmasSprite className="h-11 w-11" />
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#231F1A]">
              Daftar &amp; Catat Transaksi
            </h1>
            <p className="text-xs font-medium text-[#6B6257] sm:text-sm">
              Kelola pengeluaran per kategori, pemasukan dadakan, multi-tag, dan pantau alarm
              over-budget.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setModalDefaultTipe('PEMASUKAN_TAMBAHAN');
              setIsModalOpen(true);
            }}
            className="pixel-btn-subtle inline-flex items-center gap-1.5 px-3.5 py-2 text-xs text-[#15803D] sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Pemasukan Dadakan</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setModalDefaultTipe('PENGELUARAN');
              setIsModalOpen(true);
            }}
            className="pixel-btn-gold inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Modal Catat Transaksi</span>
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-sm font-semibold ${
            toast.isAlert
              ? 'border-red-300 bg-[#FEE2E2] text-[#991B1B]'
              : 'border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {toast.isAlert ? (
              <AlarmMerahSprite className="h-6 w-6 shrink-0" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="rounded-lg px-2 py-0.5 text-xs font-bold opacity-75 hover:opacity-100"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Strip Notifikasi Alarm Over-Budget Belum Dibaca */}
      {unreadNotifs.length > 0 && (
        <div className="rounded-2xl border-2 border-red-300 bg-[#FEE2E2] p-3.5 text-[#991B1B] shadow-sm">
          <div className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#DC2626]">
            <AlarmMerahSprite className="h-5 w-5" />
            <BellRing className="h-3.5 w-3.5" />
            <span>Alarm Over-Budget Belum Dibaca ({unreadNotifs.length})</span>
          </div>
          <div className="space-y-1.5">
            {unreadNotifs.slice(0, 3).map((notif) => (
              <div
                key={notif.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-white/90 px-3 py-2 text-xs text-[#231F1A]"
              >
                <span className="font-semibold text-[#991B1B]">{notif.pesan}</span>
                <button
                  type="button"
                  disabled={markingNotifId === notif.id}
                  onClick={() => void handleMarkNotifRead(notif.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-[#FEE2E2] px-2.5 py-1 text-[11px] font-bold text-[#991B1B] hover:bg-red-200 disabled:opacity-50"
                >
                  <Check className="h-3 w-3" />
                  <span>{markingNotifId === notif.id ? '...' : 'Tandai Dibaca'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Toolbar Pencarian & Filter Multi-Kriteria */}
      <section className="pixel-card p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Box */}
          <div className="relative min-w-[210px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6257]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari judul atau catatan..."
              className="w-full rounded-xl border-2 border-[#D8C5A0] bg-[#FFFDF8] py-2 pl-9 pr-3 text-sm text-[#231F1A] placeholder:text-[#9C8F7C] focus:border-[#4A2B18] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Filter Periode */}
          <select
            aria-label="Filter Periode"
            value={periodeId}
            onChange={(e) => {
              setPeriodeId(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-xs font-semibold text-[#231F1A] focus:border-[#4A2B18] focus:outline-none sm:text-sm"
          >
            <option value="">Semua Periode</option>
            {periodeList.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {formatNamaBulan(p.bulan, p.tahun)} ({p.status})
              </option>
            ))}
          </select>

          {/* Filter Tipe */}
          <select
            aria-label="Filter Tipe"
            value={tipe}
            onChange={(e) => {
              setTipe(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-xs font-semibold text-[#231F1A] focus:border-[#4A2B18] focus:outline-none sm:text-sm"
          >
            <option value="">Semua Tipe</option>
            <option value="PENGELUARAN">Pengeluaran</option>
            <option value="PEMASUKAN_TAMBAHAN">Pemasukan Dadakan</option>
          </select>

          {/* Filter Kategori */}
          <select
            aria-label="Filter Kategori"
            value={kategoriId}
            onChange={(e) => {
              setKategoriId(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-xs font-semibold text-[#231F1A] focus:border-[#4A2B18] focus:outline-none sm:text-sm"
          >
            <option value="">Semua Kategori</option>
            {kategoriList.map((k) => (
              <option key={k.id} value={String(k.id)}>
                {k.nama}
              </option>
            ))}
          </select>

          {/* Filter Tag M:N */}
          <select
            aria-label="Filter Tag"
            value={tagId}
            onChange={(e) => {
              setTagId(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-xs font-semibold text-[#231F1A] focus:border-[#4A2B18] focus:outline-none sm:text-sm"
          >
            <option value="">Semua Tag</option>
            {tagList.map((t) => (
              <option key={t.id} value={String(t.id)}>
                #{t.nama}
              </option>
            ))}
          </select>

          {/* Toggle Over-Budget */}
          <button
            type="button"
            onClick={handleToggleOverBudget}
            className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-xs font-bold transition-all sm:text-sm ${
              overBudgetOnly
                ? 'border-[#DC2626] bg-[#DC2626] text-white shadow-[1px_1px_0_#7F1D1D]'
                : 'border-[#E7DCC6] bg-[#FFFDF4] text-[#6B6257] hover:border-[#DC2626] hover:text-[#DC2626]'
            }`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${overBudgetOnly ? 'bg-white' : 'bg-[#DC2626]'}`}
            />
            <span>Over-Budget</span>
          </button>

          {/* Dropdown Pengurutan */}
          <select
            aria-label="Urutkan Transaksi"
            value={sortPreset}
            onChange={(e) => {
              setSortPreset(e.target.value as SortPreset);
              setPage(1);
            }}
            className="rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-xs font-semibold text-[#231F1A] focus:border-[#4A2B18] focus:outline-none sm:text-sm"
          >
            <option value="tanggal_desc">Urutkan: Terbaru</option>
            <option value="tanggal_asc">Urutkan: Terlama</option>
            <option value="nominal_desc">Nominal: Terbesar</option>
            <option value="nominal_asc">Nominal: Terkecil</option>
          </select>
        </div>

        {/* Baris Rentang Tanggal & Reset */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#EFE6D5] pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6257]">
            <span className="inline-flex items-center gap-1 font-bold text-[#4A2B18]">
              <Calendar className="h-3.5 w-3.5" />
              <span>Rentang Tanggal:</span>
            </span>
            <input
              type="date"
              aria-label="Tanggal Mulai"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-[#D8C5A0] bg-[#FFFDF8] px-2.5 py-1 text-xs font-medium text-[#231F1A] focus:border-[#4A2B18] focus:outline-none"
            />
            <span>s/d</span>
            <input
              type="date"
              aria-label="Tanggal Akhir"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-[#D8C5A0] bg-[#FFFDF8] px-2.5 py-1 text-xs font-medium text-[#231F1A] focus:border-[#4A2B18] focus:outline-none"
            />
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D8C5A0] bg-[#FAF5E8] px-2.5 py-1 text-xs font-bold text-[#92400E] hover:bg-[#FEF3C7]"
            >
              <FilterX className="h-3.5 w-3.5" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </section>

      {/* Layout 2 Kolom: Kiri Daftar Transaksi (~65%) & Kanan Catat Transaksi Cepat (~35%) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Kolom Kiri — Daftar Transaksi */}
        <section className="pixel-card overflow-hidden lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE6D5] bg-[#FFFDF8] px-5 py-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#231F1A]">Daftar Transaksi</h2>
              <p className="text-xs font-medium text-[#6B6257] tabular-nums">
                {meta.total} Transaksi Terdaftar
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void fetchTransaksi()}
                title="Segarkan Data"
                className="pixel-btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#6B6257]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                disabled={items.length === 0}
                onClick={handleExportCsv}
                className="pixel-btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#231F1A] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* 4 State UI: Loading / Error / Empty / List */}
          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="h-20 animate-pulse rounded-xl bg-[#EFE6D5]" />
              ))}
            </div>
          ) : error ? (
            <div className="p-5">
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-[#FEE2E2] p-4 text-sm text-[#991B1B]"
              >
                <p className="font-bold">Gagal memuat daftar transaksi</p>
                <p className="mt-1 text-xs">{error}</p>
                <button
                  type="button"
                  onClick={() => void fetchTransaksi()}
                  className="mt-3 rounded-lg border border-red-400 bg-white px-3 py-1.5 text-xs font-bold text-[#991B1B] hover:bg-red-50"
                >
                  Coba Lagi
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="p-6">
              <div className="flex flex-col items-center rounded-2xl border border-[#EBD89B] bg-[#FFFDF4] px-6 py-10 text-center">
                <HeroSceneSprite className="h-28 w-auto opacity-85" />
                <h3 className="mt-4 text-base font-extrabold text-[#231F1A]">
                  Belum ada transaksi di filter ini
                </h3>
                <p className="mt-1 max-w-md text-xs text-[#6B6257]">
                  {hasActiveFilter
                    ? 'Coba ubah kata kunci pencarian atau reset filter untuk melihat transaksi lainnya.'
                    : 'Catat pengeluaran harian atau pemasukan dadakan pertamamu di panel sebelah kanan.'}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="pixel-btn-subtle px-4 py-2 text-xs"
                    >
                      Reset Filter
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className="pixel-btn-gold inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Catat Transaksi</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-[#EFE6D5]">
              {items.map((tx) => {
                const isPemasukan = tx.tipe === 'PEMASUKAN_TAMBAHAN';
                const kategoriNama = tx.alokasi?.kategori?.nama ?? 'Pengeluaran';
                const kategoriWarna = tx.alokasi?.kategori?.warna ?? '#F59E0B';
                const txTags = tx.tags ?? [];

                return (
                  <li key={tx.id}>
                    <Link
                      to={`/transaksi/${tx.id}`}
                      className="group flex flex-col justify-between gap-3 px-5 py-4 transition-colors hover:bg-[#FFFDF4] sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-start gap-3.5">
                        {/* Ikon Pixel Kategori / Koin Emas */}
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 ${
                            isPemasukan
                              ? 'border-[#86EFAC] bg-[#F0FDF4]'
                              : tx.isOverBudget
                                ? 'border-red-300 bg-[#FEF2F2]'
                                : 'border-[#E7DCC6] bg-[#FAF5E8]'
                          }`}
                        >
                          {isPemasukan ? (
                            <KoinEmasSprite className="h-8 w-8" />
                          ) : (
                            <KategoriPixelIcon
                              nama={kategoriNama}
                              warna={kategoriWarna}
                              className="h-8 w-8"
                            />
                          )}
                        </div>

                        {/* Info Judul, Kategori, Tanggal, Tag M:N, & Badge Over-Budget */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-extrabold text-[#231F1A] group-hover:text-[#B45309]">
                              {tx.judul}
                            </p>
                            {tx.isOverBudget && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-red-300 bg-[#FEE2E2] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#DC2626]">
                                <AlarmMerahSprite className="h-3.5 w-3.5" />
                                <span>OVER BUDGET</span>
                              </span>
                            )}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B6257]">
                            <span
                              className={`font-semibold ${
                                isPemasukan ? 'text-[#15803D]' : 'text-[#4A2B18]'
                              }`}
                            >
                              {isPemasukan ? 'Pemasukan Tambahan' : kategoriNama}
                            </span>
                            <span>·</span>
                            <span>{formatTanggalWaktu(tx.tanggal)}</span>
                            {tx.periode && (
                              <>
                                <span>·</span>
                                <span className="rounded bg-[#FAF5E8] px-1.5 py-0.5 text-[11px] font-semibold text-[#6B6257]">
                                  {formatNamaBulan(tx.periode.bulan, tx.periode.tahun)}
                                </span>
                              </>
                            )}
                          </div>

                          {txTags.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {txTags.map(({ tag }) => (
                                <span
                                  key={tag.id}
                                  className="rounded-full border border-[#E7DCC6] bg-[#FAF5E8] px-2 py-0.5 text-[11px] font-semibold text-[#6B6257]"
                                >
                                  #{tag.nama}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Nominal tabular-nums + panah */}
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span
                          className={`text-base font-extrabold tabular-nums ${
                            isPemasukan ? 'text-[#16A34A]' : 'text-[#DC2626]'
                          }`}
                        >
                          {isPemasukan ? '+' : '-'}
                          {formatRupiah(tx.nominal)}
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#9C8F7C] transition-transform group-hover:translate-x-0.5 group-hover:text-[#4A2B18]" />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Footer Pagination */}
          {!loading && !error && meta.total > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE6D5] bg-[#FFFDF8] px-5 py-3.5">
              <p className="text-xs font-medium text-[#6B6257] tabular-nums">
                Menampilkan <strong>{rangeStart}</strong>–<strong>{rangeEnd}</strong> dari{' '}
                <strong>{meta.total}</strong> transaksi
              </p>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Halaman sebelumnya"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D8C5A0] bg-white text-[#231F1A] hover:bg-[#FAF5E8] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {getPageNumbers(meta.page, meta.totalPages).map((entry, idx) =>
                  entry === 'ellipsis' ? (
                    <span key={`e-${idx}`} className="px-1.5 text-xs text-[#6B6257]">
                      ...
                    </span>
                  ) : (
                    <button
                      key={entry}
                      type="button"
                      onClick={() => setPage(entry)}
                      className={`inline-flex h-8 min-w-[2rem] items-center justify-center rounded-lg px-2 text-xs font-bold tabular-nums transition-colors ${
                        entry === meta.page
                          ? 'border-2 border-[#4A2B18] bg-[#F7C948] text-[#231F1A] shadow-[1px_1px_0_#4A2B18]'
                          : 'border border-[#D8C5A0] bg-white text-[#6B6257] hover:bg-[#FAF5E8] hover:text-[#231F1A]'
                      }`}
                    >
                      {entry}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  aria-label="Halaman berikutnya"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#D8C5A0] bg-white text-[#231F1A] hover:bg-[#FAF5E8] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Kolom Kanan — Form Catat Transaksi Cepat */}
        <aside className="pixel-card-ivory p-5 lg:col-span-4 lg:sticky lg:top-20">
          <div className="mb-4 border-b border-[#EBD89B] pb-3">
            <h2 className="text-lg font-extrabold text-[#231F1A]">Catat Transaksi Cepat</h2>
            <p className="mt-0.5 text-xs text-[#6B6257]">
              {activePeriode
                ? `Periode aktif: ${formatNamaBulan(activePeriode.bulan, activePeriode.tahun)}`
                : 'Pilih periode aktif untuk mulai mencatat transaksi'}
            </p>
          </div>

          <TransaksiQuickForm
            compact
            refreshSignal={refreshSignal}
            defaultPeriodeId={activePeriode?.id}
            onSuccess={handleTransaksiCreated}
          />
        </aside>
      </div>

      {/* Modal Global + Catat Transaksi */}
      <TransaksiModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        defaultTipe={modalDefaultTipe}
        defaultPeriodeId={activePeriode?.id}
        onSuccess={handleTransaksiCreated}
      />
    </div>
  );
}
