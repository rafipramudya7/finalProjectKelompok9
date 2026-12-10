# Panduan Desain Frontend & Brief Asset Visual — SakuSangu

Dokumen ini menjadi pedoman visual khusus untuk seluruh tim agar seluruh halaman React di `frontend/` memiliki tampilan yang **selaras 100%**, hangat, bersih, keemasan, mudah dibaca, serta konsisten memakai kumpulan asset pixel di folder **`./assets/`**. (Lihat juga rincian interaksi halaman di **[PAGE_FEATURES.md](./PAGE_FEATURES.md)**.)

> **Konsep Utama: "Warm Cream & Golden Pixel Finance"**  
> - **Tanpa glassmorphism / tanpa latar gelap / tanpa blur berat.**  
> - Latar belakang **krem hangat (`#FAF5E8`)**, kartu **putih bersih (`#FFFFFF`)** dan **ivory keemasan (`#FFFDF4`)** dengan border pasir tipis (`#E7DCC6`).  
> - Warna **emas (`#F5B700` / `#FFD700`)** untuk tombol aksi & Celengan, **hijau segar (`#16A34A` / `#84CC16`)** untuk profit & anggaran aman, serta **merah menyala (`#DC2626`)** untuk alarm saham turun & over-budget.  
> - Dipercantik **16-bit Pixel Art** bergaris luar cokelat hangat (*warm brown outline*) untuk maskot & ikon utama.

---

## 1. Acuan Mockup 4 Halaman Utama (`./assets/mockups/`)

Gunakan gambar mockup berikut sebagai referensi tata letak (*layout*), jarak antar kartu, dan hierarki informasi tiap halaman:

| Halaman | Pemilik | Mockup Acuan | Catatan Layout & Penyesuaian Final |
|---|---|---|---|
| **1. Dashboard Monitoring (`/`)** | Anggota 5 | ![Dashboard](./assets/mockups/01-dashboard.jpg) | • **Paling Atas:** Banner Merah Menyala (hanya tampil jika `adaSahamMerah === true`).<br>• **Hero Card Ivory:** Sisa sangu bulan aktif di kiri, maskot pixel Celengan + Semanggi + Peti di kanan.<br>• **3 KPI Cards:** Saldo Celengan, Saldo Investasi, & **Kartu Saldo Saham yang bisa digeser (`< >`)** sesuai saham yang dipegang.<br>• **Bawah Kiri:** **Diagram Lingkaran (Pie/Donut Chart)** alokasi anggaran bulan aktif.<br>• **Bawah Kanan:** Grafik Saham `stepAfter` yang **otomatis mengikuti saham yang dipilih/digeser** + badge `Auto-Update 10s`. |
| **2. Periode & Edit Alokasi (`/periode/:id`)** | Anggota 1 (Lead) | ![Periode](./assets/mockups/02-periode-alokasi.jpg) | • **Header Ivory:** Nama bulan + badge status (`AKTIF`), stepper 3 tahap (`DRAFT → AKTIF → SELESAI`), ringkasan Sangu/Tambahan/Sisa, & tombol CTA emas `Tutup Bulan → Celengan`.<br>• **Kartu Tengah:** Edit nominal `batasAlokasi` per kategori di tengah bulan lengkap dengan RPG HP Bar realisasi (`BudgetHpBar`).<br>• **Kartu Bawah:** Riwayat **Audit Log per bulan** (`GET /api/logs?periodeId=:id`). |
| **3. Daftar & Form Transaksi (`/transaksi`)** | Anggota 2 | ![Transaksi](./assets/mockups/03-transaksi.jpg) | • **Toolbar Atas:** Search box, filter (periode, tipe, kategori, tag), toggle `Over-Budget`, & dropdown urutkan.<br>• **Kiri (65%):** Tabel/list transaksi dengan ikon pixel, chip multi-tag `#...`, badge `OVER BUDGET` merah, nominal `tabular-nums`, & pagination.<br>• **Kanan (35%) + Modal `+ Catat Transaksi`:** Form cepat dengan tab **`Pengeluaran`** & **`Pemasukan Dadakan / Tambahan`**, dropdown dari API, & multi-select tag pills. |
| **4. Celengan, Investasi & Detail Saham (`/investasi`, `/saham/:kode`)** | Anggota 3 (`/investasi`) & Anggota 4 (`/saham/:kode`) | ![Investasi](./assets/mockups/04-celengan-investasi.jpg) | • **Kartu Atas:** 2 box dompet (`Saldo Celengan` ↔ `Saldo Investasi`) + panah tukar & form transfer cepat.<br>• **Kiri:** List Portofolio Saham IDX dengan badge hijau/merah & tombol emas `Jual → Celengan`, plus form `Beli Saham IDX`.<br>• **Kanan & `/saham/:kode`:** Grafik harga 1 bulan terakhir (`SahamChart` `stepAfter`) + tombol `Sync Harga IDX`. |

