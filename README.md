# SakuSangu — Pencatat Keuangan Sangu Bulanan, Alokasi Anggaran, Celengan & Investasi Saham IDX

> **Proyek Akhir Pemrograman Web (ET234305)** · Semester 3 · Departemen Teknologi Informasi ITS  
> **Repositori Proyek (`finalProjectKelompok9`):** `https://github.com/rafipramudya7/finalProjectKelompok9` *(berisi folder `frontend/` dan `backend/`)*  
>
> - Kontrak API, spesifikasi database, & aturan middleware: **[API_AND_ARCHITECTURE.md](./API_AND_ARCHITECTURE.md)**
> - Rincian fitur & interaksi setiap halaman: **[PAGE_FEATURES.md](./PAGE_FEATURES.md)**
> - Panduan desain UI (*Warm Cream & Golden Pixel Finance*), mockup 4 halaman, & katalog sprite: **[FRONTEND_GUIDE.md](./FRONTEND_GUIDE.md)** (folder **[`./assets/`](./assets/)**).
> - Bukti screenshot per sprint: **[`./dokumentasi/`](./dokumentasi/README.md)**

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
  - Jika ada yang merah, di bagian **paling atas halaman** langsung menyala **Banner Peringatan Merah Menyala** yang menampilkan daftar kode saham yang turun, harga terkini, dan persentase penurunannya.
- **Kartu Saldo Saham Bisa Digeser (`< >`) + Grafik Ikut Berubah:**
  - Kartu KPI ke-3 menampilkan saham yang **sedang dipegang** di portofolio lengkap dengan tombol geser kiri/kanan. Saat digeser ke saham lain (atau dipilih di pemilih saham), **Diagram Statistik Pergerakan Saham Bulan Ini** di bawahnya otomatis ikut berubah menampilkan pergerakan 1 bulan saham tersebut (hijau saat naik, merah saat turun).
- **Alokasi Anggaran dalam Diagram Lingkaran (Donut Chart):**
  - Di Dashboard, proporsi alokasi dan pemakaian tiap kategori ditampilkan sebagai **Diagram Lingkaran (`PieChart` Recharts)** agar terbaca cepat dalam sekali lihat, sedangkan di halaman `/periode/:id` tetap memakai bar lengkap dengan form edit alokasi tengah bulan.
- **Monitoring & Auto-Refresh:**
  - Dashboard melakukan **auto-polling setiap 10 detik** untuk memperbarui ringkasan saldo (sisa dana bulan aktif, Celengan, Investasi, nilai portofolio), alarm over-budget, dan rekap jumlah periode per status yang dihitung langsung dari seluruh data database.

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

## 5. Pembagian Tugas Tim (5 Mahasiswa — Mode Cepat Per-Fitur / Vertical Slice)

Untuk mengejar target selesai dalam **2 hari**, tim menggunakan strategi **Vertical Slice (Per-Fitur Full-Stack)**: setelah **Anggota 1 (Lead)** mengunci pondasi DB Neon, middleware, dan kerangka router/layout di Sprint 1, **kelima anggota langsung mengerjakan Backend + Frontend fiturnya masing-masing secara paralel tanpa saling menunggu** (mengacu pada [API_AND_ARCHITECTURE.md](./API_AND_ARCHITECTURE.md), [PAGE_FEATURES.md](./PAGE_FEATURES.md), dan [FRONTEND_GUIDE.md](./FRONTEND_GUIDE.md)).

