import { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../middlewares/errorHandler';
import { validate } from '../middlewares/validate';

const router = Router();

const listQuerySchema = z.object({
  periodeId: z.coerce.number().int().positive('periodeId tidak valid').optional(),
  entitas: z.string().trim().min(1).optional(),
  entitasId: z.coerce.number().int().positive('entitasId tidak valid').optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

router.get(
  '/',
  validate({ query: listQuerySchema }),
  asyncHandler(async (req, res) => {
    const { periodeId, entitas, entitasId, page, limit } = req.query as unknown as z.infer<
      typeof listQuerySchema
    >;

    const andConditions: Prisma.LogAktivitasWhereInput[] = [];

    if (periodeId !== undefined) {
      const [transaksiList, notifikasiList] = await Promise.all([
        prisma.transaksiKeuangan.findMany({
          where: { periodeId },
          select: { id: true },
        }),
        prisma.notifikasi.findMany({
          where: { periodeId },
          select: { id: true },
        }),
      ]);

      const txIds = transaksiList.map((tx) => tx.id);
      const notifIds = notifikasiList.map((n) => n.id);

      const periodeOrConditions: Prisma.LogAktivitasWhereInput[] = [
        { entitas: 'PeriodeBulanan', entitasId: periodeId },
        { detail: { contains: `[Periode #${periodeId}]` } },
      ];

      if (txIds.length > 0) {
        periodeOrConditions.push({
          entitas: 'TransaksiKeuangan',
          entitasId: { in: txIds },
        });
      }

      if (notifIds.length > 0) {
        periodeOrConditions.push({
          entitas: 'Notifikasi',
          entitasId: { in: notifIds },
        });
      }

      andConditions.push({ OR: periodeOrConditions });
    }

    if (entitas !== undefined) {
      andConditions.push({ entitas });
    }

    if (entitasId !== undefined) {
      andConditions.push({ entitasId });
    }

    const where: Prisma.LogAktivitasWhereInput =
      andConditions.length > 0 ? { AND: andConditions } : {};

    const [total, logs] = await Promise.all([
      prisma.logAktivitas.count({ where }),
      prisma.logAktivitas.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    res.json({
      success: true,
      message: 'Daftar log aktivitas berhasil diambil',
      data: logs,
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
