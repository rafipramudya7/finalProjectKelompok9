import { Bell, CalendarDays, LayoutDashboard, Plus, Receipt, TrendingUp } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import type { NotifikasiItem } from '../types/contracts';
import { PixelCloverIcon, PixelPiggyLogo, PixelSparkleIcon } from './PixelIcons';
import { TransaksiModal } from './TransaksiModal';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/periode', label: 'Periode', icon: CalendarDays, end: false },
  { to: '/transaksi', label: 'Transaksi', icon: Receipt, end: false },
  { to: '/investasi', label: 'Investasi', icon: TrendingUp, end: false },
];

export function Layout() {
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showTxModal, setShowTxModal] = useState(false);
  const [outletRefreshKey, setOutletRefreshKey] = useState(0);

  const fetchUnreadNotif = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await apiFetch<NotifikasiItem[]>('/notifikasi?unreadOnly=true', { signal });
      if (!signal?.aborted && Array.isArray(res.data)) {
        setUnreadCount(res.data.length);
      }
    } catch {
      // Navbar tetap berjalan normal apabila endpoint notifikasi sedang gagal
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchUnreadNotif(controller.signal);
    return () => controller.abort();
  }, [location.pathname, fetchUnreadNotif]);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#FAF5E8] text-[#231F1A]">
      {/* Wave Tipis & Ornamen Pixel Mengambang di Pinggir Luar Halaman */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-0 z-0 hidden w-36 overflow-hidden xl:block"
      >
        <svg viewBox="0 0 160 900" className="h-full w-full opacity-75" fill="none">
          <path
            d="M-30 510 C 40 555, 5 645, 75 695 C 125 730, 35 815, -20 885"
            stroke="#F5D782"
            strokeWidth="20"
            strokeLinecap="round"
            opacity="0.55"
          />
          <path
            d="M-35 550 C 30 595, -5 680, 62 730 C 110 765, 20 840, -30 905"
            stroke="#E5B95B"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.45"
          />
        </svg>
        <div className="animate-float-slow absolute left-6 top-[60%]">
          <PixelCloverIcon className="h-7 w-7 opacity-85" />
        </div>
        <div className="absolute left-12 top-[32%]">
          <PixelSparkleIcon className="h-4 w-4 opacity-70" />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 right-0 z-0 hidden w-36 overflow-hidden xl:block"
      >
        <svg viewBox="0 0 160 900" className="h-full w-full opacity-75" fill="none">
          <path
            d="M190 95 C 120 155, 155 245, 95 305 C 45 355, 130 435, 185 495"
            stroke="#F5D782"
            strokeWidth="22"
            strokeLinecap="round"
            opacity="0.5"
          />
          <path
            d="M195 145 C 130 200, 162 280, 105 340 C 58 390, 140 465, 192 525"
            stroke="#C7D9AE"
            strokeWidth="8"
            strokeLinecap="round"
            opacity="0.55"
          />
        </svg>
        <div className="animate-float-slow absolute right-8 top-[30%]">
          <PixelCloverIcon className="h-7 w-7 opacity-85" />
        </div>
        <div className="animate-float-slow absolute right-10 bottom-16">
          <PixelCloverIcon className="h-8 w-8 opacity-85" />
        </div>
        <div className="absolute right-14 top-[56%]">
          <PixelSparkleIcon className="h-4 w-4 opacity-75" />
        </div>
      </div>

      <header className="sticky top-0 z-30 border-b-2 border-[#D4BC8E] bg-[#FFFDF6]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <PixelPiggyLogo className="h-9 w-9" />
            <div>
              <span className="text-lg font-extrabold tracking-tight text-[#231F1A]">
                Saku<span className="text-[#D97706]">Sangu</span>
              </span>
              <p className="hidden text-[11px] font-medium text-[#6B6257] sm:block">
                Sangu, Celengan &amp; Saham IDX
              </p>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-1.5">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm transition-colors ${
                    isActive
                      ? 'border border-[#D4AF5B] bg-[#F9E3A0] font-bold text-[#4A2B18] shadow-[1px_1px_0_#D4BC8E]'
                      : 'border border-transparent font-medium text-[#6B6257] hover:bg-[#FAF5E8] hover:text-[#231F1A]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-2 -top-2"
                      >
                        <PixelCloverIcon className="h-4 w-4" />
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowTxModal(true)}
              className="pixel-btn-gold inline-flex items-center gap-1.5 px-4 py-1.5 text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Catat Transaksi</span>
            </button>
            <Link
              to="/transaksi?overBudget=true"
              title="Cek Alarm Over-Budget"
              className="pixel-btn-subtle relative inline-flex h-9 w-9 items-center justify-center text-[#6B6257] hover:text-[#92400E]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full border border-[#4A2B18] bg-[#DC2626] px-1 text-[10px] font-extrabold text-white tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <main
        className={
          location.pathname === '/'
            ? 'relative z-10 w-full'
            : 'relative z-10 mx-auto max-w-6xl px-4 py-6 sm:px-6'
        }
      >
        <Outlet key={outletRefreshKey} />
      </main>

      <TransaksiModal
        isOpen={showTxModal}
        onClose={() => setShowTxModal(false)}
        onSuccess={() => {
          setShowTxModal(false);
          setOutletRefreshKey((k) => k + 1);
          void fetchUnreadNotif();
        }}
      />
    </div>
  );
}
