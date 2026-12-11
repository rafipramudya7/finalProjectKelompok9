import {
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  FolderCog,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeroSceneSprite, PixelPiggyLogo } from '../components/PixelIcons';
import { ApiClientError, apiFetch, formatNamaBulan, formatRupiah } from '../lib/api';
import { Kategori, PaginationMeta, PeriodeSummaryItem, StatusPeriode } from '../types/contracts';

const STATUS_BADGE: Record<StatusPeriode, { label: string; className: string }> = {
  DRAFT: { label: 'DRAFT', className: 'bg-[#FEF3C7] text-[#92400E] border-[#F5D06B]' },
  AKTIF: { label: 'AKTIF', className: 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]' },
  SELESAI_SURPLUS: { label: 'SELESAI · SURPLUS', className: 'bg-[#FEF08A] text-[#854D0E] border-[#EAB308]' },
  SELESAI_DEFISIT: { label: 'SELESAI · DEFISIT', className: 'bg-[#FEE2E2] text-[#DC2626] border-[#FCA5A5]' },
  DIBATALKAN: { label: 'DIBATALKAN', className: 'bg-stone-100 text-stone-600 border-stone-300' },
};

const BULAN_OPTIONS = Array.from({ length: 12 }, (_, idx) => ({
  value: idx + 1,
  label: formatNamaBulan(idx + 1),
}));

type SortPreset = 'tahun_desc' | 'tahun_asc' | 'sangu_desc';

