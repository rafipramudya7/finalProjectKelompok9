import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { StatusPeriode } from '@prisma/client';

const router = Router();

router.get('/summary', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const periodeAktifRaw = await prisma.periodeBulanan.findFirst({
      where: { status: StatusPeriode.AKTIF },
      include: {
        alokasi: {
          include: { kategori: true },
          orderBy: { id: 'asc' },
        },
        transaksi: {
          select: {
            tipe: true,
            nominal: true,
          },
        },
      },
    });

    let periodeAktif = null;
    if (periodeAktifRaw) {
      const totalPemasukanTambahan = periodeAktifRaw.transaksi
        .filter((t) => t.tipe === 'PEMASUKAN_TAMBAHAN')
        .reduce((sum, t) => sum + t.nominal, 0);

      const totalPengeluaran = periodeAktifRaw.transaksi
        .filter((t) => t.tipe === 'PENGELUARAN')
        .reduce((sum, t) => sum + t.nominal, 0);

      const danaTersedia = periodeAktifRaw.sanguBulanan + totalPemasukanTambahan;
      const sisaDana = danaTersedia - totalPengeluaran;

      const alokasiProgress = periodeAktifRaw.alokasi.map((item) => {
        const persenTerpakai =
          item.batasAlokasi > 0
            ? Number(((item.terpakai / item.batasAlokasi) * 100).toFixed(2))
            : item.terpakai > 0
              ? 100
              : 0;

        return {
          alokasiId: item.id,
          kategoriNama: item.kategori.nama,
          warna: item.kategori.warna,
          batasAlokasi: item.batasAlokasi,
          terpakai: item.terpakai,
          persenTerpakai,
          isOverBudget: item.terpakai > item.batasAlokasi,
        };
      });

      periodeAktif = {
        id: periodeAktifRaw.id,
        bulan: periodeAktifRaw.bulan,
        tahun: periodeAktifRaw.tahun,
        sanguBulanan: periodeAktifRaw.sanguBulanan,
        totalPemasukanTambahan,
        totalPengeluaran,
        sisaDana,
        alokasiProgress,
      };
    }

    const dompetRaw = await prisma.dompetTabungan.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        saldoCelengan: 0,
        saldoInvestasi: 0,
      },
    });

    const [semuaSaham, semuaPortofolio] = await Promise.all([
      prisma.saham.findMany({
        orderBy: { kode: 'asc' },
      }),
      prisma.portofolioSaham.findMany({
        where: { jumlahLot: { gt: 0 } },
        include: { saham: true },
        orderBy: { id: 'asc' },
      }),
    ]);

    const portofolioMap = new Map<number, number>();
    semuaPortofolio.forEach((p) => {
      portofolioMap.set(p.sahamId, p.jumlahLot);
    });

    const sahamMerahHariIni = semuaSaham
      .filter((s) => s.persenPerubahan < 0)
      .map((s) => {
        const jumlahLot = portofolioMap.get(s.id) ?? 0;
        return {
          sahamId: s.id,
          kode: s.kode,
          nama: s.nama,
          hargaTerakhir: s.hargaTerakhir,
          perubahanHarian: s.perubahanHarian,
          persenPerubahan: s.persenPerubahan,
          dimilikiDiPortofolio: jumlahLot > 0,
          jumlahLot,
        };
      })
      .sort((a, b) => Number(b.dimilikiDiPortofolio) - Number(a.dimilikiDiPortofolio));

    let totalNilaiPortofolio = 0;
    const portofolioSahamAktif = semuaPortofolio.map((p) => {
      const lembar = p.jumlahLot * 100;
      const nilaiPasar = lembar * p.saham.hargaTerakhir;
      const modalAwal = lembar * p.hargaRataRata;
      const profitLossRp = nilaiPasar - modalAwal;
      const profitLossPersen =
        modalAwal > 0 ? Number(((profitLossRp / modalAwal) * 100).toFixed(2)) : 0;

      totalNilaiPortofolio += nilaiPasar;

      return {
        sahamId: p.sahamId,
        kode: p.saham.kode,
        nama: p.saham.nama,
        jumlahLot: p.jumlahLot,
        hargaTerakhir: p.saham.hargaTerakhir,
        hargaRataRata: p.hargaRataRata,
        nilaiPasar,
        persenPerubahan: p.saham.persenPerubahan,
        profitLossRp,
        profitLossPersen,
      };
    });

    const groupStatus = await prisma.periodeBulanan.groupBy({
      by: ['status'],
      _count: { _all: true },
    });

    const semuaStatus: StatusPeriode[] = [
      StatusPeriode.DRAFT,
      StatusPeriode.AKTIF,
      StatusPeriode.SELESAI_SURPLUS,
      StatusPeriode.SELESAI_DEFISIT,
      StatusPeriode.DIBATALKAN,
    ];

    const rekapPeriodePerStatus = semuaStatus.map((status) => {
      const found = groupStatus.find((g) => g.status === status);
      return {
        status,
        jumlah: found ? found._count._all : 0,
      };
    });

    const notifikasiOverBudgetBelumDibaca = await prisma.notifikasi.findMany({
      where: { sudahDibaca: false },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        pesan: true,
        createdAt: true,
      },
    });

    const sahamUntukGrafik =
      portofolioSahamAktif.length > 0
        ? semuaSaham.filter((s) => portofolioMap.has(s.id))
        : semuaSaham.slice(0, 5);

    const grafikSahamBulanIni = sahamUntukGrafik.map((s) => {
      const hargaKemarin = Math.max(50, s.hargaTerakhir - s.perubahanHarian);
      const now = new Date();
      const offsets = [-25, -20, -15, -10, -5, -1, 0];
      const factors = [0.97, 0.99, 0.98, 1.01, 0.995, 1.0, 1.0];

      const points = offsets.map((dayOffset, idx) => {
        const d = new Date(now);
        d.setDate(now.getDate() + dayOffset);
        const tanggal = d.toISOString().slice(0, 10);
        const harga =
          idx === offsets.length - 1
            ? s.hargaTerakhir
            : Math.round(hargaKemarin * factors[idx]);
        return { tanggal, harga };
      });

      return {
        kode: s.kode,
        nama: s.nama,
        persenPerubahan: s.persenPerubahan,
        points,
      };
    });

    return res.json({
      success: true,
      message: 'Ringkasan dashboard berhasil dimuat',
      data: {
        lastUpdated: new Date().toISOString(),
        adaSahamMerah: sahamMerahHariIni.length > 0,
        sahamMerahHariIni,
        portofolioSahamAktif,
        periodeAktif,
        dompet: {
          saldoCelengan: dompetRaw.saldoCelengan,
          saldoInvestasi: dompetRaw.saldoInvestasi,
          totalNilaiPortofolio,
        },
        rekapPeriodePerStatus,
        notifikasiOverBudgetBelumDibaca,
        grafikSahamBulanIni,
      },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;