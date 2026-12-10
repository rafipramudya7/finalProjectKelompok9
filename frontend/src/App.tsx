import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { InvestasiPage } from './pages/InvestasiPage';
import { PeriodeDetailPage } from './pages/PeriodeDetailPage';
import { PeriodeListPage } from './pages/PeriodeListPage';
import { SahamDetailPage } from './pages/SahamDetailPage';
import { TransaksiDetailPage } from './pages/TransaksiDetailPage';
import { TransaksiListPage } from './pages/TransaksiListPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="periode" element={<PeriodeListPage />} />
          <Route path="periode/:id" element={<PeriodeDetailPage />} />
          <Route path="transaksi" element={<TransaksiListPage />} />
          <Route path="transaksi/:id" element={<TransaksiDetailPage />} />
          <Route path="investasi" element={<InvestasiPage />} />
          <Route path="saham/:kode" element={<SahamDetailPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
