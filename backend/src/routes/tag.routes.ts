import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError, asyncHandler } from '../middlewares/errorHandler';
import { validate } from '../middlewares/validate';

const router = Router();

const idParamsSchema = z.object({
  id: z.coerce.number().int().positive('ID tag tidak valid'),
});

const createTagSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(1, 'Nama tag wajib diisi')
    .max(40, 'Nama tag maksimal 40 karakter')
    .transform((v) => v.toLowerCase().replace(/^#+/, '')),
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const tags = await prisma.tag.findMany({
      orderBy: { nama: 'asc' },
    });

    res.json({
      success: true,
      message: 'Daftar tag berhasil diambil',
      data: tags,
    });
  })
);

router.post(
  '/',
  validate({ body: createTagSchema }),
  asyncHandler(async (req, res) => {
    const { nama } = req.body as z.infer<typeof createTagSchema>;

    if (!nama) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Nama tag tidak boleh kosong', [
        { field: 'nama', message: 'Nama tag wajib diisi' },
      ]);
    }

    const existing = await prisma.tag.findFirst({
      where: { nama: { equals: nama, mode: 'insensitive' } },
    });
    if (existing) {
      throw new AppError(409, 'DUPLICATE_ENTRY', `Tag "#${nama}" sudah terdaftar`, [
        { field: 'nama', message: `Tag "#${nama}" sudah ada` },
      ]);
    }

    const created = await prisma.tag.create({
      data: { nama },
    });

    res.status(201).json({
      success: true,
      message: 'Tag berhasil ditambahkan',
      data: created,
    });
  })
);

router.delete(
  '/:id',
  validate({ params: idParamsSchema }),
  asyncHandler(async (req, res) => {
    const { id } = req.params as unknown as z.infer<typeof idParamsSchema>;

    const existing = await prisma.tag.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Tag tidak ditemukan');
    }

    await prisma.tag.delete({ where: { id } });

    res.json({
      success: true,
      message: `Tag "#${existing.nama}" berhasil dihapus`,
      data: { id },
    });
  })
);

export default router;
