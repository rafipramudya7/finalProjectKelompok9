# Kontrak Teknis, Spesifikasi Data, Daftar API & Aturan Middleware — SakuSangu

Dokumen ini menjadi **single source of truth** bagi seluruh 5 anggota tim di **1 repositori (`finalProjectKelompok9`)** yang bekerja dengan strategi **Per-Fitur (Vertical Slice)** dalam **2 hari**, mengacu pada spesifikasi UI di [PAGE_FEATURES.md](./PAGE_FEATURES.md) dan [FRONTEND_GUIDE.md](./FRONTEND_GUIDE.md).

---

## 1. Cara Kerja Paralel (Vertical Slice) & Database Neon Bersama

1. **Pondasi Bersama oleh Lead (`rafipramudya7` — Anggota 1):** Pada Sprint 1, Lead membuat kerangka `backend/` (Prisma + **Neon PostgreSQL**, middleware global, route placeholder) dan `frontend/` (Vite + React Router + `Layout.tsx` + `api.ts` + `contracts.ts` + `public/assets/`) lalu mendorong ke `dev`.
2. **Kerja Paralel Per-Fitur (Nol Saling Tunggu):** Setelah Sprint 1 di-pull, kelima anggota mengerjakan Backend (`backend/src/routes/...`) dan Frontend (`frontend/src/pages/...`) untuk fiturnya masing-masing secara independen.
3. **Kontrak JSON Dikunci di Awal:** Semua URL endpoint, nama field request/response, query parameter, dan tipe TypeScript (`frontend/src/types/contracts.ts`) dikunci di dokumen ini.
4. **Shared Neon PostgreSQL:** Database memakai 1 instance **Neon PostgreSQL**. **Hanya Lead (`Anggota 1`)** yang menjalankan `npx prisma migrate dev` dan `npx prisma db seed`. Anggota 2–5 cukup menempelkan link `DATABASE_URL` & `DIRECT_URL` ke `backend/.env` masing-masing lalu menjalankan `npx prisma generate`.

---

## 2. Spesifikasi Database Relasional Lengkap (12 Tabel & 4 Enum)

Seluruh nilai nominal uang (`Rupiah`) dan persentase menggunakan tipe **`Float`** (pada JavaScript/TypeScript menjadi `number` biasa sehingga aman di `JSON.stringify` tanpa masalah serialisasi `BigInt` atau konversi string `Decimal`).

### A. Enum
- **`StatusPeriode`**: `DRAFT` | `AKTIF` | `SELESAI_SURPLUS` | `SELESAI_DEFISIT` | `DIBATALKAN`
- **`TipeTransaksi`**: `PENGELUARAN` | `PEMASUKAN_TAMBAHAN`
- **`TipeTransaksiSaham`**: `BELI` | `JUAL`
- **`TujuanDanaSaham`**: `SALDO_INVESTASI` | `CELENGAN`

### B. Rincian Tabel & Relasi

| # | Nama Tabel | Jenis Relasi | Kolom & Constraint Utama |
|---|---|---|---|
| 1 | `PeriodeBulanan` | **Induk** | `id` (PK), `bulan` (Int), `tahun` (Int), `sanguBulanan` (Float), `status` (StatusPeriode, default `DRAFT`), `sisaMasukCelengan` (Float, default `0`), `catatan` (String?), `closedAt` (DateTime?), `createdAt`, `updatedAt`. **Constraint:** `@@unique([tahun, bulan])` |
| 2 | `Kategori` | Master (Dropdown) | `id` (PK), `nama` (String, `@unique`), `warna` (String, default `"#3b82f6"`), `createdAt` |
| 3 | `AlokasiKategori` | **Detail** dari `PeriodeBulanan` | `id` (PK), `periodeId` (FK → `PeriodeBulanan` `onDelete: Cascade`), `kategoriId` (FK → `Kategori`), `batasAlokasi` (Float), `terpakai` (Float, default `0`). **Constraint:** `@@unique([periodeId, kategoriId])` |
| 4 | `TransaksiKeuangan` | **Detail** dari `PeriodeBulanan` | `id` (PK), `periodeId` (FK → `PeriodeBulanan` `onDelete: Cascade`), `alokasiId` (FK? → `AlokasiKategori`), `tipe` (`TipeTransaksi`), `judul` (String), `nominal` (Float), `tanggal` (DateTime, default `now()`), `catatan` (String?), `isOverBudget` (Boolean, default `false`), `createdAt`, `updatedAt` |
| 5 | `Tag` | Master (Dropdown) | `id` (PK), `nama` (String, `@unique`), `createdAt` |
| 6 | `TransaksiTag` | **Penghubung M:N** | `transaksiId` (FK → `TransaksiKeuangan` `onDelete: Cascade`), `tagId` (FK → `Tag` `onDelete: Cascade`). **PK Gabungan:** `@@id([transaksiId, tagId])` |
| 7 | `DompetTabungan` | Singleton Saldo | `id` (PK, default `1`), `saldoCelengan` (Float, default `0`), `saldoInvestasi` (Float, default `0`), `updatedAt` |
| 8 | `Saham` | Master Saham IDX | `id` (PK), `kode` (String, `@unique`, mis. `"BBCA.JK"`), `nama` (String), `sektor` (String?), `hargaTerakhir` (Float), `perubahanHarian` (Float, default `0`), `persenPerubahan` (Float, default `0`), `terakhirSync` (DateTime, default `now()`) |
| 9 | `PortofolioSaham` | Kepemilikan Saham | `id` (PK), `sahamId` (FK, `@unique` → `Saham`), `jumlahLot` (Int, default `0`), `hargaRataRata` (Float, default `0`), `updatedAt` |
| 10 | `TransaksiSaham` | Riwayat Beli/Jual | `id` (PK), `sahamId` (FK → `Saham`), `dompetId` (FK → `DompetTabungan`, default `1`), `tipe` (`TipeTransaksiSaham`), `tujuanDana` (`TujuanDanaSaham`), `jumlahLot` (Int), `hargaPerLembar` (Float), `totalNominal` (Float), `createdAt` |
| 11 | `Notifikasi` | Alarm Over-Budget | `id` (PK), `periodeId` (FK → `PeriodeBulanan` `onDelete: Cascade`), `pesan` (String), `sudahDibaca` (Boolean, default `false`), `createdAt` |
| 12 | `LogAktivitas` | Audit Log Transaksi | `id` (PK), `entitas` (String), `entitasId` (Int), `aksi` (String), `detail` (String), `createdAt` |

