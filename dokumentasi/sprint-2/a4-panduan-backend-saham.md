# Panduan Anggota 4 — Backend API Saham IDX

Dokumen ini menjelaskan implementasi API saham SakuSangu: integrasi Yahoo Finance, penyimpanan cache di PostgreSQL, histori harga satu bulan, dan simulasi harga untuk demo.

## 1. Prasyarat dan Setup Lokal

1. Pastikan Node.js versi 20 atau lebih baru sudah tersedia.
2. Dari folder `backend/`, pasang dependencies jika belum:
   ```bash
   npm install
   ```
   `yahoo-finance2` sudah tercantum di `package.json` dan tidak membutuhkan API key.
3. Isi `backend/.env` dengan `DATABASE_URL`, `DIRECT_URL`, `PORT=4000`, dan `CORS_ORIGIN`. Jangan bagikan atau commit file `.env`.
4. Neon harus sudah dimigrasi dan di-seed oleh Lead. Untuk anggota selain Lead, generate Prisma Client dan periksa status migrasi:
   ```bash
   npx prisma generate
   npx prisma migrate status
   ```
   Jangan jalankan `migrate dev` atau seed ulang ke database bersama tanpa persetujuan Lead.
5. Periksa tipe dan jalankan backend:
   ```bash
   npm run typecheck
   npm run dev
   ```
6. Pastikan `GET http://localhost:4000/api/health` merespons `success: true`.
7. Impor koleksi [`../postman/a4-saham-idx.postman_collection.json`](../postman/a4-saham-idx.postman_collection.json) ke Postman. Simpan bukti screenshot hasil pengujian positif dan negatif ke folder `dokumentasi/sprint-2/`.

## 2. Alur Data dan File

- `backend/src/services/yahooFinance.service.ts`
  - Menormalkan kode menjadi format `KODE.JK`.
  - Mengambil quote dan histori harian dari `yahoo-finance2`.
  - Menghormati cache harga dua menit melalui kolom `Saham.terakhirSync`.
  - Mengembalikan harga tersimpan atau 20 titik hari kerja sintetis bila Yahoo Finance gagal/kosong.
- `backend/src/routes/saham.routes.ts`
  - Memvalidasi query, parameter URL, dan request body menggunakan Zod + `validate`.
  - Mengembalikan error aplikasi melalui `AppError` agar mengikuti format response backend.
  - Menulis log `SIMULASI_HARGA` secara atomik bersama perubahan harga.
- `backend/prisma/schema.prisma`
  - Model `Saham` menyimpan harga terakhir, perubahan, persentase perubahan, dan waktu sync.
  - Model `LogAktivitas` menyimpan audit simulasi.

Data chart asli bersumber dari Yahoo Finance. Jika fallback histori digunakan, response menyertakan `source: "database-fallback"` supaya data demo tidak disalahartikan sebagai quote historis asli.

## 3. Endpoint yang Tersedia

Semua URL memakai prefix `http://localhost:4000/api`.

### Daftar dan pencarian — `GET /saham?search=BBCA`

Mengambil daftar dari PostgreSQL. `search` opsional, mencari tanpa membedakan kapital pada kolom `kode` dan `nama`.

Contoh:
```http
GET /api/saham?search=BBCA
```

Response memuat `id`, `kode`, `nama`, `sektor`, `hargaTerakhir`, `perubahanHarian`, `persenPerubahan`, dan `terakhirSync`.

### Tambah emiten — `POST /saham`

Body menerima `{"kode":"ACES"}` atau `{"kode":"ACES.JK"}`. Kode di-uppercase dan akhiran `.JK` ditambahkan otomatis. Kode duplikat menghasilkan `409`; ticker tanpa harga valid menghasilkan `404`; gangguan layanan Yahoo Finance menghasilkan `502`.

```json
{ "kode": "ACES" }
```

