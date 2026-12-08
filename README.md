# SakuSangu — Pencatat Keuangan Sangu Bulanan, Alokasi Anggaran, Celengan & Investasi Saham IDX

> **Proyek Akhir Pemrograman Web (ET234305)** · Semester 3 · Departemen Teknologi Informasi ITS  
> **Repositori Proyek (`sakusangu`):** `https://github.com/<username-atau-org>/sakusangu` *(berisi folder `frontend/` dan `backend/`)*  
>
> Dokumentasi kontrak API, spesifikasi database lengkap, aturan middleware, dan panduan kerja paralel tersedia di **[API_AND_ARCHITECTURE.md](./API_AND_ARCHITECTURE.md)**.

---

## 1. Analisis Masalah & Kebutuhan Pengguna

### Pengguna Aplikasi
Mahasiswa atau individu yang menerima pemasukan rutin bulanan (**sangu**) dan ingin mengelola anggaran pengeluaran bulanan, menabung sisa dana akhir bulan ke **celengan**, serta menginvestasikan sebagian celengan ke **saham Indonesia (IDX)** sambil memantau performa keuangannya secara real-time.

### Permasalahan yang Diselesaikan
1. **Alokasi Bulanan Tidak Terkontrol:** Sangu di awal bulan sering habis tanpa batas jelas per kategori pengeluaran (makan, transport, kos, kuliah, hiburan).
2. **Kebutuhan Berubah di Tengah Bulan:** Rencana alokasi awal bulan sering perlu digeser di tengah bulan tanpa merusak catatan pengeluaran yang sudah terjadi, sedangkan di bulan baru pengguna tidak ingin mengetik ulang rencana alokasi dari nol.
3. **Pemasukan Tak Terduga & Sisa Dana Tidak Terlacak:** Pemasukan tambahan manual di luar sangu rutin serta sisa uang di akhir bulan sering tercampur dan tidak masuk ke tabungan/celengan secara sistematis.
4. **Investasi Terpisah dari Catatan Kas:** Dana celengan yang diinvestasikan ke saham sering tidak tercatat mutasinya dengan rapi, dan pengguna telat menyadari ketika ada saham di portofolio yang sedang turun (merah) hari ini.

### Hasil yang Ingin Dicapai
Sebuah aplikasi web terintegrasi (**1 Repositori dengan folder `frontend/` React + `backend/` Express/Prisma/PostgreSQL**) yang mengatur siklus keuangan dari **awal bulan → pengeluaran & penyesuaian harian → tutup bulan ke celengan → transfer ke saldo investasi → beli/jual saham IDX → kembali ke celengan**, dilengkapi **Dashboard Monitoring auto-update** dengan **peringatan merah menyala** ketika ada saham portofolio yang turun dan alarm over-budget.

---

## 2. Alur Proses Bisnis & Fitur Lengkap

### A. Siklus Status Periode Bulanan (5 Status + 2 Percabangan)
Proses bisnis utama berada pada entitas **`PeriodeBulanan`**, yang memiliki **5 status** dan **2 percabangan keputusan**:

```mermaid
flowchart TD
    A(["Buat Periode Bulan Baru"]) --> B["DRAFT\n(Auto-salin alokasi bulan lalu\njika belum diatur)"]
    B -->|"Aktifkan Periode"| C["AKTIF\n(Catat pengeluaran, pemasukan tambahan,\n& edit alokasi tengah bulan)"]
    B -->|"Batalkan Rencana"| D["DIBATALKAN\n(Status Final - Read Only)"]
    C -->|"Tutup Bulan\n(Cek sisa uang akhir bulan)"| E{"Sisa Dana > 0 ?"}
    E -->|"Ya (Sisa > 0)"| F["SELESAI_SURPLUS\n(Sisa otomatis masuk Celengan\ndalam 1 transaksi DB)"]
    E -->|"Tidak (Sisa <= 0)"| G["SELESAI_DEFISIT\n(Ditutup tanpa transfer ke Celengan)"]
```