### C. Referensi `backend/prisma/schema.prisma`
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

enum StatusPeriode {
  DRAFT
  AKTIF
  SELESAI_SURPLUS
  SELESAI_DEFISIT
  DIBATALKAN
}

enum TipeTransaksi {
  PENGELUARAN
  PEMASUKAN_TAMBAHAN
}

enum TipeTransaksiSaham {
  BELI
  JUAL
}

enum TujuanDanaSaham {
  SALDO_INVESTASI
  CELENGAN
}

model PeriodeBulanan {
  id                Int                 @id @default(autoincrement())
  bulan             Int
  tahun             Int
  sanguBulanan      Float
  status            StatusPeriode       @default(DRAFT)
  sisaMasukCelengan Float               @default(0)
  catatan           String?
  closedAt          DateTime?
  createdAt         DateTime            @default(now())
  updatedAt         DateTime            @updatedAt

  alokasi           AlokasiKategori[]
  transaksi         TransaksiKeuangan[]
  notifikasi        Notifikasi[]

  @@unique([tahun, bulan])
}

model Kategori {
  id        Int               @id @default(autoincrement())
  nama      String            @unique
  warna     String            @default("#3b82f6")
  createdAt DateTime          @default(now())

  alokasi   AlokasiKategori[]
}

model AlokasiKategori {
  id           Int                 @id @default(autoincrement())
  periodeId    Int
  kategoriId   Int
  batasAlokasi Float
  terpakai     Float               @default(0)

  periode      PeriodeBulanan      @relation(fields: [periodeId], references: [id], onDelete: Cascade)
  kategori     Kategori            @relation(fields: [kategoriId], references: [id], onDelete: Restrict)
  transaksi    TransaksiKeuangan[]

  @@unique([periodeId, kategoriId])
}

model TransaksiKeuangan {
  id           Int              @id @default(autoincrement())
  periodeId    Int
  alokasiId    Int?
  tipe         TipeTransaksi
  judul        String
  nominal      Float
  tanggal      DateTime         @default(now())
  catatan      String?
  isOverBudget Boolean          @default(false)
  createdAt    DateTime         @default(now())
  updatedAt    DateTime         @updatedAt

  periode      PeriodeBulanan   @relation(fields: [periodeId], references: [id], onDelete: Cascade)
  alokasi      AlokasiKategori? @relation(fields: [alokasiId], references: [id], onDelete: SetNull)
  tags         TransaksiTag[]
}

model Tag {
  id        Int            @id @default(autoincrement())
  nama      String         @unique
  createdAt DateTime       @default(now())

  transaksi TransaksiTag[]
}

model TransaksiTag {
  transaksiId Int
  tagId       Int

  transaksi   TransaksiKeuangan @relation(fields: [transaksiId], references: [id], onDelete: Cascade)
  tag         Tag               @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([transaksiId, tagId])
}

model DompetTabungan {
  id             Int              @id @default(1)
  saldoCelengan  Float            @default(0)
  saldoInvestasi Float            @default(0)
  updatedAt      DateTime         @updatedAt

  transaksiSaham TransaksiSaham[]
}

model Saham {
  id              Int              @id @default(autoincrement())
  kode            String           @unique
  nama            String
  sektor          String?
  hargaTerakhir   Float
  perubahanHarian Float            @default(0)
  persenPerubahan Float            @default(0)
  terakhirSync    DateTime         @default(now())

  portofolio      PortofolioSaham?
  transaksiSaham  TransaksiSaham[]
}

model PortofolioSaham {
  id            Int      @id @default(autoincrement())
  sahamId       Int      @unique
  jumlahLot     Int      @default(0)
  hargaRataRata Float    @default(0)
  updatedAt     DateTime @updatedAt

  saham         Saham    @relation(fields: [sahamId], references: [id], onDelete: Restrict)
}

model TransaksiSaham {
  id             Int                @id @default(autoincrement())
  sahamId        Int
  dompetId       Int                @default(1)
  tipe           TipeTransaksiSaham
  tujuanDana     TujuanDanaSaham
  jumlahLot      Int
  hargaPerLembar Float
  totalNominal   Float
  createdAt      DateTime           @default(now())

  saham          Saham              @relation(fields: [sahamId], references: [id], onDelete: Restrict)
  dompet         DompetTabungan     @relation(fields: [dompetId], references: [id], onDelete: Restrict)
}

