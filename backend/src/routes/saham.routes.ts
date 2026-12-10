import { Router } from 'express';

const router = Router();

// Placeholder route untuk Anggota 4 (API Saham IDX yahoo-finance2)
router.all('*', (req, res) => {
  res.status(501).json({
    success: false,
    message: `Endpoint /api/saham${req.path} belum diimplementasikan (Tugas Anggota 4)`,
    code: 'NOT_IMPLEMENTED',
  });
});

export default router;
