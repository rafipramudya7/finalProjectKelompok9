# Spesifikasi Fitur Lengkap Setiap Halaman (`PAGE_FEATURES.md`) — SakuSangu

Dokumen ini menjelaskan **isi, interaksi, komponen UI, dan endpoint API** pada setiap halaman serta modal di aplikasi **SakuSangu**, agar seluruh 5 anggota (bekerja **per-fitur / Vertical Slice**) mempunyai gambaran yang persis sama.

---

## 0. Komponen Global (Navbar & Modal `+ Catat Transaksi`)

### A. Navbar Utama (`Layout.tsx` — Pemilik: Anggota 1 / Lead)
- **Tampilan:** Sticky top bar putih bersih (`bg-white border-b border-[#E7DCC6]`).
- **Sisi Kiri:** Logo pixel `koin-emas.jpg` + teks **SakuSangu**.
- **Tengah (Menu Navigasi React Router):**
  1. `Dashboard` (`/`)
  2. `Periode` (`/periode`)
  3. `Transaksi` (`/transaksi`)
  4. `Investasi` (`/investasi`)
- **Sisi Kanan:** Tombol CTA Emas **`+ Catat Transaksi`** (`bg-[#F5B700]`) yang membuka **`TransaksiModal.tsx`** dari halaman mana saja (atau mengarahkan ke `/transaksi`).

### B. Modal Input Cepat `+ Catat Transaksi` (`TransaksiModal.tsx` — Pemilik: Anggota 2)
- **2 Tab Mode:**
  1. **`Pengeluaran`:** Input `judul`, `nominal`, pilih `Kategori Alokasi` bulan aktif (dropdown dari API), `tanggal`, `catatan`, dan multi-select `Tag` (chip pills dari `GET /api/tag`).
  2. **`Pemasukan Dadakan / Tambahan`:** Input `judul` (misal *"Freelance Desain"*, *"Kiriman Tambahan"*), `nominal`, `tanggal`, `catatan`, dan multi-select `Tag`. Tidak memerlukan kategori alokasi dan langsung menambah total dana tersedia bulan aktif!
- **Aksi Submit:** Memanggil `POST /api/transaksi`, menampilkan pesan sukses / error validasi field dari API, lalu menutup modal dan menyegarkan data halaman aktif.

---

## 1. Halaman Dashboard Monitoring (`/` — Pemilik: Anggota 5)

**Tujuan:** Memberikan ringkasan kondisi keuangan bulan berjalan, tabungan celengan, saham IDX yang dipegang, serta alarm darurat secara **auto-update tiap 10 detik** dari seluruh data PostgreSQL (Neon).

### Isi & Interaksi Fitur:
1. **Banner Merah Menyala (`RedAlertBanner.tsx`):**
   - Tampil otomatis **di paling atas** begitu dashboard pertama kali dimuat apabila `adaSahamMerah === true` (ada saham yang sedang turun hari ini, `persenPerubahan < 0`).
   - Menampilkan badge lonceng `alarm-merah.jpg`, daftar kode saham yang turun + persentase penurunannya, dan tombol cepat `Cek Portofolio →` (`/investasi`).
2. **Hero Card — Sisa Sangu Bulan Aktif:**
   - Latar ivory (`#FFFDF4`) dengan ilustrasi `hero-celengan-scene.png` di kanan.
   - Menampilkan badge bulan aktif (misal *Desember 2026*), nominal besar **`Sisa Sangu Bulan Ini`**, serta chip ringkas `Sangu Rutin` dan `Pemasukan Dadakan (+...)`.
   - Jika belum ada periode aktif, tampilkan Empty State + tombol ke `/periode`.