#### Tindakan yang Diizinkan pada Setiap Status
| Status | Penjelasan | Tindakan yang Diizinkan | Tindakan yang Ditolak Backend |
|---|---|---|---|
| **`DRAFT`** | Periode baru dibuat; nominal sangu & pos alokasi disiapkan (otomatis menyalin alokasi bulan sebelumnya jika tidak diisi manual). | Edit sangu bulanan, tambah/ubah alokasi kategori, **Aktifkan** (`→ AKTIF`), **Batalkan** (`→ DIBATALKAN`). | Catat pengeluaran/pemasukan, Tutup Bulan. |
| **`AKTIF`** | Bulan sedang berjalan. | Catat pengeluaran per kategori (+ alarm over-budget), catat pemasukan tambahan manual, **edit alokasi di tengah bulan**, dan **Tutup Bulan** (`→ SELESAI_SURPLUS` / `SELESAI_DEFISIT`). | Mengaktifkan ulang, menghapus periode, atau mengubah status kembali ke `DRAFT`. |
| **`SELESAI_SURPLUS`** | Bulan ditutup dengan sisa uang `> 0`; sisa sudah masuk ke saldo Celengan. | Lihat detail rincian, grafik, dan riwayat audit log (Read-Only). | Tutup Bulan ulang (dicegah agar saldo Celengan tidak bertambah 2x), tambah transaksi, edit alokasi. |
| **`SELESAI_DEFISIT`** | Bulan ditutup dengan sisa uang `≤ 0`; tidak ada dana yang masuk ke Celengan. | Lihat detail rincian dan audit log (Read-Only). | Tutup Bulan ulang, tambah transaksi, edit alokasi. |
| **`DIBATALKAN`** | Rencana periode dibatalkan sebelum dijalankan. | Lihat detail & audit log (Read-Only). | Aktifkan kembali, tambah transaksi, edit alokasi. |

---

### B. Alur End-to-End Fitur Utama Aplikasi

1. **Sangu Rutin Bulanan:**
   Setiap bulan dibuat satu `PeriodeBulanan` dengan nominal `sanguBulanan`.
2. **Rencana Pembagian Alokasi (Auto-Copy Bulan Sebelumnya):**
   Saat membuat periode bulan baru, jika pengguna tidak mengubah atau mengirim daftar alokasi khusus, backend otomatis **menyalin seluruh pos `AlokasiKategori` (kategori + `batasAlokasi`) dari periode bulan sebelumnya**. Pengguna tetap dapat mengeditnya kapan saja.
3. **Edit Alokasi Pembagian Pengeluaran di Tengah Bulan:**
   Selama periode berstatus **`AKTIF`**, pengguna dapat menyesuaikan/menggeser batas alokasi tiap kategori di tengah bulan. Backend memvalidasi agar total `batasAlokasi` seluruh kategori tidak melebihi total dana tersedia (`sanguBulanan + totalPemasukanTambahan`), sekaligus menjaga nilai `terpakai` yang sudah tercatat.
4. **Pencatatan Pengeluaran + Alarm Over-Budget:**
   Setiap mencatat pengeluaran, pengguna memilih kategori dari daftar alokasi bulan aktif dan dapat menempelkan beberapa `Tag` (relasi *many-to-many*). Jika setelah pengeluaran dicatat total `terpakai > batasAlokasi`, transaksi tetap tercatat dengan tanda `isOverBudget = true` dan backend otomatis membuat record **`Notifikasi`** alarm over-budget di dalam transaksi database yang sama.
5. **Tambahan Pemasukan Manual (Tak Terduga):**
   Pengguna dapat mencatat pemasukan di luar sangu rutin (misalnya bonus, freelance, hadiah, atau kiriman tambahan) bertipe `PEMASUKAN_TAMBAHAN`, yang langsung memperbesar total dana tersedia bulan aktif.
6. **Sisa Uang Akhir Bulan Masuk ke Celengan:**
   Saat tombol **Tutup Bulan** ditekan, backend menghitung:
   $$\text{Sisa Dana} = (\text{Sangu Bulanan} + \text{Total Pemasukan Tambahan}) - \text{Total Pengeluaran}$$
   Jika `Sisa Dana > 0`, dalam **satu transaksi basis data atomik (`$transaction`)**, status periode berubah menjadi `SELESAI_SURPLUS`, `saldoCelengan` pada `DompetTabungan` bertambah sebesar sisa dana, dan `LogAktivitas` mencatat mutasi tersebut.
7. **Transfer Saldo Celengan ↔ Saldo Investasi:**
   Dari halaman Celengan & Investasi, pengguna dapat mengatur berapa nominal dari `saldoCelengan` yang ingin dipindahkan ke `saldoInvestasi` (atau ditarik kembali ke `saldoCelengan`), dengan validasi batas saldo tersimpan.
