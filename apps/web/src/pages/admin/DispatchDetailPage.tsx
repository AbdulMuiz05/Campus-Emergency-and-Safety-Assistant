import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  CalendarClock,
  HeartPulse,
  MapPin,
  Phone,
  ShieldAlert,
  Siren,
  UserRound,
  UserRoundCheck,
  XCircle,
} from 'lucide-react';
import type { CampusLocation, EmergencyRequest, MedicalRequest } from '@campus/shared';
import { EMERGENCY_TYPES, MEDICAL_KINDS, REQUEST_STATUS_FLOW, SEVERITIES } from '@campus/shared';
import { apiErrorMessage, emergencyApi, medicalApi, userApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Textarea } from '../../components/ui/Field';
import { CardSkeleton, ErrorState } from '../../components/ui/States';
import { StatusTimeline } from '../../components/StatusTimeline';
import { RequestChat } from '../../components/RequestChat';
import { MapView } from '../../components/MapView';

type Kind = 'emergency' | 'medical';
type AnyRequest = EmergencyRequest | MedicalRequest;

const NEXT_STATUS = [
  { value: 'received', label: 'Acknowledge - received' },
  { value: 'assigned', label: 'Mark assigned' },
  { value: 'en_route', label: 'Responder en route' },
  { value: 'arrived', label: 'Responder arrived' },
  { value: 'resolved', label: 'Resolve request' },
];

