import { Prisma, StatusPeriode, TipeTransaksi } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError, asyncHandler } from '../middlewares/errorHandler';
import { validate } from '../middlewares/validate';

const router = Router();

const idParamsSchema = z.object({
  id: z.coerce.number().int().positive('ID transaksi tidak valid'),
});

const booleanQuerySchema = z
  .enum(['true', 'false'])
  .transform((val) => val === 'true');

const dateStringSchema = z
  .string()
  .trim()
  .min(1)
  .refine((val) => !Number.isNaN(new Date(val).getTime()), {
    message: 'Format tanggal tidak valid (gunakan YYYY-MM-DD atau ISO-8601)',
  });

const listQuerySchema = z.object({
  search: z.string().trim().optional(),
  periodeId: z.coerce.number().int().positive('periodeId tidak valid').optional(),
  tipe: z.nativeEnum(TipeTransaksi).optional(),
  kategoriId: z.coerce.number().int().positive('kategoriId tidak valid').optional(),
  tagId: z.coerce.number().int().positive('tagId tidak valid').optional(),
  overBudget: booleanQuerySchema.optional(),
  startDate: dateStringSchema.optional(),
  endDate: dateStringSchema.optional(),
  sortBy: z.enum(['tanggal', 'nominal', 'createdAt']).optional().default('tanggal'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});

const createTransaksiSchema = z.object({
  periodeId: z.coerce.number().int().positive('periodeId wajib valid'),
  tipe: z.nativeEnum(TipeTransaksi),
  alokasiId: z.coerce.number().int().positive('alokasiId tidak valid').nullable().optional(),
  judul: z
    .string()
    .trim()
    .min(1, 'Judul transaksi wajib diisi')
    .max(150, 'Judul transaksi maksimal 150 karakter'),
  nominal: z.coerce.number().positive('Nominal transaksi harus lebih besar dari 0'),
  tanggal: z.coerce.date({ message: 'Format tanggal tidak valid' }).optional(),
  catatan: z.string().trim().max(500, 'Catatan maksimal 500 karakter').nullable().optional(),
  tagIds: z.array(z.coerce.number().int().positive('ID tag tidak valid')).optional().default([]),
});

const updateTransaksiSchema = z.object({
  periodeId: z.coerce.number().int().positive('periodeId tidak valid').optional(),
  tipe: z.nativeEnum(TipeTransaksi),
  alokasiId: z.coerce.number().int().positive('alokasiId tidak valid').nullable().optional(),
  judul: z
    .string()
    .trim()
    .min(1, 'Judul transaksi wajib diisi')
    .max(150, 'Judul transaksi maksimal 150 karakter'),
  nominal: z.coerce.number().positive('Nominal transaksi harus lebih besar dari 0'),
  tanggal: z.coerce.date({ message: 'Format tanggal tidak valid' }).optional(),
  catatan: z.string().trim().max(500, 'Catatan maksimal 500 karakter').nullable().optional(),
  tagIds: z.array(z.coerce.number().int().positive('ID tag tidak valid')).optional(),
});

const transaksiInclude = {
  periode: {
    select: {
      id: true,
      bulan: true,
      tahun: true,
      status: true,
    },
  },
  alokasi: {
    include: {
      kategori: true,
    },
  },
  tags: {
    include: {
      tag: true,
    },
  },
} satisfies Prisma.TransaksiKeuanganInclude;

function parseDateBoundary(value: string, isEndOfDay: boolean): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T${isEndOfDay ? '23:59:59.999' : '00:00:00.000'}Z`);
  }
  return new Date(value);
}

function assertPeriodeAktif(status: StatusPeriode, actionLabel: string): void {
  if (status === StatusPeriode.DRAFT) {
    throw new AppError(
      409,
      'INVALID_STATUS_TRANSITION',
      `Periode masih berstatus DRAFT; aktifkan periode terlebih dahulu sebelum ${actionLabel}`
    );
  }
  if (status !== StatusPeriode.AKTIF) {
    throw new AppError(
      409,
      'PERIOD_ALREADY_CLOSED',
      `Periode berstatus ${status} bersifat read-only dan menolak aksi ${actionLabel}`
    );
  }
}

router.get(
  '/',
  validate({ query: listQuerySchema }),
  asyncHandler(async (req, res) => {
    const {
      search,
      periodeId,
      tipe,
      kategoriId,
      tagId,
      overBudget,
      startDate,
      endDate,
      sortBy,
      order,
      page,
      limit,
    } = req.query as unknown as z.infer<typeof listQuerySchema>;

    const where: Prisma.TransaksiKeuanganWhereInput = {};

    if (search) {
      where.OR = [
        { judul: { contains: search, mode: 'insensitive' } },
        { catatan: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (periodeId !== undefined) {
      where.periodeId = periodeId;
    }

    if (tipe !== undefined) {
      where.tipe = tipe;
    }

    if (kategoriId !== undefined) {
      where.alokasi = { is: { kategoriId } };
    }

    if (tagId !== undefined) {
      where.tags = { some: { tagId } };
    }

    if (overBudget !== undefined) {
      where.isOverBudget = overBudget;
    }

    if (startDate || endDate) {
      const tanggalFilter: Prisma.DateTimeFilter = {};
      if (startDate) {
        tanggalFilter.gte = parseDateBoundary(startDate, false);
      }
      if (endDate) {
        tanggalFilter.lte = parseDateBoundary(endDate, true);
      }
      if (tanggalFilter.gte && tanggalFilter.lte && tanggalFilter.gte > tanggalFilter.lte) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'startDate tidak boleh lebih besar dari endDate',
          [{ field: 'startDate', message: 'startDate harus lebih kecil atau sama dengan endDate' }]
        );
      }
      where.tanggal = tanggalFilter;
    }

    const orderBy: Prisma.TransaksiKeuanganOrderByWithRelationInput[] = [
      { [sortBy]: order },
      { id: 'desc' },
    ];

    const [total, items] = await Promise.all([
      prisma.transaksiKeuangan.count({ where }),
      prisma.transaksiKeuangan.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: transaksiInclude,
      }),
    ]);

    res.json({
      success: true,
      message: 'Daftar transaksi berhasil diambil',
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

router.get(
  '/:id',
  validate({ params: idParamsSchema }),
  asyncHandler(async (req, res) => {
    const { id } = req.params as unknown as z.infer<typeof idParamsSchema>;

    const transaksi = await prisma.transaksiKeuangan.findUnique({
      where: { id },
      include: transaksiInclude,
    });

    if (!transaksi) {
      throw new AppError(404, 'NOT_FOUND', 'Transaksi tidak ditemukan');
    }

    res.json({
      success: true,
      message: 'Detail transaksi berhasil diambil',
      data: transaksi,
    });
  })
);

router.post(
  '/',
  validate({ body: createTransaksiSchema }),
  asyncHandler(async (req, res) => {
    const { periodeId, tipe, alokasiId, judul, nominal, tanggal, catatan, tagIds } =
      req.body as z.infer<typeof createTransaksiSchema>;

    const uniqueTagIds = Array.from(new Set(tagIds));

    const created = await prisma.$transaction(async (tx) => {
      const periode = await tx.periodeBulanan.findUnique({
        where: { id: periodeId },
      });

      if (!periode) {
        throw new AppError(404, 'NOT_FOUND', 'Periode bulanan tidak ditemukan', [
          { field: 'periodeId', message: `Periode ID ${periodeId} tidak ditemukan` },
        ]);
      }

      assertPeriodeAktif(periode.status, 'mencatat transaksi');

      if (uniqueTagIds.length > 0) {
        const tagCount = await tx.tag.count({
          where: { id: { in: uniqueTagIds } },
        });
        if (tagCount !== uniqueTagIds.length) {
          throw new AppError(400, 'INVALID_REFERENCE', 'Terdapat tagId yang tidak terdaftar', [
            { field: 'tagIds', message: 'Pastikan seluruh tag yang dipilih valid' },
          ]);
        }
      }

      if (tipe === TipeTransaksi.PENGELUARAN) {
        if (!alokasiId) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'Kategori alokasi wajib dipilih untuk transaksi PENGELUARAN',
            [{ field: 'alokasiId', message: 'alokasiId wajib diisi untuk PENGELUARAN' }]
          );
        }

        const alokasi = await tx.alokasiKategori.findUnique({
          where: { id: alokasiId },
          include: { kategori: true },
        });

        if (!alokasi || alokasi.periodeId !== periodeId) {
          throw new AppError(
            400,
            'INVALID_REFERENCE',
            'Alokasi kategori tidak ditemukan pada periode yang dipilih',
            [{ field: 'alokasiId', message: 'Pilih kategori alokasi milik periode aktif ini' }]
          );
        }

        const terpakaiBaru = alokasi.terpakai + nominal;
        const isOverBudget = terpakaiBaru > alokasi.batasAlokasi;

        const saved = await tx.transaksiKeuangan.create({
          data: {
            periodeId,
            alokasiId: alokasi.id,
            tipe,
            judul,
            nominal,
            tanggal: tanggal ?? new Date(),
            catatan: catatan ?? null,
            isOverBudget,
            ...(uniqueTagIds.length > 0
              ? {
                  tags: {
                    create: uniqueTagIds.map((tagId) => ({ tagId })),
                  },
                }
              : {}),
          },
          include: transaksiInclude,
        });

        await tx.alokasiKategori.update({
          where: { id: alokasi.id },
          data: { terpakai: terpakaiBaru },
        });

        if (isOverBudget) {
          await tx.notifikasi.create({
            data: {
              periodeId,
              pesan: `Alarm Over-Budget: Kategori ${alokasi.kategori.nama} melebihi batas alokasi (Rp ${terpakaiBaru.toLocaleString('id-ID')} / Rp ${alokasi.batasAlokasi.toLocaleString('id-ID')})!`,
            },
          });
        }

        await tx.logAktivitas.create({
          data: {
            entitas: 'TransaksiKeuangan',
            entitasId: saved.id,
            aksi: 'CATAT_PENGELUARAN',
            detail: `[Periode #${periodeId}] Mencatat pengeluaran${isOverBudget ? ' OVER-BUDGET' : ''} "${judul}" (${alokasi.kategori.nama}) sebesar Rp ${nominal.toLocaleString('id-ID')}`,
          },
        });

        return saved;
      }

      const saved = await tx.transaksiKeuangan.create({
        data: {
          periodeId,
          alokasiId: null,
          tipe: TipeTransaksi.PEMASUKAN_TAMBAHAN,
          judul,
          nominal,
          tanggal: tanggal ?? new Date(),
          catatan: catatan ?? null,
          isOverBudget: false,
          ...(uniqueTagIds.length > 0
            ? {
                tags: {
                  create: uniqueTagIds.map((tagId) => ({ tagId })),
                },
              }
            : {}),
        },
        include: transaksiInclude,
      });

      await tx.logAktivitas.create({
        data: {
          entitas: 'TransaksiKeuangan',
          entitasId: saved.id,
          aksi: 'CATAT_PEMASUKAN_TAMBAHAN',
          detail: `[Periode #${periodeId}] Mencatat pemasukan tambahan "${judul}" sebesar Rp ${nominal.toLocaleString('id-ID')}`,
        },
      });

      return saved;
    });

    res.status(201).json({
      success: true,
      message: created.isOverBudget
        ? 'Transaksi berhasil dicatat (Peringatan: melebihi batas alokasi kategori!)'
        : 'Transaksi berhasil dicatat',
      data: created,
    });
  })
);

