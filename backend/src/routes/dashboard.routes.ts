import { Router } from 'express';

const router = Router();

// Placeholder route untuk Anggota 5 (Dashboard Summary Real-Time)
router.all('*', (req, res) => {
  res.status(501).json({
    success: false,
    message: `Endpoint /api/dashboard${req.path} belum diimplementasikan (Tugas Anggota 5)`,
    code: 'NOT_IMPLEMENTED',
  });
});

export default router;
