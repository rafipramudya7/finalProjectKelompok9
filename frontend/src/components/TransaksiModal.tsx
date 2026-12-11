import { AlertTriangle, CheckCircle2, Plus, Sparkles, Tag as TagIcon, X } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiClientError, apiFetch, formatNamaBulan, formatRupiah } from '../lib/api';
import {
  AlokasiKategori,
  PeriodeDetailData,
  PeriodeSummaryItem,
  Tag,
  TipeTransaksi,
  TransaksiKeuangan,
} from '../types/contracts';
import { AlarmMerahSprite, KoinEmasSprite } from './PixelIcons';

export interface TransaksiQuickFormProps {
  onSuccess?: (created: TransaksiKeuangan, message: string) => void;
  onCancel?: () => void;
  defaultTipe?: TipeTransaksi;
  defaultPeriodeId?: number;
  compact?: boolean;
  refreshSignal?: number;
}

export interface TransaksiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (created: TransaksiKeuangan, message: string) => void;
  defaultTipe?: TipeTransaksi;
  defaultPeriodeId?: number;
}

function getLocalDatetimeInputValue(date = new Date()): string {
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function TransaksiQuickForm({
  onSuccess,
  onCancel,
  defaultTipe = 'PENGELUARAN',
  defaultPeriodeId,
  compact = false,
  refreshSignal = 0,
}: TransaksiQuickFormProps) {
  const [tipe, setTipe] = useState<TipeTransaksi>(defaultTipe);
  const [periodeList, setPeriodeList] = useState<PeriodeSummaryItem[]>([]);
  const [alokasiList, setAlokasiList] = useState<AlokasiKategori[]>([]);
  const [tagList, setTagList] = useState<Tag[]>([]);

  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingAlokasi, setLoadingAlokasi] = useState(false);
  const [optionsError, setOptionsError] = useState<string | null>(null);

  const [periodeId, setPeriodeId] = useState<string>(defaultPeriodeId ? String(defaultPeriodeId) : '');
  const [alokasiId, setAlokasiId] = useState<string>('');
  const [judul, setJudul] = useState<string>('');
  const [nominal, setNominal] = useState<string>('');
  const [tanggal, setTanggal] = useState<string>(() => getLocalDatetimeInputValue());
  const [catatan, setCatatan] = useState<string>('');
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  // Tambah tag cepat inline
  const [newTagName, setNewTagName] = useState<string>('');
  const [addingTag, setAddingTag] = useState(false);
  const [tagError, setTagError] = useState<string | null>(null);

  // Submit state & API validation
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successNotice, setSuccessNotice] = useState<{ text: string; isOverBudget: boolean } | null>(null);

  useEffect(() => {
    setTipe(defaultTipe);
  }, [defaultTipe]);

  const loadMasterOptions = useCallback(async (signal?: AbortSignal) => {
    setLoadingOptions(true);
    setOptionsError(null);
    try {
      const [periodeRes, tagRes] = await Promise.all([
        apiFetch<PeriodeSummaryItem[]>('/periode?limit=50&sortBy=tahun&order=desc', { signal }),
        apiFetch<Tag[]>('/tag', { signal }),
      ]);

      setPeriodeList(periodeRes.data);
      setTagList(tagRes.data);

      setPeriodeId((prev) => {
        if (defaultPeriodeId && periodeRes.data.some((p) => p.id === defaultPeriodeId)) {
          return String(defaultPeriodeId);
        }
        if (prev && periodeRes.data.some((p) => String(p.id) === prev)) {
          return prev;
        }
        const activePeriod = periodeRes.data.find((p) => p.status === 'AKTIF');
        if (activePeriod) return String(activePeriod.id);
        return periodeRes.data[0] ? String(periodeRes.data[0].id) : '';
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setOptionsError(err instanceof Error ? err.message : 'Gagal memuat opsi periode & tag');
    } finally {
      setLoadingOptions(false);
    }
  }, [defaultPeriodeId]);

  useEffect(() => {
    const controller = new AbortController();
    void loadMasterOptions(controller.signal);
    return () => controller.abort();
  }, [loadMasterOptions, refreshSignal]);

  useEffect(() => {
    if (!periodeId) {
      setAlokasiList([]);
      setAlokasiId('');
      return;
    }

    const controller = new AbortController();
    setLoadingAlokasi(true);
    apiFetch<PeriodeDetailData>(`/periode/${periodeId}`, { signal: controller.signal })
      .then((res) => {
        const items = res.data.alokasi || [];
        setAlokasiList(items);
        setAlokasiId((prev) => {
          if (prev && items.some((item) => String(item.id) === prev)) {
            return prev;
          }
          return items[0] ? String(items[0].id) : '';
        });
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setAlokasiList([]);
      })
      .finally(() => {
        setLoadingAlokasi(false);
      });

    return () => controller.abort();
  }, [periodeId, refreshSignal]);

  const selectedPeriode = useMemo(
    () => periodeList.find((p) => String(p.id) === periodeId) ?? null,
    [periodeList, periodeId]
  );

  const selectedAlokasi = useMemo(
    () => alokasiList.find((a) => String(a.id) === alokasiId) ?? null,
    [alokasiList, alokasiId]
  );

  const parsedNominal = Number(nominal);
  const willOverBudget =
    tipe === 'PENGELUARAN' &&
    selectedAlokasi !== null &&
    Number.isFinite(parsedNominal) &&
    parsedNominal > 0 &&
    selectedAlokasi.terpakai + parsedNominal > selectedAlokasi.batasAlokasi;

  const isSelectedPeriodeAktif = selectedPeriode?.status === 'AKTIF';

  const toggleTag = (id: number) => {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleQuickAddTag = async () => {
    const cleaned = newTagName.trim().replace(/^#+/, '').toLowerCase();
    if (!cleaned) {
      setTagError('Masukkan nama tag dulu');
      return;
    }

    setAddingTag(true);
    setTagError(null);
    try {
      const res = await apiFetch<Tag>('/tag', {
        method: 'POST',
        body: JSON.stringify({ nama: cleaned }),
      });
      setTagList((prev) => [...prev, res.data].sort((a, b) => a.nama.localeCompare(b.nama)));
      setSelectedTagIds((prev) => (prev.includes(res.data.id) ? prev : [...prev, res.data.id]));
      setNewTagName('');
    } catch (err) {
      setTagError(err instanceof Error ? err.message : 'Gagal menambah tag');
    } finally {
      setAddingTag(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});
    setSuccessNotice(null);

    try {
      const payload: Record<string, unknown> = {
        periodeId: Number(periodeId),
        tipe,
        judul: judul.trim(),
        nominal: Number(nominal),
        tanggal: tanggal ? new Date(tanggal).toISOString() : undefined,
        catatan: catatan.trim() ? catatan.trim() : null,
        tagIds: selectedTagIds,
      };

      if (tipe === 'PENGELUARAN') {
        payload.alokasiId = alokasiId ? Number(alokasiId) : undefined;
      }

      const res = await apiFetch<TransaksiKeuangan>('/transaksi', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setJudul('');
      setNominal('');
      setCatatan('');
      setSelectedTagIds([]);
      setTanggal(getLocalDatetimeInputValue());
      setSuccessNotice({
        text: res.message,
        isOverBudget: res.data.isOverBudget,
      });

      onSuccess?.(res.data, res.message);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setSubmitError(err.message);
        const mapped: Record<string, string> = {};
        for (const item of err.errors) {
          if (!mapped[item.field]) {
            mapped[item.field] = item.message;
          }
        }
        setFieldErrors(mapped);
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingOptions) {
    return (
      <div className="space-y-3 py-2">
        <div className="h-10 animate-pulse rounded-xl bg-[#EFE6D5]" />
        <div className="h-10 animate-pulse rounded-xl bg-[#EFE6D5]" />
        <div className="h-10 animate-pulse rounded-xl bg-[#EFE6D5]" />
        <div className="h-20 animate-pulse rounded-xl bg-[#EFE6D5]" />
      </div>
    );
  }

  if (optionsError) {
    return (
      <div className="rounded-xl border border-red-300 bg-[#FEE2E2] p-4 text-sm text-[#991B1B]">
        <p className="font-semibold">{optionsError}</p>
        <button
          type="button"
          onClick={() => void loadMasterOptions()}
          className="mt-2 rounded-lg border border-red-400 bg-white px-3 py-1 text-xs font-bold text-[#991B1B] hover:bg-red-50"
        >
          Muat Ulang Data
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* 2 Tab Mode: Pengeluaran vs Pemasukan Dadakan */}
      <div className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[#D8C5A0] bg-[#FAF5E8] p-1">
        <button
          type="button"
          onClick={() => {
            setTipe('PENGELUARAN');
            setSubmitError(null);
            setFieldErrors({});
          }}
          className={`rounded-lg px-3 py-2 text-xs font-bold transition-all sm:text-sm ${
            tipe === 'PENGELUARAN'
              ? 'border-2 border-[#4A2B18] bg-[#F7C948] text-[#231F1A] shadow-[1px_1px_0_#4A2B18]'
              : 'border-2 border-transparent text-[#6B6257] hover:text-[#231F1A]'
          }`}
        >
          Pengeluaran
        </button>
        <button
          type="button"
          onClick={() => {
            setTipe('PEMASUKAN_TAMBAHAN');
            setSubmitError(null);
            setFieldErrors({});
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all sm:text-sm ${
            tipe === 'PEMASUKAN_TAMBAHAN'
              ? 'border-2 border-[#15803D] bg-[#DCFCE7] text-[#15803D] shadow-[1px_1px_0_#15803D]'
              : 'border-2 border-transparent text-[#6B6257] hover:text-[#231F1A]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Pemasukan Dadakan</span>
        </button>
      </div>

      {tipe === 'PEMASUKAN_TAMBAHAN' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#86EFAC] bg-[#F0FDF4] p-3 text-xs text-[#15803D]">
          <KoinEmasSprite className="h-6 w-6 shrink-0" />
          <p>
            <strong>Pemasukan Dadakan / Tambahan</strong> tidak memerlukan kategori alokasi dan
            langsung menambah total dana tersedia bulan aktif!
          </p>
        </div>
      )}

      {/* Feedback Sukses / Error */}
      {successNotice && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs font-medium ${
            successNotice.isOverBudget
              ? 'border-red-300 bg-[#FEE2E2] text-[#991B1B]'
              : 'border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]'
          }`}
        >
          {successNotice.isOverBudget ? (
            <AlarmMerahSprite className="h-5 w-5 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{successNotice.text}</span>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-[#FEE2E2] p-3 text-xs font-semibold text-[#991B1B]"
        >
          {submitError}
        </div>
      )}

      {/* Periode Bulanan */}
      <div>
        <label className="mb-1 block text-xs font-bold text-[#4A2B18]">
          Periode Bulanan <span className="text-[#DC2626]">*</span>
        </label>
        <select
          value={periodeId}
          onChange={(e) => setPeriodeId(e.target.value)}
          className="w-full rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-sm font-medium text-[#231F1A] focus:border-[#4A2B18] focus:outline-none"
        >
          <option value="">-- Pilih Periode --</option>
          {periodeList.map((p) => (
            <option key={p.id} value={String(p.id)}>
              {formatNamaBulan(p.bulan, p.tahun)} ({p.status})
            </option>
          ))}
        </select>
        {fieldErrors.periodeId && (
          <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.periodeId}</p>
        )}
        {selectedPeriode && !isSelectedPeriodeAktif && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B45309]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>
              Periode ini berstatus <strong>{selectedPeriode.status}</strong> (hanya periode{' '}
              <strong>AKTIF</strong> yang menerima transaksi baru).{' '}
              <Link to="/periode" className="underline hover:text-[#92400E]">
                Kelola Periode
              </Link>
            </span>
          </p>
        )}
      </div>

      {/* Judul */}
      <div>
        <label className="mb-1 block text-xs font-bold text-[#4A2B18]">
          Judul Transaksi <span className="text-[#DC2626]">*</span>
        </label>
        <input
          type="text"
          value={judul}
          onChange={(e) => setJudul(e.target.value)}
          placeholder={
            tipe === 'PENGELUARAN'
              ? 'Contoh: Makan siang warteg'
              : 'Contoh: Freelance Desain UI / Kiriman Tambahan'
          }
          className="w-full rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-sm text-[#231F1A] placeholder:text-[#9C8F7C] focus:border-[#4A2B18] focus:outline-none"
        />
        {fieldErrors.judul && (
          <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.judul}</p>
        )}
      </div>

      {/* Nominal & Tanggal */}
      <div className={compact ? 'space-y-3' : 'grid grid-cols-1 gap-3 sm:grid-cols-2'}>
        <div>
          <label className="mb-1 block text-xs font-bold text-[#4A2B18]">
            Nominal (Rp) <span className="text-[#DC2626]">*</span>
          </label>
          <div className="flex overflow-hidden rounded-xl border-2 border-[#D8C5A0] bg-white focus-within:border-[#4A2B18]">
            <span className="flex items-center border-r border-[#E7DCC6] bg-[#FAF5E8] px-3 text-xs font-bold text-[#6B6257]">
              Rp
            </span>
            <input
              type="number"
              min="1"
              step="1"
              value={nominal}
              onChange={(e) => setNominal(e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2 text-sm font-semibold tabular-nums text-[#231F1A] focus:outline-none"
            />
          </div>
          {fieldErrors.nominal && (
            <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.nominal}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#4A2B18]">Tanggal &amp; Waktu</label>
          <input
            type="datetime-local"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="w-full rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-sm text-[#231F1A] focus:border-[#4A2B18] focus:outline-none"
          />
          {fieldErrors.tanggal && (
            <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.tanggal}</p>
          )}
        </div>
      </div>

      {/* Kategori Alokasi (Khusus Pengeluaran) */}
      {tipe === 'PENGELUARAN' && (
        <div>
          <label className="mb-1 block text-xs font-bold text-[#4A2B18]">
            Kategori Alokasi <span className="text-[#DC2626]">*</span>
          </label>
          {loadingAlokasi ? (
            <div className="h-10 animate-pulse rounded-xl bg-[#EFE6D5]" />
          ) : (
            <select
              value={alokasiId}
              onChange={(e) => setAlokasiId(e.target.value)}
              className="w-full rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-sm font-medium text-[#231F1A] focus:border-[#4A2B18] focus:outline-none"
            >
              <option value="">-- Pilih Kategori Alokasi --</option>
              {alokasiList.map((a) => (
                <option key={a.id} value={String(a.id)}>
                  {a.kategori?.nama || `Kategori #${a.kategoriId}`} (Terpakai{' '}
                  {formatRupiah(a.terpakai)} / {formatRupiah(a.batasAlokasi)})
                </option>
              ))}
            </select>
          )}
          {fieldErrors.alokasiId && (
            <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.alokasiId}</p>
          )}
          {willOverBudget && selectedAlokasi && (
            <div className="mt-2 flex items-start gap-2 rounded-xl border border-red-300 bg-[#FEE2E2] p-2.5 text-xs text-[#991B1B]">
              <AlarmMerahSprite className="h-5 w-5 shrink-0" />
              <div>
                <p className="font-bold">Peringatan Over-Budget!</p>
                <p className="tabular-nums">
                  Total terpakai akan menjadi{' '}
                  <strong>{formatRupiah(selectedAlokasi.terpakai + parsedNominal)}</strong> dari batas{' '}
                  <strong>{formatRupiah(selectedAlokasi.batasAlokasi)}</strong> dan akan memicu
                  Alarm Notifikasi.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Catatan */}
      <div>
        <label className="mb-1 block text-xs font-bold text-[#4A2B18]">Catatan (Opsional)</label>
        <textarea
          rows={2}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Tambahkan keterangan singkat..."
          className="w-full rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-sm text-[#231F1A] placeholder:text-[#9C8F7C] focus:border-[#4A2B18] focus:outline-none"
        />
        {fieldErrors.catatan && (
          <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.catatan}</p>
        )}
      </div>

      {/* Multi-Select Tag (M:N) + Tambah Tag Baru Cepat */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="inline-flex items-center gap-1 text-xs font-bold text-[#4A2B18]">
            <TagIcon className="h-3.5 w-3.5" />
            <span>Tag ({selectedTagIds.length} dipilih)</span>
          </label>
          {selectedTagIds.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedTagIds([])}
              className="text-[11px] font-semibold text-[#B45309] hover:underline"
            >
              Bersihkan Tag
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {tagList.map((tag) => {
            const active = selectedTagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleTag(tag.id)}
                className={`rounded-full px-2.5 py-1 text-xs transition-all ${
                  active
                    ? 'border-2 border-[#4A2B18] bg-[#F7C948] font-bold text-[#231F1A] shadow-[1px_1px_0_#4A2B18]'
                    : 'border border-[#D8C5A0] bg-[#FAF5E8] font-medium text-[#6B6257] hover:border-[#4A2B18] hover:text-[#231F1A]'
                }`}
              >
                #{tag.nama}
              </button>
            );
          })}
        </div>
        {fieldErrors.tagIds && (
          <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.tagIds}</p>
        )}

        {/* Input Tambah Tag Cepat */}
        <div className="mt-2.5 flex gap-1.5">
          <input
            type="text"
            value={newTagName}
            onChange={(e) => {
              setNewTagName(e.target.value);
              if (tagError) setTagError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleQuickAddTag();
              }
            }}
            placeholder="+ Buat tag baru (mis. praktikum)"
            className="flex-1 rounded-lg border border-[#D8C5A0] bg-white px-2.5 py-1.5 text-xs text-[#231F1A] placeholder:text-[#9C8F7C] focus:border-[#4A2B18] focus:outline-none"
          />
          <button
            type="button"
            disabled={addingTag}
            onClick={() => void handleQuickAddTag()}
            className="pixel-btn-subtle inline-flex items-center gap-1 px-2.5 py-1.5 text-xs disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{addingTag ? '...' : 'Tag'}</span>
          </button>
        </div>
        {tagError && <p className="mt-1 text-xs font-semibold text-[#DC2626]">{tagError}</p>}
      </div>

      {/* Tombol Submit */}
      <div className="flex items-center gap-2 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="pixel-btn-subtle flex-1 px-4 py-2.5 text-sm"
          >
            Batal
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="pixel-btn-gold flex-1 px-4 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting
            ? 'Menyimpan...'
            : tipe === 'PENGELUARAN'
              ? 'Simpan Pengeluaran'
              : 'Simpan Pemasukan Dadakan'}
        </button>
      </div>
    </form>
  );
}

export function TransaksiModal({
  isOpen,
  onClose,
  onSuccess,
  defaultTipe = 'PENGELUARAN',
  defaultPeriodeId,
}: TransaksiModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaksi-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231F1A]/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pixel-card-ivory max-h-[92vh] w-full max-w-lg overflow-y-auto p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#E7DCC6] pb-3">
          <div className="flex items-center gap-2.5">
            <KoinEmasSprite className="h-8 w-8" />
            <div>
              <h2 id="transaksi-modal-title" className="text-lg font-extrabold text-[#231F1A]">
                Catat Transaksi Baru
              </h2>
              <p className="text-xs text-[#6B6257]">
                Pengeluaran per kategori atau pemasukan dadakan bulan aktif
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="pixel-btn-subtle inline-flex h-8 w-8 items-center justify-center text-[#6B6257] hover:text-[#231F1A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <TransaksiQuickForm
          defaultTipe={defaultTipe}
          defaultPeriodeId={defaultPeriodeId}
          onCancel={onClose}
          onSuccess={(created, message) => {
            onSuccess?.(created, message);
            onClose();
          }}
        />
      </div>
    </div>
  );
}