| Anggota | Peran | Tanggung Jawab Fitur (Backend + Frontend) | File Milik Sendiri (Anti Tabrakan) | Branch Git |
|---|---|---|---|---|
| **Anggota 1 (`rafipramudya7` — Lead)** | **Fondasi, Neon DB, Periode & Alokasi** | • Init proyek `backend/` & `frontend/`, setup **Neon PostgreSQL** (`schema.prisma`, migrate, seed), middleware global, `Layout.tsx`, `api.ts`, `contracts.ts`<br>• CRUD `Kategori`, `Tag`, `PeriodeBulanan` (**auto-copy alokasi bulan lalu**, **edit alokasi tengah bulan**, 5 status, `$transaction` **Tutup Bulan → Celengan**)<br>• Halaman `/periode` & `/periode/:id` lengkap dengan **Audit Log per bulan** | `backend/prisma/*`, `backend/src/app.ts`, `backend/src/middlewares/*`, `backend/src/routes/{index,kategori,tag,periode}.routes.ts`<br>`frontend/src/{App,main}.tsx`, `frontend/src/lib/*`, `frontend/src/types/*`, `frontend/src/components/{Layout,PixelIcons,BudgetHpBar}.tsx`, `frontend/src/pages/Periode*` | `feat/a1-periode-pondasi` |
| **Anggota 2** | **Transaksi Keuangan, Pemasukan Dadakan & Over-Budget** | • CRUD `TransaksiKeuangan` (Pengeluaran & **Pemasukan Dadakan/Tambahan**)<br>• Relasi M:N `TransaksiTag`, search, filter multi-kriteria, sort, pagination<br>• `$transaction` pengeluaran + **Alarm `Notifikasi` Over-Budget**, endpoint `notifikasi` & `logs` (`?periodeId=`)<br>• Halaman `/transaksi`, `/transaksi/:id`, & modal global **`TransaksiModal.tsx`** (`+ Catat Transaksi`) | `backend/src/routes/transaksi.routes.ts`<br>`backend/src/routes/notifikasi.routes.ts`<br>`backend/src/routes/log.routes.ts`<br>`frontend/src/components/TransaksiModal.tsx`<br>`frontend/src/pages/Transaksi*` | `feat/a2-transaksi-overbudget` |
| **Anggota 3** | **Celengan, Dompet Investasi & Beli/Jual Saham** | • Endpoint `DompetTabungan` & `$transaction` **Transfer Celengan ↔ Saldo Investasi**<br>• `$transaction` **Beli Saham** & **Jual Saham Kembali ke Celengan/Investasi** (`PortofolioSaham`, `TransaksiSaham`) + riwayat order<br>• Halaman `/investasi` (transfer, portofolio, beli/jual saham, riwayat order, tombol sync & simulasi demo) | `backend/src/routes/dompet.routes.ts`<br>`backend/src/routes/investasi.routes.ts`<br>`frontend/src/pages/InvestasiPage.tsx` | `feat/a3-celengan-investasi` |
| **Anggota 4** | **Integrasi API Saham IDX (`yahoo-finance2`) & Grafik** | • Service **`yahooFinance.service.ts`** (sync harga `.JK`, cache DB 2 menit, fallback offline, histori 1 bulan)<br>• Endpoint `/api/saham` (list, tambah emiten, sync, histori 1 bulan, simulasi demo)<br>• Komponen shared **`SahamChart.tsx`** (`stepAfter`) & halaman `/saham/:kode` | `backend/src/services/yahooFinance.service.ts`<br>`backend/src/routes/saham.routes.ts`<br>`frontend/src/components/SahamChart.tsx`<br>`frontend/src/pages/SahamDetailPage.tsx` | `feat/a4-saham-idx-chart` |
| **Anggota 5** | **Dashboard Monitoring Real-Time & QA** | • Endpoint **`GET /api/dashboard/summary`** (agregasi seluruh data DB + `portofolioSahamAktif[]`)<br>• Halaman `/` **Dashboard Monitoring**: **Banner Merah Menyala**, **Kartu Saldo Saham bisa digeser (`< >`) & sinkron ke grafik**, **Diagram Lingkaran Alokasi**, auto-polling 10 detik<br>• Koordinator uji 3 skenario rubrik & dokumentasi screenshot | `backend/src/routes/dashboard.routes.ts`<br>`frontend/src/pages/DashboardPage.tsx`<br>`frontend/src/components/RedAlertBanner.tsx`<br>`frontend/src/components/AlokasiPieChart.tsx`<br>`frontend/src/components/SahamCarouselCard.tsx` | `feat/a5-dashboard-qa` |

---

## 6. Pembagian Sprint Padat (2 Hari — Hari Ini & Besok)

Setiap akhir sprint, anggota **wajib mengumpulkan bukti hasil uji** sebelum membuat Pull Request ke branch `dev`:
- **Tugas Backend:** Export **Postman Collection (`.json`)** ke `dokumentasi/postman/` dan simpan **screenshot hasil uji Postman** (positive + negative/rollback case) ke `dokumentasi/sprint-X/`.
- **Tugas Frontend:** Simpan **screenshot halaman/komponen UI** yang sudah terhubung ke API ke `dokumentasi/sprint-X/`.

