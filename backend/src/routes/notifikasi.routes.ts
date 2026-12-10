import { Router } from 'express';

const router = Router();

// Placeholder route untuk Anggota 2 (Notifikasi Alarm Over-Budget)
router.all('*', (req, res) => {
  res.status(501).json({
    success: false,
    message: `Endpoint /api/notifikasi${req.path} belum diimplementasikan (Tugas Anggota 2)`,
    code: 'NOT_IMPLEMENTED',
  });
});

export default router;
