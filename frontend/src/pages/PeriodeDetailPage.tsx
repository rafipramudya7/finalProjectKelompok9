import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  History,
  Lock,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Save,
  XCircle,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { BudgetHpBar } from '../components/BudgetHpBar';
import { KategoriPixelIcon, PixelPiggyLogo } from '../components/PixelIcons';
import {
  ApiClientError,
  apiFetch,
  formatNamaBulan,
  formatRupiah,
  formatTanggalWaktu,
} from '../lib/api';
import {
  Kategori,
  LogAktivitasItem,
  PaginationMeta,
  PeriodeDetailData,
  StatusPeriode,
} from '../types/contracts';

interface EditableAlokasiRow {
  kategoriId: number;
  nama: string;
  warna: string;
  batasAlokasi: number;
  terpakai: number;
}

const STATUS_STYLE: Record<StatusPeriode, string> = {
  DRAFT: 'bg-[#FEF3C7] text-[#92400E] border-[#F5D06B]',
  AKTIF: 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]',
  SELESAI_SURPLUS: 'bg-[#FEF08A] text-[#854D0E] border-[#EAB308]',
  SELESAI_DEFISIT: 'bg-[#FEE2E2] text-[#DC2626] border-[#FCA5A5]',
  DIBATALKAN: 'bg-stone-100 text-stone-600 border-stone-300',
};

type LogEntitasFilter = '' | 'PeriodeBulanan' | 'TransaksiKeuangan';