model Notifikasi {
  id          Int            @id @default(autoincrement())
  periodeId   Int
  pesan       String
  sudahDibaca Boolean        @default(false)
  createdAt   DateTime       @default(now())

  periode     PeriodeBulanan @relation(fields: [periodeId], references: [id], onDelete: Cascade)
}

model LogAktivitas {
  id        Int      @id @default(autoincrement())
  entitas   String
  entitasId Int
  aksi      String
  detail    String
  createdAt DateTime @default(now())
}
```

---

## 3. Aturan Bisnis, State Machine & Spesifikasi `$transaction`

### A. Matriks Transisi Status (`PeriodeBulanan`)
| Status Awal | Aksi | Status Tujuan | Valid? | Error jika Ilegal |
|---|---|---|---|---|
| `DRAFT` | `POST /api/periode/:id/aktifkan` | `AKTIF` | Ya | — |
| `DRAFT` | `POST /api/periode/:id/batalkan` | `DIBATALKAN` | Ya | — |
| `AKTIF` | `POST /api/periode/:id/tutup-bulan` | `SELESAI_SURPLUS` atau `SELESAI_DEFISIT` | Ya | — |
| `DRAFT` | `tutup-bulan` | — | **Tidak** | `409 INVALID_STATUS_TRANSITION` |
| `AKTIF` | `aktifkan` / `batalkan` | — | **Tidak** | `409 INVALID_STATUS_TRANSITION` |
| `SELESAI_*` / `DIBATALKAN` | Semua aksi ubah status / transaksi / alokasi | — | **Tidak** | `409 PERIOD_ALREADY_CLOSED` |

### B. Pemeriksaan Batas Berdasarkan Data Tersimpan
1. **Total Alokasi ≤ Dana Tersedia:** Saat simpan/edit `AlokasiKategori`, hitung `danaTersedia = periode.sanguBulanan + sum(PEMASUKAN_TAMBAHAN)`. Tolak (`400`) jika `sum(batasAlokasi) > danaTersedia`.
2. **Edit Alokasi Tengah Bulan:** Saat mengedit `batasAlokasi` pada periode `AKTIF`, tolak (`400`) jika `batasAlokasi` baru untuk suatu kategori `< 0`, dan pastikan nilai `terpakai` yang sudah ada tidak terhapus/reset.
3. **Transfer Celengan ↔ Investasi:** Tolak (`400 INSUFFICIENT_BALANCE`) jika nominal transfer `> saldoCelengan` (arah `CELENGAN_KE_INVESTASI`) atau `> saldoInvestasi` (arah `INVESTASI_KE_CELENGAN`).
4. **Beli Saham:** `totalNominal = jumlahLot * 100 * hargaPerLembar`. Tolak (`400 INSUFFICIENT_BALANCE`) jika `totalNominal > saldoInvestasi`.
5. **Jual Saham:** Tolak (`400 INSUFFICIENT_LOT`) jika `jumlahLot > portofolio.jumlahLot`.

### C. Pencegahan Tindakan Ganda atau Bertentangan
- Hanya boleh ada **maksimal 1 periode berstatus `AKTIF`** pada satu waktu (tolak `409 ACTIVE_PERIOD_EXISTS` saat mencoba mengaktifkan periode baru jika masih ada periode lain yang `AKTIF`).
- Kombinasi `(tahun, bulan)` harus unik (`409 DUPLICATE_PERIOD`).
- Pengiriman ulang `POST /api/periode/:id/tutup-bulan` pada periode yang sudah `SELESAI_SURPLUS` atau `SELESAI_DEFISIT` wajib ditolak `409` agar sisa uang tidak ditambahkan dua kali ke Celengan.

### D. Rincian 4 Operasi `prisma.$transaction` (Wajib Rollback jika Gagal)
1. **Tutup Bulan (`POST /api/periode/:id/tutup-bulan`):**
   1) Ambil `periode` + semua `transaksi` bulan tersebut di dalam `tx`.
   2) Pastikan `periode.status === "AKTIF"`, jika tidak lempar `AppError(409)`.
   3) Hitung `totalPemasukan = sanguBulanan + sum(PEMASUKAN_TAMBAHAN)`, `totalPengeluaran = sum(PENGELUARAN)`, `sisa = totalPemasukan - totalPengeluaran`.
   4) Jika `sisa > 0`: update `status = "SELESAI_SURPLUS"`, `sisaMasukCelengan = sisa`, `closedAt = now()`, lalu increment `DompetTabungan.saldoCelengan` sebesar `sisa`.
   5) Jika `sisa <= 0`: update `status = "SELESAI_DEFISIT"`, `sisaMasukCelengan = 0`, `closedAt = now()`.
   6) Insert `LogAktivitas` (`entitas: "PeriodeBulanan"`, `aksi: "TUTUP_BULAN"`).
2. **Catat Pengeluaran / Pemasukan Tambahan (`POST /api/transaksi`):**
   1) Pastikan `periode.status === "AKTIF"`.
   2) Jika `PENGELUARAN`: pastikan `alokasiId` milik `periodeId` tersebut. Hitung `terpakaiBaru = alokasi.terpakai + nominal`; tentukan `isOverBudget = terpakaiBaru > alokasi.batasAlokasi`.
   3) Create `TransaksiKeuangan` + relasi `TransaksiTag` (untuk setiap `tagId`).
   4) Jika `PENGELUARAN`: increment `AlokasiKategori.terpakai`. Jika `isOverBudget === true`, create `Notifikasi` dengan pesan `"Alarm Over-Budget: Kategori <nama> melebihi batas alokasi!"`.
   5) Insert `LogAktivitas`.
3. **Transfer Celengan ↔ Saldo Investasi (`POST /api/dompet/transfer`):**
   1) Baca `DompetTabungan` di dalam `tx`.
   2) Cek kecukupan saldo sumber.
   3) Decrement saldo sumber & increment saldo tujuan.
   4) Insert `LogAktivitas` (`entitas: "DompetTabungan"`).
4. **Beli & Jual Saham (`POST /api/investasi/beli` & `/jual`):**
   - **Beli:** Cek `saldoInvestasi >= totalNominal` → decrement `saldoInvestasi` → upsert `PortofolioSaham` (hitung `hargaRataRata` tertimbang baru) → create `TransaksiSaham` → insert `LogAktivitas`.
   - **Jual:** Cek `portofolio.jumlahLot >= jumlahLot` → kurangi `jumlahLot` (atau hapus/set 0) → tambah `saldoCelengan` (jika `tujuanDana === "CELENGAN"`, default) atau `saldoInvestasi` → create `TransaksiSaham` → insert `LogAktivitas`.

---

## 4. Kontrak Lengkap API Express (`backend/`)

- **Base URL:** `http://localhost:4000/api`
- **Header Wajib:** `Content-Type: application/json`

