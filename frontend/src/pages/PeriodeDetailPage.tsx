import { ArrowLeft, CheckCircle2, History, Lock, Play, Plus, Save, XCircle } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BudgetHpBar } from '../components/BudgetHpBar';
import { AlarmMerahSprite, CelenganSprite } from '../components/PixelIcons';
import {
  ApiClientError,
  apiFetch,
  formatNamaBulan,
  formatRupiah,
  formatTanggalWaktu,
} from '../lib/api';
import { Kategori, LogAktivitasItem, PeriodeDetailData, StatusPeriode } from '../types/contracts';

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

export function PeriodeDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [detail, setDetail] = useState<PeriodeDetailData | null>(null);
  const [logs, setLogs] = useState<LogAktivitasItem[]>([]);
  const [allKategori, setAllKategori] = useState<Kategori[]>([]);
  const [rows, setRows] = useState<EditableAlokasiRow[]>([]);
  const [selectedNewKatId, setSelectedNewKatId] = useState<string>('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);

  const [editSangu, setEditSangu] = useState<string>('');
  const [editCatatan, setEditCatatan] = useState<string>('');
  const [savingPeriode, setSavingPeriode] = useState(false);
  const [savingAlokasi, setSavingAlokasi] = useState(false);
  const [processingStatus, setProcessingStatus] = useState(false);
  const [confirmTutupBulan, setConfirmTutupBulan] = useState(false);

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

      // Coba endpoint /api/logs?periodeId=:id (Anggota 2); jika belum siap (501), gunakan logs dari detail periode
      try {
        const logRes = await apiFetch<LogAktivitasItem[]>(`/logs?periodeId=${id}`);
        setLogs(logRes.data);
      } catch {
        setLogs(d.logs || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail periode');
    } finally {
      setLoading(false);
    }
  }, [id]);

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
      <div className="space-y-4">
        <div className="h-44 animate-pulse rounded-2xl border border-[#E7DCC6] bg-[#EFE6D5]" />
        <div className="h-72 animate-pulse rounded-2xl border border-[#E7DCC6] bg-[#EFE6D5]" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="space-y-4 rounded-2xl border border-red-300 bg-[#FEE2E2] p-6 text-[#991B1B]">
        <p className="font-bold">{error || 'Periode tidak ditemukan'}</p>
        <Link to="/periode" className="inline-flex items-center gap-1 text-sm font-semibold underline">
          <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Periode
        </Link>
      </div>
    );
  }

  const danaTersedia = detail.summary.danaTersedia;
  const alokasiOverAvailable = totalAlokasiDraft > danaTersedia;
  const persenDialokasikan =
    danaTersedia > 0 ? Math.min(100, Math.round((totalAlokasiDraft / danaTersedia) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          to="/periode"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B6257] hover:text-[#231F1A]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Daftar Periode</span>
        </Link>
      </div>

      {/* Feedback Alerts */}
      {actionMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-green-300 bg-[#DCFCE7] px-4 py-3 text-sm font-medium text-[#15803D]">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}
      {actionError && (
        <div className="rounded-xl border border-red-300 bg-[#FEE2E2] p-4 text-sm text-[#991B1B]">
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

      {/* Header Ivory Card + Stepper 5 Status */}
      <section className="rounded-2xl border border-[#EBD89B] bg-[#FFFDF4] p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-extrabold text-[#231F1A]">
                {formatNamaBulan(detail.bulan, detail.tahun)}
              </h1>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold ${STATUS_STYLE[detail.status]}`}
              >
                {detail.status}
              </span>
            </div>
            <p className="mt-1 text-sm text-[#6B6257]">
              {detail.catatan || 'Kelola pembagian alokasi kategori dan status siklus bulanan.'}
            </p>
          </div>

          {/* Dynamic Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            {detail.status === 'DRAFT' && (
              <>
                <button
                  type="button"
                  disabled={processingStatus}
                  onClick={() => void handleStatusAction('aktifkan')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#15803D] disabled:opacity-50"
                >
                  <Play className="h-4 w-4" />
                  <span>Aktifkan Periode</span>
                </button>
                <button
                  type="button"
                  disabled={processingStatus}
                  onClick={() => void handleStatusAction('batalkan')}
                  className="inline-flex items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#DC2626] hover:bg-red-50 disabled:opacity-50"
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
                className="inline-flex items-center gap-2 rounded-xl border border-[#D99B00] bg-[#F5B700] px-4 py-2.5 text-sm font-bold text-[#231F1A] shadow-sm hover:bg-[#E5A800]"
              >
                <CelenganSprite className="h-5 w-5" />
                <span>Tutup Bulan → Celengan</span>
              </button>
            )}

            {!isEditable && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7DCC6] bg-white px-3.5 py-2 text-xs font-semibold text-[#6B6257]">
                <Lock className="h-4 w-4" />
                Status Final (Read-Only)
              </span>
            )}
          </div>
        </div>

        {/* Konfirmasi Tutup Bulan */}
        {confirmTutupBulan && detail.status === 'AKTIF' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAB308] bg-[#FEF9C3] p-4">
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
                className="rounded-lg border border-[#E7DCC6] bg-white px-3 py-1.5 text-xs font-semibold text-[#6B6257]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={processingStatus}
                onClick={() => void handleStatusAction('tutup-bulan')}
                className="rounded-lg bg-[#F5B700] px-3.5 py-1.5 text-xs font-bold text-[#231F1A] hover:bg-[#E5A800] disabled:opacity-50"
              >
                {processingStatus ? 'Memproses...' : 'Ya, Tutup Bulan Sekarang'}
              </button>
            </div>
          </div>
        )}

        {/* Stepper 5 Status */}
        <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-[#EFE6D5] bg-white p-3 text-center text-xs font-bold">
          <div
            className={`rounded-lg py-2 ${
              detail.status === 'DRAFT'
                ? 'bg-[#FEF3C7] text-[#92400E]'
                : detail.status === 'DIBATALKAN'
                  ? 'bg-stone-100 text-stone-500'
                  : 'bg-[#DCFCE7] text-[#15803D]'
            }`}
          >
            1. DRAFT
          </div>
          <div
            className={`rounded-lg py-2 ${
              detail.status === 'AKTIF'
                ? 'bg-[#DCFCE7] text-[#15803D]'
                : detail.status === 'SELESAI_SURPLUS' || detail.status === 'SELESAI_DEFISIT'
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : detail.status === 'DIBATALKAN'
                    ? 'bg-stone-100 text-stone-500 line-through'
                    : 'bg-[#FAF5E8] text-[#6B6257]'
            }`}
          >
            2. AKTIF
          </div>
          <div
            className={`rounded-lg py-2 ${
              detail.status === 'SELESAI_SURPLUS'
                ? 'bg-[#FEF08A] text-[#854D0E]'
                : detail.status === 'SELESAI_DEFISIT'
                  ? 'bg-[#FEE2E2] text-[#DC2626]'
                  : detail.status === 'DIBATALKAN'
                    ? 'bg-stone-200 text-stone-700'
                    : 'bg-[#FAF5E8] text-[#6B6257]'
            }`}
          >
            {detail.status === 'DIBATALKAN'
              ? 'DIBATALKAN'
              : detail.status === 'SELESAI_DEFISIT'
                ? '3. SELESAI DEFISIT'
                : '3. SELESAI SURPLUS'}
          </div>
        </div>

        {/* 3 Metrics */}
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E7DCC6] bg-white p-4">
            <p className="text-xs font-semibold text-[#6B6257]">Sangu Bulanan</p>
            <p className="mt-1 text-xl font-extrabold tabular-nums text-[#231F1A]">
              {formatRupiah(detail.sanguBulanan)}
            </p>
          </div>
          <div className="rounded-xl border border-[#E7DCC6] bg-white p-4">
            <p className="text-xs font-semibold text-[#6B6257]">Pemasukan Dadakan</p>
            <p className="mt-1 text-xl font-extrabold tabular-nums text-[#16A34A]">
              +{formatRupiah(detail.summary.totalPemasukanTambahan)}
            </p>
          </div>
          <div className="rounded-xl border border-[#E7DCC6] bg-white p-4">
            <p className="text-xs font-semibold text-[#6B6257]">
              {detail.status === 'SELESAI_SURPLUS' ? 'Surplus Masuk Celengan' : 'Sisa Dana Saat Ini'}
            </p>
            <p
              className={`mt-1 text-xl font-extrabold tabular-nums ${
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
        {isEditable && (
          <form
            onSubmit={handleSavePeriodeMeta}
            className="mt-4 flex flex-wrap items-end gap-3 border-t border-[#EFE6D5] pt-4"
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
                className="w-full rounded-xl border border-[#E7DCC6] bg-white px-3 py-2 text-sm font-semibold tabular-nums focus:border-[#F5B700] focus:outline-none"
              />
            </div>
            <div className="min-w-[220px] flex-1">
              <label className="mb-1 block text-xs font-semibold text-[#6B6257]">Catatan</label>
              <input
                type="text"
                value={editCatatan}
                onChange={(e) => setEditCatatan(e.target.value)}
                placeholder="Catatan periode bulan ini..."
                className="w-full rounded-xl border border-[#E7DCC6] bg-white px-3 py-2 text-sm focus:border-[#F5B700] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={savingPeriode}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7DCC6] bg-white px-4 py-2 text-sm font-semibold text-[#231F1A] hover:bg-[#FAF5E8] disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{savingPeriode ? 'Menyimpan...' : 'Update Sangu'}</span>
            </button>
          </form>
        )}
      </section>

      {/* Panel Edit Alokasi Tengah Bulan */}
      <section className="rounded-2xl border border-[#E7DCC6] bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-[#EFE6D5] pb-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-lg font-extrabold text-[#231F1A]">
              Edit Alokasi Kategori (Awal &amp; Tengah Bulan)
            </h2>
            <p className="text-xs text-[#6B6257]">
              Sesuaikan batas anggaran per kategori. Nilai terpakai yang sudah tercatat tetap aman.
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold text-[#6B6257]">Total Alokasi / Dana Tersedia</p>
            <p
              className={`text-base font-extrabold tabular-nums ${
                alokasiOverAvailable ? 'text-[#DC2626]' : 'text-[#231F1A]'
              }`}
            >
              {formatRupiah(totalAlokasiDraft)} / {formatRupiah(danaTersedia)} ({persenDialokasikan}%)
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveAlokasi} className="mt-4 space-y-4">
          {rows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E7DCC6] bg-[#FAF5E8] p-6 text-center text-sm text-[#6B6257]">
              Belum ada pos alokasi kategori untuk bulan ini. Tambahkan kategori di bawah ini.
            </div>
          ) : (
            <div className="space-y-3">
              {rows.map((row, index) => {
                const persenPakai =
                  row.batasAlokasi > 0
                    ? (row.terpakai / row.batasAlokasi) * 100
                    : row.terpakai > 0
                      ? 101
                      : 0;
                const isOver = row.terpakai > row.batasAlokasi;

                return (
                  <div
                    key={row.kategoriId}
                    className={`rounded-xl border p-4 ${
                      isOver ? 'border-red-300 bg-[#FEF2F2]/60' : 'border-[#E7DCC6] bg-[#FFFDF4]'
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3.5 w-3.5 rounded-full"
                          style={{ backgroundColor: row.warna }}
                        />
                        <span className="font-bold text-[#231F1A]">{row.nama}</span>
                        {isOver && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-[11px] font-bold text-[#DC2626]">
                            <AlarmMerahSprite className="h-3.5 w-3.5" />
                            OVER BUDGET
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-xs font-medium text-[#6B6257] tabular-nums">
                          Terpakai: <strong className="text-[#231F1A]">{formatRupiah(row.terpakai)}</strong>
                        </span>
                        <div className="flex items-center gap-2">
                          <label className="text-xs font-semibold text-[#6B6257]">Batas (Rp):</label>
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
                            className="w-40 rounded-xl border border-[#E7DCC6] bg-white px-3 py-1.5 text-right text-sm font-bold tabular-nums focus:border-[#F5B700] focus:outline-none disabled:bg-stone-100"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-3">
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
                  className="rounded-xl border border-[#E7DCC6] bg-[#FFFDF4] px-3 py-2 text-sm focus:border-[#F5B700] focus:outline-none disabled:opacity-50"
                >
                  <option value="">
                    {availableCategoriesToAdd.length === 0
                      ? 'Semua kategori sudah ada'
                      : '-- Tambah kategori ke alokasi --'}
                  </option>
                  {availableCategoriesToAdd.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedNewKatId}
                  onClick={handleAddKategoriRow}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E7DCC6] bg-white px-3.5 py-2 text-sm font-semibold text-[#231F1A] hover:bg-[#FAF5E8] disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Pos</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={savingAlokasi || rows.length === 0}
                className="inline-flex items-center gap-2 rounded-xl border border-[#D99B00] bg-[#F5B700] px-5 py-2.5 text-sm font-bold text-[#231F1A] shadow-sm hover:bg-[#E5A800] disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>{savingAlokasi ? 'Menyimpan...' : 'Simpan Perubahan Alokasi'}</span>
              </button>
            </div>
          )}
        </form>
      </section>

      {/* Panel Riwayat Audit Log Per Bulan */}
      <section className="rounded-2xl border border-[#E7DCC6] bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <History className="h-5 w-5 text-[#B45309]" />
          <div>
            <h2 className="text-lg font-extrabold text-[#231F1A]">
              Riwayat Audit Log — {formatNamaBulan(detail.bulan, detail.tahun)}
            </h2>
            <p className="text-xs text-[#6B6257]">
              Catatan otomatis seluruh perubahan status, penyesuaian alokasi, transaksi, &amp; tutup
              bulan pada periode ini.
            </p>
          </div>
        </div>

        {logs.length === 0 ? (
          <p className="rounded-xl bg-[#FAF5E8] p-4 text-sm text-[#6B6257]">
            Belum ada catatan aktivitas pada periode ini.
          </p>
        ) : (
          <div className="divide-y divide-[#EFE6D5] rounded-xl border border-[#EFE6D5]">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-[#92400E]">
                      {log.aksi}
                    </span>
                    <span className="text-xs font-medium text-[#6B6257]">
                      {log.entitas} #{log.entitasId}
                    </span>
                  </div>
                  <p className="text-[#231F1A]">{log.detail}</p>
                </div>
                <span className="shrink-0 text-xs tabular-nums text-[#6B6257]">
                  {formatTanggalWaktu(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