8. **Investasi Saham Indonesia (IDX `.JK`) & Jual Kembali ke Celengan:**
   - Menggunakan library gratis **`yahoo-finance2`** di backend Express (tanpa API key) dengan akhiran ticker **`.JK`** (contoh: `BBCA.JK`, `BBRI.JK`, `TLKM.JK`, `GOTO.JK`, `ASII.JK`).
   - Database di-*seed* dengan daftar saham populer IDX (LQ45) serta mendukung pencarian/penambahan emiten `.JK` dan sinkronisasi harga + data historis 1 bulan terakhir (dilengkapi caching & mode simulasi harga untuk demo saat bursa tutup).
   - **Beli Saham:** Mengurangi `saldoInvestasi`, menambah/memperbarui kepemilikan lot di `PortofolioSaham` (1 lot = 100 lembar), mencatat `TransaksiSaham`, dan menulis `LogAktivitas`.
   - **Jual Saham:** Mengurangi lot di `PortofolioSaham` dan mengembalikan hasil penjualan langsung ke **`saldoCelengan`** (atau memilih masuk ke `saldoInvestasi`).
9. **Dashboard Monitoring Auto-Update & Alarm Merah Menyala:**
   - Dashboard melakukan *auto-refresh* otomatis (polling tiap 10 detik) untuk menampilkan kondisi terbaru tanpa reload halaman.
   - **Alarm Merah Menyala:** Begitu pengguna pertama kali membuka Dashboard, jika terdapat saham di portofolio (atau watchlist) yang hari ini mengalami penurunan (`persenPerubahan < 0`), bagian paling atas dashboard langsung menampilkan **Banner Peringatan Merah Menyala** (*high-contrast pulsing red alert*) berisi daftar emiten yang sedang turun beserta persentase penurunannya.
   - **Diagram Statistik Pergerakan Bulan Ini:** Grafik garis/area (Recharts) menampilkan tren pergerakan harga saham 1 bulan terakhir sehingga terlihat jelas saham mana yang sedang naik atau turun.

---

## 3. Pemodelan Database & ERD

Aplikasi menggunakan **PostgreSQL** (lokal atau Neon) dengan **Prisma ORM** yang terdiri dari **12 tabel**:

1. **Relasi Induk–Detail:**
   - `PeriodeBulanan` (Induk) → `AlokasiKategori` (Detail pos anggaran per kategori)
   - `PeriodeBulanan` (Induk) → `TransaksiKeuangan` (Detail pengeluaran & pemasukan tambahan)
2. **Relasi Many-to-Many (via Tabel Penghubung):**
   - `TransaksiKeuangan` ↔ `Tag` dihubungkan melalui tabel **`TransaksiTag`** (1 transaksi dapat memiliki banyak tag seperti `#wajib`, `#nongkrong`, `#darurat`, dan 1 tag dapat dipakai oleh banyak transaksi).

```mermaid
erDiagram
    PeriodeBulanan ||--o{ AlokasiKategori : "memiliki alokasi (induk-detail)"
    Kategori ||--o{ AlokasiKategori : "digunakan pada"
    PeriodeBulanan ||--o{ TransaksiKeuangan : "mencatat (induk-detail)"
    AlokasiKategori |o--o{ TransaksiKeuangan : "mengurangi pos"
    PeriodeBulanan ||--o{ Notifikasi : "memicu alarm"

    TransaksiKeuangan ||--o{ TransaksiTag : "penghubung M:N"
    Tag ||--o{ TransaksiTag : "penghubung M:N"

    Saham ||--o| PortofolioSaham : "dimiliki di"
    Saham ||--o{ TransaksiSaham : "riwayat order"
    DompetTabungan ||--o{ TransaksiSaham : "sumber/tujuan dana"

    PeriodeBulanan {
        int id PK
        int bulan
        int tahun
        float sanguBulanan
        enum status
        float sisaMasukCelengan
        datetime closedAt
    }
    Kategori {
        int id PK
        string nama UK
        string warna
    }
    AlokasiKategori {
        int id PK
        int periodeId FK
        int kategoriId FK
        float batasAlokasi
        float terpakai
    }
    TransaksiKeuangan {
        int id PK
        int periodeId FK
        int alokasiId FK
        enum tipe
        string judul
        float nominal
        datetime tanggal
        string catatan
        boolean isOverBudget
    }
    Tag {
        int id PK
        string nama UK
    }
    TransaksiTag {
        int transaksiId PK,FK
        int tagId PK,FK
    }
    DompetTabungan {
        int id PK
        float saldoCelengan
        float saldoInvestasi
        datetime updatedAt
    }
    Saham {
        int id PK
        string kode UK
        string nama
        string sektor
        float hargaTerakhir
        float perubahanHarian
        float persenPerubahan
        datetime terakhirSync
    }
    PortofolioSaham {
        int id PK
        int sahamId FK,UK
        int jumlahLot
        float hargaRataRata
    }
    TransaksiSaham {
        int id PK
        int sahamId FK
        enum tipe
        enum tujuanDana
        int jumlahLot
        float hargaPerLembar
        float totalNominal
        datetime createdAt
    }
    Notifikasi {
        int id PK
        int periodeId FK
        string pesan
        boolean sudahDibaca
        datetime createdAt
    }
    LogAktivitas {
        int id PK
        string entitas
        int entitasId
        string aksi
        string detail
        datetime createdAt
    }
```