### Format Response Standar
**Sukses:**
```json
{
  "success": true,
  "message": "Data berhasil diambil",
  "data": { ... },
  "meta": { "page": 1, "limit": 10, "total": 25, "totalPages": 3 }
}
```
*(Field `meta` hanya ada pada endpoint list dengan pagination)*

**Error:**
```json
{
  "success": false,
  "message": "Saldo investasi tidak mencukupi",
  "code": "INSUFFICIENT_BALANCE",
  "errors": [
    { "field": "jumlahLot", "message": "Maksimal lot yang dapat dibeli adalah 4" }
  ]
}
```

### A. Health & Master Dropdown (Pemilik: Anggota 1 — `backend/`)
| Method | Endpoint | Deskripsi | Query / Body |
|---|---|---|---|
| `GET` | `/api/health` | Cek status API & koneksi DB | — |
| `GET` | `/api/kategori` | List semua kategori (dropdown) | — |
| `POST` | `/api/kategori` | Tambah kategori baru | `{ "nama": "Kesehatan", "warna": "#10b981" }` |
| `PUT` | `/api/kategori/:id` | Ubah kategori | `{ "nama": "...", "warna": "..." }` |
| `DELETE` | `/api/kategori/:id` | Hapus kategori (tolak `409` jika sudah dipakai alokasi) | — |
| `GET` | `/api/tag` | List semua tag (dropdown multi-select) | — |
| `POST` | `/api/tag` | Tambah tag baru | `{ "nama": "mendadak" }` |
| `DELETE` | `/api/tag/:id` | Hapus tag | — |

### B. Periode Bulanan & Alokasi (Pemilik: Anggota 1 — `backend/`)
| Method | Endpoint | Deskripsi & Aturan Khusus | Request Body / Query |
|---|---|---|---|
| `GET` | `/api/periode` | Daftar periode (search, filter, sort, pagination) | `?status=AKTIF&tahun=2026&sortBy=tahun&order=desc&page=1&limit=10` |
| `POST` | `/api/periode` | Buat periode baru (`DRAFT`). **Jika `alokasi` tidak dikirim**, otomatis menyalin alokasi dari periode terbaru sebelumnya! | `{ "bulan": 12, "tahun": 2026, "sanguBulanan": 2500000, "catatan": "Desember", "alokasi": [{ "kategoriId": 1, "batasAlokasi": 1000000 }] }` *(opsional)* |
| `GET` | `/api/periode/:id` | Detail 1 periode + daftar `alokasi` (beserta `kategori`) + ringkasan pemasukan/pengeluaran + `logs` terkait | — |
| `PATCH` | `/api/periode/:id` | Ubah `sanguBulanan` atau `catatan` (hanya saat `DRAFT` atau `AKTIF` jika sangu bertambah) | `{ "sanguBulanan": 2750000, "catatan": "..." }` |
| `PUT` | `/api/periode/:id/alokasi` | **Edit alokasi awal maupun di tengah bulan (`DRAFT` / `AKTIF`)**. Validasi total alokasi ≤ dana tersedia | `{ "items": [{ "kategoriId": 1, "batasAlokasi": 900000 }, { "kategoriId": 2, "batasAlokasi": 400000 }] }` |
| `POST` | `/api/periode/:id/aktifkan` | Ubah `DRAFT → AKTIF` (tolak `409` jika sudah ada periode `AKTIF` lain) | — |
| `POST` | `/api/periode/:id/batalkan` | Ubah `DRAFT → DIBATALKAN` | — |
| `POST` | `/api/periode/:id/tutup-bulan` | `$transaction` Tutup bulan `AKTIF → SELESAI_SURPLUS / SELESAI_DEFISIT` + tambah `saldoCelengan` jika sisa > 0 | — |

