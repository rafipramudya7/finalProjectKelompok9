import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError, asyncHandler } from '../middlewares/errorHandler';
import { validate } from '../middlewares/validate';
import {
  fetchYahooPrice,
  getSahamHistory,
  normalizeKode,
  syncSahamPrices,
} from '../services/yahooFinance.service';

const router = Router();

const listQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
});

const createSahamSchema = z.object({
  kode: z.string().trim().min(1, 'Kode saham wajib diisi').max(15),
});

const syncQuerySchema = z.object({
  force: z.enum(['true', 'false']).default('false'),
});

const sahamParamsSchema = z.object({
  kode: z.string().trim().min(1).max(15),
});

const historyQuerySchema = z.object({
  range: z.enum(['1mo']).default('1mo'),
});

const simulationSchema = z.object({
  persenPerubahan: z.number().finite().min(-99.99),
});

router.get(
  '/',
  validate({ query: listQuerySchema }),
  asyncHandler(async (req, res) => {
    const { search } = req.query as z.infer<typeof listQuerySchema>;
    const stocks = await prisma.saham.findMany({
      where: search
        ? {
            OR: [
              { kode: { contains: search, mode: 'insensitive' } },
              { nama: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { kode: 'asc' },
    });

    res.json({
      success: true,
      message: 'Daftar saham berhasil dimuat',
      data: stocks,
    });
  })
);

router.post(
  '/',
  validate({ body: createSahamSchema }),
  asyncHandler(async (req, res) => {
    const { kode: rawKode } = req.body as z.infer<typeof createSahamSchema>;
    const kode = normalizeKode(rawKode);
    const existing = await prisma.saham.findUnique({ where: { kode } });

    if (existing) {
      throw new AppError(409, 'DUPLICATE_ENTRY', `Saham ${kode} sudah terdaftar`);
    }

    let quote;
    try {
      quote = await fetchYahooPrice(kode);
    } catch (error) {
      console.warn(`Gagal memvalidasi ticker ${kode} ke Yahoo Finance.`, error);
      throw new AppError(
        502,
        'YAHOO_FINANCE_UNAVAILABLE',
        'Yahoo Finance tidak dapat dihubungi untuk memvalidasi kode saham'
      );
    }

    if (!quote) {
      throw new AppError(404, 'INVALID_TICKER', `Kode saham ${kode} tidak ditemukan di Yahoo Finance`);
    }

    const created = await prisma.saham.create({
      data: {
        kode,
        ...quote,
        terakhirSync: new Date(),
      },
    });

    res.status(201).json({
      success: true,
      message: `Saham ${kode} berhasil ditambahkan`,
      data: created,
    });
  })
);

router.post(
  '/sync',
  validate({ query: syncQuerySchema }),
  asyncHandler(async (req, res) => {
    const { force } = req.query as z.infer<typeof syncQuerySchema>;
    const result = await syncSahamPrices(force === 'true');

    res.json({
      success: true,
      message: 'Sinkronisasi harga saham selesai',
      data: result,
    });
  })
);

router.get(
  '/:kode/histori',
  validate({ params: sahamParamsSchema, query: historyQuerySchema }),
  asyncHandler(async (req, res) => {
    const { kode: rawKode } = req.params as z.infer<typeof sahamParamsSchema>;
    const kode = normalizeKode(rawKode);
    const history = await getSahamHistory(kode);

    res.json({
      success: true,
      message: 'Histori harga saham berhasil dimuat',
      data: history,
    });
  })
);

router.post(
  '/:kode/simulasi',
  validate({ params: sahamParamsSchema, body: simulationSchema }),
  asyncHandler(async (req, res) => {
    const { kode: rawKode } = req.params as z.infer<typeof sahamParamsSchema>;
    const { persenPerubahan } = req.body as z.infer<typeof simulationSchema>;
    const kode = normalizeKode(rawKode);
    const stock = await prisma.saham.findUnique({ where: { kode } });

    if (!stock) {
      throw new AppError(404, 'NOT_FOUND', `Saham ${kode} tidak ditemukan`);
    }

    const perubahanHarian = stock.hargaTerakhir * (persenPerubahan / 100);
    const hargaTerakhir = Math.round(stock.hargaTerakhir + perubahanHarian);
    if (hargaTerakhir < 1 || !Number.isFinite(hargaTerakhir)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Persentase simulasi menghasilkan harga yang tidak valid');
    }

    const terakhirSync = new Date();
    const [updated] = await prisma.$transaction([
      prisma.saham.update({
        where: { id: stock.id },
        data: {
          hargaTerakhir,
          perubahanHarian: hargaTerakhir - stock.hargaTerakhir,
          persenPerubahan,
          terakhirSync,
        },
      }),
      prisma.logAktivitas.create({
        data: {
          entitas: 'Saham',
          entitasId: stock.id,
          aksi: 'SIMULASI_HARGA',
          detail: `${kode}: harga ${stock.hargaTerakhir} -> ${hargaTerakhir}, perubahan ${persenPerubahan}%`,
        },
      }),
    ]);

    res.json({
      success: true,
      message: `Simulasi harga saham ${kode} berhasil`,
      data: updated,
    });
  })
);

export default router;