---

## 4. Aturan Bisnis & Transaksi Basis Data

Backend menerapkan **3 aturan bisnis wajib** dan **transaksi atomik (`prisma.$transaction`)**:

1. **Batasi Perpindahan Status (State Machine):**
   - `DRAFT` hanya boleh pindah ke `AKTIF` atau `DIBATALKAN`.
   - `AKTIF` hanya boleh pindah ke `SELESAI_SURPLUS` atau `SELESAI_DEFISIT` melalui aksi Tutup Bulan.
   - Status final (`SELESAI_SURPLUS`, `SELESAI_DEFISIT`, `DIBATALKAN`) bersifat *read-only* dan menolak segala perubahan transaksi/alokasi/status.
2. **Periksa Batas Berdasarkan Data Tersimpan:**
   - Total `batasAlokasi` kategori tidak boleh melebihi `sanguBulanan + totalPemasukanTambahan`.
   - Transfer Celengan → Investasi tidak boleh melebihi `saldoCelengan`.
   - Pembelian saham (`jumlahLot * 100 * hargaPerLembar`) tidak boleh melebihi `saldoInvestasi`.
   - Penjualan saham tidak boleh melebihi `jumlahLot` yang tersimpan di `PortofolioSaham`.
3. **Cegah Tindakan Ganda atau Bertentangan:**
   - Tidak boleh membuat dua `PeriodeBulanan` untuk bulan & tahun yang sama (`@@unique([tahun, bulan])`).
   - Pengiriman ulang request `Tutup Bulan` pada periode yang sudah selesai ditolak (HTTP `409 Conflict`), sehingga sisa dana tidak pernah masuk dua kali ke Celengan.
4. **Transaksi Atomik (`prisma.$transaction`) + Rollback + `LogAktivitas`:**
   - **Tutup Bulan:** Validasi status `AKTIF` → hitung sisa → ubah status periode → tambah `saldoCelengan` (jika surplus) → simpan `LogAktivitas`. Jika terjadi kegagalan di salah satu langkah, seluruh perubahan di-*rollback*.
   - **Catat Pengeluaran:** Validasi periode `AKTIF` → simpan `TransaksiKeuangan` + relasi `TransaksiTag` → increment `terpakai` pada `AlokasiKategori` → buat `Notifikasi` jika over-budget → simpan `LogAktivitas`.
   - **Beli / Jual Saham:** Validasi saldo/lot tersimpan → ubah `DompetTabungan` → update/upsert `PortofolioSaham` → catat `TransaksiSaham` → simpan `LogAktivitas`.

---

## 5. Pembagian Tugas Tim (5 Mahasiswa — 1 Repositori, Folder Terpisah)

Proyek dikelola dalam **1 repositori utama** dengan dua folder terpisah (**`backend/`** dikerjakan oleh 3 orang dan **`frontend/`** dikerjakan oleh 2 orang). Pembagian file/route dipisahkan secara tegas agar seluruh anggota dapat bekerja **paralel tanpa saling menunggu dan minim konflik Git** (mengacu pada kontrak JSON di [API_AND_ARCHITECTURE.md](./API_AND_ARCHITECTURE.md)).