router.put(
  '/:id',
  validate({ params: idParamsSchema, body: updateTransaksiSchema }),
  asyncHandler(async (req, res) => {
    const { id } = req.params as unknown as z.infer<typeof idParamsSchema>;
    const { periodeId, tipe, alokasiId, judul, nominal, tanggal, catatan, tagIds } =
      req.body as z.infer<typeof updateTransaksiSchema>;

    const uniqueTagIds = tagIds !== undefined ? Array.from(new Set(tagIds)) : undefined;

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.transaksiKeuangan.findUnique({
        where: { id },
        include: {
          periode: true,
          alokasi: { include: { kategori: true } },
        },
      });

      if (!existing) {
        throw new AppError(404, 'NOT_FOUND', 'Transaksi tidak ditemukan');
      }

      assertPeriodeAktif(existing.periode.status, 'mengubah transaksi');

      const targetPeriodeId = periodeId ?? existing.periodeId;
      if (targetPeriodeId !== existing.periodeId) {
        const targetPeriode = await tx.periodeBulanan.findUnique({
          where: { id: targetPeriodeId },
        });
        if (!targetPeriode) {
          throw new AppError(404, 'NOT_FOUND', 'Periode tujuan tidak ditemukan', [
            { field: 'periodeId', message: `Periode ID ${targetPeriodeId} tidak ditemukan` },
          ]);
        }
        assertPeriodeAktif(targetPeriode.status, 'memindahkan transaksi ke periode tujuan');
      }

      if (uniqueTagIds !== undefined && uniqueTagIds.length > 0) {
        const tagCount = await tx.tag.count({
          where: { id: { in: uniqueTagIds } },
        });
        if (tagCount !== uniqueTagIds.length) {
          throw new AppError(400, 'INVALID_REFERENCE', 'Terdapat tagId yang tidak terdaftar', [
            { field: 'tagIds', message: 'Pastikan seluruh tag yang dipilih valid' },
          ]);
        }
      }

      // Kembalikan pemakaian lama terlebih dahulu agar perhitungan ulang selalu akurat
      if (existing.tipe === TipeTransaksi.PENGELUARAN && existing.alokasiId && existing.alokasi) {
        const revertedTerpakai = Math.max(0, existing.alokasi.terpakai - existing.nominal);
        await tx.alokasiKategori.update({
          where: { id: existing.alokasiId },
          data: { terpakai: revertedTerpakai },
        });
      }

      let finalAlokasiId: number | null = null;
      let isOverBudget = false;
      let kategoriNamaForLog: string | null = null;

      if (tipe === TipeTransaksi.PENGELUARAN) {
        if (!alokasiId) {
          throw new AppError(
            400,
            'VALIDATION_ERROR',
            'Kategori alokasi wajib dipilih untuk transaksi PENGELUARAN',
            [{ field: 'alokasiId', message: 'alokasiId wajib diisi untuk PENGELUARAN' }]
          );
        }

        const targetAlokasi = await tx.alokasiKategori.findUnique({
          where: { id: alokasiId },
          include: { kategori: true },
        });

        if (!targetAlokasi || targetAlokasi.periodeId !== targetPeriodeId) {
          throw new AppError(
            400,
            'INVALID_REFERENCE',
            'Alokasi kategori tidak ditemukan pada periode yang dipilih',
            [{ field: 'alokasiId', message: 'Pilih kategori alokasi milik periode aktif ini' }]
          );
        }

        const terpakaiBaru = targetAlokasi.terpakai + nominal;
        isOverBudget = terpakaiBaru > targetAlokasi.batasAlokasi;
        finalAlokasiId = targetAlokasi.id;
        kategoriNamaForLog = targetAlokasi.kategori.nama;

        await tx.alokasiKategori.update({
          where: { id: targetAlokasi.id },
          data: { terpakai: terpakaiBaru },
        });

        const shouldNotify =
          isOverBudget &&
          (!existing.isOverBudget ||
            existing.alokasiId !== targetAlokasi.id ||
            nominal > existing.nominal);

        if (shouldNotify) {
          await tx.notifikasi.create({
            data: {
              periodeId: targetPeriodeId,
              pesan: `Alarm Over-Budget: Kategori ${targetAlokasi.kategori.nama} melebihi batas alokasi (Rp ${terpakaiBaru.toLocaleString('id-ID')} / Rp ${targetAlokasi.batasAlokasi.toLocaleString('id-ID')})!`,
            },
          });
        }
      }

      if (uniqueTagIds !== undefined) {
        await tx.transaksiTag.deleteMany({
          where: { transaksiId: id },
        });
      }

      const saved = await tx.transaksiKeuangan.update({
        where: { id },
        data: {
          periodeId: targetPeriodeId,
          alokasiId: finalAlokasiId,
          tipe,
          judul,
          nominal,
          ...(tanggal !== undefined ? { tanggal } : {}),
          ...(catatan !== undefined ? { catatan } : {}),
          isOverBudget,
          ...(uniqueTagIds !== undefined && uniqueTagIds.length > 0
            ? {
                tags: {
                  create: uniqueTagIds.map((tagId) => ({ tagId })),
                },
              }
            : {}),
        },
        include: transaksiInclude,
      });

      await tx.logAktivitas.create({
        data: {
          entitas: 'TransaksiKeuangan',
          entitasId: saved.id,
          aksi: 'EDIT_TRANSAKSI',
          detail: `[Periode #${targetPeriodeId}] Mengubah transaksi "${judul}"${kategoriNamaForLog ? ` (${kategoriNamaForLog})` : ''} menjadi Rp ${nominal.toLocaleString('id-ID')}`,
        },
      });

      return saved;
    });

    res.json({
      success: true,
      message: updated.isOverBudget
        ? 'Transaksi berhasil diperbarui (Peringatan: melebihi batas alokasi kategori!)'
        : 'Transaksi berhasil diperbarui',
      data: updated,
    });
  })
);

