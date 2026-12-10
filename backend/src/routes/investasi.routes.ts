import { Prisma, TipeTransaksiSaham, TujuanDanaSaham } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError, asyncHandler } from '../middlewares/errorHandler';
import { validate } from '../middlewares/validate';

const router = Router();

const DOMPET_SINGLETON_ID = 1;
const LEMBAR_PER_LOT = 100;

const beliSahamSchema = z.object({
  sahamId: z.coerce
    .number({ invalid_type_error: 'sahamId harus berupa angka' })
    .int('sahamId harus bilangan bulat')
    .positive('sahamId tidak valid'),
  jumlahLot: z.coerce
    .number({ invalid_type_error: 'jumlahLot harus berupa angka' })
    .int('Jumlah lot harus bilangan bulat')
    .min(1, 'Jumlah lot minimal 1'),
});

const jualSahamSchema = z.object({
  sahamId: z.coerce
    .number({ invalid_type_error: 'sahamId harus berupa angka' })
    .int('sahamId harus bilangan bulat')
    .positive('sahamId tidak valid'),
  jumlahLot: z.coerce
    .number({ invalid_type_error: 'jumlahLot harus berupa angka' })
    .int('Jumlah lot harus bilangan bulat')
    .min(1, 'Jumlah lot minimal 1'),
  tujuanDana: z
    .nativeEnum(TujuanDanaSaham, {
      errorMap: () => ({
        message: 'tujuanDana harus CELENGAN atau SALDO_INVESTASI',
      }),
    })
    .optional()
    .default(TujuanDanaSaham.CELENGAN),
});

