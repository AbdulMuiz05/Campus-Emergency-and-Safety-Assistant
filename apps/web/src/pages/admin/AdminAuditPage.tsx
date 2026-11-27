import { useEffect, useState } from 'react';
import { ScrollText, Search, ShieldCheck } from 'lucide-react';
import type { AuditLogEntry, BadgeTone, PaginationMeta } from '@campus/shared';
import { adminApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { formatDateTime, initials, relativeTime } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Field';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';

const ACTIONS = [
  'AUTH_REGISTER',
  'AUTH_LOGIN',
  'AUTH_LOGOUT',
  'AUTH_PASSWORD_CHANGED',
  'AUTH_PASSWORD_RESET',
  'PROFILE_UPDATED',
  'EMERGENCY_CREATED',
  'EMERGENCY_ASSIGNED',
  'EMERGENCY_STATUS_UPDATED',
  'EMERGENCY_CANCELLED',
  'MEDICAL_CREATED',
  'MEDICAL_ASSIGNED',
  'MEDICAL_STATUS_UPDATED',
  'MEDICAL_CANCELLED',
  'INCIDENT_CREATED',
  'INCIDENT_UPDATED',
  'CLAIM_CREATED',
  'CLAIM_REVIEWED',
  'LOSTFOUND_UPDATED',
  'LOSTFOUND_DELETED',
  'SAFETY_TIMER_STARTED',
  'SAFETY_TIMER_EXTENDED',
  'SAFETY_TIMER_EXPIRED',
  'CONTACT_CREATED',
  'CONTACT_UPDATED',
  'CONTACT_DELETED',
  'ALERT_CREATED',
  'ALERT_UPDATED',
  'ALERT_DELETED',
  'LOCATION_CREATED',
  'LOCATION_UPDATED',
  'LOCATION_DELETED',
  'STAFF_CREATED',
  'USER_UPDATED',
  'USER_DEACTIVATED',
  'USER_DELETED',
] as const;

const ENTITY_TYPES = [
  'User',
  'EmergencyRequest',
  'MedicalRequest',
  'IncidentReport',
  'ClaimRequest',
  'LostFoundItem',
  'SafetyAlert',
  'CampusLocation',
  'SafetyTimer',
  'TrustedContact',
];

const ENTITY_LABELS: Record<string, string> = {
  User: 'User',
  EmergencyRequest: 'Emergency',
  MedicalRequest: 'Medical request',
  IncidentReport: 'Incident',
  ClaimRequest: 'Claim',
  LostFoundItem: 'Lost & Found item',
  SafetyAlert: 'Safety alert',
  CampusLocation: 'Campus location',
  SafetyTimer: 'Safety timer',
  TrustedContact: 'Trusted contact',
};

export function formatAuditAction(action: string): string {
  const words = action.toLowerCase().split('_');
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

function actionTone(action: string): BadgeTone {
  if (action.startsWith('AUTH')) return 'info';
  if (action.startsWith('EMERGENCY')) return 'danger';
  if (action.startsWith('MEDICAL')) return 'warning';
  if (action.startsWith('INCIDENT')) return 'warning';
  if (action.startsWith('CLAIM')) return 'success';
  if (action.startsWith('ALERT') || action.startsWith('LOCATION')) return 'info';
  if (action.startsWith('USER') || action.startsWith('STAFF')) return 'neutral';
  return 'neutral';
}

export function AdminAuditPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [action, setAction] = useState('all');
  const [entityType, setEntityType] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, loading, error, refresh } = useFetch<{ items: AuditLogEntry[]; meta: PaginationMeta }>(
    async () =>
      adminApi.auditLogs({
        page,
        limit: 20,
        search: debouncedSearch || undefined,
        action: action === 'all' ? undefined : action,
        entityType: entityType === 'all' ? undefined : entityType,
      }),
    [page, debouncedSearch, action, entityType],
  );

  const [selected, setSelected] = useState<AuditLogEntry | null>(null);

  return (
    <div>
      <PageHeader
        title="Audit logs"
        subtitle="Every security-sensitive action is recorded — who did it, what changed and when."
        eyebrow="Staff console"
        actions={
          <Button variant="outline" onClick={() => void refresh()} icon={<ShieldCheck className="h-4 w-4" />}>
            Refresh
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[240px] flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search action, entity or record ID"
            aria-label="Search audit logs"
            className="ps-9"
          />
        </div>
        <Select
          aria-label="Filter by action"
          value={action}
          onChange={(event) => {
            setAction(event.target.value);
            setPage(1);
          }}
          options={[{ value: 'all', label: 'All actions' }, ...ACTIONS.map((value) => ({ value, label: formatAuditAction(value) }))]}
          className="w-56"
        />
        <Select
          aria-label="Filter by entity type"
          value={entityType}
          onChange={(event) => {
            setEntityType(event.target.value);
            setPage(1);
          }}
          options={[
            { value: 'all', label: 'All record types' },
            ...ENTITY_TYPES.map((value) => ({ value, label: ENTITY_LABELS[value] ?? value })),
          ]}
          className="w-48"
        />
      </div>

      {loading && !data ? (
        <CardSkeleton rows={10} />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={() => void refresh()} />
      ) : data && data.items.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No audit entries match these filters"
          description="Actions such as account sign-ins, status updates, assignments and record changes appear here."
        />
      ) : (
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-line bg-canvas text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">When</th>
                    <th className="px-4 py-3 font-semibold">Actor</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Record</th>
                    <th className="px-4 py-3 text-right font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data?.items.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-4 py-3 text-muted" title={formatDateTime(entry.createdAt)}>
                        {relativeTime(entry.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        {entry.actor ? (
                          <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-50 text-[10px] font-semibold text-teal-700">
                              {initials(entry.actor.name)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-ink">{entry.actor.name}</p>
                              <p className="text-xs capitalize text-muted">{entry.actor.role}</p>
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted">System</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={actionTone(entry.action)}>{formatAuditAction(entry.action)}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-ink">{ENTITY_LABELS[entry.entityType] ?? entry.entityType}</p>
                        {entry.entityId && (
                          <p className="max-w-[160px] truncate font-mono text-[11px] text-muted">{entry.entityId}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="sm" onClick={() => setSelected(entry)}>
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {data && <Pagination meta={data.meta} onPageChange={setPage} />}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Audit entry"
        description="Immutable record of a security-sensitive action."
        size="md"
      >
        {selected && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <Badge tone={actionTone(selected.action)}>{formatAuditAction(selected.action)}</Badge>
              <span className="text-xs text-muted">{formatDateTime(selected.createdAt)}</span>
            </div>
            <dl className="divide-y divide-line rounded-xl border border-line">
              <div className="flex justify-between gap-3 px-3 py-2">
                <dt className="text-muted">Actor</dt>
                <dd className="text-right font-medium text-ink">
                  {selected.actor ? `${selected.actor.name} (${selected.actor.role})` : 'System'}
                </dd>
              </div>
              <div className="flex justify-between gap-3 px-3 py-2">
                <dt className="text-muted">Record type</dt>
                <dd className="text-right text-ink">{ENTITY_LABELS[selected.entityType] ?? selected.entityType}</dd>
              </div>
              <div className="flex justify-between gap-3 px-3 py-2">
                <dt className="text-muted">Record ID</dt>
                <dd className="max-w-[220px] break-all text-right font-mono text-xs text-ink">
                  {selected.entityId ?? '-'}
                </dd>
              </div>
            </dl>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Metadata</p>
              <pre className="max-h-64 overflow-auto rounded-xl bg-canvas p-3 text-xs text-ink">
                {JSON.stringify(selected.meta ?? {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
