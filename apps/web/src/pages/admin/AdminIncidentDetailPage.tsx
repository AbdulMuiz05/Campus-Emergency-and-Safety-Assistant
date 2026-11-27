import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CalendarClock, EyeOff, FileWarning, ImageIcon, MapPin, ShieldCheck, UserRound } from 'lucide-react';
import { INCIDENT_CATEGORIES, INCIDENT_STATUSES, STATUS_META } from '@campus/shared';
import { apiErrorMessage, incidentApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, relativeTime } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { StatusBadge, Badge } from '../../components/ui/Badge';
import { Textarea } from '../../components/ui/Field';
import { CardSkeleton, ErrorState } from '../../components/ui/States';

export function AdminIncidentDetailPage() {
  const { id = '' } = useParams();
  const toast = useToast();
  const { subscribe } = useRealtime();
  const { data, setData, loading, error, refresh } = useFetch(
    async () => (await incidentApi.get(id)).data,
    [id],
  );

  const [status, setStatus] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const u1 = subscribe('incident:update', () => void refresh(true));
    const u2 = subscribe('incident:new', () => void refresh(true));
    return () => {
      u1();
      u2();
    };
  }, [subscribe, refresh]);

  if (loading && !data) return <CardSkeleton rows={6} />;

  if (error && !data) {
    return (
      <div>
        <PageHeader title="Incident report" back="/admin/incidents" />
        <ErrorState message={error} onRetry={() => void refresh()} />
      </div>
    );
  }

  if (!data) return null;

  const category = INCIDENT_CATEGORIES.find((item) => item.value === data.category);

  const addUpdate = async () => {
    setFormError(null);
    if (message.trim().length < 1) {
      setFormError('Add a message describing the action taken.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await incidentApi.addUpdate(data.id, status || undefined, message.trim());
      setData(response.data);
      setMessage('');
      setStatus('');
      toast.success('Incident updated.');
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={category?.label ?? data.category}
        subtitle={`${data.referenceId} · reported ${formatDateTime(data.createdAt)}`}
        back="/admin/incidents"
        eyebrow="Incident investigation"
        actions={<StatusBadge status={data.status} />}
      />

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <section className="card p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warning-50 text-warning-700">
                <FileWarning className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-ink">{category?.label ?? data.category}</h2>
                  {data.anonymous && <Badge tone="neutral">Anonymous report</Badge>}
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">{data.description}</p>
              </div>
            </div>

            <dl className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">Happened</dt>
                  <dd className="text-sm text-ink">{formatDateTime(data.happenedAt)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">Location</dt>
                  <dd className="text-sm text-ink">{data.location}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">Reported by</dt>
                  <dd className="text-sm text-ink">{data.student?.name ?? 'Anonymous reporter'}</dd>
                  {data.student?.studentId && <dd className="text-xs text-muted">ID {data.student.studentId}</dd>}
                </div>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">Assigned officer</dt>
                  <dd className="text-sm text-ink">{data.assignedTo?.name ?? 'Not assigned'}</dd>
                </div>
              </div>
            </dl>

            {data.images.length > 0 && (
              <div className="mt-4 border-t border-line pt-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                  <ImageIcon className="h-3.5 w-3.5" aria-hidden /> Attached photos
                </p>
                <div className="flex flex-wrap gap-2">
                  {data.images.map((image) => (
                    <a
                      key={image}
                      href={image}
                      target="_blank"
                      rel="noreferrer"
                      className="h-20 w-20 overflow-hidden rounded-lg border border-line"
                    >
                      <img src={image} alt="Incident attachment" className="h-full w-full object-cover" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Case updates</h2>
            <p className="mt-0.5 text-xs text-muted">Updates are visible to the reporter in their incident status page.</p>
            <ol className="mt-4 space-y-4">
              {[...data.updates].reverse().map((update, index) => (
                <li key={`${update.at}-${index}`} className="relative border-s border-line pb-1 ps-4 last:pb-0">
                  <span className="absolute -start-[5px] top-1 h-2.5 w-2.5 rounded-full bg-brand-600 ring-4 ring-surface" aria-hidden />
                  <p className="text-sm text-ink">{update.message}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatDateTime(update.at)}
                    {update.by?.name ? ` · ${update.by.name}` : ''} · {relativeTime(update.at)}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Add an update</h2>
            <div className="mt-3 space-y-3">
              <div>
                <label htmlFor="incident-status" className="field-label">
                  Change status
                </label>
                <select
                  id="incident-status"
                  className="field-input"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="">Keep current status ({STATUS_META[data.status]?.label ?? data.status})</option>
                  {INCIDENT_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {STATUS_META[value]?.label ?? value}
                    </option>
                  ))}
                </select>
              </div>
              <Textarea
                label="Message"
                rows={4}
                placeholder="Describe the action taken or next steps."
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={1000}
                required
              />
              {formError && (
                <div className="rounded-xl border border-danger/20 bg-danger-50 px-3 py-2 text-sm text-danger-700" role="alert">
                  {formError}
                </div>
              )}
              <Button fullWidth loading={submitting} onClick={() => void addUpdate()}>
                Post update
              </Button>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <EyeOff className="h-4 w-4 text-muted" aria-hidden /> Reporter privacy
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Anonymous reports do not expose the reporter to other students. Handle this report according to campus
              safeguarding policy and avoid sharing identifying details in public updates.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
