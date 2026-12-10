import { Prisma, StatusPeriode, TipeTransaksi } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError, asyncHandler } from '../middlewares/errorHandler';
import { validate } from '../middlewares/validate';

const router = Router();

const NAMA_BULAN = [
  '',
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const idParamsSchema = z.object({
  id: z.coerce.number().int().positive('ID periode tidak valid'),
});

const listQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.nativeEnum(StatusPeriode).optional(),
  tahun: z.coerce.number().int().min(2000).max(2100).optional(),
  sortBy: z.enum(['tahun', 'bulan', 'sanguBulanan', 'createdAt']).optional().default('tahun'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

const alokasiItemSchema = z.object({
  kategoriId: z.coerce.number().int().positive('kategoriId tidak valid'),
  batasAlokasi: z.coerce.number().min(0, 'Batas alokasi minimal Rp 0'),
});

const createPeriodeSchema = z.object({
  bulan: z.coerce.number().int().min(1, 'Bulan minimal 1').max(12, 'Bulan maksimal 12'),
  tahun: z.coerce.number().int().min(2020, 'Tahun minimal 2020').max(2100, 'Tahun maksimal 2100'),
  sanguBulanan: z.coerce.number().positive('Sangu bulanan harus lebih besar dari 0'),
  catatan: z.string().trim().max(300, 'Catatan maksimal 300 karakter').optional().nullable(),
  alokasi: z.array(alokasiItemSchema).optional(),
});

const patchPeriodeSchema = z
  .object({
    sanguBulanan: z.coerce.number().positive('Sangu bulanan harus lebih besar dari 0').optional(),
    catatan: z.string().trim().max(300, 'Catatan maksimal 300 karakter').optional().nullable(),
  })
  .refine((data) => data.sanguBulanan !== undefined || data.catatan !== undefined, {
    message: 'Minimal sanguBulanan atau catatan harus diubah',
  });

const putAlokasiSchema = z.object({
  items: z.array(alokasiItemSchema).min(1, 'Minimal harus ada 1 pos alokasi kategori'),
});

function formatNamaPeriode(bulan: number, tahun: number): string {
  return `${NAMA_BULAN[bulan] || `Bulan ${bulan}`} ${tahun}`;
}

function hitungRingkasan(
  sanguBulanan: number,
  transaksi: Array<{ tipe: TipeTransaksi; nominal: number }>,
  alokasi: Array<{ batasAlokasi: number; terpakai: number }>
) {
  let totalPemasukanTambahan = 0;
  let totalPengeluaran = 0;

  for (const tx of transaksi) {
    if (tx.tipe === TipeTransaksi.PEMASUKAN_TAMBAHAN) {
      totalPemasukanTambahan += tx.nominal;
    } else if (tx.tipe === TipeTransaksi.PENGELUARAN) {
      totalPengeluaran += tx.nominal;
    }
  }

  const danaTersedia = sanguBulanan + totalPemasukanTambahan;
  const sisaDana = danaTersedia - totalPengeluaran;
  const totalBatasAlokasi = alokasi.reduce((acc, item) => acc + item.batasAlokasi, 0);

  return {
    totalPemasukanTambahan,
    totalPengeluaran,
    danaTersedia,
    sisaDana,
    totalBatasAlokasi,
  };
}

router.get(
  '/',
  validate({ query: listQuerySchema }),
  asyncHandler(async (req, res) => {
    const { search, status, tahun, sortBy, order, page, limit } =
      req.query as unknown as z.infer<typeof listQuerySchema>;

    const where: Prisma.PeriodeBulananWhereInput = {};
    if (status) where.status = status;
    if (tahun) where.tahun = tahun;
    if (search) {
      const lowerSearch = search.toLowerCase();
      const matchedMonths = NAMA_BULAN.map((nama, idx) => ({ nama: nama.toLowerCase(), idx }))
        .filter((m) => m.idx > 0 && m.nama.includes(lowerSearch))
        .map((m) => m.idx);
      const numericSearch = Number(search);
      where.OR = [
        { catatan: { contains: search, mode: 'insensitive' } },
        ...(matchedMonths.length > 0 ? [{ bulan: { in: matchedMonths } }] : []),
        ...(Number.isInteger(numericSearch) ? [{ tahun: numericSearch }, { bulan: numericSearch }] : []),
      ];
    }

    const orderBy: Prisma.PeriodeBulananOrderByWithRelationInput[] =
      sortBy === 'tahun'
        ? [{ tahun: order }, { bulan: order }]
        : [{ [sortBy]: order }, { tahun: 'desc' }, { bulan: 'desc' }];

    const [total, items] = await Promise.all([
      prisma.periodeBulanan.count({ where }),
      prisma.periodeBulanan.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          alokasi: {
            select: { batasAlokasi: true, terpakai: true },
          },
          transaksi: {
            select: { tipe: true, nominal: true },
          },
        },
      }),
    ]);

    const data = items.map((p) => {
      const summary = hitungRingkasan(p.sanguBulanan, p.transaksi, p.alokasi);
      return {
        id: p.id,
        bulan: p.bulan,
        tahun: p.tahun,
        sanguBulanan: p.sanguBulanan,
        status: p.status,
        sisaMasukCelengan: p.sisaMasukCelengan,
        catatan: p.catatan,
        closedAt: p.closedAt,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        jumlahAlokasi: p.alokasi.length,
        ...summary,
      };
    });

    res.json({
      success: true,
      message: 'Daftar periode berhasil diambil',
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  })
);

router.post(
  '/',
  validate({ body: createPeriodeSchema }),
  asyncHandler(async (req, res) => {
    const { bulan, tahun, sanguBulanan, catatan, alokasi } = req.body as z.infer<
      typeof createPeriodeSchema
    >;

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.periodeBulanan.findUnique({
        where: { tahun_bulan: { tahun, bulan } },
      });

      if (existing) {
        throw new AppError(
          409,
          'DUPLICATE_PERIOD',
          `Periode ${formatNamaPeriode(bulan, tahun)} sudah terdaftar`,
          [{ field: 'bulan', message: 'Kombinasi bulan dan tahun ini sudah ada' }]
        );
      }

      let alokasiToCreate: Array<{ kategoriId: number; batasAlokasi: number }> = [];
      let autoCopiedFrom: { id: number; bulan: number; tahun: number } | null = null;

      if (alokasi && alokasi.length > 0) {
        const seenKategori = new Set<number>();
        for (const item of alokasi) {
          if (seenKategori.has(item.kategoriId)) {
            throw new AppError(400, 'VALIDATION_ERROR', 'Kategori alokasi tidak boleh duplikat', [
              { field: 'alokasi', message: `Kategori ID ${item.kategoriId} muncul lebih dari sekali` },
            ]);
          }
          seenKategori.add(item.kategoriId);
        }

        const totalBatas = alokasi.reduce((sum, item) => sum + item.batasAlokasi, 0);
        if (totalBatas > sanguBulanan) {
          throw new AppError(
            400,
            'ALLOCATION_EXCEEDS_BUDGET',
            `Total alokasi (Rp ${totalBatas.toLocaleString('id-ID')}) melebihi sangu bulanan (Rp ${sanguBulanan.toLocaleString('id-ID')})`,
            [{ field: 'alokasi', message: 'Total batasAlokasi tidak boleh melebihi sanguBulanan' }]
          );
        }

        const kategoriCount = await tx.kategori.count({
          where: { id: { in: Array.from(seenKategori) } },
        });
        if (kategoriCount !== seenKategori.size) {
          throw new AppError(400, 'INVALID_REFERENCE', 'Terdapat kategoriId yang tidak ditemukan', [
            { field: 'alokasi', message: 'Pastikan seluruh kategori valid' },
          ]);
        }

        alokasiToCreate = alokasi;
      } else {
        const previousPeriod = await tx.periodeBulanan.findFirst({
          where: { status: { not: StatusPeriode.DIBATALKAN } },
          orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }],
          include: { alokasi: true },
        });

        if (previousPeriod && previousPeriod.alokasi.length > 0) {
          alokasiToCreate = previousPeriod.alokasi.map((item) => ({
            kategoriId: item.kategoriId,
            batasAlokasi: item.batasAlokasi,
          }));
          autoCopiedFrom = {
            id: previousPeriod.id,
            bulan: previousPeriod.bulan,
            tahun: previousPeriod.tahun,
          };
        }
      }

      const created = await tx.periodeBulanan.create({
        data: {
          bulan,
          tahun,
          sanguBulanan,
          catatan: catatan ?? null,
          status: StatusPeriode.DRAFT,
          ...(alokasiToCreate.length > 0
            ? {
                alokasi: {
                  create: alokasiToCreate.map((item) => ({
                    kategoriId: item.kategoriId,
                    batasAlokasi: item.batasAlokasi,
                    terpakai: 0,
                  })),
                },
              }
            : {}),
        },
        include: {
          alokasi: {
            include: { kategori: true },
            orderBy: { kategori: { nama: 'asc' } },
          },
        },
      });

      const detailLog = autoCopiedFrom
        ? `Membuat periode ${formatNamaPeriode(bulan, tahun)} (sangu Rp ${sanguBulanan.toLocaleString('id-ID')}) dengan auto-copy ${alokasiToCreate.length} alokasi dari ${formatNamaPeriode(autoCopiedFrom.bulan, autoCopiedFrom.tahun)}`
        : `Membuat periode ${formatNamaPeriode(bulan, tahun)} (sangu Rp ${sanguBulanan.toLocaleString('id-ID')}) dengan ${alokasiToCreate.length} pos alokasi`;

      await tx.logAktivitas.create({
        data: {
          entitas: 'PeriodeBulanan',
          entitasId: created.id,
          aksi: 'BUAT_PERIODE',
          detail: detailLog,
        },
      });

      return { created, autoCopiedFrom };
    });

    res.status(201).json({
      success: true,
      message: result.autoCopiedFrom
        ? `Periode ${formatNamaPeriode(bulan, tahun)} berhasil dibuat & alokasi disalin dari ${formatNamaPeriode(result.autoCopiedFrom.bulan, result.autoCopiedFrom.tahun)}`
        : `Periode ${formatNamaPeriode(bulan, tahun)} berhasil dibuat`,
      data: {
        ...result.created,
        autoCopiedFrom: result.autoCopiedFrom,
      },
    });
  })
);

