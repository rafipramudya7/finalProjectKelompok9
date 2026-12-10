import { PrismaClient, StatusPeriode, TipeTransaksi, TipeTransaksiSaham, TujuanDanaSaham } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Memulai seed SakuSangu ke Neon PostgreSQL...');

  const kategoriSeed = [
    { nama: 'Makan & Minum', warna: '#F59E0B' },
    { nama: 'Transportasi', warna: '#3B82F6' },
    { nama: 'Kos & Utilitas', warna: '#8B5CF6' },
    { nama: 'Kuliah & Buku', warna: '#10B981' },
    { nama: 'Hiburan', warna: '#EC4899' },
    { nama: 'Kebutuhan Lainnya', warna: '#6B7280' },
  ];

  const kategoriMap = new Map<string, number>();
  for (const item of kategoriSeed) {
    const k = await prisma.kategori.upsert({
      where: { nama: item.nama },
      update: { warna: item.warna },
      create: item,
    });
    kategoriMap.set(k.nama, k.id);
  }

  const tagNames = ['wajib', 'nongkrong', 'mendadak', 'kampus', 'freelance', 'diskon'];
  const tagMap = new Map<string, number>();
  for (const nama of tagNames) {
    const t = await prisma.tag.upsert({
      where: { nama },
      update: {},
      create: { nama },
    });
    tagMap.set(t.nama, t.id);
  }

  await prisma.dompetTabungan.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      saldoCelengan: 1500000,
      saldoInvestasi: 1200000,
    },
  });

  const sahamSeed = [
    { kode: 'BBCA.JK', nama: 'Bank Central Asia Tbk', sektor: 'Perbankan', hargaTerakhir: 9850, perubahanHarian: 175, persenPerubahan: 1.81 },
    { kode: 'BBRI.JK', nama: 'Bank Rakyat Indonesia Tbk', sektor: 'Perbankan', hargaTerakhir: 4120, perubahanHarian: -130, persenPerubahan: -3.06 },
    { kode: 'BMRI.JK', nama: 'Bank Mandiri (Persero) Tbk', sektor: 'Perbankan', hargaTerakhir: 6350, perubahanHarian: 100, persenPerubahan: 1.60 },
    { kode: 'BBNI.JK', nama: 'Bank Negara Indonesia Tbk', sektor: 'Perbankan', hargaTerakhir: 5150, perubahanHarian: 50, persenPerubahan: 0.98 },
    { kode: 'TLKM.JK', nama: 'Telkom Indonesia (Persero) Tbk', sektor: 'Telekomunikasi', hargaTerakhir: 2790, perubahanHarian: -60, persenPerubahan: -2.11 },
    { kode: 'ASII.JK', nama: 'Astra International Tbk', sektor: 'Otomotif & Konglomerasi', hargaTerakhir: 5050, perubahanHarian: 75, persenPerubahan: 1.51 },
    { kode: 'UNVR.JK', nama: 'Unilever Indonesia Tbk', sektor: 'Barang Konsumsi', hargaTerakhir: 2040, perubahanHarian: -50, persenPerubahan: -2.39 },
    { kode: 'ICBP.JK', nama: 'Indofood CBP Sukses Makmur Tbk', sektor: 'Barang Konsumsi', hargaTerakhir: 11450, perubahanHarian: 150, persenPerubahan: 1.33 },
    { kode: 'INDF.JK', nama: 'Indofood Sukses Makmur Tbk', sektor: 'Barang Konsumsi', hargaTerakhir: 7600, perubahanHarian: 50, persenPerubahan: 0.66 },
    { kode: 'GOTO.JK', nama: 'GoTo Gojek Tokopedia Tbk', sektor: 'Teknologi', hargaTerakhir: 78, perubahanHarian: -2, persenPerubahan: -2.50 },
    { kode: 'ANTM.JK', nama: 'Aneka Tambang Tbk', sektor: 'Pertambangan', hargaTerakhir: 1540, perubahanHarian: 35, persenPerubahan: 2.33 },
    { kode: 'ADRO.JK', nama: 'Alamtri Resources Indonesia Tbk', sektor: 'Energi', hargaTerakhir: 2480, perubahanHarian: 40, persenPerubahan: 1.64 },
    { kode: 'PTBA.JK', nama: 'Bukit Asam Tbk', sektor: 'Energi', hargaTerakhir: 2760, perubahanHarian: 20, persenPerubahan: 0.73 },
    { kode: 'KLBF.JK', nama: 'Kalbe Farma Tbk', sektor: 'Kesehatan', hargaTerakhir: 1490, perubahanHarian: 15, persenPerubahan: 1.02 },
    { kode: 'AMRT.JK', nama: 'Sumber Alfaria Trijaya Tbk', sektor: 'Ritel', hargaTerakhir: 2940, perubahanHarian: 60, persenPerubahan: 2.08 },
  ];

  const sahamMap = new Map<string, number>();
  for (const item of sahamSeed) {
    const s = await prisma.saham.upsert({
      where: { kode: item.kode },
      update: {},
      create: {
        ...item,
        terakhirSync: new Date(),
      },
    });
    sahamMap.set(s.kode, s.id);
  }

  const portofolioSeed = [
    { kode: 'BBCA.JK', jumlahLot: 2, hargaRataRata: 9600 },
    { kode: 'BBRI.JK', jumlahLot: 5, hargaRataRata: 4300 },
    { kode: 'TLKM.JK', jumlahLot: 3, hargaRataRata: 2850 },
  ];

  for (const p of portofolioSeed) {
    const sahamId = sahamMap.get(p.kode);
    if (!sahamId) continue;
    await prisma.portofolioSaham.upsert({
      where: { sahamId },
      update: {},
      create: {
        sahamId,
        jumlahLot: p.jumlahLot,
        hargaRataRata: p.hargaRataRata,
      },
    });
  }

  const transaksiSahamCount = await prisma.transaksiSaham.count();
  if (transaksiSahamCount === 0) {
    const bbcaId = sahamMap.get('BBCA.JK')!;
    const bbriId = sahamMap.get('BBRI.JK')!;
    const tlkmId = sahamMap.get('TLKM.JK')!;

    await prisma.transaksiSaham.createMany({
      data: [
        {
          sahamId: bbcaId,
          dompetId: 1,
          tipe: TipeTransaksiSaham.BELI,
          tujuanDana: TujuanDanaSaham.SALDO_INVESTASI,
          jumlahLot: 2,
          hargaPerLembar: 9600,
          totalNominal: 1920000,
        },
        {
          sahamId: bbriId,
          dompetId: 1,
          tipe: TipeTransaksiSaham.BELI,
          tujuanDana: TujuanDanaSaham.SALDO_INVESTASI,
          jumlahLot: 5,
          hargaPerLembar: 4300,
          totalNominal: 2150000,
        },
        {
          sahamId: tlkmId,
          dompetId: 1,
          tipe: TipeTransaksiSaham.BELI,
          tujuanDana: TujuanDanaSaham.SALDO_INVESTASI,
          jumlahLot: 3,
          hargaPerLembar: 2850,
          totalNominal: 855000,
        },
      ],
    });
  }

  // Periode November 2026 (SELESAI_SURPLUS)
  const existingNov = await prisma.periodeBulanan.findUnique({
    where: { tahun_bulan: { tahun: 2026, bulan: 11 } },
  });

  if (!existingNov) {
    const nov = await prisma.periodeBulanan.create({
      data: {
        bulan: 11,
        tahun: 2026,
        sanguBulanan: 2500000,
        status: StatusPeriode.SELESAI_SURPLUS,
        sisaMasukCelengan: 450000,
        catatan: 'Periode November 2026 — Surplus masuk Celengan Rp 450.000',
        closedAt: new Date('2026-11-30T23:59:00.000Z'),
      },
    });

    const novAlokasi = await Promise.all([
      prisma.alokasiKategori.create({
        data: { periodeId: nov.id, kategoriId: kategoriMap.get('Makan & Minum')!, batasAlokasi: 1000000, terpakai: 1000000 },
      }),
      prisma.alokasiKategori.create({
        data: { periodeId: nov.id, kategoriId: kategoriMap.get('Transportasi')!, batasAlokasi: 400000, terpakai: 350000 },
      }),
      prisma.alokasiKategori.create({
        data: { periodeId: nov.id, kategoriId: kategoriMap.get('Kos & Utilitas')!, batasAlokasi: 700000, terpakai: 700000 },
      }),
      prisma.alokasiKategori.create({
        data: { periodeId: nov.id, kategoriId: kategoriMap.get('Kuliah & Buku')!, batasAlokasi: 150000, terpakai: 0 },
      }),
      prisma.alokasiKategori.create({
        data: { periodeId: nov.id, kategoriId: kategoriMap.get('Hiburan')!, batasAlokasi: 150000, terpakai: 0 },
      }),
      prisma.alokasiKategori.create({
        data: { periodeId: nov.id, kategoriId: kategoriMap.get('Kebutuhan Lainnya')!, batasAlokasi: 100000, terpakai: 0 },
      }),
    ]);

    await prisma.transaksiKeuangan.createMany({
      data: [
        {
          periodeId: nov.id,
          alokasiId: novAlokasi[0].id,
          tipe: TipeTransaksi.PENGELUARAN,
          judul: 'Katering & Makan Harian November',
          nominal: 1000000,
          tanggal: new Date('2026-11-18T12:00:00.000Z'),
          catatan: 'Makan bulan November',
          isOverBudget: false,
        },
        {
          periodeId: nov.id,
          alokasiId: novAlokasi[1].id,
          tipe: TipeTransaksi.PENGELUARAN,
          judul: 'Bensin & Ojek Kampus November',
          nominal: 350000,
          tanggal: new Date('2026-11-20T08:30:00.000Z'),
          catatan: 'Mobilitas kampus',
          isOverBudget: false,
        },
        {
          periodeId: nov.id,
          alokasiId: novAlokasi[2].id,
          tipe: TipeTransaksi.PENGELUARAN,
          judul: 'Bayar Kos & Listrik November',
          nominal: 700000,
          tanggal: new Date('2026-11-05T10:00:00.000Z'),
          catatan: 'Kos bulanan',
          isOverBudget: false,
        },
      ],
    });

    await prisma.logAktivitas.createMany({
      data: [
        {
          entitas: 'PeriodeBulanan',
          entitasId: nov.id,
          aksi: 'BUAT_PERIODE',
          detail: 'Membuat periode November 2026 dengan sangu Rp 2.500.000',
        },
        {
          entitas: 'PeriodeBulanan',
          entitasId: nov.id,
          aksi: 'AKTIFKAN_PERIODE',
          detail: 'Mengaktifkan periode November 2026 (DRAFT -> AKTIF)',
        },
        {
          entitas: 'PeriodeBulanan',
          entitasId: nov.id,
          aksi: 'TUTUP_BULAN',
          detail: 'Tutup bulan November 2026 surplus Rp 450.000 ditransfer ke saldoCelengan',
        },
      ],
    });
  }

  // Periode Desember 2026 (AKTIF)
  const existingDes = await prisma.periodeBulanan.findUnique({
    where: { tahun_bulan: { tahun: 2026, bulan: 12 } },
  });

  if (!existingDes) {
    const des = await prisma.periodeBulanan.create({
      data: {
        bulan: 12,
        tahun: 2026,
        sanguBulanan: 2500000,
        status: StatusPeriode.AKTIF,
        sisaMasukCelengan: 0,
        catatan: 'Periode aktif bulan Desember 2026',
      },
    });

    const alokasiMakan = await prisma.alokasiKategori.create({
      data: { periodeId: des.id, kategoriId: kategoriMap.get('Makan & Minum')!, batasAlokasi: 1000000, terpakai: 1050000 },
    });
    const alokasiTrans = await prisma.alokasiKategori.create({
      data: { periodeId: des.id, kategoriId: kategoriMap.get('Transportasi')!, batasAlokasi: 400000, terpakai: 240000 },
    });
    const alokasiKos = await prisma.alokasiKategori.create({
      data: { periodeId: des.id, kategoriId: kategoriMap.get('Kos & Utilitas')!, batasAlokasi: 700000, terpakai: 560000 },
    });
    const alokasiKuliah = await prisma.alokasiKategori.create({
      data: { periodeId: des.id, kategoriId: kategoriMap.get('Kuliah & Buku')!, batasAlokasi: 150000, terpakai: 100000 },
    });
    const alokasiHiburan = await prisma.alokasiKategori.create({
      data: { periodeId: des.id, kategoriId: kategoriMap.get('Hiburan')!, batasAlokasi: 150000, terpakai: 87500 },
    });
    await prisma.alokasiKategori.create({
      data: { periodeId: des.id, kategoriId: kategoriMap.get('Kebutuhan Lainnya')!, batasAlokasi: 100000, terpakai: 0 },
    });

    const txMakan1 = await prisma.transaksiKeuangan.create({
      data: {
        periodeId: des.id,
        alokasiId: alokasiMakan.id,
        tipe: TipeTransaksi.PENGELUARAN,
        judul: 'Belanja Bahan & Makan Minggu 1-2',
        nominal: 550000,
        tanggal: new Date('2026-12-03T12:30:00.000Z'),
        catatan: 'Warteg & belanja dapur',
        isOverBudget: false,
        tags: {
          create: [{ tagId: tagMap.get('wajib')! }],
        },
      },
    });

    const txMakan2 = await prisma.transaksiKeuangan.create({
      data: {
        periodeId: des.id,
        alokasiId: alokasiMakan.id,
        tipe: TipeTransaksi.PENGELUARAN,
        judul: 'Makan Malam Bareng & Kafe',
        nominal: 500000,
        tanggal: new Date('2026-12-08T19:15:00.000Z'),
        catatan: 'Melebihi batas alokasi Makan & Minum',
        isOverBudget: true,
        tags: {
          create: [{ tagId: tagMap.get('nongkrong')! }, { tagId: tagMap.get('mendadak')! }],
        },
      },
    });

    await prisma.transaksiKeuangan.create({
      data: {
        periodeId: des.id,
        alokasiId: alokasiTrans.id,
        tipe: TipeTransaksi.PENGELUARAN,
        judul: 'Isi Bensin Motor & Parkir Kampus',
        nominal: 240000,
        tanggal: new Date('2026-12-04T07:45:00.000Z'),
        catatan: 'Pertamax & parkir bulanan',
        isOverBudget: false,
        tags: {
          create: [{ tagId: tagMap.get('wajib')! }, { tagId: tagMap.get('kampus')! }],
        },
      },
    });

    await prisma.transaksiKeuangan.create({
      data: {
        periodeId: des.id,
        alokasiId: alokasiKos.id,
        tipe: TipeTransaksi.PENGELUARAN,
        judul: 'Iuran Kos, Listrik & WiFi',
        nominal: 560000,
        tanggal: new Date('2026-12-02T09:00:00.000Z'),
        catatan: 'Tagihan rutin kos',
        isOverBudget: false,
        tags: {
          create: [{ tagId: tagMap.get('wajib')! }],
        },
      },
    });

    await prisma.transaksiKeuangan.create({
      data: {
        periodeId: des.id,
        alokasiId: alokasiKuliah.id,
        tipe: TipeTransaksi.PENGELUARAN,
        judul: 'Print Modul & Fotokopi Praktikum',
        nominal: 100000,
        tanggal: new Date('2026-12-06T14:20:00.000Z'),
        catatan: 'Keperluan tugas ITS',
        isOverBudget: false,
        tags: {
          create: [{ tagId: tagMap.get('kampus')! }],
        },
      },
    });

    await prisma.transaksiKeuangan.create({
      data: {
        periodeId: des.id,
        alokasiId: alokasiHiburan.id,
        tipe: TipeTransaksi.PENGELUARAN,
        judul: 'Nonton Bioskop & Game Pass',
        nominal: 87500,
        tanggal: new Date('2026-12-07T20:00:00.000Z'),
        catatan: 'Promo akhir pekan',
        isOverBudget: false,
        tags: {
          create: [{ tagId: tagMap.get('nongkrong')! }, { tagId: tagMap.get('diskon')! }],
        },
      },
    });

    const txTambahan = await prisma.transaksiKeuangan.create({
      data: {
        periodeId: des.id,
        alokasiId: null,
        tipe: TipeTransaksi.PEMASUKAN_TAMBAHAN,
        judul: 'Freelance Desain UI',
        nominal: 300000,
        tanggal: new Date('2026-12-05T16:00:00.000Z'),
        catatan: 'Pemasukan dadakan proyek landing page',
        isOverBudget: false,
        tags: {
          create: [{ tagId: tagMap.get('freelance')! }, { tagId: tagMap.get('mendadak')! }],
        },
      },
    });

    await prisma.notifikasi.create({
      data: {
        periodeId: des.id,
        pesan: 'Alarm Over-Budget: Kategori Makan & Minum melebihi batas alokasi (Rp 1.050.000 / Rp 1.000.000)!',
        sudahDibaca: false,
      },
    });

    await prisma.logAktivitas.createMany({
      data: [
        {
          entitas: 'PeriodeBulanan',
          entitasId: des.id,
          aksi: 'BUAT_PERIODE',
          detail: 'Membuat periode Desember 2026 (auto-copy alokasi bulan sebelumnya)',
        },
        {
          entitas: 'PeriodeBulanan',
          entitasId: des.id,
          aksi: 'AKTIFKAN_PERIODE',
          detail: 'Mengaktifkan periode Desember 2026 (DRAFT -> AKTIF)',
        },
        {
          entitas: 'TransaksiKeuangan',
          entitasId: txTambahan.id,
          aksi: 'CATAT_PEMASUKAN_TAMBAHAN',
          detail: 'PeriodeDes #'+ des.id + ' - Mencatat pemasukan tambahan "Freelance Desain UI" sebesar Rp 300.000',
        },
        {
          entitas: 'TransaksiKeuangan',
          entitasId: txMakan1.id,
          aksi: 'CATAT_PENGELUARAN',
          detail: 'Mencatat pengeluaran "Belanja Bahan & Makan Minggu 1-2" sebesar Rp 550.000',
        },
        {
          entitas: 'TransaksiKeuangan',
          entitasId: txMakan2.id,
          aksi: 'CATAT_PENGELUARAN',
          detail: 'Mencatat pengeluaran OVER-BUDGET "Makan Malam Bareng & Kafe" sebesar Rp 500.000',
        },
      ],
    });
  }

  console.log('Seed SakuSangu selesai dengan sukses!');
}

main()
  .catch((err) => {
    console.error('Seed gagal:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