---

## 2. Katalog Asset Pixel & Brief Pemakaian (`./assets/sprites/`)

Saat memakai file `.jpg` atau `.png` di folder `frontend/public/assets/sprites/` (salin folder `assets/sprites` ke `frontend/public/assets/sprites/` saat setup proyek), **wajib gunakan dua class Tailwind ini** pada tag `<img>`:

```tsx
<img
  src="/assets/sprites/celengan-babi.jpg"
  alt="Celengan Babi Emas"
  className="w-12 h-12 object-contain mix-blend-multiply [image-rendering:pixelated]"
/>
```
> **Kenapa `mix-blend-multiply` dan `[image-rendering:pixelated]`?**  
> - `mix-blend-multiply` membuat latar belakang putih/krem pada file gambar **otomatis transparan menyatu** di atas kartu putih (`#FFFFFF`) maupun kartu ivory (`#FFFDF4`)!  
> - `[image-rendering:pixelated]` menjaga piksel 16-bit tetap **tajam dan kotak-kotak rapi** (tidak buram saat diperbesar).

### Daftar Sprite Resmi & Penempatannya

| Preview | File Asset | Makna & Peran Visual | Lokasi Pemakaian Wajib | Ukuran Saran |
|---|---|---|---|---|
| ![Hero Scene](./assets/sprites/hero-celengan-scene.png) | `hero-celengan-scene.png` | **Ilustrasi Utama SakuSangu** (Semanggi dalam pot + Babi Emas + Koin + Peti Harta) | • Sisi kanan **Hero Card Dashboard** (`/`)<br>• Ilustrasi **Empty State** saat belum ada periode/data | `h-28 md:h-36 w-auto` |
| ![Celengan Babi](./assets/sprites/celengan-babi.jpg) | `celengan-babi.jpg` | **Celengan Babi Emas** (simbol tabungan & sisa uang akhir bulan) | • Kartu KPI **Saldo Celengan** (`/`)<br>• Box kiri **Saldo Celengan** (`/investasi`)<br>• Ikon kecil di tombol **`Tutup Bulan → Celengan`** (`/periode/:id`) | `w-10 h-10` (KPI) / `w-14 h-14` (Wallet) / `w-5 h-5` (Tombol) |
| ![Peti Harta](./assets/sprites/peti-harta.jpg) | `peti-harta.jpg` | **Peti Harta Karun Emas** (simbol brankas dana siap investasi) | • Kartu KPI **Saldo Investasi** (`/`)<br>• Box kanan **Saldo Investasi** (`/investasi`) | `w-10 h-10` (KPI) / `w-14 h-14` (Wallet) |
| ![Semanggi Pot](./assets/sprites/semanggi-pot.jpg) | `semanggi-pot.jpg` | **Daun Semanggi Keberuntungan + Koin** (simbol pertumbuhan aset & saham) | • Kartu KPI **Portofolio Saham IDX** (`/`)<br>• Header kartu **Grafik 1 Bulan Saham** (`/investasi` & `/saham/:kode`) | `w-10 h-10` / `w-8 h-8` |
| ![Koin Emas](./assets/sprites/koin-emas.jpg) | `koin-emas.jpg` | **Tumpukan Koin Emas** (simbol pemasukan & identitas SakuSangu) | • **Logo Navbar** di sebelah tulisan `SakuSangu` (semua halaman)<br>• Ikon baris transaksi bertipe **`PEMASUKAN_TAMBAHAN`** (`/transaksi`) | `w-8 h-8` (Logo) / `w-7 h-7` (List) |
| ![Alarm Merah](./assets/sprites/alarm-merah.jpg) | `alarm-merah.jpg` | **Lonceng Alarm Merah** (simbol peringatan darurat keuangan) | • **Banner Merah Menyala** saham turun (`/`)<br>• Indikator kategori **Over-Budget (>100%)** di Alokasi Anggaran & daftar notifikasi | `w-7 h-7` (Banner) / `w-5 h-5` (Bar) |

