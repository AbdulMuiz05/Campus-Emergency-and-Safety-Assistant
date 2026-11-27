import { useEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronRight,
  ClipboardList,
  FileWarning,
  HeartPulse,
  MapPin,
  PackageSearch,
  ShieldCheck,
  Siren,
  TriangleAlert,
} from 'lucide-react';
import type { Claim, EmergencyRequest, IncidentReport, MedicalRequest } from '@campus/shared';
import { EMERGENCY_TYPES, INCIDENT_CATEGORIES, MEDICAL_KINDS, SEVERITIES } from '@campus/shared';
import { claimApi, emergencyApi, incidentApi, medicalApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useRealtime } from '../../context/RealtimeContext';
import { formatDateTime, relativeTime } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { LinkButton } from '../../components/ui/Button';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { FilterTabs } from '../../components/ui/Controls';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';

type Tab = 'emergencies' | 'medical' | 'incidents' | 'claims';

interface RequestBundle {
  emergencies: EmergencyRequest[];
  medical: MedicalRequest[];
  incidents: IncidentReport[];
  claims: Claim[];
}

function RequestRow({
  to,
  icon: Icon,
  tint,
  title,
  reference,
  status,
  meta,
  createdAt,
  extra,
}: {
  to: string;
  icon: typeof Siren;
  tint: string;
  title: string;
  reference?: string;
  status: string;
  meta?: string;
  createdAt: string;
  extra?: ReactNode;
}) {
  return (
    <Link
      to={to}
      className="card flex items-center gap-3.5 p-4 transition hover:border-brand-200 hover:shadow-float"
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tint}`}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-semibold text-ink">{title}</p>
          <StatusBadge status={status} />
          {extra}
        </div>
        <p className="mt-0.5 truncate text-xs text-muted">
          {reference && <span className="font-medium text-ink/70">{reference}</span>}
          {reference && meta ? ' · ' : ''}
          {meta}
        </p>
        <p className="mt-0.5 text-xs text-muted" title={formatDateTime(createdAt)}>
          {relativeTime(createdAt)}
        </p>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted rtl:rotate-180" aria-hidden />
    </Link>
  );
}

function ClaimCard({ claim }: { claim: Claim }) {
  const itemId = typeof claim.item === 'object' ? claim.item.id : claim.item;
  const itemName =
    claim.itemName ?? (typeof claim.item === 'object' ? claim.item.name : 'Lost & Found item');
  return (
    <div className="card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          <PackageSearch className="h-4 w-4" aria-hidden />
        </span>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{itemName}</p>
        <StatusBadge status={claim.status} />
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-muted">{claim.message}</p>
      {claim.reviewNote && (
        <p className="mt-2 rounded-lg bg-canvas px-3 py-2 text-xs text-ink">
          <span className="font-semibold">Staff note: </span>
          {claim.reviewNote}
        </p>
      )}
      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
        <span>Submitted {relativeTime(claim.createdAt)}</span>
        {itemId && (
          <Link to={`/lost-found/${itemId}`} className="font-medium text-brand-700 hover:underline">
            View item
          </Link>
        )}
      </div>
    </div>
  );
}

export function RequestsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { subscribe } = useRealtime();

  const tabParam = searchParams.get('tab');
  const tab: Tab =
    tabParam === 'medical' || tabParam === 'incidents' || tabParam === 'claims'
      ? tabParam
      : 'emergencies';

  const { data, loading, error, refresh } = useFetch<RequestBundle>(async () => {
    const [emergencies, medical, incidents, claims] = await Promise.all([
      emergencyApi.mine(),
      medicalApi.mine(),
      incidentApi.mine(),
      claimApi.mine(),
    ]);
    return {
      emergencies: emergencies.data,
      medical: medical.data,
      incidents: incidents.data,
      claims: claims.data,
    };
  }, []);

  useEffect(() => {
    const unsubscribers = [
      subscribe('emergency:update', () => void refresh(true)),
      subscribe('medical:update', () => void refresh(true)),
      subscribe('incident:update', () => void refresh(true)),
      subscribe('claim:update', () => void refresh(true)),
    ];
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [subscribe, refresh]);

  const counts = useMemo(
    () => ({
      emergencies: data?.emergencies.length ?? 0,
      medical: data?.medical.length ?? 0,
      incidents: data?.incidents.length ?? 0,
      claims: data?.claims.length ?? 0,
    }),
    [data],
  );

  const setTab = (next: Tab) => {
    const params = new URLSearchParams(searchParams);
    params.set('tab', next);
    setSearchParams(params, { replace: true });
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <div>
      <PageHeader
        title="My requests"
        subtitle="Track your emergencies, medical requests, incident reports and Lost & Found claims."
        back="/home"
        actions={
          <>
            <LinkButton to="/incidents/report" variant="outline" size="sm" icon={<FileWarning className="h-4 w-4" />}>
              Report incident
            </LinkButton>
            <LinkButton to="/lost-found" size="sm" icon={<PackageSearch className="h-4 w-4" />}>
              Lost &amp; Found
            </LinkButton>
          </>
        }
      />

      <div className="space-y-4">
        <FilterTabs
          ariaLabel="Request type"
          value={tab}
          onChange={(value) => {
            setTab(value);
            scrollToTop();
          }}
          options={[
            { value: 'emergencies', label: 'Emergencies', count: counts.emergencies },
            { value: 'medical', label: 'Medical', count: counts.medical },
            { value: 'incidents', label: 'Incidents', count: counts.incidents },
            { value: 'claims', label: 'Claims', count: counts.claims },
          ]}
        />

        {loading && !data ? (
          <div className="space-y-3">
            <CardSkeleton rows={2} />
            <CardSkeleton rows={2} />
          </div>
        ) : error && !data ? (
          <ErrorState message={error} onRetry={() => void refresh()} />
        ) : tab === 'emergencies' ? (
          data && data.emergencies.length === 0 ? (
            <EmptyState
              icon={Siren}
              title="No emergency requests"
              description="If you ever need urgent help, use SOS to alert campus security with your location."
              action={
                <LinkButton to="/emergency" variant="danger" icon={<Siren className="h-4 w-4" />}>
                  Emergency SOS
                </LinkButton>
              }
            />
          ) : (
            <div className="space-y-3">
              {data?.emergencies.map((request) => {
                const type = EMERGENCY_TYPES.find((item) => item.value === request.type);
                const severity = SEVERITIES.find((item) => item.value === request.severity);
                return (
                  <RequestRow
                    key={request.id}
                    to={`/emergency/${request.id}`}
                    icon={Siren}
                    tint="bg-danger-50 text-danger"
                    title={type?.label ?? request.type}
                    reference={request.referenceId}
                    status={request.status}
                    meta={request.location?.label}
                    createdAt={request.createdAt}
                    extra={severity && <Badge tone={severity.tone}>{severity.label}</Badge>}
                  />
                );
              })}
            </div>
          )
        ) : tab === 'medical' ? (
          data && data.medical.length === 0 ? (
            <EmptyState
              icon={HeartPulse}
              title="No medical requests"
              description="Request campus medical staff, an ambulance or assistance when you need care."
              action={
                <LinkButton to="/medical" icon={<HeartPulse className="h-4 w-4" />}>
                  Medical help
                </LinkButton>
              }
            />
          ) : (
            <div className="space-y-3">
              {data?.medical.map((request) => {
                const kind = MEDICAL_KINDS.find((item) => item.value === request.kind);
                return (
                  <RequestRow
                    key={request.id}
                    to={`/medical/${request.id}`}
                    icon={HeartPulse}
                    tint="bg-teal-50 text-teal-700"
                    title={kind?.label ?? request.kind}
                    reference={request.referenceId}
                    status={request.status}
                    meta={request.location?.label}
                    createdAt={request.createdAt}
                  />
                );
              })}
            </div>
          )
        ) : tab === 'incidents' ? (
          data && data.incidents.length === 0 ? (
            <EmptyState
              icon={TriangleAlert}
              title="No incident reports"
              description="Report harassment, theft, unsafe areas or other concerns so campus staff can act on them."
              action={
                <LinkButton to="/incidents/report" variant="outline" icon={<FileWarning className="h-4 w-4" />}>
                  Report an incident
                </LinkButton>
              }
            />
          ) : (
            <div className="space-y-3">
              {data?.incidents.map((incident) => {
                const category = INCIDENT_CATEGORIES.find((item) => item.value === incident.category);
                return (
                  <RequestRow
                    key={incident.id}
                    to={`/incidents/${incident.id}`}
                    icon={FileWarning}
                    tint="bg-warning-50 text-warning-700"
                    title={category?.label ?? incident.category}
                    reference={incident.referenceId}
                    status={incident.status}
                    meta={incident.location}
                    createdAt={incident.createdAt}
                    extra={incident.anonymous ? <Badge tone="neutral">Anonymous</Badge> : undefined}
                  />
                );
              })}
            </div>
          )
        ) : data && data.claims.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No Lost & Found claims"
            description="Found something that belongs to you? Find it in Lost & Found and submit a claim."
            action={
              <LinkButton to="/lost-found" icon={<PackageSearch className="h-4 w-4" />}>
                Browse Lost &amp; Found
              </LinkButton>
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {data?.claims.map((claim) => <ClaimCard key={claim.id} claim={claim} />)}
          </div>
        )}

        {tab !== 'claims' && data && data[tab].length > 0 && (
          <div className="flex items-center gap-2 rounded-xl bg-canvas px-4 py-3 text-xs text-muted">
            <ShieldCheck className="h-4 w-4 shrink-0 text-success" aria-hidden />
            Status updates appear here in real time. You will also receive a notification when responders take action.
          </div>
        )}

        {tab === 'claims' && data && data.claims.length > 0 && (
          <div className="flex items-center gap-2 rounded-xl bg-canvas px-4 py-3 text-xs text-muted">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden />
            Approved items are collected from the Lost &amp; Found desk. Bring your student ID.
          </div>
        )}
      </div>
    </div>
  );
}