### A. Tim Backend — Folder `backend/` (3 Orang)
| Anggota | Peran | Tanggung Jawab Fitur | Kepemilikan File (di `backend/`) | Branch Git |
|---|---|---|---|---|
| **Anggota 1** | **Database & Backend Core (Periode & Alokasi)** | • Setup `schema.prisma`, migrasi & `seed.ts`<br>• Setup `app.ts` & middleware global (`errorHandler`, `validate`, `requestLogger`)<br>• CRUD `Kategori` & `Tag` (dropdown)<br>• CRUD `PeriodeBulanan` + **auto-copy alokasi bulan lalu**<br>• Edit alokasi di tengah bulan (`PUT /alokasi`)<br>• State machine 5 status & `$transaction` **Tutup Bulan → Celengan** | `backend/prisma/*`<br>`backend/src/app.ts`, `backend/src/index.ts`<br>`backend/src/lib/prisma.ts`<br>`backend/src/middlewares/*`<br>`backend/src/routes/kategori.*`<br>`backend/src/routes/tag.*`<br>`backend/src/routes/periode.*` | `feat/a1-periode-db` |
| **Anggota 2** | **Backend Transaksi, Alarm & Dashboard Rekap** | • CRUD `TransaksiKeuangan` (Pengeluaran & Pemasukan Tambahan)<br>• Relasi M:N `TransaksiTag`<br>• Pencarian, filter multi-kriteria, pengurutan & pagination<br>• `$transaction` pengeluaran + **Alarm `Notifikasi` Over-Budget**<br>• Endpoint `Notifikasi`, `LogAktivitas`, & agregasi **`GET /api/dashboard/summary`** | `backend/src/routes/transaksi.*`<br>`backend/src/routes/notifikasi.*`<br>`backend/src/routes/log.*`<br>`backend/src/routes/dashboard.*` | `feat/a2-transaksi-dashboard` |
| **Anggota 3** | **Backend Celengan, Investasi & API Saham IDX** | • Endpoint `DompetTabungan` & `$transaction` **Transfer Celengan ↔ Saldo Investasi**<br>• Integrasi **`yahoo-finance2`** (sync harga `.JK`, caching DB, fallback, histori 1 bulan, endpoint simulasi untuk demo)<br>• `$transaction` **Beli & Jual Saham** (hasil jual kembali ke Celengan/Investasi) & riwayat order | `backend/src/routes/dompet.*`<br>`backend/src/routes/saham.*`<br>`backend/src/routes/investasi.*`<br>`backend/src/services/yahooFinance.service.ts` | `feat/a3-celengan-investasi` |

### B. Tim Frontend — Folder `frontend/` (2 Orang)
| Anggota | Peran | Tanggung Jawab Fitur | Kepemilikan File (di `frontend/`) | Branch Git |
|---|---|---|---|---|
| **Anggota 4** | **Frontend Setup, Periode, Alokasi & Transaksi** | • Setup Vite + React Router + Tailwind + `apiFetch` helper + `contracts.ts`<br>• Komponen `Layout.tsx` (Navbar/Sidebar)<br>• Halaman `/periode` & `/periode/:id` (buat bulan, edit sangu, **edit alokasi tengah bulan**, ubah status, lihat log)<br>• Halaman `/transaksi` & `/transaksi/:id` (search, filter, sort, pagination, form dropdown backend & multi-tag) | `frontend/src/App.tsx`, `frontend/src/main.tsx`<br>`frontend/src/lib/api.ts`<br>`frontend/src/types/contracts.ts`<br>`frontend/src/components/Layout.tsx`<br>`frontend/src/pages/Periode*`<br>`frontend/src/pages/Transaksi*` | `feat/a4-fe-periode-transaksi` |
| **Anggota 5** | **Frontend Dashboard, Celengan, Investasi & QA** | • Halaman `/` **Dashboard Monitoring** (auto-polling 10 detik, **Banner Merah Menyala** saham turun, alarm over-budget, progress bar alokasi, diagram Recharts)<br>• Halaman `/investasi` & `/saham/:kode` (transfer celengan, beli/jual saham balik ke celengan, grafik pergerakan 1 bulan)<br>• Pengujian end-to-end 3 skenario wajib & pengumpulan screenshot README | `frontend/src/pages/DashboardPage.tsx`<br>`frontend/src/pages/InvestasiPage.tsx`<br>`frontend/src/pages/SahamDetailPage.tsx`<br>`frontend/src/components/SahamChart.tsx`<br>`frontend/src/components/RedAlertBanner.tsx` | `feat/a5-fe-dashboard-investasi` |

