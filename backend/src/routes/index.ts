import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../middlewares/errorHandler';
import dashboardRoutes from './dashboard.routes';
import dompetRoutes from './dompet.routes';
import investasiRoutes from './investasi.routes';
import kategoriRoutes from './kategori.routes';
import logRoutes from './log.routes';
import notifikasiRoutes from './notifikasi.routes';
import periodeRoutes from './periode.routes';
import sahamRoutes from './saham.routes';
import tagRoutes from './tag.routes';
import transaksiRoutes from './transaksi.routes';

const router = Router();

router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      success: true,
      message: 'Server dan database terhubung',
      data: {
        status: 'ok',
        database: 'connected',
        timestamp: new Date().toISOString(),
      },
    });
  })
);

router.use('/kategori', kategoriRoutes);
router.use('/tag', tagRoutes);
router.use('/periode', periodeRoutes);
router.use('/transaksi', transaksiRoutes);
router.use('/notifikasi', notifikasiRoutes);
router.use('/logs', logRoutes);
router.use('/dompet', dompetRoutes);
router.use('/investasi', investasiRoutes);
router.use('/saham', sahamRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
