import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError, asyncHandler } from '../middlewares/errorHandler';
import { validate } from '../middlewares/validate';

const router = Router();

const idParamsSchema = z.object({
  id: z.coerce.number().int().positive('ID kategori tidak valid'),
});

const createKategoriSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(1, 'Nama kategori wajib diisi')
    .max(60, 'Nama kategori maksimal 60 karakter'),
  warna: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Warna harus berformat hex #RRGGBB')
    .optional()
    .default('#F59E0B'),
});

const updateKategoriSchema = z
  .object({
    nama: z
      .string()
      .trim()
      .min(1, 'Nama kategori tidak boleh kosong')
      .max(60, 'Nama kategori maksimal 60 karakter')
      .optional(),
    warna: z
      .string()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Warna harus berformat hex #RRGGBB')
      .optional(),
  })
  .refine((data) => data.nama !== undefined || data.warna !== undefined, {
    message: 'Minimal nama atau warna harus diubah',
  });

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const categories = await prisma.kategori.findMany({
      orderBy: { nama: 'asc' },
      include: {
        _count: {
          select: { alokasi: true },
        },
      },
    });

    res.json({
      success: true,
      message: 'Daftar kategori berhasil diambil',
      data: categories,
    });
  })
);

router.post(
  '/',
  validate({ body: createKategoriSchema }),
  asyncHandler(async (req, res) => {
    const { nama, warna } = req.body as z.infer<typeof createKategoriSchema>;

    const existing = await prisma.kategori.findFirst({
      where: { nama: { equals: nama, mode: 'insensitive' } },
    });
    if (existing) {
      throw new AppError(409, 'DUPLICATE_ENTRY', `Kategori "${nama}" sudah terdaftar`, [
        { field: 'nama', message: `Kategori "${nama}" sudah ada` },
      ]);
    }

    const created = await prisma.kategori.create({
      data: { nama, warna },
    });

    res.status(201).json({
      success: true,
      message: 'Kategori berhasil ditambahkan',
      data: created,
    });
  })
);

router.put(
  '/:id',
  validate({ params: idParamsSchema, body: updateKategoriSchema }),
  asyncHandler(async (req, res) => {
    const { id } = req.params as unknown as z.infer<typeof idParamsSchema>;
    const { nama, warna } = req.body as z.infer<typeof updateKategoriSchema>;

    const current = await prisma.kategori.findUnique({ where: { id } });
    if (!current) {
      throw new AppError(404, 'NOT_FOUND', 'Kategori tidak ditemukan');
    }

    if (nama) {
      const duplicate = await prisma.kategori.findFirst({
        where: {
          id: { not: id },
          nama: { equals: nama, mode: 'insensitive' },
        },
      });
      if (duplicate) {
        throw new AppError(409, 'DUPLICATE_ENTRY', `Kategori "${nama}" sudah digunakan`, [
          { field: 'nama', message: `Kategori "${nama}" sudah ada` },
        ]);
      }
    }

    const updated = await prisma.kategori.update({
      where: { id },
      data: {
        ...(nama !== undefined ? { nama } : {}),
        ...(warna !== undefined ? { warna } : {}),
      },
    });

    res.json({
      success: true,
      message: 'Kategori berhasil diperbarui',
      data: updated,
    });
  })
);

router.delete(
  '/:id',
  validate({ params: idParamsSchema }),
  asyncHandler(async (req, res) => {
    const { id } = req.params as unknown as z.infer<typeof idParamsSchema>;

    const current = await prisma.kategori.findUnique({ where: { id } });
    if (!current) {
      throw new AppError(404, 'NOT_FOUND', 'Kategori tidak ditemukan');
    }

    const usageCount = await prisma.alokasiKategori.count({
      where: { kategoriId: id },
    });

    if (usageCount > 0) {
      throw new AppError(
        409,
        'KATEGORI_IN_USE',
        `Kategori "${current.nama}" sudah dipakai pada ${usageCount} alokasi periode dan tidak dapat dihapus`
      );
    }

    await prisma.kategori.delete({ where: { id } });

    res.json({
      success: true,
      message: `Kategori "${current.nama}" berhasil dihapus`,
      data: { id },
    });
  })
);

export default router;