export function DispatchDetailPage({ kind }: { kind: Kind }) {
  const { id = '' } = useParams();
  const toast = useToast();
  const { subscribe, connected } = useRealtime();
  const isEmergency = kind === 'emergency';

  const { data, setData, loading, error, refresh } = useFetch<AnyRequest>(
    async () => (await (isEmergency ? emergencyApi.get(id) : medicalApi.get(id))).data,
    [id, kind],
  );

  const { data: staff } = useFetch(async () => (await userApi.staffDirectory()).data, []);

  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [assignId, setAssignId] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const event = isEmergency ? 'emergency:update' : 'medical:update';
    const unsubscribe = subscribe(event, () => void refresh(true));
    const poll = window.setInterval(() => void refresh(true), connected ? 45000 : 20000);
    return () => {
      unsubscribe();
      window.clearInterval(poll);
    };
  }, [subscribe, refresh, connected, isEmergency]);

  useEffect(() => {
    if (data?.assignedTo?.id) setAssignId(data.assignedTo.id);
  }, [data?.assignedTo?.id]);

  const pseudoLocation = useMemo<CampusLocation | null>(() => {
    if (!data) return null;
    return {
      id: data.id,
      name: data.location?.label || (isEmergency ? 'Emergency location' : 'Medical request location'),
      category: isEmergency ? 'emergency_point' : 'medical',
      lat: data.location?.lat ?? 0,
      lng: data.location?.lng ?? 0,
      active: true,
    };
  }, [data, isEmergency]);

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <CardSkeleton rows={4} />
        <div className="grid gap-5 lg:grid-cols-2">
          <CardSkeleton rows={3} />
          <CardSkeleton rows={3} />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div>
        <PageHeader
          title={isEmergency ? 'Emergency request' : 'Medical request'}
          back={isEmergency ? '/admin/emergencies' : '/admin/medical'}
        />
        <ErrorState message={error} onRetry={() => void refresh()} />
      </div>
    );
  }

  if (!data) return null;

  const emergency = data as EmergencyRequest;
  const medical = data as MedicalRequest;
  const label = isEmergency
    ? EMERGENCY_TYPES.find((item) => item.value === emergency.type)?.label ?? emergency.type
    : MEDICAL_KINDS.find((item) => item.value === medical.kind)?.label ?? medical.kind;
  const severity = isEmergency ? SEVERITIES.find((item) => item.value === emergency.severity) : undefined;
  const closed = ['resolved', 'cancelled'].includes(data.status);
  const currentIndex = REQUEST_STATUS_FLOW.indexOf(data.status as (typeof REQUEST_STATUS_FLOW)[number]);
  const availableStatuses = NEXT_STATUS.filter((option) => {
    const index = REQUEST_STATUS_FLOW.indexOf(option.value as (typeof REQUEST_STATUS_FLOW)[number]);
    return index > currentIndex;
  });

  const updateStatus = async () => {
    if (!nextStatus) return;
    setUpdating(true);
    try {
      const note = statusNote.trim() || undefined;
      const response = isEmergency
        ? await emergencyApi.updateStatus(data.id, nextStatus, note)
        : await medicalApi.updateStatus(data.id, nextStatus, note);
      setData(response.data);
      setNextStatus('');
      setStatusNote('');
      toast.success(response.message || 'Status updated.');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  const assign = async () => {
    setAssigning(true);
    try {
      const response = isEmergency
        ? await emergencyApi.assign(data.id, assignId || undefined)
        : await medicalApi.assign(data.id, assignId || undefined);
      setData(response.data);
      toast.success(response.message || 'Responder assigned.');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setAssigning(false);
    }
  };

  const cancelRequest = async () => {
    setCancelling(true);
    try {
      const response = isEmergency
        ? await emergencyApi.cancel(data.id)
        : await medicalApi.cancel(data.id);
      setData(response.data);
      setCancelOpen(false);
      toast.success('Request cancelled.');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const sendMessage = async (message: string) => {
    if (isEmergency) await emergencyApi.sendMessage(data.id, message);
    else await medicalApi.sendMessage(data.id, message);
    await refresh(true);
  };

  return (
    <div>
      <PageHeader
        title={label}
        subtitle={`${data.referenceId} · submitted ${formatDateTime(data.createdAt)}`}
        back={isEmergency ? '/admin/emergencies' : '/admin/medical'}
        eyebrow={isEmergency ? 'Emergency dispatch' : 'Medical dispatch'}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={data.status} />
            {severity && <Badge tone={severity.tone}>{severity.label} severity</Badge>}
            {!closed && (
              <Button variant="danger" size="sm" onClick={() => setCancelOpen(true)} icon={<XCircle className="h-4 w-4" />}>
                Cancel request
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <section className="card p-5">
            <div className="flex items-start gap-3">
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  isEmergency ? 'bg-danger-50 text-danger' : 'bg-teal-50 text-teal-700'
                }`}
              >
                {isEmergency ? <Siren className="h-5 w-5" aria-hidden /> : <HeartPulse className="h-5 w-5" aria-hidden />}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-semibold text-ink">{label}</h2>
                <p className="mt-0.5 text-sm text-muted">
                  {data.description || (isEmergency ? 'No additional description provided.' : 'No notes provided.')}
                </p>
                {!isEmergency && medical.notes && (
                  <p className="mt-2 rounded-lg bg-canvas px-3 py-2 text-sm text-ink">Notes: {medical.notes}</p>
                )}
                {!isEmergency && medical.destination && (
                  <p className="mt-2 text-sm text-muted">
                    <span className="font-medium text-ink">Destination:</span> {medical.destination}
                  </p>
                )}
              </div>
            </div>

            <dl className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">Location</dt>
                  <dd className="text-sm text-ink">{data.location?.label || 'Campus'}</dd>
                  <dd className="text-xs text-muted">
                    {data.location?.lat?.toFixed(5)}, {data.location?.lng?.toFixed(5)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">Submitted</dt>
                  <dd className="text-sm text-ink">{formatDateTime(data.createdAt)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <UserRoundCheck className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">Assigned responder</dt>
                  <dd className="text-sm text-ink">{data.assignedTo?.name ?? 'Not assigned'}</dd>
                  {data.assignedTo?.phone && <dd className="text-xs text-muted">{data.assignedTo.phone}</dd>}
                </div>
              </div>
              <div className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">Student</dt>
                  <dd className="text-sm text-ink">{data.student?.name ?? 'Student'}</dd>
                  {data.student?.studentId && <dd className="text-xs text-muted">ID {data.student.studentId}</dd>}
                  {data.student?.phone && (
                    <dd>
                      <a href={`tel:${data.student.phone}`} className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
                        <Phone className="h-3 w-3" aria-hidden /> {data.student.phone}
                      </a>
                    </dd>
                  )}
                </div>
              </div>
            </dl>
          </section>

          {pseudoLocation && (
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3">
                <h2 className="text-sm font-semibold text-ink">Request location</h2>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${data.location.lat},${data.location.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-brand-600 hover:underline"
                >
                  Open in Google Maps
                </a>
              </div>
              <MapView locations={[pseudoLocation]} userLocation={data.location} height={260} />
            </section>
          )}

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Responder updates</h2>
            <div className="mt-3">
              <StatusTimeline entries={data.timeline ?? []} />
            </div>
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Messages</h2>
            <p className="mt-0.5 text-xs text-muted">Visible to you, the responding team and the student.</p>
            <div className="mt-3">
              <RequestChat messages={data.messages ?? []} onSend={sendMessage} />
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Update status</h2>
            {closed ? (
              <p className="mt-2 rounded-xl bg-canvas px-3 py-2 text-sm text-muted">
                This request is {data.status}. No further status changes are possible.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                <div>
                  <label htmlFor="next-status" className="field-label">
                    New status
                  </label>
                  <select
                    id="next-status"
                    className="field-input"
                    value={nextStatus}
                    onChange={(event) => setNextStatus(event.target.value)}
                  >
                    <option value="">Select the next status</option>
                    {availableStatuses.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <Textarea
                  label="Update note"
                  optional
                  rows={3}
                  placeholder="Visible to the student and audit log."
                  value={statusNote}
                  onChange={(event) => setStatusNote(event.target.value)}
                  maxLength={500}
                />
                <Button fullWidth loading={updating} disabled={!nextStatus} onClick={() => void updateStatus()}>
                  Save status update
                </Button>
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Assign responder</h2>
            <div className="mt-3 space-y-3">
              <div>
                <label htmlFor="assignee" className="field-label">
                  Staff member
                </label>
                <select
                  id="assignee"
                  className="field-input"
                  value={assignId}
                  onChange={(event) => setAssignId(event.target.value)}
                  disabled={closed}
                >
                  <option value="">Assign to me</option>
                  {staff?.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} · {member.role}
                    </option>
                  ))}
                </select>
              </div>
              <Button variant="secondary" fullWidth loading={assigning} disabled={closed} onClick={() => void assign()}>
                Assign responder
              </Button>
              <p className="text-xs text-muted">
                Assigning a responder moves the request to “Assigned” and notifies the student and staff member.
              </p>
            </div>
          </section>
        </aside>
      </div>

      <Modal
        open={cancelOpen}
        onClose={() => (cancelling ? undefined : setCancelOpen(false))}
        title="Cancel this request?"
        description="The student and responding staff will be notified. This cannot be undone."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCancelOpen(false)} disabled={cancelling}>
              Keep request
            </Button>
            <Button variant="danger" loading={cancelling} onClick={() => void cancelRequest()}>
              Cancel request
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          Cancelling <span className="font-medium text-ink">{data.referenceId}</span> stops the response. Use this only
          when help is no longer needed or another request covers the emergency.
        </p>
      </Modal>
    </div>
  );
}
