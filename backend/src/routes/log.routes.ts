import { Router } from 'express';

const router = Router();

// Placeholder route untuk Anggota 2 (Audit Log Aktivitas)
router.all('*', (req, res) => {
  res.status(501).json({
    success: false,
    message: `Endpoint /api/logs${req.path} belum diimplementasikan (Tugas Anggota 2)`,
    code: 'NOT_IMPLEMENTED',
  });
});

export default router;
