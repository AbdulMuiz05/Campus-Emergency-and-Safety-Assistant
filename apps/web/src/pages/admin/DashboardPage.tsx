import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Ambulance,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  HeartPulse,
  Megaphone,
  PackageSearch,
  ShieldCheck,
  Siren,
  TriangleAlert,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EMERGENCY_TYPES, INCIDENT_CATEGORIES, MEDICAL_KINDS } from '@campus/shared';
import { dashboardApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useRealtime } from '../../context/RealtimeContext';
import { cn, formatDateTime, relativeTime } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/Badge';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';

const PIE_COLORS = ['#1F5FAE', '#087F8C', '#B42318', '#8A5A00', '#167A43', '#526170', '#7C3AED'];

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="card p-5">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

export function AdminDashboardPage() {
  const { subscribe, connected } = useRealtime();
  const { data, loading, error, refresh } = useFetch(
    async () => (await dashboardApi.staff()).data,
    [],
  );

  useEffect(() => {
    const events = [
      'emergency:new',
      'emergency:update',
      'medical:new',
      'medical:update',
      'incident:new',
      'incident:update',
      'claim:new',
      'claim:update',
      'alert:update',
    ];
    const unsubscribers = events.map((event) => subscribe(event, () => void refresh(true)));
    const poll = window.setInterval(() => void refresh(true), connected ? 60000 : 25000);
    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      window.clearInterval(poll);
    };
  }, [subscribe, refresh, connected]);

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => <CardSkeleton key={index} rows={1} />)}
        </div>
        <CardSkeleton rows={6} />
        <CardSkeleton rows={4} />
      </div>
    );
  }

  if (error && !data) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!data) return null;

  const { stats } = data;
  const chart = stats.chart ?? [];
  const typeData =
    stats.emergencyByType?.map((row) => ({
      name: EMERGENCY_TYPES.find((item) => item.value === row.type)?.label ?? row.type,
      value: row.count,
    })) ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dispatch overview"
        subtitle="Live status of campus emergencies, medical requests and community reports."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted">
            <span className={cn('h-1.5 w-1.5 rounded-full', connected ? 'bg-success' : 'bg-warning')} aria-hidden />
            {connected ? 'Live updates on' : 'Polling updates'}
          </span>
        }
      />

      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active emergencies" value={stats.activeEmergencies} icon={Siren} tone="danger" to="/admin/emergencies" hint="Awaiting, assigned or on scene" />
        <StatCard label="Active medical requests" value={stats.medicalRequests} icon={HeartPulse} tone="teal" to="/admin/medical" />
        <StatCard label="Open incidents" value={stats.openIncidents} icon={FileWarning} tone="warning" to="/admin/incidents" />
        <StatCard label="Pending claims" value={stats.pendingClaims} icon={ClipboardCheck} tone="brand" to="/admin/claims" hint="Lost & Found verification" />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Resolved emergencies" value={stats.resolvedEmergencies} icon={CheckCircle2} tone="success" />
        <StatCard label="Active safety alerts" value={stats.activeAlerts} icon={Megaphone} tone="warning" to="/admin/alerts" />
        <StatCard label="Lost & Found reports" value={stats.lostFoundReports} icon={PackageSearch} tone="brand" to="/admin/lost-found" />
        <StatCard
          label="Campus community"
          value={`${stats.totalStudents ?? 0} / ${stats.totalStaff ?? 0}`}
          icon={Users}
          hint="Students / staff"
          tone="teal"
          to="/admin/users"
        />
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">
        <ChartCard title="Requests in the last 7 days" subtitle="Emergencies and incident reports per day.">
          {chart.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted">No activity recorded yet.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chart} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
                  <defs>
                    <linearGradient id="emergencyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#B42318" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#B42318" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="incidentFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1F5FAE" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#1F5FAE" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF0" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(value: string) => value.slice(5)}
                    tick={{ fontSize: 11, fill: '#526170' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#526170' }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, borderColor: '#E5EAF0', fontSize: 12 }}
                    labelFormatter={(value) => `Date: ${value}`}
                  />
                  <Area type="monotone" dataKey="emergencies" stroke="#B42318" strokeWidth={2} fill="url(#emergencyFill)" name="Emergencies" />
                  <Area type="monotone" dataKey="incidents" stroke="#1F5FAE" strokeWidth={2} fill="url(#incidentFill)" name="Incidents" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard title="Emergencies by type" subtitle="Last 7 days.">
          {typeData.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted">No emergencies recorded this week.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={typeData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {typeData.map((entry, index) => (
                      <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E5EAF0', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <ul className="mt-1 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] text-muted">
                {typeData.map((entry, index) => (
                  <li key={entry.name} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: PIE_COLORS[index % PIE_COLORS.length] }}
                      aria-hidden
                    />
                    {entry.name} ({entry.value})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </ChartCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Siren className="h-4 w-4 text-danger" aria-hidden /> Recent emergencies
            </h2>
            <Link to="/admin/emergencies" className="text-xs font-medium text-brand-600 hover:underline">
              View all
            </Link>
          </div>
          {data.recentEmergencies.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="No emergencies" description="Campus is quiet right now." className="py-8" />
          ) : (
            <ul className="divide-y divide-line">
              {data.recentEmergencies.slice(0, 5).map((request) => (
                <li key={request.id}>
                  <Link to={`/admin/emergencies/${request.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-canvas">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-danger-50 text-danger">
                      <Siren className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {EMERGENCY_TYPES.find((item) => item.value === request.type)?.label ?? request.type}
                        <span className="ml-2 text-xs font-normal text-muted">{request.referenceId}</span>
                      </p>
                      <p className="truncate text-xs text-muted">
                        {request.student?.name ?? 'Student'} · {request.location?.label ?? 'Campus'} ·{' '}
                        {relativeTime(request.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={request.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <TriangleAlert className="h-4 w-4 text-warning" aria-hidden /> Recent incident reports
            </h2>
            <Link to="/admin/incidents" className="text-xs font-medium text-brand-600 hover:underline">
              View all
            </Link>
          </div>
          {data.recentIncidents.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="No incidents reported" className="py-8" />
          ) : (
            <ul className="divide-y divide-line">
              {data.recentIncidents.slice(0, 5).map((incident) => (
                <li key={incident.id}>
                  <Link to={`/admin/incidents/${incident.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-canvas">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warning-50 text-warning-700">
                      <FileWarning className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {INCIDENT_CATEGORIES.find((item) => item.value === incident.category)?.label ?? incident.category}
                        <span className="ml-2 text-xs font-normal text-muted">{incident.referenceId}</span>
                      </p>
                      <p className="truncate text-xs text-muted">
                        {incident.location} · {formatDateTime(incident.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={incident.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Ambulance className="h-4 w-4 text-teal-700" aria-hidden /> Recent medical requests
            </h2>
            <Link to="/admin/medical" className="text-xs font-medium text-brand-600 hover:underline">
              View all
            </Link>
          </div>
          {data.recentMedical.length === 0 ? (
            <EmptyState icon={HeartPulse} title="No medical requests" className="py-8" />
          ) : (
            <ul className="divide-y divide-line">
              {data.recentMedical.slice(0, 5).map((request) => (
                <li key={request.id}>
                  <Link to={`/admin/medical/${request.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-canvas">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                      <HeartPulse className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {request.referenceId}
                        <span className="ml-2 text-xs font-normal text-muted">
                          {MEDICAL_KINDS.find((item) => item.value === request.kind)?.label ?? request.kind}
                        </span>
                      </p>
                      <p className="truncate text-xs text-muted">
                        {request.student?.name ?? 'Student'} · {relativeTime(request.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={request.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ClipboardCheck className="h-4 w-4 text-brand-600" aria-hidden /> Recent claims
            </h2>
            <Link to="/admin/claims" className="text-xs font-medium text-brand-600 hover:underline">
              Review queue
            </Link>
          </div>
          {data.recentClaims.length === 0 ? (
            <EmptyState icon={PackageSearch} title="No claims submitted" className="py-8" />
          ) : (
            <ul className="divide-y divide-line">
              {data.recentClaims.slice(0, 5).map((claim) => (
                <li key={claim.id} className="flex items-center gap-3 py-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <PackageSearch className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">
                      {claim.itemName ?? (typeof claim.item === 'object' ? claim.item.name : 'Item')}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {claim.claimant?.name ?? 'Student'} · {relativeTime(claim.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={claim.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="flex items-center gap-2 rounded-xl bg-canvas px-4 py-3 text-xs text-muted">
        <Activity className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />
        Dashboard metrics refresh automatically. Emergency data is restricted to authorised staff.
      </div>
    </div>
  );
}
