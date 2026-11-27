import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Check, Clock, MapPin, MessageSquare, Phone, Siren, UserRound, XCircle } from 'lucide-react';
import {
  EMERGENCY_TYPES,
  MEDICAL_KINDS,
  REQUEST_STATUS_FLOW,
  STATUS_META,
  SEVERITIES,
} from '@campus/shared';
import { emergencyApi, medicalApi, apiErrorMessage } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { cn, formatDateTime } from '../../lib/utils';
import { Button, LinkButton } from '../../components/ui/Button';
import { StatusBadge, Badge } from '../../components/ui/Badge';
import { PageHeader } from '../../components/ui/PageHeader';
import { PageSkeleton, ErrorState } from '../../components/ui/States';
import { Modal } from '../../components/ui/Modal';
import { StatusTimeline } from '../../components/StatusTimeline';
import { RequestChat } from '../../components/RequestChat';

export function RequestStatusPage({ kind }: { kind: 'emergency' | 'medical' }) {
  const { id = '' } = useParams();
  const { subscribe, connected } = useRealtime();
  const toast = useToast();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const fetcher = kind === 'emergency' ? emergencyApi.get : medicalApi.get;
  const { data, setData, loading, error, refresh } = useFetch(
    async () => (await fetcher(id)).data,
    [id, kind],
  );

  useEffect(() => {
    if (!id) return;
    const event = kind === 'emergency' ? 'emergency:update' : 'medical:update';
    const unsubscribe = subscribe(event, () => void refresh(true));
    const poll = window.setInterval(() => void refresh(true), connected ? 45000 : 20000);
    return () => {
      unsubscribe();
      window.clearInterval(poll);
    };
  }, [id, kind, subscribe, refresh, connected]);

  if (loading && !data) return <PageSkeleton />;
  if (error && !data) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title={kind === 'emergency' ? 'Emergency status' : 'Medical request status'} back="/requests" />
        <ErrorState message={error} onRetry={() => void refresh()} />
      </div>
    );
  }
  if (!data) return null;

  const isEmergency = kind === 'emergency';
  const typeMeta = isEmergency
    ? EMERGENCY_TYPES.find((item) => item.value === (data as typeof data & { type: string }).type)
    : MEDICAL_KINDS.find((item) => item.value === (data as typeof data & { kind: string }).kind);
  const severity =
    isEmergency && 'severity' in data ? SEVERITIES.find((item) => item.value === data.severity) : undefined;

  const final = ['resolved', 'cancelled'].includes(data.status);
  const canCancel = ['submitted', 'received'].includes(data.status);
  const currentIndex = REQUEST_STATUS_FLOW.indexOf(data.status as (typeof REQUEST_STATUS_FLOW)[number]);

  const cancel = async () => {
    setCancelling(true);
    setCancelError(null);
    try {
      const response = isEmergency ? await emergencyApi.cancel(id) : await medicalApi.cancel(id);
      setData(response.data);
      setCancelOpen(false);
      toast.success('Request cancelled.');
    } catch (err) {
      setCancelError(apiErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const sendMessage = async (message: string) => {
    if (isEmergency) await emergencyApi.sendMessage(id, message);
    else await medicalApi.sendMessage(id, message);
    await refresh(true);
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={isEmergency ? 'Emergency status' : 'Medical request status'}
        subtitle="This page updates automatically as responders take action."
        back="/requests"
        eyebrow={data.referenceId}
        actions={
          canCancel ? (
            <Button variant="outline" size="sm" onClick={() => setCancelOpen(true)} icon={<XCircle className="h-4 w-4" />}>
              Cancel request
            </Button>
          ) : undefined
        }
      />

      <div className="space-y-5">
        <section className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <span
                className={cn(
                  'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white',
                  isEmergency ? 'bg-danger' : 'bg-teal-600',
                )}
              >
                {isEmergency ? <Siren className="h-6 w-6" aria-hidden /> : <Phone className="h-6 w-6" aria-hidden />}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-ink">{typeMeta?.label ?? 'Request'}</h2>
                  <StatusBadge status={data.status} />
                  {severity && <Badge tone={severity.tone}>{severity.label} severity</Badge>}
                </div>
                <p className="mt-1 text-sm text-muted">
                  {data.referenceId} · Submitted {formatDateTime(data.createdAt)}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-muted">Current status</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">{STATUS_META[data.status]?.label ?? data.status}</p>
            </div>
          </div>

          <div className="mt-5 flex items-start gap-2 rounded-xl bg-canvas px-3 py-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
            <div className="min-w-0 text-sm">
              <span className="font-medium text-ink">{data.location.label || 'Campus location'}</span>
              <span className="ms-2 text-xs text-muted">
                {data.location.lat.toFixed(5)}, {data.location.lng.toFixed(5)}
              </span>
            </div>
          </div>

          {data.description && (
            <div className="mt-3 rounded-xl bg-canvas px-3 py-2.5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">Description</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{data.description}</p>
            </div>
          )}
        </section>

        <section className="card p-5" aria-labelledby="progress-heading">
          <h2 id="progress-heading" className="mb-4 text-sm font-semibold text-ink">
            Progress
          </h2>
          {data.status === 'cancelled' ? (
            <div className="flex items-center gap-2 rounded-xl bg-canvas px-3 py-3 text-sm text-muted">
              <XCircle className="h-4 w-4 text-danger" aria-hidden />
              This request was cancelled.
            </div>
          ) : (
            <ol className="flex items-start gap-1 overflow-x-auto pb-1 scroll-thin">
              {REQUEST_STATUS_FLOW.map((step, index) => {
                const complete = index <= currentIndex;
                const active = index === currentIndex;
                return (
                  <li key={step} className="flex min-w-[86px] flex-1 flex-col items-center text-center">
                    <div className="flex w-full items-center">
                      <span className={cn('h-0.5 flex-1', index === 0 ? 'bg-transparent' : complete ? 'bg-brand-600' : 'bg-line')} aria-hidden />
                      <span
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-semibold',
                          active
                            ? 'border-brand-600 bg-brand-600 text-white'
                            : complete
                              ? 'border-brand-600 bg-white text-brand-600'
                              : 'border-line bg-white text-muted',
                        )}
                      >
                        {complete && !active ? <Check className="h-3.5 w-3.5" aria-hidden /> : index + 1}
                      </span>
                      <span className={cn('h-0.5 flex-1', index === REQUEST_STATUS_FLOW.length - 1 ? 'bg-transparent' : complete ? 'bg-brand-600' : 'bg-line')} aria-hidden />
                    </div>
                    <span className={cn('mt-1.5 text-[11px] leading-tight', active ? 'font-semibold text-brand-700' : 'text-muted')}>
                      {STATUS_META[step]?.label ?? step}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <section className="card p-5" aria-labelledby="responder-heading">
            <h2 id="responder-heading" className="mb-3 text-sm font-semibold text-ink">
              Assigned responder
            </h2>
            {data.assignedTo ? (
              <div className="flex items-center gap-3 rounded-xl border border-line p-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                  <UserRound className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{data.assignedTo.name}</p>
                  <p className="text-xs capitalize text-muted">{data.assignedTo.role ?? 'Responder'}</p>
                </div>
                {data.assignedTo.phone && (
                  <a
                    href={`tel:${data.assignedTo.phone}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-brand-600 hover:bg-canvas"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden /> Call
                  </a>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl bg-canvas px-3 py-3 text-sm text-muted">
                <Clock className="h-4 w-4" aria-hidden />
                Waiting for a responder to be assigned.
              </div>
            )}

            {!final && (
              <p className="mt-3 text-xs text-muted">
                Estimated response information appears here as soon as a responder accepts your request.
              </p>
            )}
          </section>

          <section className="card p-5" aria-labelledby="timeline-heading">
            <h2 id="timeline-heading" className="mb-4 text-sm font-semibold text-ink">
              Status timeline
            </h2>
            <StatusTimeline entries={data.timeline} />
          </section>
        </div>

        <section className="card p-5" aria-labelledby="chat-heading">
          <div className="mb-3 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-brand-600" aria-hidden />
            <h2 id="chat-heading" className="text-sm font-semibold text-ink">
              Messages with the responding team
            </h2>
          </div>
          <RequestChat messages={data.messages ?? []} disabled={final} onSend={sendMessage} />
        </section>

        {!final && !canCancel && (
          <p className="text-center text-xs text-muted">
            A responder has already been assigned. Contact campus security directly if you need to cancel.
          </p>
        )}

        <div className="flex flex-wrap justify-center gap-2">
          <LinkButton to="/home" variant="outline">
            Back to home
          </LinkButton>
          <LinkButton to="/requests" variant="ghost">
            All my requests
          </LinkButton>
        </div>
      </div>

      <Modal
        open={cancelOpen}
        onClose={() => (cancelling ? null : setCancelOpen(false))}
        title="Cancel request?"
        description="Only cancel if you no longer need help. Responders may already be on the way."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCancelOpen(false)} disabled={cancelling}>
              Keep request
            </Button>
            <Button variant="danger" loading={cancelling} onClick={() => void cancel()}>
              Cancel request
            </Button>
          </>
        }
      >
        {cancelError && <p className="text-sm text-danger">{cancelError}</p>}
        <p className="text-sm text-muted">
          This will mark {data.referenceId} as cancelled. Campus security will be notified.
        </p>
      </Modal>
    </div>
  );
}
