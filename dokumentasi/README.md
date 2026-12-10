# Folder Dokumentasi & Bukti Uji per Sprint

Folder ini wajib diisi bukti hasil kerja masing-masing anggota **sebelum melakukan Pull Request ke branch `dev`**:

1. **Backlog Backend (`Sprint 1` & `Sprint 2`):**
   - Wajib **export Postman Collection** (`.json`) dari seluruh endpoint yang dikerjakan ke **`dokumentasi/postman/`** (isi minimal 1 request **Positive Case** + 1 request **Negative Case** per endpoint).
   - Wajib simpan **screenshot hasil test di Postman** ke **`dokumentasi/sprint-1/`** atau **`dokumentasi/sprint-2/`**.
2. **Backlog Frontend (`Sprint 1` & `Sprint 3`):**
   - Wajib simpan **screenshot tampilan halaman React berjalan** (terhubung API nyata, bukan dummy) ke **`dokumentasi/sprint-1/`** atau **`dokumentasi/sprint-3/`**.
3. **Pengujian Akhir & Demo (`Sprint 4`):**
   - Simpan bukti **3 skenario uji wajib ET234305** di **`dokumentasi/sprint-4/`** (untuk langsung ditautkan ke `README.md`) dan gabungkan Postman Collection bila perlu di `dokumentasi/postman/`.

---

## Struktur Folder
- `postman/` — File export Postman Collection (`.postman_collection.json`) untuk setiap modul backend (`a1-...`, `a2-...`, `a3-...`, `a4-...`, `a5-...`).
- `sprint-1/` — Bukti pondasi berjalan (terminal Neon migrate & seed, Postman `GET /api/health`, serta screenshot shell Frontend React).
- `sprint-2/` — Screenshot hasil pengujian **Postman** seluruh endpoint backend (Positive Case, Negative Case `400`/`404`/`409`, dan bukti `$transaction` rollback).
- `sprint-3/` — Screenshot tampilan **halaman Frontend** tiap fitur (`/periode`, `/transaksi`, `/investasi`, `/saham/:kode`, `/`) beserta status Loading/Empty/Error.
- `sprint-4/` — Screenshot lengkap **3 skenario uji wajib** (Alur Berhasil, Positive & Negative Case, Konsistensi Dashboard lintas halaman).

---

## Aturan Penamaan File
- **Postman Collection (`dokumentasi/postman/`):** `a<nomor>-<modul>.postman_collection.json`  
  Contoh: `a4-saham-idx.postman_collection.json`, `a1-periode-master.postman_collection.json`
- **Screenshot (`dokumentasi/sprint-X/`):** `a<nomor>-<fitur>-<keterangan>.png`  
  Contoh: `a4-postman-saham-sync-simulasi.png`, `a5-dashboard-merah-menyala.png`
