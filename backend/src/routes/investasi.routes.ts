import { Router } from 'express';

const router = Router();

// Placeholder route untuk Anggota 3 (Beli/Jual Saham & Portofolio)
router.all('*', (req, res) => {
  res.status(501).json({
    success: false,
    message: `Endpoint /api/investasi${req.path} belum diimplementasikan (Tugas Anggota 3)`,
    code: 'NOT_IMPLEMENTED',
  });
});

export default router;
