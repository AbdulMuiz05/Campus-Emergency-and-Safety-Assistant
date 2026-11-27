import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, HeartPulse, MapPin, Search, Siren, UserRound, X } from 'lucide-react';
import {
  EMERGENCY_TYPES,
  MEDICAL_KINDS,
  STATUS_META,
  type EmergencyRequest,
  type MedicalRequest,
  type PaginationMeta,
} from '@campus/shared';
import { emergencyApi, medicalApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useRealtime } from '../../context/RealtimeContext';
import { formatDateTime, relativeTime } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Field';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';

type QueueKind = 'emergency' | 'medical';
type AnyRequest = EmergencyRequest | MedicalRequest;

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'submitted,received', label: 'Needs response' },
  { value: 'assigned,en_route,arrived', label: 'In progress' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'received', label: 'Received' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'en_route', label: 'En route' },
  { value: 'arrived', label: 'Arrived' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function DispatchQueuePage({ kind }: { kind: QueueKind }) {
  const { subscribe } = useRealtime();
  const isEmergency = kind === 'emergency';

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('all');
  const [assignedToMe, setAssignedToMe] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const params = useMemo(
    () => ({
      page,
      limit: 15,
      search: search || undefined,
      status: status === 'all' ? undefined : status,
      type: isEmergency ? (type === 'all' ? undefined : type) : undefined,
      kind: !isEmergency ? (type === 'all' ? undefined : type) : undefined,
      assignedToMe: assignedToMe ? 'true' : undefined,
      sort: 'createdAt',
      order: 'desc',
    }),
    [page, search, status, type, assignedToMe, isEmergency],
  );

  const { data, loading, error, refresh } = useFetch<{ items: AnyRequest[]; meta: PaginationMeta }>(
    async () => (isEmergency ? emergencyApi.list(params) : medicalApi.list(params)),
    [kind, JSON.stringify(params)],
  );

  useEffect(() => {
    const event = isEmergency ? 'emergency:update' : 'medical:update';
    const created = isEmergency ? 'emergency:new' : 'medical:new';
    const u1 = subscribe(event, () => void refresh(true));
    const u2 = subscribe(created, () => void refresh(true));
    return () => {
      u1();
      u2();
    };
  }, [subscribe, refresh, isEmergency]);

  const filtersActive = Boolean(search) || status !== 'all' || type !== 'all' || assignedToMe;

  return (
    <div>
      <PageHeader
        title={isEmergency ? 'Emergency requests' : 'Medical requests'}
        subtitle={
          isEmergency
            ? 'Dispatch responders, update status and communicate with students in real time.'
            : 'Coordinate campus medical staff, ambulances and assistance requests.'
        }
        eyebrow="Staff console"
      />

      <div className="space-y-4">
        <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search reference, location or details..."
              className="ps-9"
              aria-label="Search requests"
            />
          </div>
          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            options={STATUS_OPTIONS}
          />
          <Select
            aria-label={isEmergency ? 'Filter by emergency type' : 'Filter by medical request type'}
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: isEmergency ? 'All emergency types' : 'All request types' },
              ...(isEmergency
                ? EMERGENCY_TYPES.map((item) => ({ value: item.value, label: item.label }))
                : MEDICAL_KINDS.map((item) => ({ value: item.value, label: item.label }))),
            ]}
          />
          <div className="flex items-end">
            <Button
              variant={assignedToMe ? 'primary' : 'outline'}
              onClick={() => {
                setAssignedToMe((value) => !value);
                setPage(1);
              }}
              aria-pressed={assignedToMe}
            >
              Assigned to me
            </Button>
          </div>
        </div>

        {filtersActive && (
          <div className="flex items-center justify-between gap-2 text-xs text-muted">
            <span>Showing filtered results</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setStatus('all');
                setType('all');
                setAssignedToMe(false);
                setSearchInput('');
                setPage(1);
              }}
              icon={<X className="h-3.5 w-3.5" />}
            >
              Clear filters
            </Button>
          </div>
        )}

        {loading && !data ? (
          <CardSkeleton rows={6} />
        ) : error && !data ? (
          <ErrorState message={error} onRetry={() => void refresh()} />
        ) : data && data.items.length === 0 ? (
          <EmptyState
            icon={isEmergency ? Siren : HeartPulse}
            title="No requests match these filters"
            description="Try clearing the filters or check again shortly. New requests appear here automatically."
          />
        ) : (
          <>
            <div className="card overflow-hidden">
              <div className="hidden grid-cols-[1.2fr_1.1fr_1fr_0.9fr_0.9fr_0.7fr] gap-3 border-b border-line bg-canvas px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted lg:grid">
                <span>Reference</span>
                <span>{isEmergency ? 'Type / severity' : 'Request'}</span>
                <span>Student</span>
                <span>Location</span>
                <span>Status</span>
                <span>Received</span>
              </div>
              <ul className="divide-y divide-line">
                {data?.items.map((request) => {
                  const emergency = request as EmergencyRequest;
                  const medical = request as MedicalRequest;
                  const label = isEmergency
                    ? EMERGENCY_TYPES.find((item) => item.value === emergency.type)?.label ?? emergency.type
                    : MEDICAL_KINDS.find((item) => item.value === medical.kind)?.label ?? medical.kind;
                  return (
                    <li key={request.id}>
                      <Link
                        to={isEmergency ? `/admin/emergencies/${request.id}` : `/admin/medical/${request.id}`}
                        className="grid grid-cols-1 gap-1.5 px-4 py-3 transition hover:bg-canvas lg:grid-cols-[1.2fr_1.1fr_1fr_0.9fr_0.9fr_0.7fr] lg:items-center lg:gap-3"
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                            {isEmergency ? (
                              <Siren className="h-3.5 w-3.5 text-danger" aria-hidden />
                            ) : (
                              <HeartPulse className="h-3.5 w-3.5 text-teal-700" aria-hidden />
                            )}
                            {request.referenceId}
                          </span>
                          <span className="lg:hidden">
                            <StatusBadge status={request.status} />
                          </span>
                        </span>
                        <span className="flex items-center gap-2 text-sm text-ink">
                          <span className="truncate">{label}</span>
                          {isEmergency && (
                            <Badge
                              tone={
                                emergency.severity === 'critical' || emergency.severity === 'high'
                                  ? 'danger'
                                  : emergency.severity === 'medium'
                                    ? 'warning'
                                    : 'success'
                              }
                            >
                              {emergency.severity}
                            </Badge>
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1.5 truncate text-sm text-muted">
                          <UserRound className="h-3.5 w-3.5 shrink-0" aria-hidden />
                          {request.student?.name ?? 'Student'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 truncate text-sm text-muted">
                          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                          {request.location?.label ?? 'Campus'}
                        </span>
                        <span className="hidden lg:block">
                          <StatusBadge status={request.status} />
                        </span>
                        <span className="flex items-center justify-between gap-2 text-xs text-muted" title={formatDateTime(request.createdAt)}>
                          {relativeTime(request.createdAt)}
                          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
            {data && <Pagination meta={data.meta} onPageChange={setPage} />}
          </>
        )}

        <p className="text-xs text-muted">
          {STATUS_META.submitted.label} requests have not been acknowledged yet. Assign a responder to start the
          timeline.
        </p>
      </div>
    </div>
  );
}