router.delete(
  '/:id',
  validate({ params: idParamsSchema }),
  asyncHandler(async (req, res) => {
    const { id } = req.params as unknown as z.infer<typeof idParamsSchema>;

    const deletedInfo = await prisma.$transaction(async (tx) => {
      const existing = await tx.transaksiKeuangan.findUnique({
        where: { id },
        include: {
          periode: true,
          alokasi: { include: { kategori: true } },
        },
      });

      if (!existing) {
        throw new AppError(404, 'NOT_FOUND', 'Transaksi tidak ditemukan');
      }

      assertPeriodeAktif(existing.periode.status, 'menghapus transaksi');

      if (existing.tipe === TipeTransaksi.PENGELUARAN && existing.alokasiId && existing.alokasi) {
        const updatedTerpakai = Math.max(0, existing.alokasi.terpakai - existing.nominal);
        await tx.alokasiKategori.update({
          where: { id: existing.alokasiId },
          data: { terpakai: updatedTerpakai },
        });
      }

      await tx.transaksiKeuangan.delete({
        where: { id },
      });

      await tx.logAktivitas.create({
        data: {
          entitas: 'TransaksiKeuangan',
          entitasId: id,
          aksi: 'HAPUS_TRANSAKSI',
          detail: `[Periode #${existing.periodeId}] Menghapus transaksi "${existing.judul}" sebesar Rp ${existing.nominal.toLocaleString('id-ID')}`,
        },
      });

      return {
        id: existing.id,
        periodeId: existing.periodeId,
        judul: existing.judul,
        tipe: existing.tipe,
        nominal: existing.nominal,
      };
    });

    res.json({
      success: true,
      message: `Transaksi "${deletedInfo.judul}" berhasil dihapus`,
      data: deletedInfo,
    });
  })
);

export default router;