---

## 6. Pembagian Sprint (Minggu 14 → Minggu 16)

| Sprint | Waktu | Fokus Utama | Target Deliverable Setiap Anggota |
|---|---|---|---|
| **Sprint 0: Setup Repo & Kontrak** | Hari 1 | Inisialisasi 1 repo (`backend/` + `frontend/`) & kontrak paralel | • **A1:** Push struktur awal `backend/` (Express + TS, `schema.prisma`, `prisma migrate dev`, `prisma db seed`, middleware global) + `README.md` & `API_AND_ARCHITECTURE.md` di root repo.<br>• **A4:** Push struktur awal `frontend/` (Vite + React Router + Tailwind + `contracts.ts` & `api.ts`).<br>• **Semua Anggota:** Clone repo yang sama, pull `main`, buat branch `feat/aX-*`, dan uji `GET /api/health`. |
| **Sprint 1: Core Parallel Dev** | Hari 2–6 | Semua modul berjalan paralel tanpa saling tunggu | • **A1 (`backend/`):** Endpoint `kategori`, `tag`, `periode` (auto-copy alokasi, edit alokasi, state transitions).<br>• **A2 (`backend/`):** Endpoint `transaksi` (CRUD, search/filter/sort/pagination, M:N tag, over-budget alarm).<br>• **A3 (`backend/`):** Endpoint `dompet` (transfer celengan) & `saham` (`yahoo-finance2` sync + histori 1 bulan).<br>• **A4 (`frontend/`):** UI `/periode`, `/periode/:id`, `/transaksi`, `/transaksi/:id` (pakai `contracts.ts`).<br>• **A5 (`frontend/`):** UI `/` Dashboard skeleton, `RedAlertBanner` merah menyala, & halaman `/investasi` skeleton. |
| **Sprint 2: Integrasi Full-Stack** | Hari 7–11 | Integrasi `frontend/` ↔ `backend/` di localhost | • **A1:** Finalisasi `$transaction` Tutup Bulan → Celengan & validasi aturan bisnis.<br>• **A2:** Finalisasi `GET /api/dashboard/summary` (rekap global lintas halaman) + `logs` + `notifikasi`.<br>• **A3:** Finalisasi `$transaction` Beli & Jual Saham (balik ke Celengan) + endpoint simulasi demo.<br>• **A4 & A5:** Hubungkan semua halaman ke `http://localhost:4000/api` pakai Fetch API, pasang Recharts grafik 1 bulan & auto-polling 10 detik. Merge semua ke branch `dev`. |
| **Sprint 3: Testing & Demo Prep** | Hari 12–14 | Verifikasi rubrik & kesiapan demo localhost | • **Semua Anggota:** Jalankan `backend/` (`:4000`) & `frontend/` (`:5173`) bersamaan, uji 3 skenario wajib (Positive Case, Negative Case + Rollback, Konsistensi Dashboard).<br>• **A5 + Semua:** Ambil screenshot aplikasi, lengkapi tabel kontribusi di `README.md`, merge `dev → main`, gladi bersih demo. |

---

## 7. Cara Menjalankan Aplikasi

### Prasyarat
- Node.js v20+ & npm
- PostgreSQL (lokal atau **Neon** serverless PostgreSQL)

### 0. Clone Repositori
```bash
git clone https://github.com/<username-atau-org>/sakusangu.git
cd sakusangu
```

### 1. Jalankan Backend (`backend/`) — Terminal 1
```bash
cd backend
npm install
```
Buat file `.env` di `backend/.env` berdasarkan `.env.example`:
```env
PORT=4000
DATABASE_URL="postgresql://postgres:password@localhost:5432/sakusangu?schema=public"
CORS_ORIGIN="http://localhost:5173"
```
Jalankan migrasi database, generate Prisma Client, isi data awal (seed), lalu jalankan server:
```bash
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```
Backend aktif di `http://localhost:4000`.

### 2. Jalankan Frontend (`frontend/`) — Terminal 2
```bash
cd frontend
npm install
```
Buat file `.env` di `frontend/.env` berdasarkan `.env.example`:
```env
VITE_API_BASE_URL="http://localhost:4000/api"
```
Jalankan server frontend React (Vite):
```bash
npm run dev
```
Aplikasi dapat diakses di `http://localhost:5173`.

