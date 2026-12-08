# SakuSangu — Pencatat Keuangan Sangu Bulanan, Alokasi Anggaran, Celengan & Investasi Saham IDX

> **Proyek Akhir Pemrograman Web (ET234305)** · Semester 3 · Departemen Teknologi Informasi ITS  
> **Repositori Proyek (`finalProjectKelompok9`):** `https://github.com/rafipramudya7/finalProjectKelompok9` *(berisi folder `frontend/` dan `backend/`)*  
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

## 2. Gambaran Fitur & Alur Proses Bisnis Lengkap

Supaya seluruh anggota tim langsung kebayang konsep aplikasinya sebelum pembagian tugas, berikut gambaran nyata cara kerja **SakuSangu** dari awal bulan sampai uang sisa bisa berputar di investasi saham.

---

### 2.1 Ilustrasi Alur Pemakaian Sehari-hari (Contoh Nyata)
Bayangkan seorang mahasiswa menerima sangu **Rp2.500.000/bulan**:
1. **Awal Bulan:** Buat periode bulan baru. Karena bulan sebelumnya sudah pernah mengatur pembagian budget (*Makan Rp1.000.000*, *Transport Rp300.000*, *Kos Rp700.000*, *Kuliah Rp250.000*, *Hiburan Rp250.000*), rencana alokasi bulan baru **otomatis menyalin pembagian bulan lalu** tanpa perlu input ulang.
2. **Tengah Bulan:** Ternyata biaya transport naik karena banyak kegiatan, sedangkan hiburan mau dikurangi. Pengguna tinggal **mengedit alokasi di tengah bulan** tanpa merusak catatan transaksi yang sudah masuk.
3. **Ada Pemasukan Tak Terduga:** Dapat tambahan uang freelance/hadiah **Rp300.000** → dicatat lewat fitur **Pemasukan Tambahan Manual**, sehingga total dana bulan itu bertambah menjadi **Rp2.800.000**.
4. **Pengeluaran & Alarm Over-Budget:** Saat jajan berlebihan hingga pengeluaran *Makan* menembus batas Rp1.000.000, sistem langsung menyalakan **Alarm Notifikasi Over-Budget**.
5. **Akhir Bulan → Masuk Celengan:** Saat menekan **Tutup Bulan**, ternyata masih ada sisa uang **Rp450.000**. Sisa uang tersebut **otomatis masuk ke Saldo Celengan** dalam satu transaksi database.
6. **Celengan → Investasi Saham IDX:** Dari Celengan, pengguna menyisihkan uang ke **Saldo Investasi**, lalu membeli saham Indonesia sungguhan (misal `BBCA.JK`, `BBRI.JK`, `TLKM.JK`) menggunakan data harga pasar dari API gratis **`yahoo-finance2`**.
7. **Buka Dashboard → Alarm "Merah Menyala":** Besoknya saat pertama kali membuka aplikasi, Dashboard langsung menampilkan **diagram statistik pergerakan harga saham 1 bulan terakhir** dan **Banner Merah Menyala** di paling atas apabila ada saham di portofolio yang hari itu sedang turun (merah)!
8. **Jual Saham → Kembali ke Celengan:** Ketika saham naik (atau ingin dicairkan), pengguna menjual saham dan **hasil jualnya otomatis kembali masuk ke Saldo Celengan** (atau ke Saldo Investasi jika ingin diputar ke saham lain).

---

### 2.2 Penjelasan Fitur Lengkap per Modul

#### Modul 1 — Sangu Bulanan & Rencana Alokasi Pintar
- **Input Sangu Bulanan:** Setiap bulan dikelola sebagai satu `PeriodeBulanan` dengan nominal sangu masing-masing.
- **Auto-Copy Rencana Bulan Sebelumnya:** Saat membuat bulan baru, jika pengguna belum mengubah daftar alokasi, backend otomatis menyalin pos anggaran (`AlokasiKategori`) dari bulan sebelumnya.
- **Fleksibel Edit Alokasi di Tengah Bulan:** Selama bulan masih berstatus `AKTIF`, pengguna bisa menggeser batas alokasi antar kategori kapan saja. Backend menjaga agar total alokasi tidak melebihi dana tersedia (`sanguBulanan + totalPemasukanTambahan`).

#### Modul 2 — Pencatatan Pengeluaran, Pemasukan Tak Terduga & Alarm Over-Budget
- **Pengeluaran Terikat Kategori:** Setiap pengeluaran memilih salah satu kategori alokasi bulan aktif dan dapat diberi banyak label **`Tag`** (relasi *many-to-many*, misal `#wajib`, `#nongkrong`, `#tugas-kuliah`).
- **Alarm Over-Budget Otomatis:** Jika pengeluaran membuat `terpakai > batasAlokasi` pada kategori tersebut, transaksi ditandai `isOverBudget = true` dan backend otomatis membuat record **`Notifikasi`** peringatan.
- **Pemasukan Tambahan Manual:** Fitur khusus di luar sangu rutin untuk mencatat rezeki/pemasukan tak terduga agar sisa dana akhir bulan akurat.
- **Eksplorasi Data Lengkap:** Daftar transaksi mendukung **pencarian (search)**, **filter** (periode, tipe, kategori, tag, status over-budget, rentang tanggal), **pengurutan (sort)**, dan **pagination**.

