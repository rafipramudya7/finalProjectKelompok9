export type StatusPeriode =
  | 'DRAFT'
  | 'AKTIF'
  | 'SELESAI_SURPLUS'
  | 'SELESAI_DEFISIT'
  | 'DIBATALKAN';

export type TipeTransaksi = 'PENGELUARAN' | 'PEMASUKAN_TAMBAHAN';
export type TipeTransaksiSaham = 'BELI' | 'JUAL';
export type TujuanDanaSaham = 'SALDO_INVESTASI' | 'CELENGAN';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiValidationError {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  code: string;
  errors?: ApiValidationError[];
}

export interface Kategori {
  id: number;
  nama: string;
  warna: string;
  _count?: {
    alokasi: number;
  };
}

export interface Tag {
  id: number;
  nama: string;
}

export interface AlokasiKategori {
  id: number;
  periodeId: number;
  kategoriId: number;
  batasAlokasi: number;
  terpakai: number;
  kategori?: Kategori;
}

export interface PeriodeBulanan {
  id: number;
  bulan: number;
  tahun: number;
  sanguBulanan: number;
  status: StatusPeriode;
  sisaMasukCelengan: number;
  catatan: string | null;
  closedAt: string | null;
  alokasi?: AlokasiKategori[];
}

export interface PeriodeSummaryItem extends PeriodeBulanan {
  jumlahAlokasi: number;
  totalPemasukanTambahan: number;
  totalPengeluaran: number;
  danaTersedia: number;
  sisaDana: number;
  totalBatasAlokasi: number;
}

export interface NotifikasiItem {
  id: number;
  periodeId: number;
  pesan: string;
  sudahDibaca: boolean;
  createdAt: string;
}

export interface LogAktivitasItem {
  id: number;
  entitas: string;
  entitasId: number;
  aksi: string;
  detail: string;
  createdAt: string;
}

export interface PeriodeDetailData extends PeriodeBulanan {
  alokasi: AlokasiKategori[];
  notifikasi?: NotifikasiItem[];
  summary: {
    totalPemasukanTambahan: number;
    totalPengeluaran: number;
    danaTersedia: number;
    sisaDana: number;
    totalBatasAlokasi: number;
  };
  logs: LogAktivitasItem[];
}

export interface TransaksiKeuangan {
  id: number;
  periodeId: number;
  alokasiId: number | null;
  tipe: TipeTransaksi;
  judul: string;
  nominal: number;
  tanggal: string;
  catatan: string | null;
  isOverBudget: boolean;
  alokasi?: AlokasiKategori | null;
  tags?: Array<{ tag: Tag }>;
}

export interface DompetTabungan {
  id: number;
  saldoCelengan: number;
  saldoInvestasi: number;
  updatedAt: string;
}

export interface Saham {
  id: number;
  kode: string;
  nama: string;
  sektor: string | null;
  hargaTerakhir: number;
  perubahanHarian: number;
  persenPerubahan: number;
  terakhirSync: string;
}

export interface PortofolioSaham {
  id: number;
  sahamId: number;
  jumlahLot: number;
  hargaRataRata: number;
  saham: Saham;
}

export interface SahamHistoriPoint {
  tanggal: string;
  open: number;
  high: number;
  low: number;
  close: number;
  harga?: number;
}

export interface DashboardSummary {
  lastUpdated: string;
  adaSahamMerah: boolean;
  sahamMerahHariIni: Array<{
    sahamId: number;
    kode: string;
    nama: string;
    hargaTerakhir: number;
    perubahanHarian: number;
    persenPerubahan: number;
    dimilikiDiPortofolio: boolean;
    jumlahLot: number;
  }>;
  portofolioSahamAktif: Array<{
    sahamId: number;
    kode: string;
    nama: string;
    jumlahLot: number;
    hargaTerakhir: number;
    hargaRataRata: number;
    nilaiPasar: number;
    persenPerubahan: number;
    profitLossRp: number;
    profitLossPersen: number;
  }>;
  periodeAktif: {
    id: number;
    bulan: number;
    tahun: number;
    sanguBulanan: number;
    totalPemasukanTambahan: number;
    totalPengeluaran: number;
    sisaDana: number;
    alokasiProgress: Array<{
      alokasiId: number;
      kategoriNama: string;
      warna: string;
      batasAlokasi: number;
      terpakai: number;
      persenTerpakai: number;
      isOverBudget: boolean;
    }>;
  } | null;
  dompet: {
    saldoCelengan: number;
    saldoInvestasi: number;
    totalNilaiPortofolio: number;
  };
  rekapPeriodePerStatus: Array<{ status: StatusPeriode; jumlah: number }>;
  notifikasiOverBudgetBelumDibaca: Array<{
    id: number;
    pesan: string;
    createdAt: string;
  }>;
  grafikSahamBulanIni: Array<{
    kode: string;
    nama: string;
    persenPerubahan: number;
    points: Array<{ tanggal: string; harga: number }>;
  }>;
}