const listTransaksiSahamQuerySchema = z.object({
  tipe: z.nativeEnum(TipeTransaksiSaham).optional(),
  sahamId: z.coerce.number().int().positive('sahamId tidak valid').optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

function round2(value: number): number {
  return Number(value.toFixed(2));
}

// GET /api/investasi/portofolio
router.get(
  '/portofolio',
  asyncHandler(async (_req, res) => {
    const items = await prisma.portofolioSaham.findMany({
      where: { jumlahLot: { gt: 0 } },
      include: { saham: true },
      orderBy: [{ saham: { kode: 'asc' } }],
    });

    const data = items.map((item) => {
      const nilaiPasar = round2(item.jumlahLot * LEMBAR_PER_LOT * item.saham.hargaTerakhir);
      const modalAwal = round2(item.jumlahLot * LEMBAR_PER_LOT * item.hargaRataRata);
      const profitLossRp = round2(nilaiPasar - modalAwal);
      const profitLossPersen = modalAwal > 0 ? round2((profitLossRp / modalAwal) * 100) : 0;
      const isMerah = item.saham.persenPerubahan < 0;

      return {
        id: item.id,
        sahamId: item.sahamId,
        jumlahLot: item.jumlahLot,
        hargaRataRata: item.hargaRataRata,
        updatedAt: item.updatedAt,
        saham: item.saham,
        nilaiPasar,
        modalAwal,
        profitLossRp,
        profitLossPersen,
        isMerah,
      };
    });

    res.json({
      success: true,
      message: 'Portofolio saham berhasil diambil',
      data,
    });
  })
);

// POST /api/investasi/beli
router.post(
  '/beli',
  validate({ body: beliSahamSchema }),
  asyncHandler(async (req, res) => {
    const { sahamId, jumlahLot } = req.body as z.infer<typeof beliSahamSchema>;

    const result = await prisma.$transaction(async (tx) => {
      const saham = await tx.saham.findUnique({ where: { id: sahamId } });
      if (!saham) {
        throw new AppError(404, 'NOT_FOUND', 'Saham tidak ditemukan');
      }

      if (saham.hargaTerakhir <= 0) {
        throw new AppError(
          400,
          'INVALID_STOCK_PRICE',
          `Harga saham ${saham.kode} tidak valid untuk melakukan pembelian`
        );
      }

      const dompet = await tx.dompetTabungan.upsert({
        where: { id: DOMPET_SINGLETON_ID },
        update: {},
        create: {
          id: DOMPET_SINGLETON_ID,
          saldoCelengan: 0,
          saldoInvestasi: 0,
        },
      });

      const hargaPerLot = LEMBAR_PER_LOT * saham.hargaTerakhir;
      const totalNominal = round2(jumlahLot * hargaPerLot);

      if (totalNominal > dompet.saldoInvestasi) {
        const maxLot = Math.floor(dompet.saldoInvestasi / hargaPerLot);
        throw new AppError(
          400,
          'INSUFFICIENT_BALANCE',
          'Saldo investasi tidak mencukupi',
          [
            {
              field: 'jumlahLot',
              message: `Maksimal lot yang dapat dibeli adalah ${maxLot}`,
            },
          ]
        );
      }

      const updatedDompet = await tx.dompetTabungan.update({
        where: { id: DOMPET_SINGLETON_ID },
        data: {
          saldoInvestasi: { decrement: totalNominal },
        },
      });

      const existingPortofolio = await tx.portofolioSaham.findUnique({
        where: { sahamId },
      });

      const lotLama = existingPortofolio?.jumlahLot ?? 0;
      const avgLama = lotLama > 0 ? existingPortofolio!.hargaRataRata : 0;
      const totalLotBaru = lotLama + jumlahLot;
      const hargaRataRataBaru = round2(
        (lotLama * avgLama + jumlahLot * saham.hargaTerakhir) / totalLotBaru
      );

      const updatedPortofolio = await tx.portofolioSaham.upsert({
        where: { sahamId },
        update: {
          jumlahLot: totalLotBaru,
          hargaRataRata: hargaRataRataBaru,
        },
        create: {
          sahamId,
          jumlahLot: totalLotBaru,
          hargaRataRata: hargaRataRataBaru,
        },
        include: { saham: true },
      });

      const transaksi = await tx.transaksiSaham.create({
        data: {
          sahamId,
          dompetId: DOMPET_SINGLETON_ID,
          tipe: TipeTransaksiSaham.BELI,
          tujuanDana: TujuanDanaSaham.SALDO_INVESTASI,
          jumlahLot,
          hargaPerLembar: saham.hargaTerakhir,
          totalNominal,
        },
        include: { saham: true },
      });

      await tx.logAktivitas.create({
        data: {
          entitas: 'TransaksiSaham',
          entitasId: transaksi.id,
          aksi: 'BELI_SAHAM',
          detail: `Beli ${jumlahLot} lot ${saham.kode} @ Rp ${saham.hargaTerakhir.toLocaleString('id-ID')} (total Rp ${totalNominal.toLocaleString('id-ID')}) menggunakan Saldo Investasi`,
        },
      });

      return {
        transaksi,
        portofolio: updatedPortofolio,
        dompet: updatedDompet,
      };
    });

    res.status(201).json({
      success: true,
      message: `Berhasil membeli ${result.transaksi.jumlahLot} lot ${result.transaksi.saham.kode}`,
      data: result,
    });
  })
);

// POST /api/investasi/jual
router.post(
  '/jual',
  validate({ body: jualSahamSchema }),
  asyncHandler(async (req, res) => {
    const { sahamId, jumlahLot, tujuanDana } = req.body as z.infer<typeof jualSahamSchema>;

    const result = await prisma.$transaction(async (tx) => {
      const saham = await tx.saham.findUnique({ where: { id: sahamId } });
      if (!saham) {
        throw new AppError(404, 'NOT_FOUND', 'Saham tidak ditemukan');
      }

      const portofolio = await tx.portofolioSaham.findUnique({
        where: { sahamId },
      });

      if (!portofolio || portofolio.jumlahLot < jumlahLot) {
        const lotDimiliki = portofolio?.jumlahLot ?? 0;
        throw new AppError(
          400,
          'INSUFFICIENT_LOT',
          lotDimiliki === 0
            ? `Anda belum memiliki saham ${saham.kode} di portofolio`
            : `Jumlah lot ${saham.kode} tidak mencukupi untuk dijual`,
          [
            {
              field: 'jumlahLot',
              message: `Maksimal lot ${saham.kode} yang dapat dijual adalah ${lotDimiliki}`,
            },
          ]
        );
      }

      const totalNominal = round2(jumlahLot * LEMBAR_PER_LOT * saham.hargaTerakhir);
      const sisaLot = portofolio.jumlahLot - jumlahLot;

      const updatedPortofolio = await tx.portofolioSaham.update({
        where: { sahamId },
        data: {
          jumlahLot: sisaLot,
          ...(sisaLot === 0 ? { hargaRataRata: 0 } : {}),
        },
        include: { saham: true },
      });

      const isKeCelengan = tujuanDana === TujuanDanaSaham.CELENGAN;
      const updatedDompet = await tx.dompetTabungan.upsert({
        where: { id: DOMPET_SINGLETON_ID },
        update: isKeCelengan
          ? { saldoCelengan: { increment: totalNominal } }
          : { saldoInvestasi: { increment: totalNominal } },
        create: {
          id: DOMPET_SINGLETON_ID,
          saldoCelengan: isKeCelengan ? totalNominal : 0,
          saldoInvestasi: isKeCelengan ? 0 : totalNominal,
        },
      });

      const transaksi = await tx.transaksiSaham.create({
        data: {
          sahamId,
          dompetId: DOMPET_SINGLETON_ID,
          tipe: TipeTransaksiSaham.JUAL,
          tujuanDana,
          jumlahLot,
          hargaPerLembar: saham.hargaTerakhir,
          totalNominal,
        },
        include: { saham: true },
      });

      await tx.logAktivitas.create({
        data: {
          entitas: 'TransaksiSaham',
          entitasId: transaksi.id,
          aksi: 'JUAL_SAHAM',
          detail: `Jual ${jumlahLot} lot ${saham.kode} @ Rp ${saham.hargaTerakhir.toLocaleString('id-ID')} (total Rp ${totalNominal.toLocaleString('id-ID')}) masuk ke ${
            isKeCelengan ? 'Saldo Celengan' : 'Saldo Investasi'
          }`,
        },
      });

      return {
        transaksi,
        portofolio: updatedPortofolio,
        dompet: updatedDompet,
      };
    });

    res.status(201).json({
      success: true,
      message:
        tujuanDana === TujuanDanaSaham.CELENGAN
          ? `Berhasil menjual ${result.transaksi.jumlahLot} lot ${result.transaksi.saham.kode}; dana masuk ke Celengan`
          : `Berhasil menjual ${result.transaksi.jumlahLot} lot ${result.transaksi.saham.kode}; dana masuk ke Saldo Investasi`,
      data: result,
    });
  })
);

// GET /api/investasi/transaksi
router.get(
  '/transaksi',
  validate({ query: listTransaksiSahamQuerySchema }),
  asyncHandler(async (req, res) => {
    const { tipe, sahamId, page, limit } = req.query as unknown as z.infer<
      typeof listTransaksiSahamQuerySchema
    >;

    const where: Prisma.TransaksiSahamWhereInput = {};
    if (tipe) where.tipe = tipe;
    if (sahamId) where.sahamId = sahamId;

    const [total, items] = await Promise.all([
      prisma.transaksiSaham.count({ where }),
      prisma.transaksiSaham.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: { saham: true },
      }),
    ]);

    res.json({
      success: true,
      message: 'Riwayat transaksi saham berhasil diambil',
      data: items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  })
);

export default router;