### Brief Asset Tambahan (Untuk Kategori Pengeluaran)
Untuk 6 ikon kategori di halaman `/periode/:id` dan `/transaksi` (*Makan & Minum*, *Transportasi*, *Kos & Utilitas*, *Kuliah & Buku*, *Hiburan*, *Kebutuhan Lainnya*):
- Boleh memakai package **`pixelarticons-react`** atau SVG pixel sederhana **16×16 / 24×24** bergaris luar cokelat gelap (`#4A2C11`) agar senada dengan sprite di atas.
- Hindari mencampur ikon 3D mengkilap atau ilustrasi kartun vektor melengkung agar identitas **16-bit pixel hangat** tetap konsisten di seluruh halaman.

---

## 3. Design System & Token Tailwind CSS Wajib

### A. Palet Warna Resmi
| Elemen UI | Kode Warna | Class Tailwind Standar |
|---|---|---|
| **Latar Halaman (Warm Cream)** | `#FAF5E8` | `bg-[#FAF5E8]` |
| **Kartu Standar (Putih Hangat)** | `#FFFFFF` | `bg-white border border-[#E7DCC6] rounded-2xl shadow-sm` |
| **Kartu Hero / Wallet (Ivory)** | `#FFFDF4` | `bg-[#FFFDF4] border border-[#EBD89B] rounded-2xl` |
| **Navbar Sticky Atas** | `#FFFFFF` | `bg-white border-b border-[#E7DCC6]` |
| **Teks Utama & Sekunder** | `#231F1A` / `#6B6257` | `text-[#231F1A]` / `text-[#6B6257]` |
| **Tombol Utama Emas (CTA)** | `#F5B700` → `#E5A800` | `bg-[#F5B700] hover:bg-[#E5A800] text-[#231F1A] font-semibold rounded-xl` |
| **Nav Link Aktif** | `#FEF3C7` | `bg-[#FEF3C7] text-[#92400E] font-semibold rounded-xl px-3.5 py-1.5` |
| **Hijau Profit / Aman** | `#16A34A` / `#DCFCE7` | `text-[#16A34A]` · badge: `bg-[#DCFCE7] text-[#15803D]` |
| **Lime / Semanggi Aman** | `#84CC16` | `bg-[#84CC16]` (untuk bar kategori penggunaan rendah/aman) |
| **Amber Peringatan (80%–100%)** | `#F59E0B` | `bg-[#F59E0B]` / `text-[#B45309]` |
| **Merah Menyala (Saham Turun / Over-Budget)** | `#DC2626` / `#FEE2E2` | banner: `bg-[#DC2626] text-white` · badge: `bg-[#FEE2E2] text-[#DC2626]` |

### B. Aturan Tipografi & Angka
1. Tambahkan font **`Plus Jakarta Sans`** di `frontend/index.html` (Google Fonts).
2. **Wajib** pasang class **`tabular-nums`** pada setiap nominal uang (`Rp 1.500.000`) dan persentase (`-3.06%`, `105%`) agar seluruh kolom angka sejajar rapi vertikal.

---

## 4. Snippet Komponen Siap Pakai (Selaras Antar Anggota 4 & 5)

### A. Banner Merah Menyala (`RedAlertBanner.tsx` — Anggota 5)
Banner ini wajib muncul **paling atas di Dashboard** begitu halaman dibuka apabila `data.adaSahamMerah === true`:
```tsx
export function RedAlertBanner({ sahamMerah }: { sahamMerah: SahamMerahItem[] }) {
  if (sahamMerah.length === 0) return null;

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-red-300 bg-[#DC2626] px-5 py-3.5 text-white shadow-md animate-pulse"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/95 p-1">
          <img
            src="/assets/sprites/alarm-merah.jpg"
            alt="Alarm Saham Merah"
            className="h-7 w-7 object-contain mix-blend-multiply [image-rendering:pixelated]"
          />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-red-100">
            Alarm Saham Merah Hari Ini
          </p>
          <p className="text-sm font-semibold tabular-nums">
            {sahamMerah
              .map((s) => `${s.kode} ${s.persenPerubahan.toFixed(2)}%`)
              .join('  ·  ')}
          </p>
        </div>
      </div>
      <Link
        to="/investasi"
        className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-red-50"
      >
        Cek Portofolio →
      </Link>
    </div>
  );
}
```