export function PeriodeListPage() {
  const navigate = useNavigate();

  const [items, setItems] = useState<PeriodeSummaryItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 6, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [tahunFilter, setTahunFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortPreset, setSortPreset] = useState<SortPreset>('tahun_desc');
  const [page, setPage] = useState(1);

  // Modal Buat Periode Baru
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newBulan, setNewBulan] = useState<number>(new Date().getMonth() + 1);
  const [newTahun, setNewTahun] = useState<number>(new Date().getFullYear());
  const [newSangu, setNewSangu] = useState<string>('2500000');
  const [newCatatan, setNewCatatan] = useState<string>('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createFieldErrors, setCreateFieldErrors] = useState<Record<string, string>>({});

  // Master Kategori Drawer / Section (CRUD Lengkap)
  const [showKategoriPanel, setShowKategoriPanel] = useState(false);
  const [kategoriList, setKategoriList] = useState<Kategori[]>([]);
  const [kategoriLoading, setKategoriLoading] = useState(false);
  const [katNama, setKatNama] = useState('');
  const [katWarna, setKatWarna] = useState('#F59E0B');
  const [editingKatId, setEditingKatId] = useState<number | null>(null);
  const [editKatNama, setEditKatNama] = useState('');
  const [editKatWarna, setEditKatWarna] = useState('#F59E0B');
  const [katError, setKatError] = useState<string | null>(null);
  const [katSuccess, setKatSuccess] = useState<string | null>(null);

  const fetchPeriodeList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sortBy = sortPreset === 'sangu_desc' ? 'sanguBulanan' : 'tahun';
      const order = sortPreset === 'tahun_asc' ? 'asc' : 'desc';

      const params = new URLSearchParams({
        page: String(page),
        limit: '6',
        sortBy,
        order,
      });
      if (statusFilter) params.set('status', statusFilter);
      if (tahunFilter.trim()) params.set('tahun', tahunFilter.trim());
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await apiFetch<PeriodeSummaryItem[]>(`/periode?${params.toString()}`);
      setItems(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar periode');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, tahunFilter, searchQuery, sortPreset]);

  const fetchKategori = useCallback(async () => {
    setKategoriLoading(true);
    setKatError(null);
    try {
      const res = await apiFetch<Kategori[]>('/kategori');
      setKategoriList(res.data);
    } catch (err) {
      setKatError(err instanceof Error ? err.message : 'Gagal memuat daftar kategori');
    } finally {
      setKategoriLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPeriodeList();
  }, [fetchPeriodeList]);

  useEffect(() => {
    if (showKategoriPanel) {
      void fetchKategori();
    }
  }, [showKategoriPanel, fetchKategori]);

  async function handleCreatePeriode(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    setCreateFieldErrors({});

    try {
      const res = await apiFetch<PeriodeSummaryItem>('/periode', {
        method: 'POST',
        body: JSON.stringify({
          bulan: Number(newBulan),
          tahun: Number(newTahun),
          sanguBulanan: Number(newSangu),
          catatan: newCatatan.trim() ? newCatatan.trim() : null,
        }),
      });
      setShowCreateModal(false);
      navigate(`/periode/${res.data.id}`, {
        state: { createdMessage: res.message },
      });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setCreateError(err.message);
        const mapped: Record<string, string> = {};
        for (const item of err.errors) {
          mapped[item.field] = item.message;
        }
        setCreateFieldErrors(mapped);
      } else {
        setCreateError(err instanceof Error ? err.message : 'Gagal membuat periode baru');
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleAddKategori(e: FormEvent) {
    e.preventDefault();
    setKatError(null);
    setKatSuccess(null);
    try {
      const res = await apiFetch<Kategori>('/kategori', {
        method: 'POST',
        body: JSON.stringify({ nama: katNama, warna: katWarna }),
      });
      setKatNama('');
      setKatSuccess(`Kategori "${res.data.nama}" berhasil ditambahkan`);
      await fetchKategori();
    } catch (err) {
      setKatError(err instanceof Error ? err.message : 'Gagal menambah kategori');
    }
  }

  function startEditKategori(k: Kategori) {
    setKatError(null);
    setKatSuccess(null);
    setEditingKatId(k.id);
    setEditKatNama(k.nama);
    setEditKatWarna(k.warna);
  }

  async function handleSaveEditKategori(id: number) {
    setKatError(null);
    setKatSuccess(null);
    try {
      const res = await apiFetch<Kategori>(`/kategori/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ nama: editKatNama, warna: editKatWarna }),
      });
      setEditingKatId(null);
      setKatSuccess(`Kategori "${res.data.nama}" berhasil diperbarui`);
      await fetchKategori();
    } catch (err) {
      setKatError(err instanceof Error ? err.message : 'Gagal memperbarui kategori');
    }
  }

  async function handleDeleteKategori(id: number) {
    setKatError(null);
    setKatSuccess(null);
    try {
      const res = await apiFetch<{ id: number }>(`/kategori/${id}`, { method: 'DELETE' });
      setKatSuccess(res.message);
      await fetchKategori();
    } catch (err) {
      setKatError(err instanceof Error ? err.message : 'Gagal menghapus kategori');
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="pixel-card-ivory flex flex-col justify-between gap-4 p-5 sm:p-6 md:flex-row md:items-center">
        <div className="flex items-start gap-4">
          <PixelPiggyLogo className="h-12 w-12 shrink-0" />
          <div>
            <h1 className="text-2xl font-extrabold text-[#231F1A]">
              Periode Bulanan &amp; Rencana Sangu
            </h1>
            <p className="mt-1 text-sm text-[#6B6257]">
              Atur sangu bulanan, salin otomatis rencana alokasi dari bulan sebelumnya, sesuaikan
              anggaran di tengah bulan, lalu tutup bulan untuk memindahkan sisa ke Celengan.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowKategoriPanel((prev) => !prev)}
            className="pixel-btn-subtle inline-flex items-center gap-2 px-4 py-2 text-sm"
          >
            <FolderCog className="h-4 w-4 text-[#B45309]" />
            <span>Master Kategori</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCreateError(null);
              setCreateFieldErrors({});
              setShowCreateModal(true);
            }}
            className="pixel-btn-gold inline-flex items-center gap-2 px-4 py-2 text-sm"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>Buat Bulan Baru</span>
          </button>
        </div>
      </section>

      {/* Master Kategori Expandable Panel (CRUD Lengkap) */}
      {showKategoriPanel && (
        <section className="pixel-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#231F1A]">Kelola Master Kategori</h2>
              <p className="text-xs text-[#6B6257]">
                Tambah, ubah nama/warna, atau hapus kategori yang belum terpakai di alokasi periode.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowKategoriPanel(false)}
              className="rounded-md p-1.5 text-[#6B6257] hover:bg-[#FAF5E8]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {katError && (
            <div className="mb-3 rounded-lg border-2 border-red-300 bg-[#FEE2E2] px-3.5 py-2.5 text-sm text-[#991B1B]">
              {katError}
            </div>
          )}
          {katSuccess && (
            <div className="mb-3 rounded-lg border-2 border-green-300 bg-[#DCFCE7] px-3.5 py-2.5 text-sm text-[#15803D]">
              {katSuccess}
            </div>
          )}

          <form onSubmit={handleAddKategori} className="mb-4 flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1">
              <label className="mb-1 block text-xs font-semibold text-[#6B6257]">
                Nama Kategori Baru
              </label>
              <input
                type="text"
                value={katNama}
                onChange={(e) => setKatNama(e.target.value)}
                placeholder="Mis. Kesehatan, Darurat"
                required
                className="w-full rounded-md border-2 border-[#D4BC8E] bg-[#FFFDF4] px-3 py-1.5 text-sm focus:border-[#4A2B18] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#6B6257]">Warna</label>
              <input
                type="color"
                value={katWarna}
                onChange={(e) => setKatWarna(e.target.value)}
                className="h-9 w-14 cursor-pointer rounded-md border-2 border-[#D4BC8E] bg-white p-1"
              />
            </div>
            <button
              type="submit"
              className="pixel-btn-gold inline-flex items-center gap-1.5 px-4 py-1.5 text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah</span>
            </button>
          </form>

          {kategoriLoading ? (
            <div className="h-16 animate-pulse rounded-lg bg-[#EFE6D5]" />
          ) : (
            <div className="flex flex-wrap gap-2.5">
              {kategoriList.map((k) =>
                editingKatId === k.id ? (
                  <div
                    key={k.id}
                    className="inline-flex items-center gap-2 rounded-md border-2 border-[#4A2B18] bg-[#FFFDF4] px-2.5 py-1.5 text-sm"
                  >
                    <input
                      type="color"
                      value={editKatWarna}
                      onChange={(e) => setEditKatWarna(e.target.value)}
                      className="h-6 w-7 cursor-pointer rounded border border-[#D4BC8E] bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={editKatNama}
                      onChange={(e) => setEditKatNama(e.target.value)}
                      className="w-36 rounded border border-[#D4BC8E] bg-white px-2 py-0.5 text-xs font-semibold focus:border-[#4A2B18] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveEditKategori(k.id)}
                      title="Simpan"
                      className="rounded p-1 text-[#15803D] hover:bg-green-100"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingKatId(null)}
                      title="Batal"
                      className="rounded p-1 text-[#6B6257] hover:bg-stone-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div
                    key={k.id}
                    className="inline-flex items-center gap-2 rounded-md border border-[#D4BC8E] bg-[#FAF2DF] px-3 py-1.5 text-sm"
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-black/20"
                      style={{ backgroundColor: k.warna }}
                    />
                    <span className="font-semibold text-[#231F1A]">{k.nama}</span>
                    <button
                      type="button"
                      onClick={() => startEditKategori(k)}
                      title="Edit kategori"
                      className="rounded p-0.5 text-[#6B6257] hover:bg-[#FEF3C7] hover:text-[#92400E]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteKategori(k.id)}
                      title="Hapus kategori"
                      className="rounded p-0.5 text-[#6B6257] hover:bg-red-100 hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )
              )}
            </div>
          )}
        </section>
      )}

      {/* Filter Toolbar */}
      <section className="pixel-card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[210px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6257]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari bulan (mis. Desember), tahun, atau catatan..."
            className="w-full rounded-md border-2 border-[#D4BC8E] bg-[#FFFDF4] py-1.5 pl-9 pr-3 text-sm focus:border-[#4A2B18] focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-md border-2 border-[#D4BC8E] bg-[#FFFDF4] px-3 py-1.5 text-sm font-semibold text-[#231F1A] focus:border-[#4A2B18] focus:outline-none"
        >
          <option value="">Semua Status</option>
          <option value="DRAFT">DRAFT</option>
          <option value="AKTIF">AKTIF</option>
          <option value="SELESAI_SURPLUS">SELESAI SURPLUS</option>
          <option value="SELESAI_DEFISIT">SELESAI DEFISIT</option>
          <option value="DIBATALKAN">DIBATALKAN</option>
        </select>

        <input
          type="number"
          min={2020}
          max={2100}
          value={tahunFilter}
          onChange={(e) => {
            setTahunFilter(e.target.value);
            setPage(1);
          }}
          placeholder="Tahun (2026)"
          className="w-32 rounded-md border-2 border-[#D4BC8E] bg-[#FFFDF4] px-3 py-1.5 text-sm tabular-nums focus:border-[#4A2B18] focus:outline-none"
        />

        <select
          value={sortPreset}
          onChange={(e) => {
            setSortPreset(e.target.value as SortPreset);
            setPage(1);
          }}
          className="rounded-md border-2 border-[#D4BC8E] bg-[#FFFDF4] px-3 py-1.5 text-sm font-semibold text-[#231F1A] focus:border-[#4A2B18] focus:outline-none"
        >
          <option value="tahun_desc">Urut: Terbaru</option>
          <option value="tahun_asc">Urut: Terlama</option>
          <option value="sangu_desc">Urut: Sangu Tertinggi</option>
        </select>
      </section>

      {/* Error State + Retry */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-red-400 bg-[#FEE2E2] p-4 text-sm text-[#991B1B]">
          <div>
            <strong>Terjadi kesalahan:</strong> {error}
          </div>
          <button
            type="button"
            onClick={() => void fetchPeriodeList()}
            className="pixel-btn-subtle inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#DC2626]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton / Empty / Cards */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-lg border-2 border-[#D4BC8E] bg-[#EFE6D5]"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="pixel-card-ivory flex flex-col items-center justify-center px-6 py-12 text-center">
          <HeroSceneSprite className="mb-4 h-32 w-auto opacity-90" />
          <h3 className="text-lg font-extrabold text-[#231F1A]">Belum ada periode yang cocok</h3>
          <p className="mt-1 max-w-md text-sm text-[#6B6257]">
            Buat periode bulanan baru untuk mengatur sangu dan pembagian alokasi kategori Anda.
          </p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="pixel-btn-gold mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>Buat Bulan Baru</span>
          </button>
        </div>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {items.map((periode) => {
              const badge = STATUS_BADGE[periode.status];
              return (
                <article
                  key={periode.id}
                  className={`flex flex-col justify-between p-5 transition-transform hover:-translate-y-0.5 ${
                    periode.status === 'AKTIF' ? 'pixel-card-ivory' : 'pixel-card'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-extrabold text-[#231F1A]">
                          {formatNamaBulan(periode.bulan, periode.tahun)}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#6B6257]">
                          {periode.jumlahAlokasi} kategori dialokasikan
                        </p>
                      </div>
                      <span
                        className={`rounded border px-2 py-0.5 text-[11px] font-extrabold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    {periode.catatan && (
                      <p className="mt-2 line-clamp-2 text-xs text-[#6B6257]">{periode.catatan}</p>
                    )}

                    <dl className="mt-4 space-y-2 rounded-lg border border-[#D8C5A0] bg-[#FAF2DF] p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <dt className="text-[#6B6257]">Sangu Bulanan</dt>
                        <dd className="font-bold tabular-nums text-[#231F1A]">
                          {formatRupiah(periode.sanguBulanan)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-[#6B6257]">Total Terpakai</dt>
                        <dd className="font-semibold tabular-nums text-[#B45309]">
                          {formatRupiah(periode.totalPengeluaran)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#D8C5A0] pt-2">
                        <dt className="font-medium text-[#6B6257]">
                          {periode.status === 'SELESAI_SURPLUS' ? 'Masuk Celengan' : 'Sisa Dana'}
                        </dt>
                        <dd
                          className={`font-extrabold tabular-nums ${
                            periode.sisaDana >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                          }`}
                        >
                          {formatRupiah(
                            periode.status === 'SELESAI_SURPLUS'
                              ? periode.sisaMasukCelengan
                              : periode.sisaDana
                          )}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#16A34A] tabular-nums">
                      Tambahan: +{formatRupiah(periode.totalPemasukanTambahan)}
                    </span>
                    <Link
                      to={`/periode/${periode.id}`}
                      className="pixel-btn-gold inline-flex items-center gap-1 px-3.5 py-1.5 text-xs"
                    >
                      Lihat Detail →
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="pixel-card flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-[#6B6257] tabular-nums">
                Halaman {meta.page} dari {meta.totalPages} ({meta.total} periode)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="pixel-btn-subtle inline-flex items-center gap-1 px-3 py-1.5 text-xs disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  className="pixel-btn-subtle inline-flex items-center gap-1 px-3 py-1.5 text-xs disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal Buat Bulan Baru */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="pixel-card-ivory w-full max-w-md p-6">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-[#231F1A]">Buat Periode Bulan Baru</h2>
                <p className="mt-1 rounded-md border border-[#E5C98B] bg-[#FEF9C3]/80 px-2.5 py-1.5 text-xs text-[#713F12]">
                  Alokasi kategori <strong>otomatis disalin</strong> dari rencana bulan sebelumnya
                  jika tidak diubah, lalu bisa disesuaikan kapan saja di halaman detail.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-md p-1 text-[#6B6257] hover:bg-[#FAF5E8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createError && (
              <div className="mb-4 rounded-lg border-2 border-red-300 bg-[#FEE2E2] p-3 text-sm text-[#991B1B]">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreatePeriode} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6B6257]">Bulan</label>
                  <select
                    value={newBulan}
                    onChange={(e) => setNewBulan(Number(e.target.value))}
                    className="w-full rounded-md border-2 border-[#D4BC8E] bg-white px-3 py-1.5 text-sm focus:border-[#4A2B18] focus:outline-none"
                  >
                    {BULAN_OPTIONS.map((b) => (
                      <option key={b.value} value={b.value}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                  {createFieldErrors.bulan && (
                    <p className="mt-1 text-xs text-[#DC2626]">{createFieldErrors.bulan}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#6B6257]">Tahun</label>
                  <input
                    type="number"
                    min={2020}
                    max={2100}
                    value={newTahun}
                    onChange={(e) => setNewTahun(Number(e.target.value))}
                    required
                    className="w-full rounded-md border-2 border-[#D4BC8E] bg-white px-3 py-1.5 text-sm tabular-nums focus:border-[#4A2B18] focus:outline-none"
                  />
                  {createFieldErrors.tahun && (
                    <p className="mt-1 text-xs text-[#DC2626]">{createFieldErrors.tahun}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6B6257]">
                  Sangu Bulanan (Rp)
                </label>
                <input
                  type="number"
                  min={1}
                  step={10000}
                  value={newSangu}
                  onChange={(e) => setNewSangu(e.target.value)}
                  required
                  className="w-full rounded-md border-2 border-[#D4BC8E] bg-white px-3 py-1.5 text-sm font-bold tabular-nums focus:border-[#4A2B18] focus:outline-none"
                />
                {createFieldErrors.sanguBulanan && (
                  <p className="mt-1 text-xs text-[#DC2626]">{createFieldErrors.sanguBulanan}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6B6257]">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={newCatatan}
                  onChange={(e) => setNewCatatan(e.target.value)}
                  placeholder="Mis. Sangu awal semester genap"
                  className="w-full rounded-md border-2 border-[#D4BC8E] bg-white px-3 py-1.5 text-sm focus:border-[#4A2B18] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="pixel-btn-subtle px-4 py-1.5 text-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="pixel-btn-gold px-4 py-1.5 text-sm disabled:opacity-50"
                >
                  {creating ? 'Menyimpan...' : 'Buat & Auto-Copy Alokasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