| Sprint | Jadwal | Fokus Utama | Deliverable Rinci & Bukti Wajib (`dokumentasi/`) |
|---|---|---|---|
| **Sprint 1: Fondasi & Setup Neon DB** | **Hari 1 (Pagi–Siang)** | Kunci pondasi bersama agar 5 orang bisa jalan paralel | • **A1 (Lead):** Setup project `backend/` & `frontend/`, isi `.env` Neon DB, jalankan `npx prisma migrate dev` & `npx prisma db seed`, buat middleware global + route kosong + `Layout.tsx` + `contracts.ts` + salin `assets/sprites` ke `frontend/public/assets/sprites/`, push ke `dev`.<br>• **A2–A5:** `git pull origin dev`, buat `backend/.env` dengan link Neon DB dari Lead, jalankan `npx prisma generate`, cek `GET /api/health` & React `:5173`.<br>• **Bukti:** Screenshot terminal migrate+seed & halaman awal di `dokumentasi/sprint-1/`. |
| **Sprint 2: Backend Core & Transaksi DB** | **Hari 1 (Sore–Malam)** | Semua endpoint Express + Zod + `$transaction` selesai & teruji | • **A1:** `/api/kategori`, `/api/tag`, `/api/periode/*` (auto-copy, edit alokasi tengah bulan, 5 status, `$transaction` Tutup Bulan → Celengan).<br>• **A2:** `/api/transaksi/*` (search/filter/sort/pagination, M:N tag, pemasukan dadakan, `$transaction` + alarm over-budget), `/api/notifikasi/*`, `/api/logs` (`?periodeId=`).<br>• **A3:** `/api/dompet/*` & `/api/investasi/*` (`$transaction` transfer, beli, jual kembali ke Celengan).<br>• **A4:** `yahooFinance.service.ts` & `/api/saham/*` (sync, histori 1 bulan, simulasi demo).<br>• **A5:** `/api/dashboard/summary` (agregasi global DB).<br>• **Bukti:** File Postman Collection (`.json`) di `dokumentasi/postman/` + screenshot uji Postman (positive + negative/rollback case) di `dokumentasi/sprint-2/`, lalu PR & merge ke `dev`. |
| **Sprint 3: Frontend Fitur & Integrasi API** | **Hari 2 (Pagi–Sore)** | Seluruh halaman React terhubung ke API nyata & gaya Warm Cream Pixel | • **A1:** `/periode` & `/periode/:id` (edit alokasi tengah bulan, stepper status, audit log per bulan).<br>• **A2:** `/transaksi`, `/transaksi/:id`, & `TransaksiModal.tsx` (`+ Catat Transaksi` Pengeluaran & Pemasukan Dadakan).<br>• **A3:** `/investasi` (transfer celengan, beli/jual ke Celengan, riwayat order, simulasi harga).<br>• **A4:** `SahamChart.tsx` (`stepAfter`) & `/saham/:kode`.<br>• **A5:** `/` Dashboard (Banner Merah Menyala, Kartu Saham geser + grafik sinkron, Diagram Lingkaran Alokasi, auto-polling 10s).<br>• **Bukti:** Screenshot tiap halaman berjalan ke `dokumentasi/sprint-3/`, lalu PR & merge ke `dev`. |
| **Sprint 4: Pengujian Rubrik, Screenshot & Gladi Demo** | **Hari 2 (Malam)** | Uji 3 skenario wajib, rapikan README & merge ke `main` | • **Semua Anggota:** Uji alur lengkap end-to-end (Positive Case, Negative Case + Rollback, Konsistensi Dashboard lintas halaman).<br>• **A5 + Semua:** Simpan screenshot final ke `dokumentasi/sprint-4/`, lengkapi tabel kontribusi di `README.md`, merge `dev → main` (khusus Lead), dan bedah kode bersama 30 menit. |

### Alur Pengerjaan Issue & Git Workflow (Wajib untuk Semua Anggota)

```mermaid
flowchart LR
    A["1. Buka Issue<br/>(GitHub Issues)"] --> B["2. Pull main Terbaru<br/>& Pindah/Buat Branch"]
    B --> C["3. Kerjakan Kode<br/>& Uji Lokal"]
    C --> D["4. Simpan Bukti<br/>(Postman / Screenshot)"]
    D --> E["5. Commit & Push<br/>ke Branch Sendiri"]
    E --> F["6. Ajukan PR<br/>feat/... → main"]
    F --> G["7. Konfirmasi & Merge<br/>ke main (Khusus Lead)"]
```

Ikuti langkah berikut setiap kali mulai mengerjakan tugas/issue:

