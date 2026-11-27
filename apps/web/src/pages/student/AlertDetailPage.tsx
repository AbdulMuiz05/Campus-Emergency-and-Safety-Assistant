import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { BellRing, CalendarClock, MapPin, ShieldAlert } from 'lucide-react';
import { ALERT_CATEGORIES, ALERT_SEVERITIES } from '@campus/shared';
import { alertApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { formatDateTime } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';
import { ErrorState, PageSkeleton } from '../../components/ui/States';
import { iconByName } from '../../lib/icons';

export function AlertDetailPage() {
  const { id = '' } = useParams();
  const { data: alert, setData, loading, error, refresh } = useFetch(
    async () => (await alertApi.get(id)).data,
    [id],
  );

  useEffect(() => {
    if (!alert || alert.read) return;
    alertApi
      .markRead(alert.id)
      .then((response) => setData(response.data))
      .catch(() => undefined);
  }, [alert?.id, alert?.read]);

  if (loading && !alert) return <PageSkeleton />;
  if (error && !alert) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Safety alert" back="/alerts" />
        <ErrorState message={error} onRetry={() => void refresh()} />
      </div>
    );
  }
  if (!alert) return null;

  const categoryMeta = ALERT_CATEGORIES.find((item) => item.value === alert.category);
  const severityMeta = ALERT_SEVERITIES.find((item) => item.value === alert.severity);
  const Icon = iconByName(categoryMeta?.icon ?? 'BellRing');

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Safety alert" subtitle="Official campus safety information." back="/alerts" eyebrow={categoryMeta?.label} />

      <article className="card overflow-hidden">
        <div
          className={`px-5 py-5 ${
            alert.severity === 'critical'
              ? 'bg-danger-50'
              : alert.severity === 'warning'
                ? 'bg-warning-50'
                : 'bg-brand-50'
          }`}
        >
          <div className="flex items-start gap-3">
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white ${
                alert.severity === 'critical'
                  ? 'bg-danger'
                  : alert.severity === 'warning'
                    ? 'bg-warning'
                    : 'bg-brand-600'
              }`}
            >
              <Icon className="h-6 w-6" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={severityMeta?.tone ?? 'info'}>{severityMeta?.label ?? alert.severity}</Badge>
                <Badge tone="neutral">{categoryMeta?.label ?? alert.category}</Badge>
                {!alert.active && <Badge tone="neutral">Inactive</Badge>}
              </div>
              <h1 className="mt-2 text-xl font-semibold leading-snug text-ink sm:text-2xl">{alert.title}</h1>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink">{alert.description}</p>

          <dl className="grid gap-3 rounded-xl bg-canvas p-4 sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Published</dt>
                <dd className="text-sm text-ink">{formatDateTime(alert.publishedAt)}</dd>
              </div>
            </div>
            {alert.location && (
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">Location</dt>
                  <dd className="text-sm text-ink">{alert.location}</dd>
                </div>
              </div>
            )}
          </dl>

          <div className="flex items-start gap-2 rounded-xl border border-line p-3 text-xs text-muted">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden />
            Alerts are issued by authorised campus security and administration staff. Follow any instructions given
            by responders on the ground.
          </div>
        </div>
      </article>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted">
        <BellRing className="h-3.5 w-3.5" aria-hidden /> You can manage alert notifications in your profile settings.
      </p>
    </div>
  );
}
