import { CalendarPlus, ChevronLeft, ChevronRight, FolderCog, Plus, Search, Trash2, X } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CelenganSprite, HeroSceneSprite } from '../components/PixelIcons';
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

export function PeriodeListPage() {
  const navigate = useNavigate();

  const [items, setItems] = useState<PeriodeSummaryItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 6, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [tahunFilter, setTahunFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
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

  // Master Kategori Drawer / Section
  const [showKategoriPanel, setShowKategoriPanel] = useState(false);
  const [kategoriList, setKategoriList] = useState<Kategori[]>([]);
  const [kategoriLoading, setKategoriLoading] = useState(false);
  const [katNama, setKatNama] = useState('');
  const [katWarna, setKatWarna] = useState('#F59E0B');
  const [katError, setKatError] = useState<string | null>(null);
  const [katSuccess, setKatSuccess] = useState<string | null>(null);

  const fetchPeriodeList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '6',
        sortBy: 'tahun',
        order: 'desc',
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
  }, [page, statusFilter, tahunFilter, searchQuery]);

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
      navigate(`/periode/${res.data.id}`);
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
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#EBD89B] bg-[#FFFDF4] p-6 shadow-sm md:flex-row md:items-center">
        <div className="flex items-start gap-4">
          <CelenganSprite className="h-14 w-14 shrink-0" />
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
            className="inline-flex items-center gap-2 rounded-xl border border-[#E7DCC6] bg-white px-4 py-2.5 text-sm font-semibold text-[#231F1A] transition-colors hover:bg-[#FAF5E8]"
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
            className="inline-flex items-center gap-2 rounded-xl border border-[#D99B00] bg-[#F5B700] px-4 py-2.5 text-sm font-semibold text-[#231F1A] shadow-sm transition-colors hover:bg-[#E5A800]"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>Buat Bulan Baru</span>
          </button>
        </div>
      </section>

      {/* Master Kategori Expandable Panel */}
      {showKategoriPanel && (
        <section className="rounded-2xl border border-[#E7DCC6] bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#231F1A]">Kelola Master Kategori</h2>
              <p className="text-xs text-[#6B6257]">
                Kategori dipakai pada dropdown alokasi periode &amp; pencatatan pengeluaran.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowKategoriPanel(false)}
              className="rounded-lg p-1.5 text-[#6B6257] hover:bg-[#FAF5E8]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {katError && (
            <div className="mb-3 rounded-xl border border-red-300 bg-[#FEE2E2] px-3.5 py-2.5 text-sm text-[#991B1B]">
              {katError}
            </div>
          )}
          {katSuccess && (
            <div className="mb-3 rounded-xl border border-green-300 bg-[#DCFCE7] px-3.5 py-2.5 text-sm text-[#15803D]">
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
                className="w-full rounded-xl border border-[#E7DCC6] bg-[#FFFDF4] px-3 py-2 text-sm focus:border-[#F5B700] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#6B6257]">Warna</label>
              <input
                type="color"
                value={katWarna}
                onChange={(e) => setKatWarna(e.target.value)}
                className="h-10 w-14 cursor-pointer rounded-xl border border-[#E7DCC6] bg-white p-1"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5B700] px-4 py-2.5 text-sm font-semibold text-[#231F1A] hover:bg-[#E5A800]"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah</span>
            </button>
          </form>

          {kategoriLoading ? (
            <div className="h-16 animate-pulse rounded-xl bg-[#EFE6D5]" />
          ) : (
            <div className="flex flex-wrap gap-2">
              {kategoriList.map((k) => (
                <div
                  key={k.id}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E7DCC6] bg-[#FAF5E8] px-3 py-1.5 text-sm"
                >
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: k.warna }}
                  />
                  <span className="font-medium text-[#231F1A]">{k.nama}</span>
                  <button
                    type="button"
                    onClick={() => void handleDeleteKategori(k.id)}
                    title="Hapus kategori"
                    className="rounded p-0.5 text-[#6B6257] hover:bg-red-100 hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Filter Toolbar */}
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E7DCC6] bg-white p-4 shadow-sm">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6257]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari catatan, bulan (1-12), atau tahun..."
            className="w-full rounded-xl border border-[#E7DCC6] bg-[#FFFDF4] py-2 pl-9 pr-3 text-sm focus:border-[#F5B700] focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[#E7DCC6] bg-[#FFFDF4] px-3 py-2 text-sm font-medium text-[#231F1A] focus:border-[#F5B700] focus:outline-none"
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
          placeholder="Tahun (mis. 2026)"
          className="w-40 rounded-xl border border-[#E7DCC6] bg-[#FFFDF4] px-3 py-2 text-sm tabular-nums focus:border-[#F5B700] focus:outline-none"
        />
      </section>

      {/* Error State */}
      {error && (
        <div className="rounded-xl border border-red-300 bg-[#FEE2E2] p-4 text-sm text-[#991B1B]">
          <strong>Terjadi kesalahan:</strong> {error}
        </div>
      )}

      {/* Loading Skeleton / Empty / Cards */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-52 animate-pulse rounded-2xl border border-[#E7DCC6] bg-[#EFE6D5]"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#EBD89B] bg-[#FFFDF4] px-6 py-12 text-center shadow-sm">
          <HeroSceneSprite className="mb-4 h-32 w-auto opacity-85" />
          <h3 className="text-lg font-bold text-[#231F1A]">Belum ada periode yang cocok</h3>
          <p className="mt-1 max-w-md text-sm text-[#6B6257]">
            Buat periode bulanan baru untuk mengatur sangu dan pembagian alokasi kategori Anda.
          </p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#F5B700] px-4 py-2.5 text-sm font-semibold text-[#231F1A] hover:bg-[#E5A800]"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>Buat Bulan Baru</span>
          </button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((periode) => {
              const badge = STATUS_BADGE[periode.status];
              return (
                <article
                  key={periode.id}
                  className={`flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition-shadow hover:shadow-md ${
                    periode.status === 'AKTIF'
                      ? 'border-[#EBD89B] bg-[#FFFDF4]'
                      : 'border-[#E7DCC6] bg-white'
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
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    {periode.catatan && (
                      <p className="mt-2 line-clamp-2 text-xs text-[#6B6257]">{periode.catatan}</p>
                    )}

                    <dl className="mt-4 space-y-2 rounded-xl border border-[#EFE6D5] bg-[#FAF5E8]/60 p-3 text-sm">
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
                      <div className="flex items-center justify-between border-t border-[#E7DCC6] pt-2">
                        <dt className="font-medium text-[#6B6257]">
                          {periode.status === 'SELESAI_SURPLUS'
                            ? 'Masuk Celengan'
                            : 'Sisa Dana'}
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
                    <span className="text-xs text-[#6B6257] tabular-nums">
                      Tambahan: +{formatRupiah(periode.totalPemasukanTambahan)}
                    </span>
                    <Link
                      to={`/periode/${periode.id}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#F5B700] px-3.5 py-1.5 text-xs font-bold text-[#231F1A] hover:bg-[#E5A800]"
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
            <div className="flex items-center justify-between rounded-2xl border border-[#E7DCC6] bg-white px-4 py-3 text-sm">
              <span className="text-[#6B6257] tabular-nums">
                Halaman {meta.page} dari {meta.totalPages} ({meta.total} periode)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E7DCC6] px-3 py-1.5 font-medium disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E7DCC6] px-3 py-1.5 font-medium disabled:opacity-40"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#EBD89B] bg-[#FFFDF4] p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-[#231F1A]">Buat Periode Bulan Baru</h2>
                <p className="mt-0.5 text-xs text-[#6B6257]">
                  Alokasi kategori otomatis disalin dari rencana periode bulan sebelumnya jika Anda
                  belum mengaturnya ulang.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-[#6B6257] hover:bg-[#FAF5E8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createError && (
              <div className="mb-4 rounded-xl border border-red-300 bg-[#FEE2E2] p-3 text-sm text-[#991B1B]">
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
                    className="w-full rounded-xl border border-[#E7DCC6] bg-white px-3 py-2 text-sm focus:border-[#F5B700] focus:outline-none"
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
                    className="w-full rounded-xl border border-[#E7DCC6] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#F5B700] focus:outline-none"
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
                  className="w-full rounded-xl border border-[#E7DCC6] bg-white px-3 py-2 text-sm font-semibold tabular-nums focus:border-[#F5B700] focus:outline-none"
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
                  className="w-full rounded-xl border border-[#E7DCC6] bg-white px-3 py-2 text-sm focus:border-[#F5B700] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-[#E7DCC6] bg-white px-4 py-2 text-sm font-semibold text-[#6B6257] hover:bg-[#FAF5E8]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-[#F5B700] px-4 py-2 text-sm font-semibold text-[#231F1A] hover:bg-[#E5A800] disabled:opacity-50"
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