1. **Buka Issue yang Di-assign:**
   - Masuk ke tab **Issues** di GitHub (`https://github.com/rafipramudya7/finalProjectKelompok9/issues`).
   - Buka issue yang ditugaskan kepadamu, lalu baca **daftar file yang harus dibuat/diubah**, **kontrak endpoint/UI**, **acuan dokumen `.md`**, dan **checklist** penyelesaiannya.
2. **Sinkronkan `main` Terbaru & Buat/Pindah ke Branch Masing-Masing:**
   - **Dilarang keras** push langsung ke branch `main`. Setiap anggota bekerja dan push di branch masing-masing.
   - Selalu tarik update terbaru dari `main` sebelum bekerja agar mendapat pondasi & perubahan terbaru yang sudah disetujui Lead:
     ```bash
     git fetch origin
     git checkout main
     git pull origin main
     ```
   - Buat branch baru per issue dengan format `feat/a<nomor>-issue-<no>-<singkat>` (atau gunakan/lanjutkan branch fitur masing-masing dan merge `main` ke dalamnya):
     ```bash
     # Opsi A — Buat branch baru khusus untuk issue yang dikerjakan (disarankan):
     git checkout -b feat/a2-issue-4-transaksi

     # Opsi B — Melanjutkan branch fitur masing-masing yang sudah ada:
     git checkout feat/a2-transaksi-overbudget
     git merge main
     ```
3. **Kerjakan Kode & Uji Lokal:**
   - Edit **hanya file yang menjadi tanggung jawabmu** (lihat tabel Pembagian Tugas di atas) untuk menghindari merge conflict.
   - Pastikan tidak ada error TypeScript (`npx tsc --noEmit`) dan jalankan test lokal di Postman (`http://localhost:4000`) atau browser (`http://localhost:5173`).
4. **Simpan Bukti Dokumentasi Wajib (`dokumentasi/`):**
   - **Tugas Backend:** Export Postman Collection (`.json`) ke `dokumentasi/postman/` + simpan screenshot uji Postman (positive case & negative/rollback case) ke `dokumentasi/sprint-X/`.
   - **Tugas Frontend:** Simpan screenshot tampilan UI berjalan ke `dokumentasi/sprint-X/`.
5. **Commit & Push ke Branch Masing-Masing:**
   - Pastikan file `.env` tidak ikut ter-stage (`git status`).
   - Commit dengan pesan yang jelas lalu push ke **branch milikmu sendiri** (semua anggota bebas push ke branch masing-masing):
     ```bash
     git status
     git add .
     git commit -m "feat(transaksi): implementasi CRUD transaksi & alarm over-budget"
     git push -u origin feat/a2-issue-4-transaksi
     ```
6. **Ajukan Pull Request (PR) ke Branch `main`:**
   - Buka repositori di GitHub → tab **Pull Requests** → klik **New pull request**.
   - Atur **base: `main`** ← **compare: `<branch-fitur-kamu>`**.
   - Tulis ringkasan perubahan, pastikan bukti di `dokumentasi/` sudah ikut ter-push, dan tulis **`Closes #<nomor-issue>`** di deskripsi PR agar issue otomatis tertutup saat PR di-merge.
7. **Konfirmasi & Merge ke `main` (Khusus Lead):**
   - Branch **`main` diproteksi oleh GitHub Repository Ruleset**: anggota **bisa mendorong ke branch masing-masing dan mengajukan PR ke `main`**, tetapi **tidak bisa push langsung maupun merge sendiri ke `main`**.
   - Hanya **Lead (`rafipramudya7` / Repository Admin)** yang melakukan review/konfirmasi akhir dan menekan **Merge** ke `main`.

---

## 7. Cara Menjalankan Aplikasi (Shared Neon PostgreSQL)

### Prasyarat
- Node.js v20+ & npm
- Akun/Database **Neon PostgreSQL** (link `DATABASE_URL` dibagikan oleh Lead di grup tim)

### 0. Clone Repositori & Ambil Branch Utama Terbaru
```bash
git clone https://github.com/rafipramudya7/finalProjectKelompok9.git
cd finalProjectKelompok9
git checkout main
git pull origin main
```