Sukses menghasilkan `201 Created`, memakai `shortName`/`longName` dari Yahoo Finance bila tersedia, dan menyimpan quote awal ke tabel `Saham`.

### Sync harga — `POST /saham/sync?force=true`

```http
POST /api/saham/sync?force=true
```

Tanpa `force=true`, saham dengan `terakhirSync` kurang dari dua menit dilewati. Yahoo Finance dipanggil per emiten; kegagalan satu quote tidak menghentikan sync saham lain. Response merangkum:

- `syncedCount`: quote berhasil disimpan.
- `skippedCachedCount`: saham yang masih dalam jendela cache.
- `fallbackCount`: quote gagal/kosong dan harga dari DB dipakai.
- `items`: hasil per saham, dilengkapi `source` (`yahoo-finance` atau `database-cache`).

### Histori satu bulan — `GET /saham/:kode/histori?range=1mo`

```http
GET /api/saham/BBCA.JK/histori?range=1mo
```

Mengambil harga harian selama satu bulan (`interval: 1d`). Jika quote kosong atau API gagal, response menyediakan 20 hari kerja berbasis harga DB, dengan `source: "database-fallback"`. Setiap titik memiliki `tanggal`, `open`, `high`, `low`, `close`, dan `harga`.

### Simulasi demo — `POST /saham/:kode/simulasi`

```http
POST /api/saham/BBRI.JK/simulasi
Content-Type: application/json

{ "persenPerubahan": -3.5 }
```

Harga baru dihitung dari harga DB saat ini, dibulatkan ke rupiah terdekat, lalu disimpan bersama `perubahanHarian`, `persenPerubahan`, dan `terakhirSync`. Satu record `LogAktivitas` dengan aksi `SIMULASI_HARGA` dibuat dalam transaksi yang sama. Nilai persentase di bawah `-99.99`, bukan angka, dan hasil harga di bawah Rp1 ditolak sebagai `400`.

> Endpoint simulasi mengubah database bersama. Jalankan pada database demo yang disepakati dan jangan gunakan untuk menguji tanpa persetujuan tim.

## 4. Urutan Pengujian Postman

1. `GET Daftar Saham` — pastikan saham seed (misalnya `BBCA.JK`) muncul.
2. `POST Tambah Saham` — gunakan ticker IDX yang belum ada di DB; ubah variabel `kodeBaru` bila `ACES` sudah terdaftar.
3. `POST Sinkronisasi Harga (force)` — cek tiga counter serta `source` per saham. Ini mengubah harga cache.
4. `GET Histori Harga 1 Bulan` — pastikan `points` berisi data dan `source` menunjukkan Yahoo atau fallback.
5. `POST Simulasi Harga Demo` — cek harga berubah dan audit log dibuat.
6. Negative case: kirim kode duplikat (harapan `409`), `persenPerubahan` berupa string/kurang dari `-99.99` (harapan `400`), dan histori ticker tidak terdaftar (harapan `404`).

Untuk tes tanpa perubahan DB, utamakan GET dan validasi negative case. Sync `force=true`, tambah saham, dan simulasi menulis ke database.

## 5. Troubleshooting

- **Prisma Client belum lengkap / model tidak ditemukan:** dari folder `backend/`, jalankan `npx prisma generate`, lalu `npm run typecheck`.
- **`/api/health` gagal terhubung:** cek nama variable `.env`, kredensial Neon, serta status migrasi. Jangan menaruh URL Neon di chat, screenshot, atau commit.
- **Sync memakai cache:** ini normal bila `terakhirSync` masih di bawah dua menit; gunakan `?force=true` hanya saat pengujian.
- **Yahoo Finance timeout/offline:** sync dan histori memakai fallback database; penambahan ticker baru membutuhkan Yahoo Finance dan akan mengembalikan error `502` jika layanan tidak bisa dihubungi.
- **Ticker tidak ditemukan:** pastikan kode IDX benar dan gunakan suffix `.JK` atau kode dasarnya.