router.get(
  '/:id',
  validate({ params: idParamsSchema }),
  asyncHandler(async (req, res) => {
    const { id } = req.params as unknown as z.infer<typeof idParamsSchema>;

    const periode = await prisma.periodeBulanan.findUnique({
      where: { id },
      include: {
        alokasi: {
          include: { kategori: true },
          orderBy: { kategori: { nama: 'asc' } },
        },
        transaksi: {
          select: { id: true, tipe: true, nominal: true },
        },
        notifikasi: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!periode) {
      throw new AppError(404, 'NOT_FOUND', 'Periode tidak ditemukan');
    }

    const txIds = periode.transaksi.map((tx) => tx.id);
    const logs = await prisma.logAktivitas.findMany({
      where: {
        OR: [
          { entitas: 'PeriodeBulanan', entitasId: id },
          ...(txIds.length > 0 ? [{ entitas: 'TransaksiKeuangan', entitasId: { in: txIds } }] : []),
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const summary = hitungRingkasan(periode.sanguBulanan, periode.transaksi, periode.alokasi);

    res.json({
      success: true,
      message: 'Detail periode berhasil diambil',
      data: {
        id: periode.id,
        bulan: periode.bulan,
        tahun: periode.tahun,
        sanguBulanan: periode.sanguBulanan,
        status: periode.status,
        sisaMasukCelengan: periode.sisaMasukCelengan,
        catatan: periode.catatan,
        closedAt: periode.closedAt,
        createdAt: periode.createdAt,
        updatedAt: periode.updatedAt,
        alokasi: periode.alokasi,
        notifikasi: periode.notifikasi,
        summary,
        logs,
      },
    });
  })
);

router.patch(
  '/:id',
  validate({ params: idParamsSchema, body: patchPeriodeSchema }),
  asyncHandler(async (req, res) => {
    const { id } = req.params as unknown as z.infer<typeof idParamsSchema>;
    const { sanguBulanan, catatan } = req.body as z.infer<typeof patchPeriodeSchema>;

    const updated = await prisma.$transaction(async (tx) => {
      const periode = await tx.periodeBulanan.findUnique({
        where: { id },
        include: {
          alokasi: { select: { batasAlokasi: true } },
          transaksi: { where: { tipe: TipeTransaksi.PEMASUKAN_TAMBAHAN }, select: { nominal: true } },
        },
      });

      if (!periode) {
        throw new AppError(404, 'NOT_FOUND', 'Periode tidak ditemukan');
      }

      if (periode.status !== StatusPeriode.DRAFT && periode.status !== StatusPeriode.AKTIF) {
        throw new AppError(
          409,
          'PERIOD_ALREADY_CLOSED',
          `Periode berstatus ${periode.status} bersifat read-only dan tidak dapat diubah`
        );
      }

      const totalTambahan = periode.transaksi.reduce((acc, item) => acc + item.nominal, 0);
      const totalAlokasi = periode.alokasi.reduce((acc, item) => acc + item.batasAlokasi, 0);
      const newSangu = sanguBulanan ?? periode.sanguBulanan;

      if (totalAlokasi > newSangu + totalTambahan) {
        throw new AppError(
          400,
          'ALLOCATION_EXCEEDS_BUDGET',
          `Sangu baru + pemasukan tambahan (Rp ${(newSangu + totalTambahan).toLocaleString('id-ID')}) lebih kecil dari total alokasi saat ini (Rp ${totalAlokasi.toLocaleString('id-ID')})`,
          [{ field: 'sanguBulanan', message: 'Total alokasi tidak boleh melebihi dana tersedia' }]
        );
      }

      const saved = await tx.periodeBulanan.update({
        where: { id },
        data: {
          ...(sanguBulanan !== undefined ? { sanguBulanan } : {}),
          ...(catatan !== undefined ? { catatan } : {}),
        },
      });

      await tx.logAktivitas.create({
        data: {
          entitas: 'PeriodeBulanan',
          entitasId: id,
          aksi: 'EDIT_PERIODE',
          detail: `Mengubah data ${formatNamaPeriode(periode.bulan, periode.tahun)} (sangu: Rp ${saved.sanguBulanan.toLocaleString('id-ID')})`,
        },
      });

      return saved;
    });

    res.json({
      success: true,
      message: 'Periode berhasil diperbarui',
      data: updated,
    });
  })
);

router.put(
  '/:id/alokasi',
  validate({ params: idParamsSchema, body: putAlokasiSchema }),
  asyncHandler(async (req, res) => {
    const { id } = req.params as unknown as z.infer<typeof idParamsSchema>;
    const { items } = req.body as z.infer<typeof putAlokasiSchema>;

    const seenKategori = new Set<number>();
    for (const item of items) {
      if (seenKategori.has(item.kategoriId)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Kategori alokasi tidak boleh duplikat', [
          { field: 'items', message: `Kategori ID ${item.kategoriId} dikirim lebih dari sekali` },
        ]);
      }
      seenKategori.add(item.kategoriId);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const periode = await tx.periodeBulanan.findUnique({
        where: { id },
        include: {
          alokasi: true,
          transaksi: { select: { tipe: true, nominal: true } },
        },
      });

      if (!periode) {
        throw new AppError(404, 'NOT_FOUND', 'Periode tidak ditemukan');
      }

      if (periode.status !== StatusPeriode.DRAFT && periode.status !== StatusPeriode.AKTIF) {
        throw new AppError(
          409,
          'PERIOD_ALREADY_CLOSED',
          `Periode berstatus ${periode.status} bersifat read-only; alokasi tidak dapat diubah`
        );
      }

      const kategoriCount = await tx.kategori.count({
        where: { id: { in: Array.from(seenKategori) } },
      });
      if (kategoriCount !== seenKategori.size) {
        throw new AppError(400, 'INVALID_REFERENCE', 'Terdapat kategoriId yang tidak terdaftar', [
          { field: 'items', message: 'Pastikan seluruh kategori yang dipilih valid' },
        ]);
      }

      const updatedMap = new Map<number, number>();
      for (const existingAlok of periode.alokasi) {
        updatedMap.set(existingAlok.kategoriId, existingAlok.batasAlokasi);
      }
      for (const item of items) {
        updatedMap.set(item.kategoriId, item.batasAlokasi);
      }

      const totalAlokasiBaru = Array.from(updatedMap.values()).reduce((sum, val) => sum + val, 0);
      const totalTambahan = periode.transaksi
        .filter((t) => t.tipe === TipeTransaksi.PEMASUKAN_TAMBAHAN)
        .reduce((sum, t) => sum + t.nominal, 0);
      const danaTersedia = periode.sanguBulanan + totalTambahan;

      if (totalAlokasiBaru > danaTersedia) {
        throw new AppError(
          400,
          'ALLOCATION_EXCEEDS_BUDGET',
          `Total alokasi (Rp ${totalAlokasiBaru.toLocaleString('id-ID')}) melebihi dana tersedia bulan ini (Rp ${danaTersedia.toLocaleString('id-ID')})`,
          [
            {
              field: 'items',
              message: `Kurangi alokasi minimal Rp ${(totalAlokasiBaru - danaTersedia).toLocaleString('id-ID')}`,
            },
          ]
        );
      }

      for (const item of items) {
        await tx.alokasiKategori.upsert({
          where: {
            periodeId_kategoriId: {
              periodeId: id,
              kategoriId: item.kategoriId,
            },
          },
          update: {
            batasAlokasi: item.batasAlokasi,
          },
          create: {
            periodeId: id,
            kategoriId: item.kategoriId,
            batasAlokasi: item.batasAlokasi,
            terpakai: 0,
          },
        });
      }

      await tx.logAktivitas.create({
        data: {
          entitas: 'PeriodeBulanan',
          entitasId: id,
          aksi: 'EDIT_ALOKASI',
          detail: `Menyesuaikan alokasi ${items.length} kategori pada ${formatNamaPeriode(periode.bulan, periode.tahun)} (total alokasi: Rp ${totalAlokasiBaru.toLocaleString('id-ID')})`,
        },
      });

      const refreshed = await tx.periodeBulanan.findUniqueOrThrow({
        where: { id },
        include: {
          alokasi: {
            include: { kategori: true },
            orderBy: { kategori: { nama: 'asc' } },
          },
          transaksi: {
            select: { tipe: true, nominal: true },
          },
        },
      });

      const summary = hitungRingkasan(refreshed.sanguBulanan, refreshed.transaksi, refreshed.alokasi);

      return {
        id: refreshed.id,
        bulan: refreshed.bulan,
        tahun: refreshed.tahun,
        sanguBulanan: refreshed.sanguBulanan,
        status: refreshed.status,
        sisaMasukCelengan: refreshed.sisaMasukCelengan,
        catatan: refreshed.catatan,
        closedAt: refreshed.closedAt,
        alokasi: refreshed.alokasi,
        summary,
      };
    });

    res.json({
      success: true,
      message: 'Alokasi kategori berhasil diperbarui',
      data: updated,
    });
  })
);

router.post(
  '/:id/aktifkan',
  validate({ params: idParamsSchema }),
  asyncHandler(async (req, res) => {
    const { id } = req.params as unknown as z.infer<typeof idParamsSchema>;

    const updated = await prisma.$transaction(async (tx) => {
      const periode = await tx.periodeBulanan.findUnique({ where: { id } });
      if (!periode) {
        throw new AppError(404, 'NOT_FOUND', 'Periode tidak ditemukan');
      }

      if (periode.status === StatusPeriode.AKTIF) {
        throw new AppError(409, 'INVALID_STATUS_TRANSITION', 'Periode ini sudah berstatus AKTIF');
      }

      if (periode.status !== StatusPeriode.DRAFT) {
        throw new AppError(
          409,
          'PERIOD_ALREADY_CLOSED',
          `Periode berstatus ${periode.status} tidak dapat diaktifkan kembali`
        );
      }

      const activeElsewhere = await tx.periodeBulanan.findFirst({
        where: { status: StatusPeriode.AKTIF, id: { not: id } },
      });
      if (activeElsewhere) {
        throw new AppError(
          409,
          'ACTIVE_PERIOD_EXISTS',
          `Masih ada periode ${formatNamaPeriode(activeElsewhere.bulan, activeElsewhere.tahun)} yang berstatus AKTIF. Tutup bulan tersebut terlebih dahulu.`
        );
      }

      const saved = await tx.periodeBulanan.update({
        where: { id },
        data: { status: StatusPeriode.AKTIF },
      });

      await tx.logAktivitas.create({
        data: {
          entitas: 'PeriodeBulanan',
          entitasId: id,
          aksi: 'AKTIFKAN_PERIODE',
          detail: `Mengaktifkan periode ${formatNamaPeriode(periode.bulan, periode.tahun)} (DRAFT -> AKTIF)`,
        },
      });

      return saved;
    });

    res.json({
      success: true,
      message: `Periode ${formatNamaPeriode(updated.bulan, updated.tahun)} resmi diaktifkan`,
      data: updated,
    });
  })
);

router.post(
  '/:id/batalkan',
  validate({ params: idParamsSchema }),
  asyncHandler(async (req, res) => {
    const { id } = req.params as unknown as z.infer<typeof idParamsSchema>;

    const updated = await prisma.$transaction(async (tx) => {
      const periode = await tx.periodeBulanan.findUnique({ where: { id } });
      if (!periode) {
        throw new AppError(404, 'NOT_FOUND', 'Periode tidak ditemukan');
      }

      if (periode.status === StatusPeriode.AKTIF) {
        throw new AppError(
          409,
          'INVALID_STATUS_TRANSITION',
          'Periode yang sudah AKTIF tidak dapat dibatalkan; gunakan Tutup Bulan'
        );
      }

      if (periode.status !== StatusPeriode.DRAFT) {
        throw new AppError(
          409,
          'PERIOD_ALREADY_CLOSED',
          `Periode berstatus ${periode.status} sudah final dan tidak dapat dibatalkan`
        );
      }

      const saved = await tx.periodeBulanan.update({
        where: { id },
        data: { status: StatusPeriode.DIBATALKAN },
      });

      await tx.logAktivitas.create({
        data: {
          entitas: 'PeriodeBulanan',
          entitasId: id,
          aksi: 'BATALKAN_PERIODE',
          detail: `Membatalkan periode ${formatNamaPeriode(periode.bulan, periode.tahun)} (DRAFT -> DIBATALKAN)`,
        },
      });

      return saved;
    });

    res.json({
      success: true,
      message: `Periode ${formatNamaPeriode(updated.bulan, updated.tahun)} dibatalkan`,
      data: updated,
    });
  })
);

router.post(
  '/:id/tutup-bulan',
  validate({ params: idParamsSchema }),
  asyncHandler(async (req, res) => {
    const { id } = req.params as unknown as z.infer<typeof idParamsSchema>;

    const result = await prisma.$transaction(async (tx) => {
      const periode = await tx.periodeBulanan.findUnique({
        where: { id },
        include: {
          alokasi: { select: { batasAlokasi: true, terpakai: true } },
          transaksi: { select: { tipe: true, nominal: true } },
        },
      });

      if (!periode) {
        throw new AppError(404, 'NOT_FOUND', 'Periode tidak ditemukan');
      }

      if (periode.status === StatusPeriode.DRAFT) {
        throw new AppError(
          409,
          'INVALID_STATUS_TRANSITION',
          'Periode masih berstatus DRAFT dan harus diaktifkan terlebih dahulu sebelum Tutup Bulan'
        );
      }

      if (periode.status !== StatusPeriode.AKTIF) {
        throw new AppError(
          409,
          'PERIOD_ALREADY_CLOSED',
          `Periode sudah berstatus ${periode.status}; aksi Tutup Bulan ganda ditolak agar saldo Celengan tidak bertambah dua kali`
        );
      }

      const summary = hitungRingkasan(periode.sanguBulanan, periode.transaksi, periode.alokasi);
      const isSurplus = summary.sisaDana > 0;
      const statusBaru = isSurplus ? StatusPeriode.SELESAI_SURPLUS : StatusPeriode.SELESAI_DEFISIT;
      const masukCelengan = isSurplus ? summary.sisaDana : 0;

      const updatedPeriode = await tx.periodeBulanan.update({
        where: { id },
        data: {
          status: statusBaru,
          sisaMasukCelengan: masukCelengan,
          closedAt: new Date(),
        },
      });

      const dompet = isSurplus
        ? await tx.dompetTabungan.upsert({
            where: { id: 1 },
            update: { saldoCelengan: { increment: masukCelengan } },
            create: { id: 1, saldoCelengan: masukCelengan, saldoInvestasi: 0 },
          })
        : await tx.dompetTabungan.upsert({
            where: { id: 1 },
            update: {},
            create: { id: 1, saldoCelengan: 0, saldoInvestasi: 0 },
          });

      await tx.logAktivitas.create({
        data: {
          entitas: 'PeriodeBulanan',
          entitasId: id,
          aksi: 'TUTUP_BULAN',
          detail: isSurplus
            ? `Tutup bulan ${formatNamaPeriode(periode.bulan, periode.tahun)} dengan status SELESAI_SURPLUS; sisa Rp ${masukCelengan.toLocaleString('id-ID')} masuk ke saldoCelengan`
            : `Tutup bulan ${formatNamaPeriode(periode.bulan, periode.tahun)} dengan status SELESAI_DEFISIT (sisa Rp ${summary.sisaDana.toLocaleString('id-ID')}); tidak ada tambahan ke Celengan`,
        },
      });

      return { periode: updatedPeriode, dompet, summary };
    });

    res.json({
      success: true,
      message:
        result.periode.status === StatusPeriode.SELESAI_SURPLUS
          ? `Tutup bulan berhasil! Surplus Rp ${result.periode.sisaMasukCelengan.toLocaleString('id-ID')} masuk ke Celengan`
          : 'Tutup bulan berhasil dengan status SELESAI_DEFISIT',
      data: result,
    });
  })
);

export default router;