### B. RPG Segmented HP Budget Bar (`BudgetHpBar.tsx` — Dipakai di Dashboard & Periode)
```tsx
export function BudgetHpBar({ persen }: { persen: number }) {
  const totalSegmen = 20;
  const terisi = Math.min(totalSegmen, Math.round((persen / 100) * totalSegmen));

  const warnaSegmen =
    persen > 100
      ? 'bg-[#DC2626]'
      : persen >= 80
        ? 'bg-[#F59E0B]'
        : persen >= 50
          ? 'bg-[#16A34A]'
          : 'bg-[#84CC16]';

  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-1 gap-1 rounded-lg bg-[#F3EAD8] p-1">
        {Array.from({ length: totalSegmen }).map((_, idx) => (
          <span
            key={idx}
            className={`h-3 flex-1 rounded-[2px] transition-colors ${
              idx < terisi ? warnaSegmen : 'bg-[#E7DCC6]/60'
            }`}
          />
        ))}
      </div>
      <span
        className={`w-14 text-right text-sm font-bold tabular-nums ${
          persen > 100 ? 'text-[#DC2626]' : 'text-[#231F1A]'
        }`}
      >
        {Math.round(persen)}%
      </span>
    </div>
  );
}
```

### C. Diagram Lingkaran Alokasi di Dashboard (`AlokasiPieChart.tsx` — Anggota 5)
Khusus di halaman **Dashboard (`/`)**, tampilkan realisasi anggaran dalam bentuk **Diagram Lingkaran (Donut Chart)** Recharts, sedangkan di halaman `/periode/:id` gunakan `BudgetHpBar.tsx`:
```tsx
<PieChart width={280} height={240}>
  <Pie
    data={alokasiProgress}
    dataKey="terpakai"
    nameKey="kategoriNama"
    innerRadius={55}
    outerRadius={90}
    paddingAngle={3}
  >
    {alokasiProgress.map((item) => (
      <Cell
        key={item.alokasiId}
        fill={item.isOverBudget ? '#DC2626' : item.warna}
      />
    ))}
  </Pie>
  <Tooltip formatter={(val: number) => `Rp ${val.toLocaleString('id-ID')}`} />
</PieChart>
```

### D. Grafik Tangga Saham 8-Bit di Recharts (`SahamChart.tsx` — Anggota 4)
```tsx
<AreaChart data={points}>
  <CartesianGrid strokeDasharray="3 3" stroke="#EFE6D5" />
  <XAxis dataKey="tanggal" tick={{ fontSize: 12, fill: '#6B6257' }} />
  <YAxis tick={{ fontSize: 12, fill: '#6B6257' }} domain={['auto', 'auto']} />
  <Tooltip />
  <Area
    type="stepAfter"
    dataKey="harga"
    stroke={isMerah ? '#DC2626' : '#16A34A'}
    strokeWidth={2.5}
    fill={isMerah ? '#FEE2E2' : '#DCFCE7'}
  />
</AreaChart>
```

### E. Aturan 4 Kondisi UI (Loading, Empty, Error, Validation)
- **Loading State:** Gunakan kartu putih dengan blok `animate-pulse bg-[#EFE6D5] rounded-xl` (jangan layar kosong putih).
- **Empty State:** Tampilkan kartu `#FFFDF4` berisi `hero-celengan-scene.png` (`opacity-80`), judul ramah (*"Belum ada transaksi di filter ini"*), dan tombol CTA emas.
- **Error & Validasi API:** Tampilkan banner kotak merah lembut (`bg-[#FEE2E2] border border-red-300 text-[#991B1B] rounded-xl p-3`) untuk `error.message` serta tampilkan pesan error spesifik di bawah input sesuai `error.errors[].field` dari backend Express.

---

## 5. Checklist Keselarasan Sebelum Merge (Seluruh 5 Anggota)

- [ ] Seluruh halaman dibungkus `Layout.tsx` dengan latar `bg-[#FAF5E8]` dan navbar putih `#FFFFFF`.
- [ ] Semua kartu menggunakan `rounded-2xl border border-[#E7DCC6]` (tidak ada efek kaca `backdrop-blur` atau tema gelap).
- [ ] Semua gambar sprite memakai `mix-blend-multiply [image-rendering:pixelated]`.
- [ ] Semua nominal Rupiah diformat `new Intl.NumberFormat('id-ID')` dan diberi class `tabular-nums`.
- [ ] Kondisi Loading, Empty, Error, dan Validasi API sudah diuji di setiap halaman.
- [ ] Screenshot hasil uji halaman sudah disimpan ke `dokumentasi/sprint-3/` atau `sprint-4/`.
