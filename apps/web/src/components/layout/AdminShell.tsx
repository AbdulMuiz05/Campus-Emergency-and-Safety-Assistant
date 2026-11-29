import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ClipboardCheck,
  FileWarning,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Megaphone,
  Menu,
  PackageSearch,
  ScrollText,
  Siren,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useRealtime } from '../../context/RealtimeContext';
import { cn, initials } from '../../lib/utils';
import { Logo } from '../brand/Logo';
import { NotificationBell } from '../NotificationBell';
import { ConnectionBanner } from './ConnectionBanner';

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/emergencies', label: 'Emergencies', icon: Siren },
  { to: '/admin/medical', label: 'Medical Requests', icon: HeartPulse },
  { to: '/admin/incidents', label: 'Incidents', icon: FileWarning },
  { to: '/admin/claims', label: 'Claims', icon: ClipboardCheck },
  { to: '/admin/lost-found', label: 'Lost & Found', icon: PackageSearch, adminOnly: true },
  { to: '/admin/alerts', label: 'Safety Alerts', icon: Megaphone, adminOnly: true },
  { to: '/admin/locations', label: 'Campus Locations', icon: MapPinned, adminOnly: true },
  { to: '/admin/users', label: 'Users & Staff', icon: Users, adminOnly: true },
  { to: '/admin/audit', label: 'Audit Logs', icon: ScrollText, adminOnly: true },
  { to: '/admin/profile', label: 'My Profile', icon: UserRound },
];

export function AdminShell() {
  const { user, logout } = useAuth();
  const { t } = useSettings();
  const { connected, degraded } = useRealtime();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const signOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const items = NAV.filter((item) => !item.adminOnly || user?.role === 'admin');

  const navContent = (
    <>
      <div className="px-5 pb-5 pt-5">
        <Logo to="/admin" />
      </div>
      <div className="px-4 pb-3">
        <div className="rounded-xl bg-brand-50 px-3 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">Signed in as</p>
          <p className="truncate text-sm font-semibold capitalize text-ink">{user?.role} staff</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Staff navigation">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                isActive ? 'bg-brand-600 text-white shadow-sm' : 'text-muted hover:bg-canvas hover:text-ink',
              )
            }
          >
            <item.icon className="h-[18px] w-[18px]" aria-hidden />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-sm font-semibold text-teal-700">
            {initials(user?.name ?? 'Staff')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{user?.name}</p>
            <p className="truncate text-xs capitalize text-muted">{user?.role}</p>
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
    </>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col border-e border-line bg-surface lg:flex">
        {navContent}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setDrawerOpen(false)} aria-hidden />
          <aside className="absolute inset-y-0 start-0 flex w-72 flex-col bg-surface shadow-float">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute end-3 top-4 rounded-lg p-1.5 text-muted hover:bg-canvas"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      <div className="lg:ps-64">
        <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
          <ConnectionBanner />
          <div className="mx-auto flex h-16 max-w-content items-center justify-between gap-3 px-4 lg:px-8">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="rounded-xl border border-line p-2.5 text-muted transition hover:bg-canvas hover:text-ink lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" aria-hidden />
              </button>
              <div className="hidden items-center gap-2 lg:flex">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 text-xs font-medium text-muted">
                  <span
                    className={cn('h-1.5 w-1.5 rounded-full', connected ? 'bg-success' : degraded ? 'bg-muted' : 'bg-warning')}
                    aria-hidden
                  />
                  {connected ? 'Live dispatch updates' : degraded ? 'Dispatch updates via polling' : 'Reconnecting for live updates'}
                </span>
              </div>
              <div className="flex items-center gap-2 lg:hidden">
                <Logo compact to="/admin" />
                <span className="text-sm font-semibold text-ink">Staff Console</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <NotificationBell />
              <span className="hidden rounded-full border border-line px-3 py-1 text-xs font-medium capitalize text-muted sm:inline">
                {user?.role}
              </span>
              <button
                type="button"
                onClick={() => void signOut()}
                className="rounded-xl border border-line p-2.5 text-muted transition hover:bg-canvas hover:text-danger lg:hidden"
                aria-label={t('nav.signOut')}
              >
                <LogOut className="h-5 w-5" aria-hidden />
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-content px-4 pb-16 pt-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
