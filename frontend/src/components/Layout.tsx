import { Bell, CalendarDays, LayoutDashboard, Plus, Receipt, TrendingUp } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { KoinEmasSprite } from './PixelIcons';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/periode', label: 'Periode', icon: CalendarDays, end: false },
  { to: '/transaksi', label: 'Transaksi', icon: Receipt, end: false },
  { to: '/investasi', label: 'Investasi', icon: TrendingUp, end: false },
];

export function Layout() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FAF5E8] text-[#231F1A]">
      <header className="sticky top-0 z-30 border-b border-[#E7DCC6] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <KoinEmasSprite className="h-9 w-9" />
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
                  `inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm transition-colors ${
                    isActive
                      ? 'bg-[#FEF3C7] font-semibold text-[#92400E] border border-[#F5D06B]'
                      : 'font-medium text-[#6B6257] hover:bg-[#FAF5E8] hover:text-[#231F1A]'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/transaksi?overBudget=true"
              title="Cek Alarm Over-Budget"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7DCC6] bg-[#FFFDF4] text-[#6B6257] transition-colors hover:bg-[#FEF3C7] hover:text-[#92400E]"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => navigate('/transaksi')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D99B00] bg-[#F5B700] px-4 py-2 text-sm font-semibold text-[#231F1A] shadow-sm transition-colors hover:bg-[#E5A800]"
            >
              <Plus className="h-4 w-4" />
              <span>Catat Transaksi</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