---

## 8. Skenario Pengujian Wajib (Bukti Demo)

### Skenario 1 — Alur Berhasil (End-to-End Positive Case)
1. Buat `PeriodeBulanan` baru (status `DRAFT`) → alokasi otomatis tersalin dari bulan sebelumnya → **Aktifkan** periode (`AKTIF`).
2. Ubah alokasi salah satu kategori di tengah bulan (`PUT /api/periode/:id/alokasi`).
3. Catat pemasukan tambahan manual dan beberapa pengeluaran dengan tag.
4. Klik **Tutup Bulan** saat sisa dana > 0 → status menjadi `SELESAI_SURPLUS` dan `saldoCelengan` bertambah tepat sebesar sisa dana (tercatat di `LogAktivitas`).
5. Transfer dana dari `saldoCelengan` ke `saldoInvestasi`, beli saham `BBCA.JK`, lalu jual kembali ke `CELENGAN` → lot portofolio berkurang dan `saldoCelengan` bertambah.

### Skenario 2 — Negative Case & Rollback Transaksi
1. **Over-Limit Alokasi / Dana Tidak Cukup:** Coba atur total alokasi melebihi sangu + pemasukan tambahan, atau coba beli saham melebihi `saldoInvestasi`, atau jual lot melebihi kepemilikan → backend menolak (HTTP `400`), saldo & portofolio tidak berubah sama sekali.
2. **Aksi Ganda / Transisi Status Ilegal:** Kirim ulang request `POST /api/periode/:id/tutup-bulan` pada periode yang sudah `SELESAI_SURPLUS` → backend menolak (HTTP `409 Conflict`) dan `saldoCelengan` **tidak** bertambah dua kali.
3. **Alarm Over-Budget & Alarm Saham Merah:** Catat pengeluaran yang melebihi `batasAlokasi` kategori → `Notifikasi` over-budget muncul. Simulasikan/sync saham portofolio yang turun (`persenPerubahan < 0`) → Dashboard langsung menampilkan **Banner Merah Menyala** saat dibuka.

### Skenario 3 — Dashboard Sesuai Data
- Cocokkan angka total pemasukan, total pengeluaran, rekap periode per status, dan total pengeluaran per kategori pada `GET /api/dashboard/summary` dengan **seluruh data di database** (termasuk transaksi yang berada di halaman 2, 3, dst. pada halaman daftar transaksi yang dipaginasi).
- Pastikan dashboard memperbarui data otomatis dalam interval polling tanpa refresh browser manual.

---

## 9. Kontribusi Setiap Anggota

| No | Nama Lengkap | NRP | Folder Kerja | Peran | Ringkasan Kontribusi Nyata |
|---|---|---|---|---|---|
| 1 | *(Isi Nama Anggota 1)* | *(NRP)* | `backend/` | Database & Backend Core | Schema Prisma, seed, middleware, periode & tutup bulan |
| 2 | *(Isi Nama Anggota 2)* | *(NRP)* | `backend/` | Backend Transaksi & Dashboard | CRUD transaksi, filter/pagination, over-budget alarm, dashboard rekap |
| 3 | *(Isi Nama Anggota 3)* | *(NRP)* | `backend/` | Backend Celengan & Investasi | Transfer dompet, integrasi `yahoo-finance2`, beli/jual saham |
| 4 | *(Isi Nama Anggota 4)* | *(NRP)* | `frontend/` | Frontend Periode & Transaksi | Setup router/API client, halaman periode, edit alokasi, daftar & detail transaksi |
| 5 | *(Isi Nama Anggota 5)* | *(NRP)* | `frontend/` | Frontend Dashboard, Investasi & QA | Dashboard auto-update, banner merah menyala, grafik Recharts, investasi, testing |

---

## 10. Tangkapan Layar Aplikasi

*(Tambahkan tangkapan layar setelah aplikasi selesai diuji)*
- `![Dashboard Monitoring & Banner Merah Menyala](./docs/screenshots/dashboard-red-alert.png)`
- `![Kelola Periode & Edit Alokasi Tengah Bulan](./docs/screenshots/periode-alokasi.png)`
- `![Daftar & Filter Transaksi Multi-Tag](./docs/screenshots/transaksi-list.png)`
- `![Celengan, Portofolio & Grafik Saham IDX 1 Bulan](./docs/screenshots/investasi-chart.png)`