### C. Transaksi Keuangan, Notifikasi & Audit Log (Pemilik: Anggota 2 — `backend/`)
| Method | Endpoint | Deskripsi & Aturan Khusus | Query / Request Body |
|---|---|---|---|
| `GET` | `/api/transaksi` | Daftar transaksi wajib **search, filter, sort, pagination** | `?search=kopi&periodeId=2&tipe=PENGELUARAN&kategoriId=1&tagId=3&overBudget=true&startDate=2026-12-01&endDate=2026-12-31&sortBy=tanggal&order=desc&page=1&limit=10` |
| `GET` | `/api/transaksi/:id` | Detail transaksi lengkap (info periode, kategori alokasi, daftar `tags`) | — |
| `POST` | `/api/transaksi` | `$transaction` catat `PENGELUARAN` (wajib `alokasiId`) atau `PEMASUKAN_TAMBAHAN` + relasi `tagIds[]` + auto-buat `Notifikasi` jika over-budget | `{ "periodeId": 2, "tipe": "PENGELUARAN", "alokasiId": 5, "judul": "Makan Siang", "nominal": 35000, "tanggal": "2026-12-09T12:00:00Z", "catatan": "Kantin", "tagIds": [1, 2] }` |
| `PUT` | `/api/transaksi/:id` | Edit transaksi pada periode `AKTIF` (re-hitung `terpakai` & status over-budget secara atomik) | Sama seperti `POST` |
| `DELETE` | `/api/transaksi/:id` | Hapus transaksi pada periode `AKTIF` (kembalikan `terpakai` di `AlokasiKategori` secara atomik + catat log) | — |
| `GET` | `/api/notifikasi` | Daftar alarm over-budget | `?unreadOnly=true&periodeId=2` |
| `PATCH` | `/api/notifikasi/:id/baca` | Tandai notifikasi sudah dibaca | — |
| `GET` | `/api/logs` | Daftar audit log aktivitas (wajib mendukung filter **per bulan / periode** di halaman Periode) | `?periodeId=2&entitas=PeriodeBulanan&entitasId=2&page=1&limit=20` |

### D. Dompet Celengan & Transaksi Investasi (Pemilik: Anggota 3 — `backend/`)
| Method | Endpoint | Deskripsi & Aturan Khusus | Query / Request Body |
|---|---|---|---|
| `GET` | `/api/dompet` | Ambil `saldoCelengan` & `saldoInvestasi` saat ini | — |
| `POST` | `/api/dompet/transfer` | `$transaction` pindah dana antara Celengan dan Saldo Investasi | `{ "arah": "CELENGAN_KE_INVESTASI", "nominal": 500000 }` *(atau `"INVESTASI_KE_CELENGAN"`)* |
| `GET` | `/api/investasi/portofolio` | Daftar saham yang dimiliki beserta nilai pasar, unrealized P/L (Rp & %), dan flag `isMerah` | — |
| `POST` | `/api/investasi/beli` | `$transaction` beli saham pakai `saldoInvestasi` (1 lot = 100 lembar) | `{ "sahamId": 1, "jumlahLot": 2 }` |
| `POST` | `/api/investasi/jual` | `$transaction` jual saham; hasil jual dikirim ke `CELENGAN` (default) atau `SALDO_INVESTASI` | `{ "sahamId": 1, "jumlahLot": 1, "tujuanDana": "CELENGAN" }` |
| `GET` | `/api/investasi/transaksi` | Riwayat order beli/jual saham (filter `tipe`, `sahamId`, pagination) | `?tipe=JUAL&page=1&limit=10` |

### E. API Saham IDX (`yahoo-finance2`) (Pemilik: Anggota 4 — `backend/`)
| Method | Endpoint | Deskripsi & Aturan Khusus | Query / Request Body |
|---|---|---|---|
| `GET` | `/api/saham` | Daftar saham IDX dari DB (dropdown pilihan saham & status naik/turun hari ini) | `?search=BBCA` |
| `POST` | `/api/saham` | Tambah emiten IDX baru (validasi/tarik info `.JK` dari `yahoo-finance2`) | `{ "kode": "TLKM.JK" }` |
| `POST` | `/api/saham/sync` | Sinkronisasi harga terkini seluruh saham di DB via `yahoo-finance2` (hormati cache 2 menit kecuali `?force=true`) | `?force=true` |
| `GET` | `/api/saham/:kode/histori` | Data historis harga harian untuk **diagram statistik bulan ini** (dipakai Dashboard & Detail Saham) | `?range=1mo` |
| `POST` | `/api/saham/:kode/simulasi` | *(Khusus demo/testing saat bursa tutup)* Ubah harga & `persenPerubahan` saham di DB agar skenario **Banner Merah Menyala** mudah diuji | `{ "persenPerubahan": -4.25 }` |

### F. Dashboard Monitoring (Pemilik: Anggota 5 — `backend/`)
**`GET /api/dashboard/summary`** — Menghitung seluruh rekap **langsung dari agregasi seluruh data di PostgreSQL** (bukan data halaman 1 saja) serta mengirim daftar `portofolioSahamAktif[]` untuk **Kartu Saldo Saham yang bisa digeser** di Dashboard.