#### Modul 3 — Sistem Celengan & Investasi Saham Indonesia (IDX)
Inilah fitur unggulan yang menghubungkan tabungan akhir bulan langsung ke simulasi/portofolio pasar modal Indonesia:

```mermaid
flowchart LR
    S["Sisa Uang Akhir Bulan\n(Status: SELESAI_SURPLUS)"] -->|"Otomatis Masuk"| C["Saldo Celengan\n(Tabungan Akumulatif)"]
    C -->|"Transfer ke Investasi"| I["Saldo Investasi\n(Siap Beli Saham)"]
    I -->|"Tarik Kembali"| C
    I -->|"Beli Saham IDX\n(1 Lot = 100 Lembar)"| P["Portofolio Saham\n(BBCA.JK, BBRI.JK, TLKM.JK, dll.)"]
    P -->|"Jual Saham\n(Hasil Jual Kembali ke Celengan)"| C
    P -->|"Atau Putar Ulang ke"| I
```

- **Sumber Dana dari Celengan:** Pengguna mengatur sendiri berapa nominal dari `saldoCelengan` yang ingin dipindahkan ke `saldoInvestasi` melalui `POST /api/dompet/transfer` (validasi saldo cukup).
- **Data Saham Indonesia Gratis (`yahoo-finance2`):**
  - Backend Express menggunakan library npm gratis **`yahoo-finance2`** (100% gratis, tanpa perlu API key atau kartu kredit) dengan suffix bursa Indonesia **`.JK`** (contoh: `BBCA.JK`, `BBRI.JK`, `BMRI.JK`, `TLKM.JK`, `ASII.JK`, `GOTO.JK`, `ANTM.JK`, `ICBP.JK`, dll.).
  - Database di-*seed* dengan **15 saham populer IDX (LQ45)** siap pilih, ditambah fitur tambah emiten `.JK` baru dan sinkronisasi harga real-time/terbaru.
  - **Anti Gagal Saat Demo (`Caching + Simulasi`):** Harga terakhir disimpan di PostgreSQL dengan cache minimal 2 menit agar tidak kena *rate limit* dan tetap jalan walau internet lambat. Tersedia juga endpoint simulasi harga (`POST /api/saham/:kode/simulasi`) supaya tim bisa mendemokan kondisi saham naik/turun **merah menyala** di depan dosen meskipun demo dilakukan di malam hari atau akhir pekan saat bursa BEI tutup!
- **Mekanisme Beli Saham (`POST /api/investasi/beli`):**
  - Pengguna memilih emiten IDX dan memasukkan jumlah **lot** (`1 lot = 100 lembar saham`).
  - Sistem menghitung `totalNominal = jumlahLot × 100 × hargaTerakhir`.
  - Dalam satu **`prisma.$transaction`**, `saldoInvestasi` berkurang, `PortofolioSaham` bertambah (dengan perhitungan ulang `hargaRataRata` beli tertimbang), riwayat tersimpan di `TransaksiSaham`, dan tercatat di `LogAktivitas`.
- **Mekanisme Jual Saham Kembali ke Celengan (`POST /api/investasi/jual`):**
  - Pengguna memilih saham yang dimiliki dan jumlah lot yang ingin dijual (divalidasi `jumlahLot <= lotDimiliki`).
  - Pengguna bisa memilih tujuan dana hasil penjualan: **langsung kembali ke `Saldo Celengan`** (default) atau masuk ke `Saldo Investasi`.
  - Seluruh pengurangan lot, penambahan `saldoCelengan`, pencatatan `TransaksiSaham`, dan `LogAktivitas` berjalan atomik dalam `$transaction`.

#### Modul 4 — Dashboard Monitoring Auto-Update & Alarm "Merah Menyala"
- **Banner Merah Menyala (Prioritas Utama Saat Dashboard Dibuka):**
  - Begitu pengguna membuka halaman Dashboard (`/`), sistem langsung mengecek apakah ada saham di portofolio/watchlist yang sedang mengalami penurunan hari ini (`persenPerubahan < 0`).
  - Jika ada yang merah, di bagian **paling atas halaman** langsung menyala **Banner Peringatan Merah Menyala** (*high-contrast glowing & pulsing red alert*) yang menampilkan daftar kode saham yang turun, harga terkini, dan persentase penurunannya sehingga langsung mencuri perhatian.
- **Diagram Statistik Pergerakan Saham Bulan Ini:**
  - Menggunakan grafik garis/area (**Recharts**) untuk memvisualisasikan tren pergerakan harga saham selama **1 bulan terakhir** (harian dari `yahoo-finance2`), lengkap dengan warna indikator hijau (naik) dan merah (turun).
- **Monitoring Anggaran & Auto-Refresh:**
  - Dashboard melakukan **auto-polling setiap 10 detik** untuk memperbarui ringkasan saldo (sisa dana bulan aktif, Celengan, Investasi, nilai portofolio), progress bar tiap pos alokasi, alarm over-budget, dan rekap jumlah periode per status yang dihitung langsung dari seluruh data database.

---

### 2.3 Siklus Status Periode Bulanan (5 Status + 2 Percabangan)
Proses bisnis inti yang memenuhi aturan perpindahan status berada pada entitas **`PeriodeBulanan`**, yang memiliki **5 status** dan **2 percabangan keputusan**:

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
git clone https://github.com/rafipramudya7/finalProjectKelompok9.git
cd finalProjectKelompok9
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