3. **3 Kartu KPI Utama (Sejajar):**
   - **Kartu 1 — Saldo Celengan (`celengan-babi.jpg`):** Menampilkan total tabungan akumulatif di Celengan.
   - **Kartu 2 — Saldo Investasi (`peti-harta.jpg`):** Menampilkan dana siap pakai untuk membeli saham.
   - **Kartu 3 — Kartu Saldo Saham Bisa Digeser (`SahamCarouselCard.tsx` + `semanggi-pot.jpg`):**
     - Menampilkan ringkasan saham **yang sedang kita pegang di portofolio** (`kode`, `nama`, `jumlahLot`, nilai pasar saat ini, dan perubahan harian hijau/merah).
     - Dilengkapi tombol panah **`<` `>`** (dan indikator titik) untuk **menggeser** antar saham yang dimiliki.
     - **Sinkronisasi Otomatis ke Grafik:** Saat kartu ini digeser ke saham tertentu (atau dipilih lewat pemilih saham), state `selectedSahamKode` ikut berubah sehingga **Grafik Pergerakan Saham Bulan Ini** di panel bawah otomatis mengambil dan menampilkan data saham tersebut!
4. **Panel Bawah Kiri — Alokasi Anggaran (Diagram Lingkaran / Donut Chart `AlokasiPieChart.tsx`):**
   - Menampilkan **Diagram Lingkaran (Recharts `PieChart` / Donut)** dari pemakaian tiap kategori pada periode aktif.
   - Legend di samping/bawah menampilkan nama kategori, nominal terpakai vs batas, persentase, serta tanda peringatan merah bila ada kategori yang **Over-Budget (>100%)**.
5. **Panel Bawah Kanan — Indeks & Pergerakan Saham Bulan Ini (`SahamChart.tsx`):**
   - Menampilkan indeks/harga saham terkini beserta persentase naik/turun hari ini untuk saham yang sedang dipilih (bisa diganti berdasarkan **saham yang dipegang** atau ikut geseran Kartu Saldo Saham di atas).
   - Menampilkan grafik garis/area tangga (`type="stepAfter"`) selama **1 bulan terakhir** dari `GET /api/saham/:kode/histori?range=1mo` (hijau `#16A34A` bila naik, merah `#DC2626` bila turun) + indikator hijau `Auto-Update 10s` dan `lastUpdated`.
6. **Ringkasan Rekap Status & Alarm Over-Budget:**
   - Kartu/strip kecil rekap jumlah periode per status (`DRAFT`, `AKTIF`, `SELESAI_SURPLUS`, `SELESAI_DEFISIT`, `DIBATALKAN`) dari seluruh database, plus daftar notifikasi over-budget yang belum dibaca dengan tombol `Tandai Dibaca`.

**Endpoint yang Dikonsumsi:** `GET /api/dashboard/summary`, `GET /api/saham/:kode/histori?range=1mo`, `PATCH /api/notifikasi/:id/baca`.

---

## 2. Halaman Periode Bulanan & Detail (`/periode` & `/periode/:id` — Pemilik: Anggota 1 / Lead)

**Tujuan:** Mengatur siklus bulanan (5 status + 2 percabangan), rencana alokasi (auto-copy bulan sebelumnya), penyesuaian alokasi tengah bulan, Tutup Bulan → Celengan, dan melihat **Audit Log per bulan**.

### A. Halaman Daftar Periode (`/periode`)
- Filter berdasarkan `status` dan `tahun`.
- Form / Modal **Buat Bulan Baru**: Input `bulan`, `tahun`, `sanguBulanan`, `catatan`. Jika user tidak mengisi rincian pos alokasi manual, backend **otomatis menyalin seluruh alokasi dari bulan sebelumnya**.
- Daftar kartu/tabel periode dengan status badge berwarna, ringkasan sangu, sisa masuk celengan, dan tombol `Buka Detail` (`/periode/:id`).

### B. Halaman Detail Periode (`/periode/:id`)
1. **Header Status & Stepper 5 Status:**
   - Menampilkan stepper `DRAFT → AKTIF → SELESAI (SURPLUS / DEFISIT)` atau `DIBATALKAN`.
   - Tombol aksi dinamis sesuai aturan status:
     - Saat `DRAFT`: **`Aktifkan Periode`** & **`Batalkan`**.
     - Saat `AKTIF`: **`Tutup Bulan → Celengan`** (dengan ikon `celengan-babi.jpg`, memicu `$transaction` surplus ke Celengan).
     - Saat `SELESAI_*` / `DIBATALKAN`: seluruh tombol ubah dikunci (Read-Only).
   - Ringkasan 3 metrik: `Sangu Bulanan`, `Pemasukan Dadakan`, `Sisa Dana Saat Ini`.