Contoh Response JSON:
```json
{
  "success": true,
  "message": "Ringkasan dashboard berhasil dimuat",
  "data": {
    "lastUpdated": "2026-12-09T00:10:00.000Z",
    "adaSahamMerah": true,
    "sahamMerahHariIni": [
      {
        "sahamId": 2,
        "kode": "BBRI.JK",
        "nama": "Bank Rakyat Indonesia",
        "hargaTerakhir": 4120,
        "perubahanHarian": -130,
        "persenPerubahan": -3.06,
        "dimilikiDiPortofolio": true,
        "jumlahLot": 5
      }
    ],
    "portofolioSahamAktif": [
      {
        "sahamId": 1,
        "kode": "BBCA.JK",
        "nama": "Bank Central Asia",
        "jumlahLot": 2,
        "hargaTerakhir": 9850,
        "hargaRataRata": 9600,
        "nilaiPasar": 1970000,
        "persenPerubahan": 1.85,
        "profitLossRp": 50000,
        "profitLossPersen": 2.60
      },
      {
        "sahamId": 2,
        "kode": "BBRI.JK",
        "nama": "Bank Rakyat Indonesia",
        "jumlahLot": 5,
        "hargaTerakhir": 4120,
        "hargaRataRata": 4300,
        "nilaiPasar": 2060000,
        "persenPerubahan": -3.06,
        "profitLossRp": -90000,
        "profitLossPersen": -4.19
      }
    ],
    "periodeAktif": {
      "id": 2,
      "bulan": 12,
      "tahun": 2026,
      "sanguBulanan": 2500000,
      "totalPemasukanTambahan": 300000,
      "totalPengeluaran": 1450000,
      "sisaDana": 1350000,
      "alokasiProgress": [
        {
          "alokasiId": 5,
          "kategoriNama": "Makan & Minum",
          "warna": "#ef4444",
          "batasAlokasi": 1000000,
          "terpakai": 1050000,
          "persenTerpakai": 105,
          "isOverBudget": true
        }
      ]
    },
    "dompet": {
      "saldoCelengan": 1500000,
      "saldoInvestasi": 1200000,
      "totalNilaiPortofolio": 2460000
    },
    "rekapPeriodePerStatus": [
      { "status": "DRAFT", "jumlah": 0 },
      { "status": "AKTIF", "jumlah": 1 },
      { "status": "SELESAI_SURPLUS", "jumlah": 1 },
      { "status": "SELESAI_DEFISIT", "jumlah": 0 },
      { "status": "DIBATALKAN", "jumlah": 0 }
    ],
    "notifikasiOverBudgetBelumDibaca": [
      { "id": 1, "pesan": "Alarm Over-Budget: Kategori Makan & Minum melebihi batas!", "createdAt": "2026-12-09T00:05:00.000Z" }
    ],
    "grafikSahamBulanIni": [
      { "kode": "BBCA.JK", "nama": "Bank Central Asia", "persenPerubahan": 1.45, "points": [{ "tanggal": "2026-11-10", "harga": 9800 }] }
    ]
  }
}
```

---

## 5. Aturan Middleware & Struktur Folder `backend/`

### Mengapa Middleware Penting untuk Kerja Paralel?
Tanpa aturan middleware yang seragam, Anggota 1, 2, dan 3 akan menulis format validasi, logging, dan error handling yang berbeda-beda sehingga tim Frontend kesulitan membaca error API. Middleware menyatukan seluruh perilaku tersebut di satu tempat.

### Urutan Eksekusi Middleware di `backend/src/app.ts`
1. **`cors({ origin: process.env.CORS_ORIGIN })`**: Mengizinkan aplikasi React di `frontend/` (`http://localhost:5173`) mengakses `backend/` (`http://localhost:4000`).
2. **`express.json()`**: Mem-parsing request body JSON secara otomatis.
3. **`requestLogger`**: Mencatat `METHOD`, `URL`, `statusCode`, dan durasi (`ms`) di terminal agar mudah mendebug integrasi frontend–backend.
4. **Route Handlers + `validate(zodSchema)` (Middleware Per-Route)**:
   - Setiap route `POST`, `PUT`, `PATCH`, atau `GET` dengan query kompleks wajib memasang middleware `validate({ body, query, params })` menggunakan **Zod**.
   - Jika input tidak valid (misal nominal negatif, `bulan > 12`, field kosong), middleware langsung mengembalikan **HTTP `400 VALIDATION_ERROR`** dengan format `{ success: false, message, code, errors }` sebelum masuk ke handler.
5. **`notFoundHandler` (Middleware Setelah Semua Route)**:
   - Menangkap endpoint yang tidak terdaftar dan mengembalikan **HTTP `404 ROUTE_NOT_FOUND`**.
6. **`errorHandler` (Global Error Middleware — Paling Bawah)**:
   - Menangkap seluruh error dari route/service (menggunakan `next(err)` atau wrapper async):
     - `AppError` (custom business rule error) → status code sesuai aturan (`400`, `404`, `409`).
     - `ZodError` → `400 VALIDATION_ERROR`.
     - Prisma `P2002` (unique violation, misal bulan/tahun kembar) → `409 DUPLICATE_ENTRY`.
     - Prisma `P2025` (record not found) → `404 NOT_FOUND`.
     - Prisma `P2003` (foreign key constraint) → `400 INVALID_REFERENCE`.
     - Error tak terduga lainnya → `500 INTERNAL_SERVER_ERROR` (log detail di server, kirim pesan aman ke client).

### Aturan Layanan Eksternal (`yahoo-finance2`)
- **Caching DB:** Kolom `Saham.terakhirSync` memastikan backend tidak memanggil Yahoo Finance terlalu sering (minimal jeda 2 menit per sync otomatis).
- **Graceful Fallback:** Jika koneksi internet kampus lambat atau Yahoo Finance sedang timeout, endpoint tetap mengembalikan data harga terakhir dari PostgreSQL (tidak boleh membuat aplikasi crash).

