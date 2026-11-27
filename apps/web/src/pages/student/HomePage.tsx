import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  ChevronRight,
  ClipboardList,
  Contact,
  HeartPulse,
  Lightbulb,
  MapPin,
  PackageSearch,
  ShieldAlert,
  Siren,
  Timer,
  TriangleAlert,
} from 'lucide-react';
import { SAFETY_TIPS, STATUS_META } from '@campus/shared';
import { dashboardApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import { cn, formatDateTime, relativeTime } from '../../lib/utils';
import { LinkButton } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { ErrorState, PageSkeleton, EmptyState } from '../../components/ui/States';

const QUICK_ACTIONS = [
  { to: '/medical', label: 'Medical Help', icon: HeartPulse, tint: 'bg-teal-50 text-teal-700' },
  { to: '/safety-timer', label: 'Safety Timer', icon: Timer, tint: 'bg-warning-50 text-warning-700' },
  { to: '/map', label: 'Campus Map', icon: MapPin, tint: 'bg-brand-50 text-brand-700' },
  { to: '/incidents/report', label: 'Report Incident', icon: TriangleAlert, tint: 'bg-danger-50 text-danger-700' },
  { to: '/lost-found', label: 'Lost & Found', icon: PackageSearch, tint: 'bg-brand-50 text-brand-700' },
  { to: '/contacts', label: 'Trusted Contacts', icon: Contact, tint: 'bg-success-50 text-success-700' },
];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function HomePage() {
  const { user } = useAuth();
  const { subscribe } = useRealtime();
  const { data, loading, error, refresh } = useFetch(
    async () => (await dashboardApi.student()).data,
    [user?.id],
  );

  useEffect(() => {
    const unsubscribeEmergency = subscribe('emergency:update', () => void refresh(true));
    const unsubscribeMedical = subscribe('medical:update', () => void refresh(true));
    const unsubscribeTimer = subscribe('safety-timer:update', () => void refresh(true));
    return () => {
      unsubscribeEmergency();
      unsubscribeMedical();
      unsubscribeTimer();
    };
  }, [subscribe, refresh]);

  if (loading && !data) return <PageSkeleton />;
  if (error && !data) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!data) return null;

  const firstName = user?.name.split(' ')[0] ?? 'Student';

  return (
    <div className="space-y-6">
      <section className="card overflow-hidden">
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1.4fr_auto] lg:items-center">
          <div>
            <p className="text-sm font-medium text-teal-700">{greeting()},</p>
            <h1 className="mt-1 text-[26px] font-semibold leading-tight tracking-tight text-ink">
              {firstName} <span aria-hidden>👋</span>
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
              Your campus safety tools are ready. In an emergency, use SOS to alert campus security with your exact
              location.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              <LinkButton to="/emergency" variant="danger" size="lg" icon={<Siren className="h-5 w-5" />}>
                Emergency SOS
              </LinkButton>
              <LinkButton to="/medical" variant="outline" size="lg" icon={<HeartPulse className="h-5 w-5" />}>
                Medical Help
              </LinkButton>
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <Link
              to="/emergency"
              aria-label="Start emergency SOS"
              className="sos-pulse flex h-36 w-36 flex-col items-center justify-center rounded-full bg-danger text-white shadow-float transition hover:bg-danger-700 focus-visible:ring-4 focus-visible:ring-danger/30 sm:h-40 sm:w-40"
            >
              <Siren className="h-9 w-9" aria-hidden />
              <span className="mt-1 text-2xl font-bold tracking-wider">SOS</span>
              <span className="mt-0.5 text-[11px] font-medium text-white/85">Tap for help</span>
            </Link>
          </div>
        </div>
      </section>

      {(data.activeEmergency || data.activeMedical || data.activeTimer) && (
        <section aria-label="Active requests" className="grid gap-4 lg:grid-cols-2">
          {data.activeEmergency && (
            <Link
              to={`/emergency/${data.activeEmergency.id}`}
              className="card flex items-center gap-4 border-danger/30 bg-danger-50/50 p-4 transition hover:border-danger/50"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-danger text-white">
                <Siren className="h-6 w-6" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-danger">Active emergency</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-ink">
                  {data.activeEmergency.referenceId} · {STATUS_META[data.activeEmergency.status]?.label}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted">
                  {data.activeEmergency.location.label || 'Campus'} · {relativeTime(data.activeEmergency.createdAt)}
                </p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-danger/70 rtl:rotate-180" aria-hidden />
            </Link>
          )}

          {data.activeMedical && (
            <Link
              to={`/medical/${data.activeMedical.id}`}
              className="card flex items-center gap-4 border-teal-600/20 bg-teal-50/60 p-4 transition hover:border-teal-600/40"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
                <HeartPulse className="h-6 w-6" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">Active medical request</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-ink">
                  {data.activeMedical.referenceId} · {STATUS_META[data.activeMedical.status]?.label}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted">{relativeTime(data.activeMedical.createdAt)}</p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-teal-700/70 rtl:rotate-180" aria-hidden />
            </Link>
          )}

          {data.activeTimer && (
            <Link
              to="/safety-timer"
              className="card flex items-center gap-4 border-warning/20 bg-warning-50/60 p-4 transition hover:border-warning/40"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-warning text-white">
                <Timer className="h-6 w-6" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-warning-700">Safety timer running</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-ink">
                  Expires {formatDateTime(data.activeTimer.expiresAt)}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted">
                  {data.activeTimer.destination || 'Check in before the timer ends'}
                </p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-warning-700/70 rtl:rotate-180" aria-hidden />
            </Link>
          )}
        </section>
      )}

      <section aria-labelledby="quick-actions-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="quick-actions-heading" className="text-base font-semibold text-ink">
            Quick actions
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {QUICK_ACTIONS.map((action) => (
            <Link
              key={action.to}
              to={action.to}
              className="card group flex flex-col items-start gap-3 p-4 transition hover:border-brand-200 hover:shadow-float"
            >
              <span className={cn('rounded-xl p-2.5', action.tint)}>
                <action.icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="text-sm font-medium leading-snug text-ink">{action.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-5" aria-labelledby="recent-heading">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="recent-heading" className="text-base font-semibold text-ink">
              Recent requests
            </h2>
            <Link to="/requests" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">
              View all <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </Link>
          </div>

          {data.recentRequests.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No requests yet"
              description="Your emergency, medical and incident history will appear here."
              className="border-0 bg-canvas py-8"
            />
          ) : (
            <ul className="divide-y divide-line">
              {data.recentRequests.map((request) => (
                <li key={`${request.kind}-${request.id}`}>
                  <Link
                    to={request.kind === 'emergency' ? `/emergency/${request.id}` : `/medical/${request.id}`}
                    className="flex items-center gap-3 py-3 transition hover:opacity-80"
                  >
                    <span
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                        request.kind === 'emergency' ? 'bg-danger-50 text-danger' : 'bg-teal-50 text-teal-700',
                      )}
                    >
                      {request.kind === 'emergency' ? (
                        <ShieldAlert className="h-5 w-5" aria-hidden />
                      ) : (
                        <HeartPulse className="h-5 w-5" aria-hidden />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{request.title}</span>
                      <span className="block text-xs text-muted">
                        {request.referenceId} · {relativeTime(request.createdAt)}
                      </span>
                    </span>
                    <StatusBadge status={request.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="card p-5" aria-labelledby="alerts-heading">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 id="alerts-heading" className="text-base font-semibold text-ink">
                Safety alerts
              </h2>
              <Link to="/alerts" className="text-sm font-medium text-brand-600 hover:text-brand-700">
                View all
              </Link>
            </div>
            {data.alerts.length === 0 ? (
              <p className="rounded-xl bg-canvas px-3 py-4 text-sm text-muted">No active alerts right now.</p>
            ) : (
              <ul className="space-y-3">
                {data.alerts.map((alert) => (
                  <li key={alert.id}>
                    <Link
                      to={`/alerts/${alert.id}`}
                      className="flex items-start gap-3 rounded-xl border border-line p-3 transition hover:bg-canvas"
                    >
                      <span
                        className={cn(
                          'mt-0.5 rounded-lg p-1.5',
                          alert.severity === 'critical'
                            ? 'bg-danger-50 text-danger'
                            : alert.severity === 'warning'
                              ? 'bg-warning-50 text-warning'
                              : 'bg-brand-50 text-brand-700',
                        )}
                      >
                        <BellRing className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-ink">{alert.title}</span>
                        <span className="mt-0.5 block text-xs text-muted">{relativeTime(alert.publishedAt)}</span>
                      </span>
                      {!alert.read && <span className="mt-1 h-2 w-2 rounded-full bg-brand-600" aria-label="Unread" />}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-5" aria-labelledby="tips-heading">
            <div className="mb-3 flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-warning" aria-hidden />
              <h2 id="tips-heading" className="text-base font-semibold text-ink">
                Safety tips
              </h2>
            </div>
            <ul className="space-y-2.5">
              {SAFETY_TIPS.slice(0, 4).map((tip) => (
                <li key={tip} className="flex gap-2 text-sm leading-relaxed text-muted">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" aria-hidden />
                  {tip}
                </li>
              ))}
            </ul>
            <Link
              to="/map"
              className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              Find safe zones on the map
              <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
