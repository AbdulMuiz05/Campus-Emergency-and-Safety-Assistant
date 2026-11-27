import { useParams } from 'react-router-dom';
import { CalendarClock, EyeOff, FileWarning, MapPin, MessageSquare, UserRound } from 'lucide-react';
import { INCIDENT_CATEGORIES, STATUS_META } from '@campus/shared';
import { incidentApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { formatDateTime } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge, Badge } from '../../components/ui/Badge';
import { ErrorState, PageSkeleton } from '../../components/ui/States';

export function IncidentDetailPage() {
  const { id = '' } = useParams();
  const { data: incident, loading, error, refresh } = useFetch(
    async () => (await incidentApi.get(id)).data,
    [id],
  );

  if (loading && !incident) return <PageSkeleton />;
  if (error && !incident) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Incident report" back="/requests" />
        <ErrorState message={error} onRetry={() => void refresh()} />
      </div>
    );
  }
  if (!incident) return null;

  const category = INCIDENT_CATEGORIES.find((item) => item.value === incident.category);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Incident report"
        subtitle={`Report ${incident.referenceId}`}
        back="/requests"
        eyebrow={category?.label ?? 'Incident'}
      />

      <div className="space-y-5">
        <section className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warning-50 text-warning">
                <FileWarning className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-ink">{category?.label ?? incident.category}</h2>
                <p className="mt-0.5 text-sm text-muted">Submitted {formatDateTime(incident.createdAt)}</p>
              </div>
            </div>
            <StatusBadge status={incident.status} />
          </div>

          <p className="mt-4 whitespace-pre-wrap rounded-xl bg-canvas px-4 py-3 text-sm leading-relaxed text-ink">
            {incident.description}
          </p>

          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Happened</dt>
                <dd className="text-sm text-ink">{formatDateTime(incident.happenedAt)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Location</dt>
                <dd className="text-sm text-ink">{incident.location}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Assigned officer</dt>
                <dd className="text-sm text-ink">{incident.assignedTo?.name ?? 'Not assigned yet'}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Visibility</dt>
                <dd className="mt-0.5">
                  {incident.anonymous ? <Badge tone="neutral">Anonymous report</Badge> : <Badge tone="info">Named report</Badge>}
                </dd>
              </div>
            </div>
          </dl>

          {incident.images.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Photos</p>
              <div className="flex flex-wrap gap-2">
                {incident.images.map((url) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer" className="h-20 w-20 overflow-hidden rounded-xl border border-line">
                    <img src={url} alt="Incident attachment" className="h-full w-full object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="card p-5" aria-labelledby="updates-heading">
          <div className="mb-4 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-brand-600" aria-hidden />
            <h2 id="updates-heading" className="text-sm font-semibold text-ink">
              Investigation updates
            </h2>
          </div>

          {incident.updates.length === 0 ? (
            <div className="rounded-xl bg-canvas px-4 py-6 text-center text-sm text-muted">
              No updates yet. Campus security will add notes as they review your report.
            </div>
          ) : (
            <ol className="space-y-4">
              {[...incident.updates].reverse().map((update, index) => (
                <li key={`${update.at}-${index}`} className="flex gap-3">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-600" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-ink">{update.message}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {formatDateTime(update.at)}
                      {update.by?.name ? ` · ${update.by.name}` : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}

          <p className="mt-4 border-t border-line pt-3 text-xs text-muted">
            Current status: {STATUS_META[incident.status]?.label ?? incident.status}. You will be notified when the
            status changes.
          </p>
        </section>
      </div>
    </div>
  );
}