### Struktur Direktori & Kepemilikan File `backend/`
```text
backend/
├── prisma/
│   ├── schema.prisma               # [Anggota 1 - Lead]
│   └── seed.ts                     # [Anggota 1 - Lead]
├── src/
│   ├── index.ts                    # [Anggota 1 - Lead]
│   ├── app.ts                      # [Anggota 1 - Lead] Register middlewares & routes
│   ├── lib/
│   │   └── prisma.ts               # [Anggota 1 - Lead] Singleton PrismaClient
│   ├── types/
│   │   └── api.ts                  # [Anggota 1 - Lead] Shared ApiSuccess/ApiError types
│   ├── middlewares/
│   │   ├── requestLogger.ts        # [Anggota 1 - Lead]
│   │   ├── validate.ts             # [Anggota 1 - Lead] Zod request validator
│   │   └── errorHandler.ts         # [Anggota 1 - Lead] AppError, 404, global error handler
│   ├── services/
│   │   └── yahooFinance.service.ts # [Anggota 4] Wrapper yahoo-finance2 + cache/fallback
│   └── routes/
│       ├── index.ts                # [Anggota 1 - Lead] Gabungan router /api/*
│       ├── kategori.routes.ts      # [Anggota 1 - Lead]
│       ├── tag.routes.ts           # [Anggota 1 - Lead]
│       ├── periode.routes.ts       # [Anggota 1 - Lead]
│       ├── transaksi.routes.ts     # [Anggota 2]
│       ├── notifikasi.routes.ts    # [Anggota 2]
│       ├── log.routes.ts           # [Anggota 2]
│       ├── dompet.routes.ts        # [Anggota 3]
│       ├── investasi.routes.ts     # [Anggota 3]
│       ├── saham.routes.ts         # [Anggota 4]
│       └── dashboard.routes.ts     # [Anggota 5]
├── .env.example
├── package.json
└── tsconfig.json
```

---

## 6. Konvensi Frontend React & Struktur Folder `frontend/`

### Peta Halaman (React Router — Pembagian Per-Fitur)
| Path | Halaman | Pemilik | Kebutuhan Wajib yang Dipenuhi |
|---|---|---|---|
| `/` | `DashboardPage` | Anggota 5 | Auto-polling 10 detik, **Banner Merah Menyala**, **Kartu Saham geser + grafik sinkron**, **Diagram Lingkaran Alokasi**, ringkasan global |
| `/periode` | `PeriodeListPage` | Anggota 1 (Lead) | Daftar periode, filter status/tahun, buat periode baru (auto-copy bulan lalu) |
| `/periode/:id` | `PeriodeDetailPage` | Anggota 1 (Lead) | Detail `:id`, edit sangu, **edit alokasi tengah bulan**, ubah status (`Aktifkan`, `Batalkan`, `Tutup Bulan`), **audit log per bulan** |
| `/transaksi` | `TransaksiListPage` | Anggota 2 | Search, filter (periode, tipe, kategori, tag, over-budget), sort, pagination, form Pengeluaran & **Pemasukan Dadakan** (serta `TransaksiModal.tsx`) |
| `/transaksi/:id` | `TransaksiDetailPage` | Anggota 2 | Detail parameter URL `:id`, edit & hapus transaksi |
| `/investasi` | `InvestasiPage` | Anggota 3 | Saldo Celengan ↔ Investasi, daftar portofolio, beli & jual saham (**kembali ke Celengan**), tombol sync & simulasi demo |
| `/saham/:kode` | `SahamDetailPage` | Anggota 4 | Detail parameter URL `:kode`, grafik pergerakan harga 1 bulan terakhir (`SahamChart.tsx`) |

### Aturan Antarmuka Wajib (Ketentuan Rubrik React)
- Gunakan `useState`, `useEffect`, komponen terpisah dengan `props` yang jelas, dan **Fetch API** terpusat di `src/lib/api.ts`.
- **Setiap halaman wajib menangani 4 kondisi UI:**
  1. **Loading state** (skeleton atau spinner saat fetch berjalan).
  2. **Empty state** (pesan jelas ketika daftar/filter kosong).
  3. **Error & Validation state** (tampilkan `message` serta daftar `errors` per field dari backend API).
  4. **Banner Merah Menyala (`RedAlertBanner`):** Ketika `dashboard.adaSahamMerah === true`, tampilkan alert merah menyala (`bg-[#DC2626] text-white rounded-xl border-2 border-red-300 shadow-sm animate-pulse`) tepat di bagian teratas halaman Dashboard begitu halaman pertama kali dimuat.

### Design System Disepakati ("Warm Cream & Golden Pixel Finance")
Agar tampilan buatan Anggota 4 dan Anggota 5 seragam 100% tanpa menggunakan *glassmorphism* yang rumit, seluruh halaman wajib mengikuti token berikut:
- **Latar & Kartu (Flat Hangat):**
  - Background halaman: `bg-[#FAF5E8]` (Warm Cream)
  - Kartu standar: `bg-white border border-[#E7DCC6] rounded-2xl shadow-sm`
  - Kartu Hero / Dompet Celengan: `bg-[#FFFDF4] border border-[#EBD89B] rounded-2xl`
  - Teks utama & sekunder: `text-[#231F1A]` dan `text-[#6B6257]`
