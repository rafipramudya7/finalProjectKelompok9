import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Lock,
  Plus,
  Save,
  Sparkles,
  Tag as TagIcon,
  Trash2,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BudgetHpBar } from '../components/BudgetHpBar';
import {
  AlarmMerahSprite,
  HeroSceneSprite,
  KategoriPixelIcon,
  KoinEmasSprite,
} from '../components/PixelIcons';
import { ApiClientError, apiFetch, formatNamaBulan, formatRupiah, formatTanggalWaktu } from '../lib/api';
import {
  AlokasiKategori,
  PeriodeDetailData,
  StatusPeriode,
  Tag,
  TipeTransaksi,
  TransaksiKeuangan,
} from '../types/contracts';

interface TransaksiDetailItem extends TransaksiKeuangan {
  periode?: {
    id: number;
    bulan: number;
    tahun: number;
    status: StatusPeriode;
  };
}

const STATUS_BADGE: Record<StatusPeriode, string> = {
  DRAFT: 'bg-[#FEF3C7] text-[#92400E] border-[#F5D06B]',
  AKTIF: 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]',
  SELESAI_SURPLUS: 'bg-[#FEF08A] text-[#854D0E] border-[#EAB308]',
  SELESAI_DEFISIT: 'bg-[#FEE2E2] text-[#DC2626] border-[#FCA5A5]',
  DIBATALKAN: 'bg-stone-100 text-stone-600 border-stone-300',
};

function toLocalDatetimeInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function TransaksiDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [transaksi, setTransaksi] = useState<TransaksiDetailItem | null>(null);
  const [alokasiList, setAlokasiList] = useState<AlokasiKategori[]>([]);
  const [tagList, setTagList] = useState<Tag[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Edit form state
  const [tipe, setTipe] = useState<TipeTransaksi>('PENGELUARAN');
  const [alokasiId, setAlokasiId] = useState<string>('');
  const [judul, setJudul] = useState<string>('');
  const [nominal, setNominal] = useState<string>('');
  const [tanggal, setTanggal] = useState<string>('');
  const [catatan, setCatatan] = useState<string>('');
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  // Quick-add tag
  const [newTagName, setNewTagName] = useState<string>('');
  const [addingTag, setAddingTag] = useState<boolean>(false);
  const [tagError, setTagError] = useState<string | null>(null);

  // Save & Delete states
  const [saving, setSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const hydrateForm = useCallback((tx: TransaksiDetailItem) => {
    setTipe(tx.tipe);
    setAlokasiId(tx.alokasiId ? String(tx.alokasiId) : '');
    setJudul(tx.judul);
    setNominal(String(tx.nominal));
    setTanggal(toLocalDatetimeInput(tx.tanggal));
    setCatatan(tx.catatan ?? '');
    setSelectedTagIds((tx.tags ?? []).map((item) => item.tag.id));
  }, []);

  const loadDetail = useCallback(
    async (signal?: AbortSignal) => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const [txRes, tagRes] = await Promise.all([
          apiFetch<TransaksiDetailItem>(`/transaksi/${id}`, { signal }),
          apiFetch<Tag[]>('/tag', { signal }),
        ]);

        setTransaksi(txRes.data);
        setTagList(tagRes.data);
        hydrateForm(txRes.data);

        const periodeRes = await apiFetch<PeriodeDetailData>(`/periode/${txRes.data.periodeId}`, {
          signal,
        });
        setAlokasiList(periodeRes.data.alokasi || []);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Gagal memuat detail transaksi');
      } finally {
        setLoading(false);
      }
    },
    [id, hydrateForm]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadDetail(controller.signal);
    return () => controller.abort();
  }, [loadDetail]);

  const isPeriodeAktif = transaksi?.periode?.status === 'AKTIF';
  const currentAlokasi = useMemo(
    () => alokasiList.find((a) => a.id === transaksi?.alokasiId) ?? transaksi?.alokasi ?? null,
    [alokasiList, transaksi]
  );

  const toggleTag = (tagId: number) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((item) => item !== tagId) : [...prev, tagId]
    );
  };

  const handleQuickAddTag = async () => {
    const cleaned = newTagName.trim().replace(/^#+/, '').toLowerCase();
    if (!cleaned) {
      setTagError('Masukkan nama tag terlebih dahulu');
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
      setTagError(err instanceof Error ? err.message : 'Gagal membuat tag');
    } finally {
      setAddingTag(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!transaksi) return;

    setSaving(true);
    setSaveError(null);
    setFieldErrors({});
    setSaveSuccess(null);

    try {
      const payload: Record<string, unknown> = {
        periodeId: transaksi.periodeId,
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

      const res = await apiFetch<TransaksiDetailItem>(`/transaksi/${transaksi.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      setTransaksi(res.data);
      hydrateForm(res.data);
      setSaveSuccess(res.message);

      // Segarkan progress alokasi periode agar HP Bar ter-update langsung
      const periodeRes = await apiFetch<PeriodeDetailData>(`/periode/${res.data.periodeId}`);
      setAlokasiList(periodeRes.data.alokasi || []);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setSaveError(err.message);
        const mapped: Record<string, string> = {};
        for (const item of err.errors) {
          if (!mapped[item.field]) {
            mapped[item.field] = item.message;
          }
        }
        setFieldErrors(mapped);
      } else {
        setSaveError(err instanceof Error ? err.message : 'Gagal memperbarui transaksi');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!transaksi) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await apiFetch<{ id: number; judul: string }>(`/transaksi/${transaksi.id}`, {
        method: 'DELETE',
      });
      navigate('/transaksi', {
        replace: true,
        state: { flashMessage: res.message },
      });
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Gagal menghapus transaksi');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-44 animate-pulse rounded-lg bg-[#EFE6D5]" />
        <div className="h-44 animate-pulse rounded-2xl bg-[#EFE6D5]" />
        <div className="h-80 animate-pulse rounded-2xl bg-[#EFE6D5]" />
      </div>
    );
  }

  if (error || !transaksi) {
    return (
      <div className="space-y-4">
        <Link
          to="/transaksi"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#92400E] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Daftar Transaksi</span>
        </Link>

        <div className="pixel-card-ivory flex flex-col items-center p-8 text-center">
          <HeroSceneSprite className="h-28 w-auto opacity-80" />
          <h1 className="mt-4 text-lg font-extrabold text-[#231F1A]">
            Transaksi Tidak Ditemukan
          </h1>
          <p className="mt-1 max-w-md text-sm text-[#991B1B]">
            {error || `Data transaksi dengan ID #${id} tidak tersedia.`}
          </p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => void loadDetail()}
              className="pixel-btn-subtle px-4 py-2 text-xs"
            >
              Coba Lagi
            </button>
            <Link to="/transaksi" className="pixel-btn-gold px-4 py-2 text-xs">
              Ke Daftar Transaksi
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isPemasukan = transaksi.tipe === 'PEMASUKAN_TAMBAHAN';
  const kategoriNama = currentAlokasi?.kategori?.nama ?? 'Pengeluaran';
  const kategoriWarna = currentAlokasi?.kategori?.warna ?? '#F59E0B';
  const persenAlokasi =
    currentAlokasi && currentAlokasi.batasAlokasi > 0
      ? (currentAlokasi.terpakai / currentAlokasi.batasAlokasi) * 100
      : 0;

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/transaksi"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#92400E] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Daftar Transaksi</span>
        </Link>
        {transaksi.periode && (
          <Link
            to={`/periode/${transaksi.periode.id}`}
            className="text-xs font-bold text-[#6B6257] hover:text-[#231F1A] hover:underline"
          >
            Lihat Periode {formatNamaBulan(transaksi.periode.bulan, transaksi.periode.tahun)} →
          </Link>
        )}
      </div>

      {/* Header Kartu Ringkasan Transaksi */}
      <section className="pixel-card-ivory p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 ${
                isPemasukan
                  ? 'border-[#86EFAC] bg-[#F0FDF4]'
                  : transaksi.isOverBudget
                    ? 'border-red-300 bg-[#FEF2F2]'
                    : 'border-[#E7DCC6] bg-white'
              }`}
            >
              {isPemasukan ? (
                <KoinEmasSprite className="h-10 w-10" />
              ) : (
                <KategoriPixelIcon
                  nama={kategoriNama}
                  warna={kategoriWarna}
                  className="h-10 w-10"
                />
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#D8C5A0] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#6B6257] tabular-nums">
                  Transaksi #{transaksi.id}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    isPemasukan
                      ? 'border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]'
                      : 'border-[#F5D06B] bg-[#FEF3C7] text-[#92400E]'
                  }`}
                >
                  {isPemasukan ? 'PEMASUKAN DADAKAN' : 'PENGELUARAN'}
                </span>
                {transaksi.periode && (
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_BADGE[transaksi.periode.status]}`}
                  >
                    {formatNamaBulan(transaksi.periode.bulan, transaksi.periode.tahun)} ·{' '}
                    {transaksi.periode.status}
                  </span>
                )}
                {transaksi.isOverBudget && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-red-300 bg-[#FEE2E2] px-2.5 py-0.5 text-[11px] font-extrabold text-[#DC2626]">
                    <AlarmMerahSprite className="h-4 w-4" />
                    <span>OVER BUDGET</span>
                  </span>
                )}
              </div>

              <h1 className="mt-2 text-2xl font-extrabold text-[#231F1A]">{transaksi.judul}</h1>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#6B6257]">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{formatTanggalWaktu(transaksi.tanggal)}</span>
                </span>
                {!isPemasukan && (
                  <span>
                    Kategori: <strong className="text-[#231F1A]">{kategoriNama}</strong>
                  </span>
                )}
              </div>

              {transaksi.catatan && (
                <p className="mt-2.5 rounded-xl border border-[#EFE6D5] bg-white px-3 py-2 text-xs text-[#4A2B18]">
                  {transaksi.catatan}
                </p>
              )}

              {transaksi.tags && transaksi.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {transaksi.tags.map(({ tag }) => (
                    <span
                      key={tag.id}
                      className="rounded-full border border-[#D8C5A0] bg-white px-2.5 py-0.5 text-xs font-bold text-[#4A2B18]"
                    >
                      #{tag.nama}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="text-left md:text-right">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B6257]">Nominal</p>
            <p
              className={`mt-1 text-3xl font-extrabold tabular-nums ${
                isPemasukan ? 'text-[#16A34A]' : 'text-[#DC2626]'
              }`}
            >
              {isPemasukan ? '+' : '-'}
              {formatRupiah(transaksi.nominal)}
            </p>
          </div>
        </div>

        {/* Status Realisasi Alokasi Kategori (Khusus Pengeluaran) */}
        {!isPemasukan && currentAlokasi && (
          <div className="mt-5 rounded-xl border border-[#E7DCC6] bg-white p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#4A2B18]">
                Realisasi Pos Anggaran: {kategoriNama}
              </span>
              <span className="font-bold tabular-nums text-[#6B6257]">
                Terpakai{' '}
                <strong
                  className={
                    currentAlokasi.terpakai > currentAlokasi.batasAlokasi
                      ? 'text-[#DC2626]'
                      : 'text-[#231F1A]'
                  }
                >
                  {formatRupiah(currentAlokasi.terpakai)}
                </strong>{' '}
                / {formatRupiah(currentAlokasi.batasAlokasi)}
              </span>
            </div>
            <BudgetHpBar persen={persenAlokasi} />
          </div>
        )}
      </section>

      {/* Banner Read-Only jika periode sudah tidak AKTIF */}
      {!isPeriodeAktif && transaksi.periode && (
        <div className="flex items-start gap-3 rounded-2xl border-2 border-[#F5D06B] bg-[#FEF3C7] p-4 text-sm text-[#92400E]">
          <Lock className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-extrabold">Transaksi Bersifat Read-Only</p>
            <p className="mt-0.5 text-xs">
              Periode <strong>{formatNamaBulan(transaksi.periode.bulan, transaksi.periode.tahun)}</strong>{' '}
              berstatus <strong>{transaksi.periode.status}</strong>. Sesuai aturan bisnis SakuSangu,
              edit dan hapus transaksi hanya diizinkan pada periode berstatus <strong>AKTIF</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Grid Edit & Hapus */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Form Edit Transaksi */}
        <section className="pixel-card p-5 sm:p-6 lg:col-span-8">
          <h2 className="text-lg font-extrabold text-[#231F1A]">Edit Transaksi</h2>
          <p className="mt-0.5 text-xs text-[#6B6257]">
            Perubahan nominal atau kategori alokasi otomatis menghitung ulang pemakaian anggaran
            secara atomik.
          </p>

          <form onSubmit={handleSave} className="mt-4 space-y-4">
            {saveSuccess && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-[#86EFAC] bg-[#DCFCE7] p-3 text-xs font-bold text-[#15803D]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{saveSuccess}</span>
              </div>
            )}

            {saveError && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-[#FEE2E2] p-3 text-xs font-bold text-[#991B1B]"
              >
                {saveError}
              </div>
            )}

            {/* Switch Tipe */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[#D8C5A0] bg-[#FAF5E8] p-1">
              <button
                type="button"
                disabled={!isPeriodeAktif}
                onClick={() => setTipe('PENGELUARAN')}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${
                  tipe === 'PENGELUARAN'
                    ? 'border-2 border-[#4A2B18] bg-[#F7C948] text-[#231F1A] shadow-[1px_1px_0_#4A2B18]'
                    : 'border-2 border-transparent text-[#6B6257]'
                }`}
              >
                Pengeluaran
              </button>
              <button
                type="button"
                disabled={!isPeriodeAktif}
                onClick={() => setTipe('PEMASUKAN_TAMBAHAN')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${
                  tipe === 'PEMASUKAN_TAMBAHAN'
                    ? 'border-2 border-[#15803D] bg-[#DCFCE7] text-[#15803D] shadow-[1px_1px_0_#15803D]'
                    : 'border-2 border-transparent text-[#6B6257]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Pemasukan Dadakan</span>
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#4A2B18]">Judul Transaksi</label>
              <input
                type="text"
                disabled={!isPeriodeAktif}
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                className="w-full rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-sm text-[#231F1A] focus:border-[#4A2B18] focus:outline-none disabled:bg-[#FAF5E8] disabled:text-[#6B6257]"
              />
              {fieldErrors.judul && (
                <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.judul}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#4A2B18]">Nominal (Rp)</label>
                <div className="flex overflow-hidden rounded-xl border-2 border-[#D8C5A0] bg-white focus-within:border-[#4A2B18]">
                  <span className="flex items-center border-r border-[#E7DCC6] bg-[#FAF5E8] px-3 text-xs font-bold text-[#6B6257]">
                    Rp
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    disabled={!isPeriodeAktif}
                    value={nominal}
                    onChange={(e) => setNominal(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-semibold tabular-nums text-[#231F1A] focus:outline-none disabled:bg-[#FAF5E8] disabled:text-[#6B6257]"
                  />
                </div>
                {fieldErrors.nominal && (
                  <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.nominal}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#4A2B18]">
                  Tanggal &amp; Waktu
                </label>
                <input
                  type="datetime-local"
                  disabled={!isPeriodeAktif}
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-sm text-[#231F1A] focus:border-[#4A2B18] focus:outline-none disabled:bg-[#FAF5E8] disabled:text-[#6B6257]"
                />
                {fieldErrors.tanggal && (
                  <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.tanggal}</p>
                )}
              </div>
            </div>

            {tipe === 'PENGELUARAN' && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#4A2B18]">
                  Kategori Alokasi
                </label>
                <select
                  disabled={!isPeriodeAktif}
                  value={alokasiId}
                  onChange={(e) => setAlokasiId(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-sm font-medium text-[#231F1A] focus:border-[#4A2B18] focus:outline-none disabled:bg-[#FAF5E8] disabled:text-[#6B6257]"
                >
                  <option value="">-- Pilih Kategori Alokasi --</option>
                  {alokasiList.map((a) => (
                    <option key={a.id} value={String(a.id)}>
                      {a.kategori?.nama || `Kategori #${a.kategoriId}`} (Terpakai{' '}
                      {formatRupiah(a.terpakai)} / {formatRupiah(a.batasAlokasi)})
                    </option>
                  ))}
                </select>
                {fieldErrors.alokasiId && (
                  <p className="mt-1 text-xs font-semibold text-[#DC2626]">
                    {fieldErrors.alokasiId}
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-[#4A2B18]">Catatan</label>
              <textarea
                rows={3}
                disabled={!isPeriodeAktif}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Tambahkan catatan..."
                className="w-full rounded-xl border-2 border-[#D8C5A0] bg-white px-3 py-2 text-sm text-[#231F1A] focus:border-[#4A2B18] focus:outline-none disabled:bg-[#FAF5E8] disabled:text-[#6B6257]"
              />
              {fieldErrors.catatan && (
                <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.catatan}</p>
              )}
            </div>

            {/* Tag Multi-Select */}
            <div>
              <label className="mb-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#4A2B18]">
                <TagIcon className="h-3.5 w-3.5" />
                <span>Tag Transaksi ({selectedTagIds.length} dipilih)</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {tagList.map((tag) => {
                  const active = selectedTagIds.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      disabled={!isPeriodeAktif}
                      onClick={() => toggleTag(tag.id)}
                      className={`rounded-full px-2.5 py-1 text-xs transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
                        active
                          ? 'border-2 border-[#4A2B18] bg-[#F7C948] font-bold text-[#231F1A]'
                          : 'border border-[#D8C5A0] bg-[#FAF5E8] font-medium text-[#6B6257] hover:border-[#4A2B18]'
                      }`}
                    >
                      #{tag.nama}
                    </button>
                  );
                })}
              </div>

              {isPeriodeAktif && (
                <div className="mt-2.5 flex gap-1.5">
                  <input
                    type="text"
                    value={newTagName}
                    onChange={(e) => {
                      setNewTagName(e.target.value);
                      if (tagError) setTagError(null);
                    }}
                    placeholder="+ Tambah tag baru"
                    className="flex-1 rounded-lg border border-[#D8C5A0] bg-white px-2.5 py-1.5 text-xs text-[#231F1A] focus:border-[#4A2B18] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={addingTag}
                    onClick={() => void handleQuickAddTag()}
                    className="pixel-btn-subtle inline-flex items-center gap-1 px-3 py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{addingTag ? '...' : 'Tag'}</span>
                  </button>
                </div>
              )}
              {tagError && <p className="mt-1 text-xs font-semibold text-[#DC2626]">{tagError}</p>}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={!isPeriodeAktif || saving}
                className="pixel-btn-gold inline-flex items-center gap-2 px-5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Panel Hapus Transaksi */}
        <aside className="pixel-card p-5 sm:p-6 lg:col-span-4">
          <div className="flex items-center gap-2 text-[#DC2626]">
            <AlertTriangle className="h-5 w-5" />
            <h2 className="text-base font-extrabold">Hapus Transaksi</h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#6B6257]">
            Menghapus transaksi pengeluaran pada periode <strong>AKTIF</strong> akan otomatis
            mengembalikan nominal{' '}
            <strong className="tabular-nums text-[#231F1A]">{formatRupiah(transaksi.nominal)}</strong>{' '}
            ke pos anggaran kategori terkait dan mencatatnya di Audit Log.
          </p>

          {deleteError && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-red-300 bg-[#FEE2E2] p-3 text-xs font-bold text-[#991B1B]"
            >
              {deleteError}
            </div>
          )}

          {!confirmDelete ? (
            <button
              type="button"
              disabled={!isPeriodeAktif}
              onClick={() => setConfirmDelete(true)}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#DC2626] bg-[#FEE2E2] px-4 py-2.5 text-sm font-bold text-[#DC2626] transition-colors hover:bg-[#DC2626] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              <span>Hapus Transaksi</span>
            </button>
          ) : (
            <div className="mt-4 space-y-3 rounded-xl border-2 border-red-300 bg-[#FEF2F2] p-3.5">
              <p className="text-xs font-bold text-[#991B1B]">
                Yakin ingin menghapus transaksi &ldquo;{transaksi.judul}&rdquo;? Tindakan ini tidak
                dapat dibatalkan.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                  className="pixel-btn-subtle flex-1 px-3 py-2 text-xs"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleDelete()}
                  className="flex-1 rounded-lg border-2 border-[#7F1D1D] bg-[#DC2626] px-3 py-2 text-xs font-bold text-white hover:bg-[#B91C1C] disabled:opacity-50"
                >
                  {deleting ? 'Menghapus...' : 'Ya, Hapus'}
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