2. **Panel Edit Alokasi Tengah Bulan (`BudgetHpBar.tsx` + Input Nominal):**
   - Selama status `DRAFT` atau `AKTIF`, pengguna dapat mengubah angka `batasAlokasi` tiap kategori (bahkan menambah kategori baru yang belum masuk alokasi bulan itu) dan melihat RPG HP bar pemakaian (`terpakai / batasAlokasi`) secara langsung.
   - Menampilkan indikator `Total Alokasi / Total Dana Tersedia` dan tombol `Simpan Perubahan Alokasi` (`PUT /api/periode/:id/alokasi`).
3. **Panel Riwayat Audit Log Per Bulan:**
   - Mengambil log khusus periode bulan ini lewat `GET /api/logs?periodeId=:id` (atau filter entitas & bulan) sehingga dosen/pengguna bisa melihat kronologi lengkap (`BUAT_PERIODE`, `AKTIFKAN_PERIODE`, `EDIT_ALOKASI`, `CATAT_PENGELUARAN`, `CATAT_PEMASUKAN_TAMBAHAN`, `TUTUP_BULAN`) per bulan dengan jelas.

**Endpoint yang Dikonsumsi:** `GET/POST /api/periode`, `GET/PATCH /api/periode/:id`, `PUT /api/periode/:id/alokasi`, `POST /api/periode/:id/aktifkan`, `POST /api/periode/:id/batalkan`, `POST /api/periode/:id/tutup-bulan`, `GET /api/kategori`, `GET /api/logs?periodeId=:id`.

---

## 3. Halaman Daftar & Detail Transaksi (`/transaksi` & `/transaksi/:id` — Pemilik: Anggota 2)

**Tujuan:** Mencatat pengeluaran & pemasukan dadakan/tambahan, memfilter riwayat secara lengkap, serta melihat/mengedit/menghapus detail transaksi.

### A. Halaman Daftar Transaksi (`/transaksi`)
1. **Toolbar Pencarian & Filter Lengkap:**
   - Search box (`judul` / `catatan`).
   - Filter dropdown: `Periode`, `Tipe` (`PENGELUARAN` / `PEMASUKAN_TAMBAHAN`), `Kategori`, `Tag` (semua pilihan diambil dari backend!), toggle `Hanya Over-Budget`, dan rentang tanggal.
   - Pengurutan (`sortBy`: `tanggal` / `nominal`, `order`: `desc` / `asc`) dan Pagination (`page`, `limit`).
2. **Daftar Transaksi (Kolom Kiri):**
   - Baris menampilkan ikon kategori / `koin-emas.jpg` (untuk pemasukan dadakan), judul, tanggal, kategori, chip multi-tag (`#wajib`, `#nongkrong`, dll.), badge merah `OVER BUDGET` jika `isOverBudget === true`, dan nominal `tabular-nums` (merah untuk pengeluaran, hijau untuk pemasukan dadakan).
   - Klik baris membuka `/transaksi/:id`.
3. **Form Catat Transaksi Cepat (Kolom Kanan):**
   - Tab `Pengeluaran` vs `Pemasukan Dadakan / Tambahan` (sama seperti `TransaksiModal.tsx`, dengan dukungan multi-select tag dan tombol tambah tag baru cepat).

### B. Halaman Detail Transaksi (`/transaksi/:id`)
- Menampilkan informasi lengkap transaksi (`periode`, `alokasi kategori`, `tags`, `isOverBudget`, `catatan`).
- Form edit transaksi & tombol **Hapus Transaksi** (hanya aktif jika periode masih `AKTIF`; penghapusan mengembalikan `terpakai` kategori dalam `$transaction`).

**Endpoint yang Dikonsumsi:** `GET/POST /api/transaksi`, `GET/PUT/DELETE /api/transaksi/:id`, `GET /api/kategori`, `GET/POST /api/tag`, `GET /api/periode`.

---

## 4. Halaman Celengan & Investasi Saham IDX (`/investasi` — Pemilik: Anggota 3)

