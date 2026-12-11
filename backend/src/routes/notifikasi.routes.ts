import { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError, asyncHandler } from '../middlewares/errorHandler';
import { validate } from '../middlewares/validate';

const router = Router();

const idParamsSchema = z.object({
  id: z.coerce.number().int().positive('ID notifikasi tidak valid'),
});

const listQuerySchema = z.object({
  unreadOnly: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
  periodeId: z.coerce.number().int().positive('periodeId tidak valid').optional(),
});

router.get(
  '/',
  validate({ query: listQuerySchema }),
  asyncHandler(async (req, res) => {
    const { unreadOnly, periodeId } = req.query as unknown as z.infer<typeof listQuerySchema>;

    const where: Prisma.NotifikasiWhereInput = {};
    if (unreadOnly === true) {
      where.sudahDibaca = false;
    }
    if (periodeId !== undefined) {
      where.periodeId = periodeId;
    }

    const notifikasi = await prisma.notifikasi.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: {
        periode: {
          select: {
            id: true,
            bulan: true,
            tahun: true,
            status: true,
          },
        },
      },
    });

    res.json({
      success: true,
      message: 'Daftar notifikasi berhasil diambil',
      data: notifikasi,
    });
  })
);

router.patch(
  '/:id/baca',
  validate({ params: idParamsSchema }),
  asyncHandler(async (req, res) => {
    const { id } = req.params as unknown as z.infer<typeof idParamsSchema>;

    const existing = await prisma.notifikasi.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Notifikasi tidak ditemukan');
    }

    const updated = await prisma.notifikasi.update({
      where: { id },
      data: { sudahDibaca: true },
    });

    res.json({
      success: true,
      message: 'Notifikasi ditandai sudah dibaca',
      data: updated,
    });
  })
);

export default router;