- **Warna Semantik Keuangan:**
  - **Emas Utama (CTA & Celengan):** `bg-[#F5B700] hover:bg-[#E5A800] text-[#231F1A] font-semibold` (aksen highlight `#FFD700`)
  - **Amber Peringatan (Pemakaian 80%–100%):** `bg-[#F59E0B]` / `text-[#B45309]`
  - **Hijau Emerald & Semanggi (Profit / Aman / Surplus):** `text-[#16A34A]`, badge `bg-[#DCFCE7] text-[#15803D]`, bar aman `bg-[#16A34A]` atau `bg-[#84CC16]`
  - **Merah Menyala (Saham Turun / Over-Budget / Defisit):** `bg-[#DC2626] text-white`, badge `bg-[#FEE2E2] text-[#DC2626]`
- **Tipografi & Angka:** Gunakan font `Plus Jakarta Sans` (Google Fonts) dan selalu pasang class Tailwind **`tabular-nums`** pada seluruh nominal Rupiah (`Rp ...`) serta persentase.
- **Elemen Pixel Bersama:**
  - Ikon & maskot `16-bit pixel` (`PixelIcons.tsx`): Koin Emas (logo), Celengan Babi Emas, Daun Semanggi 4-Helai, Kantong Koin, & Lonceng Alarm.
  - RPG Segmented HP Budget Bar (`BudgetHpBar.tsx`): Bar anggaran bersegmen kotak-kotak (`flex gap-1`) agar ringan tanpa gambar tambahan.
  - Grafik Saham Recharts (`SahamChart.tsx`): Gunakan `type="stepAfter"` pada `<Line>` / `<Area>` untuk nuansa retro-pixel yang bersih di atas grid tipis.

### Struktur Direktori & Kepemilikan File `frontend/`
```text
frontend/
├── public/assets/sprites/              # [Anggota 1 - Lead] Salinan sprite dari ./assets/sprites/
├── src/
│   ├── main.tsx                        # [Anggota 1 - Lead]
│   ├── App.tsx                         # [Anggota 1 - Lead] React Router routes
│   ├── index.css                       # [Anggota 1 - Lead] Tailwind CSS import & font
│   ├── lib/
│   │   └── api.ts                      # [Anggota 1 - Lead] Fetch API helper & error parser
│   ├── types/
│   │   └── contracts.ts                # [Anggota 1 - Lead] Shared TypeScript interfaces
│   ├── components/
│   │   ├── Layout.tsx                  # [Anggota 1 - Lead] Navbar hangat & tombol + Catat Transaksi
│   │   ├── PixelIcons.tsx              # [Anggota 1 - Lead / Shared] Helper komponen sprite pixel
│   │   ├── BudgetHpBar.tsx             # [Anggota 1 - Lead] Bar anggaran segmen RPG (/periode/:id)
│   │   ├── TransaksiModal.tsx          # [Anggota 2] Modal input Pengeluaran & Pemasukan Dadakan
│   │   ├── SahamChart.tsx              # [Anggota 4 / Shared] Recharts grafik saham 1 bulan (stepAfter)
│   │   ├── RedAlertBanner.tsx          # [Anggota 5] Banner merah menyala saham turun
│   │   ├── AlokasiPieChart.tsx         # [Anggota 5] Recharts diagram lingkaran alokasi (Dashboard)
│   │   └── SahamCarouselCard.tsx       # [Anggota 5] Kartu saldo saham bisa digeser (< >)
│   └── pages/
│       ├── PeriodeListPage.tsx         # [Anggota 1 - Lead]
│       ├── PeriodeDetailPage.tsx       # [Anggota 1 - Lead]
│       ├── TransaksiListPage.tsx       # [Anggota 2]
│       ├── TransaksiDetailPage.tsx     # [Anggota 2]
│       ├── InvestasiPage.tsx           # [Anggota 3]
│       ├── SahamDetailPage.tsx         # [Anggota 4]
│       └── DashboardPage.tsx           # [Anggota 5]
├── .env.example
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### Shared TypeScript Contracts (Salin ke `frontend/src/types/contracts.ts`)
```typescript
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
```

---

## 7. Strategi Git Branching (1 Repositori — 2 Hari) & Checklist Merge

- **`main`:** Hanya berisi kode yang sudah teruji untuk demo.
- **`dev`:** Branch integrasi tempat seluruh 5 anggota melakukan Pull Request setelah fitur selesai.
- **Branch Fitur per Anggota (Vertical Slice):**
  - `feat/a1-periode-pondasi` — Anggota 1 (`rafipramudya7` — Lead)
  - `feat/a2-transaksi-overbudget` — Anggota 2
  - `feat/a3-celengan-investasi` — Anggota 3
  - `feat/a4-saham-idx-chart` — Anggota 4
  - `feat/a5-dashboard-qa` — Anggota 5

### Aturan Sinkronisasi & Checklist Sebelum PR ke `dev`
1. Jika ada perubahan endpoint atau field JSON, wajib update `API_AND_ARCHITECTURE.md` dan `frontend/src/types/contracts.ts` melalui Lead.
2. Tidak ada error TypeScript (`npx tsc --noEmit` lulus di `backend/` dan `frontend/`).
3. Hanya menyentuh file milik sendiri (sesuai peta direktori Bagian 5 & 6).
4. Endpoint/halaman sudah diuji (1 positive case + 1 negative case) dan **screenshot bukti sudah disimpan di `dokumentasi/sprint-X/`**.
