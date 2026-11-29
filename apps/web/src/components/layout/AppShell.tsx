import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BellRing,
  ClipboardList,
  Contact,
  Home,
  LogOut,
  MapPin,
  Search,
  ShieldAlert,
  Siren,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useRealtime } from '../../context/RealtimeContext';
import { cn, initials } from '../../lib/utils';
import { Logo } from '../brand/Logo';
import { NotificationBell } from '../NotificationBell';
import { ConnectionBanner } from './ConnectionBanner';

const NAV_ITEMS = [
  { to: '/home', labelKey: 'nav.home', icon: Home, end: true },
  { to: '/requests', labelKey: 'nav.requests', icon: ClipboardList },
  { to: '/map', labelKey: 'nav.map', icon: MapPin },
  { to: '/alerts', labelKey: 'nav.alerts', icon: BellRing },
  { to: '/lost-found', labelKey: 'nav.lostFound', icon: Search },
  { to: '/contacts', labelKey: 'nav.contacts', icon: Contact },
  { to: '/profile', labelKey: 'nav.profile', icon: UserRound },
];

const MOBILE_ITEMS = NAV_ITEMS.filter((item) =>
  ['/home', '/map', '/alerts', '/lost-found', '/profile'].includes(item.to),
);

export function AppShell() {
  const { user, logout } = useAuth();
  const { t } = useSettings();
  const { connected, degraded } = useRealtime();
  const navigate = useNavigate();

  const signOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col border-e border-line bg-surface lg:flex">
        <div className="px-5 pb-4 pt-5">
          <Logo />
        </div>

        <div className="px-4 pb-4">
          <NavLink
            to="/emergency"
            className="group flex items-center gap-3 rounded-2xl bg-danger px-4 py-3.5 text-white shadow-sm transition hover:bg-danger-700"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
              <Siren className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{t('home.sos')}</span>
              <span className="block text-xs text-white/80">{t('home.sosHint')}</span>
            </span>
          </NavLink>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-muted hover:bg-canvas hover:text-ink',
                )
              }
            >
              <item.icon className="h-[18px] w-[18px]" aria-hidden />
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-line p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-sm font-semibold text-teal-700">
              {initials(user?.name ?? 'Student')}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{user?.name}</p>
              <p className="truncate text-xs capitalize text-muted">{user?.studentId || user?.role}</p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-lg p-2 text-muted transition hover:bg-canvas hover:text-danger"
              aria-label={t('nav.signOut')}
              title={t('nav.signOut')}
            >
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:ps-64">
        <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
          <ConnectionBanner />
          <div className="mx-auto flex h-16 max-w-content items-center justify-between gap-3 px-4 lg:px-8">
            <div className="flex items-center gap-2 lg:hidden">
              <Logo compact />
              <div className="leading-tight">
                <p className="text-sm font-semibold text-ink">Campus Safety</p>
                <p className="text-[11px] text-muted">Main Campus</p>
              </div>
            </div>
            <div className="hidden items-center gap-2 lg:flex">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 text-xs font-medium text-muted">
                <span
                  className={cn('h-1.5 w-1.5 rounded-full', connected ? 'bg-success' : degraded ? 'bg-muted' : 'bg-warning')}
                  aria-hidden
                />
                {connected ? 'Live updates on' : degraded ? 'Updates via polling' : 'Live updates reconnecting'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <NavLink
                to="/emergency"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-danger px-3 text-sm font-semibold text-white transition hover:bg-danger-700 lg:hidden"
              >
                <ShieldAlert className="h-4 w-4" aria-hidden />
                SOS
              </NavLink>
              <NotificationBell />
              <NavLink
                to="/profile"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-sm font-semibold text-teal-700 ring-1 ring-teal-100"
                aria-label="Profile and settings"
              >
                {initials(user?.name ?? 'Student')}
              </NavLink>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-content px-4 pb-28 pt-6 lg:px-8 lg:pb-10">
          <Outlet />
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
        aria-label="Mobile navigation"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5">
          {MOBILE_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-medium transition',
                  isActive ? 'text-brand-700' : 'text-muted hover:text-ink',
                )
              }
            >
              <item.icon className="h-5 w-5" aria-hidden />
              <span className="truncate">{t(item.labelKey)}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
