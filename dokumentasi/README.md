# Folder Dokumentasi & Bukti Uji per Sprint

Folder ini wajib diisi **tangkapan layar (screenshot)** hasil kerja dan pengujian dari masing-masing anggota di akhir setiap sprint sebelum melakukan Pull Request ke branch `dev`.

---

## Struktur Folder
- `sprint-1/` — Bukti pondasi berjalan (migrasi & seed Neon DB, `GET /api/health`, template Vite React + Tailwind + layout tampil).
- `sprint-2/` — Bukti endpoint backend berjalan (Postman / Thunder Client / curl): positive case, negative case (error JSON 400/409), dan rollback `$transaction`.
- `sprint-3/` — Bukti tampilan frontend tiap halaman sudah terhubung ke data Neon DB asli (tidak pakai dummy lagi).
- `sprint-4/` — Bukti 3 skenario uji wajib ET234305 (untuk langsung ditautkan di `README.md` saat pengumpulan).

---

## Aturan Penamaan File Screenshot
Gunakan format:
`a<nomor-anggota>-<fitur>-<keterangan>.png`

Contoh:
- `a1-neon-migrate-seed.png`
- `a1-periode-tutup-bulan-celengan.png`
- `a2-transaksi-overbudget-rollback.png`
- `a3-investasi-jual-ke-celengan.png`
- `a4-saham-idx-sync-chart.png`
- `a5-dashboard-merah-menyala.png`

---

## Checklist Bukti Wajib per Sprint
- [ ] **Sprint 1:** Screenshot terminal `prisma migrate dev` + `prisma db seed` di Neon DB & halaman awal React jalan di `localhost:5173`.
- [ ] **Sprint 2:** Minimal 2 screenshot per anggota backend (1 positive case + 1 negative case / error validasi atau `$transaction` rollback).
- [ ] **Sprint 3:** Screenshot tiap halaman React (`/`, `/periode/:id`, `/transaksi`, `/investasi`, `/saham/:kode`) saat terhubung ke API `localhost:4000`.
- [ ] **Sprint 4:** Screenshot lengkap 3 skenario uji wajib (Alur Berhasil, Positive & Negative Cases, Konsistensi Dashboard sesuai seluruh data DB).