### 1. Jalankan Backend (`backend/`) — Terminal 1
```bash
cd backend
npm install
```
Salin `backend/.env.example` menjadi `backend/.env` dan tempel link **Neon PostgreSQL** dari Lead (**JANGAN commit file `.env`**):
```env
PORT=4000
DATABASE_URL="postgresql://<user>:<password>@<ep-xxxx-pooler.ap-southeast-1.aws.neon.tech>/<dbname>?sslmode=require"
DIRECT_URL="postgresql://<user>:<password>@<ep-xxxx.ap-southeast-1.aws.neon.tech>/<dbname>?sslmode=require"
CORS_ORIGIN="http://localhost:5173"
```
- **Khusus Lead (Anggota 1) — Cukup dijalankan 1x untuk inisialisasi database Neon:**
  ```bash
  npx prisma migrate dev --name init
  npx prisma db seed
  ```
- **Untuk Anggota 2–5 (setelah Lead selesai migrate & seed):**
  ```bash
  npx prisma generate
  ```
- Setelah `npx prisma generate`, pastikan migrasi Neon sudah dijalankan Lead sebelum menguji API. Anggota lain tidak perlu menjalankan `migrate dev` atau seed ulang ke database bersama. Untuk memeriksa status migrasi tanpa mengubah skema, gunakan:
  ```bash
  npx prisma migrate status
  ```
- Dependensi `yahoo-finance2` sudah tercantum di `backend/package.json`; tidak diperlukan API key Yahoo Finance. Pastikan terminal berada di folder `backend/`, lalu jalankan:
  ```bash
  npm run typecheck
  ```
  Setelah server dijalankan pada langkah berikutnya, cek koneksi server dan Neon melalui `GET http://localhost:4000/api/health`. Jangan membagikan atau meng-commit `backend/.env`.
- Koleksi Postman lima endpoint Anggota 4 dapat diimpor dari [`dokumentasi/postman/a4-saham-idx.postman_collection.json`](./dokumentasi/postman/a4-saham-idx.postman_collection.json). Atur `baseUrl` jika port backend berbeda, lalu jalankan endpoint daftar, tambah saham, sync, histori, dan simulasi. Simulasi mengubah data saham dan mencatat `LogAktivitas` di database.
Jalankan server Express:
```bash
npm run dev
```
Backend aktif di `http://localhost:4000`.

### 2. Jalankan Frontend (`frontend/`) — Terminal 2
```bash
cd frontend
npm install
```
Salin `frontend/.env.example` menjadi `frontend/.env`:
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

| No | Nama Lengkap / Akun GitHub | NRP | Peran (Vertical Slice) | Ringkasan Kontribusi Nyata |
|---|---|---|---|---|
| 1 | **`rafipramudya7`** *(Lead)* | *(NRP)* | Fondasi, Neon DB, Periode & Alokasi | Setup Neon + Prisma + Middleware + Layout, CRUD Periode, edit alokasi, tutup bulan, audit log per bulan |
| 2 | *(Isi Nama Anggota 2)* | *(NRP)* | Transaksi, Pemasukan Dadakan & Over-Budget | CRUD transaksi, filter/pagination, M:N tag, `$transaction` + alarm over-budget, modal input |
| 3 | *(Isi Nama Anggota 3)* | *(NRP)* | Celengan, Dompet & Order Saham | Transfer Celengan ↔ Investasi, `$transaction` beli/jual saham kembali ke Celengan, halaman `/investasi` |
| 4 | *(Isi Nama Anggota 4)* | *(NRP)* | API Saham IDX & Grafik Saham | Service `yahoo-finance2`, sync/histori/simulasi saham, komponen `SahamChart`, halaman `/saham/:kode` |
| 5 | *(Isi Nama Anggota 5)* | *(NRP)* | Dashboard Real-Time & QA | Endpoint `dashboard/summary`, Banner Merah Menyala, Kartu Saham geser, Pie Chart alokasi, auto-polling 10s, uji skenario |

---

## 10. Tangkapan Layar Aplikasi

*(Taruh screenshot bukti tiap sprint di folder `dokumentasi/sprint-1/` s.d. `sprint-4/`, lalu tampilkan hasil final di bawah ini)*
- `![Dashboard Monitoring & Banner Merah Menyala](./dokumentasi/sprint-4/dashboard-red-alert.png)`
- `![Kelola Periode, Edit Alokasi & Log Per Bulan](./dokumentasi/sprint-4/periode-alokasi.png)`
- `![Daftar & Filter Transaksi Multi-Tag + Pemasukan Dadakan](./dokumentasi/sprint-4/transaksi-list.png)`
- `![Celengan, Portofolio & Grafik Saham IDX 1 Bulan](./dokumentasi/sprint-4/investasi-chart.png)`