export function PeriodeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const initialMsg = (location.state as { createdMessage?: string } | null)?.createdMessage || null;

  const [detail, setDetail] = useState<PeriodeDetailData | null>(null);
  const [logs, setLogs] = useState<LogAktivitasItem[]>([]);
  const [logMeta, setLogMeta] = useState<PaginationMeta | null>(null);
  const [logFilter, setLogFilter] = useState<LogEntitasFilter>('');
  const [logPage, setLogPage] = useState(1);
  const [logsLoading, setLogsLoading] = useState(false);

  const [allKategori, setAllKategori] = useState<Kategori[]>([]);
  const [rows, setRows] = useState<EditableAlokasiRow[]>([]);
  const [selectedNewKatId, setSelectedNewKatId] = useState<string>('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(initialMsg);
  const [actionError, setActionError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);

  const [showEditMeta, setShowEditMeta] = useState(false);
  const [editSangu, setEditSangu] = useState<string>('');
  const [editCatatan, setEditCatatan] = useState<string>('');
  const [savingPeriode, setSavingPeriode] = useState(false);
  const [savingAlokasi, setSavingAlokasi] = useState(false);
  const [processingStatus, setProcessingStatus] = useState(false);
  const [confirmTutupBulan, setConfirmTutupBulan] = useState(false);

  const fetchLogsForPeriode = useCallback(
    async (periodeId: string, fallbackLogs: LogAktivitasItem[]) => {
      setLogsLoading(true);
      try {
        const params = new URLSearchParams({
          periodeId,
          page: String(logPage),
          limit: '10',
        });
        if (logFilter) params.set('entitas', logFilter);

        const logRes = await apiFetch<LogAktivitasItem[]>(`/logs?${params.toString()}`);
        setLogs(logRes.data);
        setLogMeta(logRes.meta ?? null);
      } catch {
        setLogs(fallbackLogs);
        setLogMeta(null);
      } finally {
        setLogsLoading(false);
      }
    },
    [logPage, logFilter]
  );

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [detailRes, kategoriRes] = await Promise.all([
        apiFetch<PeriodeDetailData>(`/periode/${id}`),
        apiFetch<Kategori[]>('/kategori'),
      ]);

      const d = detailRes.data;
      setDetail(d);
      setAllKategori(kategoriRes.data);
      setEditSangu(String(d.sanguBulanan));
      setEditCatatan(d.catatan || '');
      setRows(
        d.alokasi.map((a) => ({
          kategoriId: a.kategoriId,
          nama: a.kategori?.nama || `Kategori #${a.kategoriId}`,
          warna: a.kategori?.warna || '#F5B700',
          batasAlokasi: a.batasAlokasi,
          terpakai: a.terpakai,
        }))
      );

      await fetchLogsForPeriode(id, d.logs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail periode');
    } finally {
      setLoading(false);
    }
  }, [id, fetchLogsForPeriode]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const isEditable = detail?.status === 'DRAFT' || detail?.status === 'AKTIF';

  const totalAlokasiDraft = useMemo(
    () => rows.reduce((sum, r) => sum + (Number.isFinite(r.batasAlokasi) ? r.batasAlokasi : 0), 0),
    [rows]
  );

  const availableCategoriesToAdd = useMemo(() => {
    const usedIds = new Set(rows.map((r) => r.kategoriId));
    return allKategori.filter((k) => !usedIds.has(k.id));
  }, [allKategori, rows]);

  function clearFeedback() {
    setActionMsg(null);
    setActionError(null);
    setFieldErrors([]);
  }

  function handleErrorFeedback(err: unknown) {
    if (err instanceof ApiClientError) {
      setActionError(err.message);
      setFieldErrors(err.errors.map((e) => `${e.field}: ${e.message}`));
    } else {
      setActionError(err instanceof Error ? err.message : 'Terjadi kesalahan pada server');
    }
  }

  async function handleSavePeriodeMeta(e: FormEvent) {
    e.preventDefault();
    if (!id) return;
    clearFeedback();
    setSavingPeriode(true);
    try {
      const res = await apiFetch(`/periode/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          sanguBulanan: Number(editSangu),
          catatan: editCatatan.trim() ? editCatatan.trim() : null,
        }),
      });
      setActionMsg(res.message);
      setShowEditMeta(false);
      await loadData();
    } catch (err) {
      handleErrorFeedback(err);
    } finally {
      setSavingPeriode(false);
    }
  }

  function handleAddKategoriRow() {
    const katId = Number(selectedNewKatId);
    if (!katId) return;
    const kat = allKategori.find((k) => k.id === katId);
    if (!kat) return;
    setRows((prev) => [
      ...prev,
      {
        kategoriId: kat.id,
        nama: kat.nama,
        warna: kat.warna,
        batasAlokasi: 0,
        terpakai: 0,
      },
    ]);
    setSelectedNewKatId('');
  }

  async function handleSaveAlokasi(e: FormEvent) {
    e.preventDefault();
    if (!id || rows.length === 0) return;
    clearFeedback();
    setSavingAlokasi(true);
    try {
      const res = await apiFetch(`/periode/${id}/alokasi`, {
        method: 'PUT',
        body: JSON.stringify({
          items: rows.map((r) => ({
            kategoriId: r.kategoriId,
            batasAlokasi: Number(r.batasAlokasi),
          })),
        }),
      });
      setActionMsg(res.message);
      await loadData();
    } catch (err) {
      handleErrorFeedback(err);
    } finally {
      setSavingAlokasi(false);
    }
  }

  async function handleStatusAction(action: 'aktifkan' | 'batalkan' | 'tutup-bulan') {
    if (!id) return;
    clearFeedback();
    setProcessingStatus(true);
    try {
      const res = await apiFetch(`/periode/${id}/${action}`, {
        method: 'POST',
      });
      setConfirmTutupBulan(false);
      setActionMsg(res.message);
      await loadData();
    } catch (err) {
      handleErrorFeedback(err);
    } finally {
      setProcessingStatus(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="h-52 animate-pulse rounded-lg border-2 border-[#D4BC8E] bg-[#EFE6D5]" />
        <div className="h-72 animate-pulse rounded-lg border-2 border-[#D4BC8E] bg-[#EFE6D5]" />
        <div className="h-44 animate-pulse rounded-lg border-2 border-[#D4BC8E] bg-[#EFE6D5]" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="space-y-4 rounded-lg border-2 border-red-400 bg-[#FEE2E2] p-6 text-[#991B1B]">
        <p className="font-bold">{error || 'Periode tidak ditemukan'}</p>
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/periode" className="inline-flex items-center gap-1 text-sm font-semibold underline">
            <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Periode
          </Link>
          <button
            type="button"
            onClick={() => void loadData()}
            className="pixel-btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#DC2626]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Coba Lagi</span>
          </button>
        </div>
      </div>
    );
  }

  const danaTersedia = detail.summary.danaTersedia;
  const alokasiOverAvailable = totalAlokasiDraft > danaTersedia;
  const sisaBelumDialokasikan = danaTersedia - totalAlokasiDraft;
  const persenDialokasikan =
    danaTersedia > 0 ? Math.round((totalAlokasiDraft / danaTersedia) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          to="/periode"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#6B6257] hover:text-[#231F1A]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Daftar Periode</span>
        </Link>
      </div>

      {/* Feedback Alerts */}
      {actionMsg && (
        <div className="flex items-center gap-2 rounded-lg border-2 border-green-500 bg-[#DCFCE7] px-4 py-3 text-sm font-semibold text-[#15803D]">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}
      {actionError && (
        <div className="rounded-lg border-2 border-red-400 bg-[#FEE2E2] p-4 text-sm text-[#991B1B]">
          <p className="font-bold">{actionError}</p>
          {fieldErrors.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-xs">
              {fieldErrors.map((fe, idx) => (
                <li key={idx}>{fe}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Card 1 — Header Ivory Card + Stepper 5 Status */}
      <section className="pixel-card-ivory p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-[#231F1A]">
                {formatNamaBulan(detail.bulan, detail.tahun)}
              </h1>
              <span
                className={`rounded border px-2 py-0.5 text-[11px] font-extrabold ${STATUS_STYLE[detail.status]}`}
              >
                {detail.status}
              </span>
            </div>
            {detail.catatan && (
              <p className="mt-0.5 text-xs text-[#6B6257]">{detail.catatan}</p>
            )}
          </div>

          {/* Dynamic Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            {isEditable && (
              <button
                type="button"
                onClick={() => setShowEditMeta((prev) => !prev)}
                className="pixel-btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
              >
                <Pencil className="h-3.5 w-3.5 text-[#B45309]" />
                <span>{showEditMeta ? 'Tutup Edit Sangu' : 'Edit Sangu'}</span>
              </button>
            )}

            {detail.status === 'DRAFT' && (
              <>
                <button
                  type="button"
                  disabled={processingStatus}
                  onClick={() => void handleStatusAction('aktifkan')}
                  className="pixel-step-active inline-flex items-center gap-2 px-4 py-1.5 text-sm font-bold disabled:opacity-50"
                >
                  <Play className="h-4 w-4" />
                  <span>Aktifkan Periode</span>
                </button>
                <button
                  type="button"
                  disabled={processingStatus}
                  onClick={() => void handleStatusAction('batalkan')}
                  className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#DC2626] bg-white px-3.5 py-1.5 text-sm font-bold text-[#DC2626] hover:bg-red-50 disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  <span>Batalkan</span>
                </button>
              </>
            )}

            {detail.status === 'AKTIF' && !confirmTutupBulan && (
              <button
                type="button"
                onClick={() => setConfirmTutupBulan(true)}
                className="pixel-btn-gold inline-flex items-center gap-2 px-4 py-1.5 text-sm"
              >
                <PixelPiggyLogo className="h-5 w-5" />
                <span>Tutup Bulan → Celengan</span>
              </button>
            )}

            {!isEditable && (
              <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#D4BC8E] bg-white px-3.5 py-1.5 text-xs font-bold text-[#6B6257]">
                <Lock className="h-3.5 w-3.5" />
                Status Final (Read-Only)
              </span>
            )}
          </div>
        </div>

        {/* Konfirmasi Tutup Bulan */}
        {confirmTutupBulan && detail.status === 'AKTIF' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-[#EAB308] bg-[#FEF9C3] p-3.5">
            <div className="text-sm text-[#713F12]">
              <strong>Konfirmasi Tutup Bulan:</strong>{' '}
              {detail.summary.sisaDana > 0
                ? `Sisa dana sebesar ${formatRupiah(detail.summary.sisaDana)} akan dipindahkan ke Saldo Celengan melalui transaksi atomik.`
                : `Pengeluaran melebihi/pas dengan pemasukan (sisa ${formatRupiah(detail.summary.sisaDana)}). Periode akan ditutup sebagai SELESAI_DEFISIT.`}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmTutupBulan(false)}
                className="pixel-btn-subtle px-3 py-1.5 text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={processingStatus}
                onClick={() => void handleStatusAction('tutup-bulan')}
                className="pixel-btn-gold px-3.5 py-1.5 text-xs disabled:opacity-50"
              >
                {processingStatus ? 'Memproses...' : 'Ya, Tutup Bulan Sekarang'}
              </button>
            </div>
          </div>
        )}

        {/* Stepper 5 Status ala Mockup */}
        <div className="mt-4 grid grid-cols-1 items-center gap-2 text-center text-xs font-extrabold sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
          <div
            className={`rounded-md border px-3 py-2 ${
              detail.status === 'DRAFT'
                ? 'border-[#EAB308] bg-[#FEF3C7] text-[#92400E]'
                : detail.status === 'DIBATALKAN'
                  ? 'border-stone-300 bg-stone-100 text-stone-500'
                  : 'border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]'
            }`}
          >
            {detail.status === 'DRAFT' || detail.status === 'DIBATALKAN' ? '1. DRAFT' : '✓ 1. DRAFT'}
          </div>
          <span className="hidden text-sm font-bold text-[#9C8664] sm:inline">→</span>
          <div
            className={`px-3 py-2 ${
              detail.status === 'AKTIF'
                ? 'pixel-step-active'
                : detail.status === 'SELESAI_SURPLUS' || detail.status === 'SELESAI_DEFISIT'
                  ? 'rounded-md border border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]'
                  : detail.status === 'DIBATALKAN'
                    ? 'rounded-md border border-stone-300 bg-stone-100 text-stone-400 line-through'
                    : 'rounded-md border border-[#E7DCC6] bg-[#FAF2DF] text-[#6B6257]'
            }`}
          >
            2. AKTIF
          </div>
          <span className="hidden text-sm font-bold text-[#9C8664] sm:inline">→</span>
          <div
            className={`rounded-md border px-3 py-2 ${
              detail.status === 'SELESAI_SURPLUS'
                ? 'border-[#EAB308] bg-[#FEF08A] text-[#854D0E]'
                : detail.status === 'SELESAI_DEFISIT'
                  ? 'border-[#FCA5A5] bg-[#FEE2E2] text-[#DC2626]'
                  : detail.status === 'DIBATALKAN'
                    ? 'border-stone-400 bg-stone-200 text-stone-700'
                    : 'border-[#E2CBA3] bg-[#FAF2DF] text-[#6B6257]'
            }`}
          >
            {detail.status === 'DIBATALKAN'
              ? 'DIBATALKAN'
              : detail.status === 'SELESAI_DEFISIT'
                ? '3. SELESAI DEFISIT'
                : '3. SELESAI SURPLUS'}
          </div>
        </div>

        {/* 3 Metric Boxes */}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[#D8C5A0] bg-[#FAF2DF] px-4 py-3">
            <p className="text-xs font-semibold text-[#6B6257]">Sangu Bulanan</p>
            <p className="mt-0.5 text-xl font-extrabold tabular-nums text-[#231F1A]">
              {formatRupiah(detail.sanguBulanan)}
            </p>
          </div>
          <div className="rounded-lg border border-[#D8C5A0] bg-[#FAF2DF] px-4 py-3">
            <p className="text-xs font-semibold text-[#6B6257]">Pemasukan Dadakan</p>
            <p className="mt-0.5 text-xl font-extrabold tabular-nums text-[#16A34A]">
              +{formatRupiah(detail.summary.totalPemasukanTambahan)}
            </p>
          </div>
          <div className="rounded-lg border border-[#D8C5A0] bg-[#FAF2DF] px-4 py-3">
            <p className="text-xs font-semibold text-[#6B6257]">
              {detail.status === 'SELESAI_SURPLUS' ? 'Surplus Masuk Celengan' : 'Sisa Dana Saat Ini'}
            </p>
            <p
              className={`mt-0.5 text-xl font-extrabold tabular-nums ${
                detail.summary.sisaDana >= 0 ? 'text-[#231F1A]' : 'text-[#DC2626]'
              }`}
            >
              {formatRupiah(
                detail.status === 'SELESAI_SURPLUS'
                  ? detail.sisaMasukCelengan
                  : detail.summary.sisaDana
              )}
            </p>
          </div>
        </div>

        {/* Form Ubah Sangu / Catatan (Saat DRAFT / AKTIF) */}
        {isEditable && showEditMeta && (
          <form
            onSubmit={handleSavePeriodeMeta}
            className="mt-4 flex flex-wrap items-end gap-3 border-t border-[#E2CBA3] pt-4"
          >
            <div className="w-48">
              <label className="mb-1 block text-xs font-semibold text-[#6B6257]">
                Ubah Sangu Bulanan (Rp)
              </label>
              <input
                type="number"
                min={1}
                step={10000}
                value={editSangu}
                onChange={(e) => setEditSangu(e.target.value)}
                className="w-full rounded-md border-2 border-[#D4BC8E] bg-white px-3 py-1.5 text-sm font-bold tabular-nums focus:border-[#4A2B18] focus:outline-none"
              />
            </div>
            <div className="min-w-[220px] flex-1">
              <label className="mb-1 block text-xs font-semibold text-[#6B6257]">Catatan</label>
              <input
                type="text"
                value={editCatatan}
                onChange={(e) => setEditCatatan(e.target.value)}
                placeholder="Catatan periode bulan ini..."
                className="w-full rounded-md border-2 border-[#D4BC8E] bg-white px-3 py-1.5 text-sm focus:border-[#4A2B18] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={savingPeriode}
              className="pixel-btn-gold inline-flex items-center gap-1.5 px-4 py-1.5 text-sm disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{savingPeriode ? 'Menyimpan...' : 'Simpan Sangu'}</span>
            </button>
          </form>
        )}
      </section>

      {/* Card 2 — Panel Edit Alokasi Tengah Bulan (Layout Selaras Mockup) */}
      <section className="pixel-card p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-2 pb-4 md:flex-row md:items-center">
          <h2 className="text-lg font-extrabold text-[#231F1A]">
            Edit Alokasi Kategori (Tengah Bulan)
          </h2>
          <div className="text-left md:text-right">
            <p className="text-sm text-[#6B6257] tabular-nums">
              Total Alokasi:{' '}
              <strong className={alokasiOverAvailable ? 'text-[#DC2626]' : 'text-[#231F1A]'}>
                {formatRupiah(totalAlokasiDraft)}
              </strong>{' '}
              / {formatRupiah(danaTersedia)} ({persenDialokasikan}%)
            </p>
            <p
              className={`text-[11px] font-semibold tabular-nums ${
                alokasiOverAvailable ? 'text-[#DC2626]' : 'text-[#16A34A]'
              }`}
            >
              {alokasiOverAvailable
                ? `Melebihi dana sebesar ${formatRupiah(Math.abs(sisaBelumDialokasikan))}`
                : `Sisa belum dialokasikan: ${formatRupiah(sisaBelumDialokasikan)}`}
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveAlokasi} className="space-y-4">
          {rows.length === 0 ? (
            <div className="rounded-lg border-2 border-dashed border-[#D4BC8E] bg-[#FAF5E8] p-6 text-center text-sm text-[#6B6257]">
              Belum ada pos alokasi kategori untuk bulan ini. Tambahkan kategori di bawah ini.
            </div>
          ) : (
            <div className="space-y-3.5">
              {rows.map((row, index) => {
                const persenPakai =
                  row.batasAlokasi > 0
                    ? (row.terpakai / row.batasAlokasi) * 100
                    : row.terpakai > 0
                      ? 101
                      : 0;
                const isOver = row.terpakai > row.batasAlokasi;

                return (
                  <div key={row.kategoriId} className="flex items-start gap-3">
                    <div className="pt-0.5">
                      <KategoriPixelIcon
                        nama={row.nama}
                        warna={row.warna}
                        className="h-9 w-9 shrink-0"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#231F1A]">{row.nama}</span>
                          {isOver && (
                            <span className="rounded border border-red-300 bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-extrabold text-[#DC2626]">
                              [OVER-BUDGET]
                            </span>
                          )}
                          <span className="text-xs text-[#6B6257] tabular-nums">
                            (Terpakai:{' '}
                            <strong className={isOver ? 'text-[#DC2626]' : 'text-[#231F1A]'}>
                              {formatRupiah(row.terpakai)}
                            </strong>
                            )
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-[#6B6257]">Rp</span>
                          <input
                            type="number"
                            min={0}
                            step={10000}
                            disabled={!isEditable}
                            value={row.batasAlokasi}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setRows((prev) =>
                                prev.map((item, i) =>
                                  i === index
                                    ? { ...item, batasAlokasi: Number.isNaN(val) ? 0 : val }
                                    : item
                                )
                              );
                            }}
                            className="w-36 rounded-md border border-[#C9B28A] bg-white px-2.5 py-1 text-right text-sm font-bold tabular-nums focus:border-[#4A2B18] focus:outline-none disabled:bg-stone-100"
                          />
                        </div>
                      </div>

                      <BudgetHpBar persen={persenPakai} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {isEditable && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE6D5] pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedNewKatId}
                  onChange={(e) => setSelectedNewKatId(e.target.value)}
                  disabled={availableCategoriesToAdd.length === 0}
                  className="rounded-md border-2 border-[#D4BC8E] bg-white px-3 py-1.5 text-sm font-medium focus:border-[#4A2B18] focus:outline-none disabled:opacity-50"
                >
                  <option value="">
                    {availableCategoriesToAdd.length === 0
                      ? 'Semua kategori sudah ada'
                      : '+ Tambah Kategori'}
                  </option>
                  {availableCategoriesToAdd.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama}
                    </option>
                  ))}
                </select>
                {selectedNewKatId && (
                  <button
                    type="button"
                    onClick={handleAddKategoriRow}
                    className="pixel-btn-subtle inline-flex items-center gap-1 px-3 py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Pos</span>
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={savingAlokasi || rows.length === 0}
                className="pixel-btn-gold inline-flex items-center gap-2 px-5 py-2 text-sm disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>{savingAlokasi ? 'Menyimpan...' : 'Simpan Perubahan Alokasi'}</span>
              </button>
            </div>
          )}
        </form>
      </section>

      {/* Card 3 — Panel Riwayat Audit Log Per Bulan (Timeline Emas Mockup) */}
      <section className="pixel-card p-5 sm:p-6">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[#B45309]" />
            <h2 className="text-lg font-extrabold text-[#231F1A]">
              Riwayat Audit Log — {formatNamaBulan(detail.bulan, detail.tahun)}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { value: '', label: 'Semua' },
                { value: 'PeriodeBulanan', label: 'Periode' },
                { value: 'TransaksiKeuangan', label: 'Transaksi' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value || 'all'}
                type="button"
                onClick={() => {
                  setLogFilter(opt.value);
                  setLogPage(1);
                }}
                className={`rounded-md border px-2.5 py-1 text-xs font-bold transition-colors ${
                  logFilter === opt.value
                    ? 'border-[#4A2B18] bg-[#F9E3A0] text-[#4A2B18]'
                    : 'border-[#D4BC8E] bg-[#FAF5E8] text-[#6B6257] hover:text-[#231F1A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => id && void fetchLogsForPeriode(id, detail.logs || [])}
              title="Refresh log"
              className="rounded-md border border-[#D4BC8E] bg-white p-1.5 text-[#6B6257] hover:bg-[#FAF5E8]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${logsLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {logsLoading ? (
          <div className="h-28 animate-pulse rounded-lg bg-[#EFE6D5]" />
        ) : logs.length === 0 ? (
          <p className="rounded-lg border border-[#EFE6D5] bg-[#FAF5E8] p-4 text-sm text-[#6B6257]">
            Belum ada catatan aktivitas pada filter periode ini.
          </p>
        ) : (
          <>
            <div className="relative ml-2 space-y-3 border-l-2 border-[#E2C78E] pl-5">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="relative flex flex-col justify-between gap-1 text-sm sm:flex-row sm:items-center sm:gap-3"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-[#C79229] bg-[#FFFDF4]"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-[#E5C98B] bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-extrabold text-[#92400E]">
                      {log.aksi}
                    </span>
                    <span className="text-[#231F1A]">{log.detail}</span>
                  </div>
                  <span className="shrink-0 text-xs tabular-nums text-[#6B6257]">
                    {formatTanggalWaktu(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>

            {logMeta && logMeta.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-[#EFE6D5] pt-3 text-xs text-[#6B6257]">
                <span className="tabular-nums">
                  Halaman {logMeta.page} dari {logMeta.totalPages} ({logMeta.total} log)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={logPage <= 1}
                    onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                    className="pixel-btn-subtle inline-flex items-center gap-1 px-2.5 py-1 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={logPage >= logMeta.totalPages}
                    onClick={() => setLogPage((p) => Math.min(logMeta.totalPages, p + 1))}
                    className="pixel-btn-subtle inline-flex items-center gap-1 px-2.5 py-1 disabled:opacity-40"
                  >
                    Next <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
