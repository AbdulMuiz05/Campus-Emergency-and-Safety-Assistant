import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, MapPin } from 'lucide-react';
import { ALERT_CATEGORIES, ALERT_SEVERITIES } from '@campus/shared';
import { alertApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { cn, relativeTime } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { EmptyState, ErrorState, PageSkeleton } from '../../components/ui/States';
import { iconByName } from '../../lib/icons';

export function AlertsPage() {
  const { data: alerts, loading, error, refresh } = useFetch(async () => (await alertApi.list()).data, []);
  const [category, setCategory] = useState('all');

  const filtered = useMemo(
    () => (alerts ?? []).filter((alert) => category === 'all' || alert.category === category),
    [alerts, category],
  );

  const unread = (alerts ?? []).filter((alert) => !alert.read).length;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Safety Alerts"
        subtitle="Official updates from campus security and administration."
        back="/home"
        eyebrow="Stay informed"
        actions={
          unread > 0 ? (
            <Badge tone="info" dot>
              {unread} unread
            </Badge>
          ) : undefined
        }
      />

      {loading && !alerts ? (
        <PageSkeleton />
      ) : error && !alerts ? (
        <ErrorState message={error} onRetry={() => void refresh()} />
      ) : (
        <div className="space-y-4">
          <div className="flex gap-1.5 overflow-x-auto rounded-xl border border-line bg-surface p-1 scroll-thin" role="tablist" aria-label="Alert categories">
            <button
              type="button"
              role="tab"
              aria-selected={category === 'all'}
              onClick={() => setCategory('all')}
              className={cn(
                'whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition',
                category === 'all' ? 'bg-brand-600 text-white' : 'text-muted hover:bg-canvas hover:text-ink',
              )}
            >
              All
            </button>
            {ALERT_CATEGORIES.map((option) => (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={category === option.value}
                onClick={() => setCategory(option.value)}
                className={cn(
                  'whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition',
                  category === option.value ? 'bg-brand-600 text-white' : 'text-muted hover:bg-canvas hover:text-ink',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={BellRing}
              title="No alerts in this category"
              description="There are no active safety alerts right now. We will notify you if anything changes."
            />
          ) : (
            <ul className="space-y-3">
              {filtered.map((alert) => {
                const categoryMeta = ALERT_CATEGORIES.find((item) => item.value === alert.category);
                const severityMeta = ALERT_SEVERITIES.find((item) => item.value === alert.severity);
                const Icon = iconByName(categoryMeta?.icon);
                return (
                  <li key={alert.id}>
                    <Link
                      to={`/alerts/${alert.id}`}
                      className={cn(
                        'card flex items-start gap-4 p-4 transition hover:border-brand-200 hover:shadow-float sm:p-5',
                        !alert.read && 'border-brand-200 bg-brand-50/20',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                          alert.severity === 'critical'
                            ? 'bg-danger text-white'
                            : alert.severity === 'warning'
                              ? 'bg-warning text-white'
                              : 'bg-brand-50 text-brand-700',
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-semibold text-ink sm:text-base">{alert.title}</h2>
                          {!alert.read && <span className="h-2 w-2 rounded-full bg-brand-600" aria-label="Unread" />}
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm text-muted">{alert.description}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                          <Badge tone={severityMeta?.tone ?? 'info'}>{severityMeta?.label ?? alert.severity}</Badge>
                          <span>{categoryMeta?.label ?? alert.category}</span>
                          <span>·</span>
                          <span>{relativeTime(alert.publishedAt)}</span>
                          {alert.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" aria-hidden /> {alert.location}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
