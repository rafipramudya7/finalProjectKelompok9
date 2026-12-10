import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AppError, asyncHandler } from '../middlewares/errorHandler';
import { validate } from '../middlewares/validate';

const router = Router();

const DOMPET_SINGLETON_ID = 1;

const transferDompetSchema = z.object({
  arah: z.enum(['CELENGAN_KE_INVESTASI', 'INVESTASI_KE_CELENGAN'], {
    errorMap: () => ({
      message: 'Arah transfer harus CELENGAN_KE_INVESTASI atau INVESTASI_KE_CELENGAN',
    }),
  }),
  nominal: z.coerce
    .number({ invalid_type_error: 'Nominal transfer harus berupa angka' })
    .finite('Nominal transfer tidak valid')
    .positive('Nominal transfer harus lebih besar dari 0'),
});

// GET /api/dompet
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const dompet = await prisma.dompetTabungan.upsert({
      where: { id: DOMPET_SINGLETON_ID },
      update: {},
      create: {
        id: DOMPET_SINGLETON_ID,
        saldoCelengan: 0,
        saldoInvestasi: 0,
      },
    });

    res.json({
      success: true,
      message: 'Data dompet tabungan berhasil diambil',
      data: dompet,
    });
  })
);

// POST /api/dompet/transfer
router.post(
  '/transfer',
  validate({ body: transferDompetSchema }),
  asyncHandler(async (req, res) => {
    const { arah, nominal } = req.body as z.infer<typeof transferDompetSchema>;

    const result = await prisma.$transaction(async (tx) => {
      const dompet = await tx.dompetTabungan.upsert({
        where: { id: DOMPET_SINGLETON_ID },
        update: {},
        create: {
          id: DOMPET_SINGLETON_ID,
          saldoCelengan: 0,
          saldoInvestasi: 0,
        },
      });

      const isCelenganKeInvestasi = arah === 'CELENGAN_KE_INVESTASI';
      const saldoSumber = isCelenganKeInvestasi ? dompet.saldoCelengan : dompet.saldoInvestasi;
      const namaSumber = isCelenganKeInvestasi ? 'celengan' : 'investasi';

      if (nominal > saldoSumber) {
        throw new AppError(
          400,
          'INSUFFICIENT_BALANCE',
          `Saldo ${namaSumber} tidak mencukupi untuk transfer sebesar Rp ${nominal.toLocaleString('id-ID')}`,
          [
            {
              field: 'nominal',
              message: `Maksimal transfer dari saldo ${namaSumber} adalah Rp ${saldoSumber.toLocaleString('id-ID')}`,
            },
          ]
        );
      }

      const updatedDompet = await tx.dompetTabungan.update({
        where: { id: DOMPET_SINGLETON_ID },
        data: isCelenganKeInvestasi
          ? {
              saldoCelengan: { decrement: nominal },
              saldoInvestasi: { increment: nominal },
            }
          : {
              saldoInvestasi: { decrement: nominal },
              saldoCelengan: { increment: nominal },
            },
      });

      await tx.logAktivitas.create({
        data: {
          entitas: 'DompetTabungan',
          entitasId: DOMPET_SINGLETON_ID,
          aksi: 'TRANSFER_DOMPET',
          detail: isCelenganKeInvestasi
            ? `Transfer Rp ${nominal.toLocaleString('id-ID')} dari Saldo Celengan ke Saldo Investasi`
            : `Transfer Rp ${nominal.toLocaleString('id-ID')} dari Saldo Investasi ke Saldo Celengan`,
        },
      });

      return updatedDompet;
    });

    res.json({
      success: true,
      message:
        arah === 'CELENGAN_KE_INVESTASI'
          ? `Berhasil transfer Rp ${nominal.toLocaleString('id-ID')} dari Celengan ke Saldo Investasi`
          : `Berhasil transfer Rp ${nominal.toLocaleString('id-ID')} dari Saldo Investasi ke Celengan`,
      data: {
        ...result,
        transfer: {
          arah,
          nominal,
        },
      },
    });
  })
);

export default router;