**Tujuan:** Mengelola perpindahan dana Celengan ↔ Saldo Investasi, melihat portofolio saham yang dimiliki, membeli saham IDX, dan menjual saham kembali ke Celengan.

### Isi & Interaksi Fitur:
1. **Kartu Dompet & Transfer (`celengan-babi.jpg` ↔ `peti-harta.jpg`):**
   - Menampilkan `Saldo Celengan` dan `Saldo Investasi` berdampingan.
   - Form transfer dengan pilihan arah (`Celengan → Investasi` atau `Investasi → Celengan`) dan input nominal (`POST /api/dompet/transfer`).
2. **Portofolio Saham Saya (`semanggi-pot.jpg`):**
   - Daftar saham yang dimiliki: `kode`, `nama`, `jumlahLot`, `hargaRataRata`, `hargaTerakhir`, nilai pasar, unrealized Profit/Loss (Rp & %), dan highlight merah jika saham turun hari ini.
   - Setiap baris memiliki:
     - Tombol **`Jual → Celengan`** (buka form cepat input jumlah lot & pilih tujuan dana: `CELENGAN` atau `SALDO_INVESTASI`).
     - Link/tombol **`Lihat Grafik`** menuju `/saham/:kode`.
3. **Form Beli Saham IDX:**
   - Dropdown daftar saham IDX dari `GET /api/saham` (plus fitur cepat tambah emiten `.JK` baru via `POST /api/saham`).
   - Input `jumlahLot` (menampilkan estimasi `jumlahLot × 100 × hargaTerakhir` secara live) dan tombol `Beli Saham` (`POST /api/investasi/beli`).
4. **Panel Sinkronisasi & Simulasi Harga (Demo Helper):**
   - Tombol **`Sync Harga IDX`** (`POST /api/saham/sync`) untuk menarik harga terbaru via `yahoo-finance2`.
   - Tombol **`Simulasi Harga (Mode Demo)`** (`POST /api/saham/:kode/simulasi`) untuk menguji skenario saham merah menyala meskipun demo dilakukan saat bursa BEI tutup.
5. **Riwayat Order Saham:** Tabel riwayat beli/jual (`BELI` / `JUAL`, tujuan dana ke `CELENGAN` / `SALDO_INVESTASI`, lot, harga, total) dengan filter & pagination.

**Endpoint yang Dikonsumsi:** `GET /api/dompet`, `POST /api/dompet/transfer`, `GET /api/investasi/portofolio`, `POST /api/investasi/beli`, `POST /api/investasi/jual`, `GET /api/investasi/transaksi`, `GET/POST /api/saham`, `POST /api/saham/sync`, `POST /api/saham/:kode/simulasi`.

---

## 5. Halaman Detail & Grafik Saham IDX (`/saham/:kode` — Pemilik: Anggota 4)

**Tujuan:** Memberikan tampilan fokus untuk 1 emiten saham IDX beserta grafik pergerakan harga 1 bulan terakhir dari `yahoo-finance2` (digunakan juga sebagai komponen shared `SahamChart.tsx` di Dashboard).

### Isi & Interaksi Fitur:
1. **Header Emiten:** Kode saham (`BBCA.JK`), nama perusahaan, sektor, harga terakhir per lembar, perubahan harian (Rp & %), serta badge status hijau/merah.
2. **Grafik Pergerakan Harga 1 Bulan (`SahamChart.tsx`):**
   - Grafik tangga (`stepAfter`) 30 hari terakhir dari `GET /api/saham/:kode/histori?range=1mo`.
   - Menampilkan ringkasan harga tertinggi, terendah, dan perubahan dalam 1 bulan.
3. **Info Kepemilikan & Pintasan Aksi:**
   - Menampilkan jumlah lot yang dimiliki di portofolio (jika punya), tombol **`Sync Harga Terbaru`**, dan tombol menuju `/investasi` untuk beli/jual.

**Endpoint yang Dikonsumsi:** `GET /api/saham`, `GET /api/saham/:kode/histori?range=1mo`, `POST /api/saham/sync`, `GET /api/investasi/portofolio`.
