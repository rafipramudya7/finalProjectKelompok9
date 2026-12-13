import { Bell, CalendarDays, LayoutDashboard, Plus, Receipt, TrendingUp } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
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
  const [navVisible, setNavVisible] = useState(true);
  const lastScrollYRef = useRef(0);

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

  useEffect(() => {
    setNavVisible(true);
    lastScrollYRef.current = window.scrollY;
  }, [location.pathname]);

  useEffect(() => {
    const handleScroll = () => {
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - lastScrollYRef.current;

      if (currentY <= 48) {
        setNavVisible(true);
        lastScrollYRef.current = currentY;
        return;
      }

      if (delta > 6 && currentY > 80) {
        setNavVisible(false);
        lastScrollYRef.current = currentY;
      } else if (delta < -6) {
        setNavVisible(true);
        lastScrollYRef.current = currentY;
      } else if (Math.abs(delta) > 4) {
        lastScrollYRef.current = currentY;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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

      <header
        className={`fixed inset-x-0 top-3 sm:top-4 z-40 px-3 sm:px-6 transition-all duration-300 ease-out ${
          navVisible
            ? 'translate-y-0 opacity-100'
            : '-translate-y-28 opacity-0 pointer-events-none'
        }`}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 sm:gap-4 rounded-[28px] md:rounded-full border border-[#E7DCC6]/90 bg-white/92 px-3.5 py-2 sm:px-5 sm:py-2.5 shadow-[0_10px_30px_rgba(74,43,24,0.12)] backdrop-blur-md">
          <Link to="/" className="flex items-center gap-2.5 pl-1">
            <PixelPiggyLogo className="h-8 w-8 sm:h-9 sm:w-9" />
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-[#231F1A]">
              Saku<span className="text-[#D97706]">Sangu</span>
            </span>
          </Link>

          <nav className="order-3 flex w-full items-center justify-center gap-1 border-t border-[#F0E6D2] pt-1.5 md:order-2 md:w-auto md:border-t-0 md:pt-0 sm:gap-2">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs sm:text-sm transition-colors ${
                    isActive
                      ? 'font-bold text-[#B45309]'
                      : 'font-medium text-[#5C5347] hover:bg-[#FAF5E8] hover:text-[#231F1A]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>{label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 left-1/2 h-[2.5px] w-7 -translate-x-1/2 rounded-full bg-[#F5B700]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="order-2 flex items-center gap-2 md:order-3">
            <Link
              to="/transaksi?overBudget=true"
              title="Cek Alarm Over-Budget"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E7DCC6]/90 bg-[#FAF5E8]/90 text-[#6B6257] transition-colors hover:bg-[#F5EBD6] hover:text-[#92400E]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full border border-white bg-[#DC2626] px-1 text-[10px] font-extrabold text-white tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setShowTxModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F5B700] px-3.5 py-2 text-xs font-bold text-[#3B1E0D] shadow-[0_4px_12px_rgba(245,183,0,0.34)] transition hover:bg-[#E5A800] active:translate-y-0.5 sm:px-4 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Catat Transaksi</span>
              <span className="sm:hidden">Catat</span>
            </button>
          </div>
        </div>
      </header>

      <main
        className={
          location.pathname === '/'
            ? 'relative z-10 w-full'
            : 'relative z-10 mx-auto max-w-6xl px-4 pb-8 pt-28 md:pt-24 sm:px-6'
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
