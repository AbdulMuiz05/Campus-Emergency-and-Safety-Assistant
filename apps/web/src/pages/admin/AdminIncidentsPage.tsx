import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Eye, FileWarning, MapPin, Search, X } from 'lucide-react';
import { INCIDENT_CATEGORIES, INCIDENT_STATUSES, STATUS_META, type IncidentReport, type PaginationMeta } from '@campus/shared';
import { incidentApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useRealtime } from '../../context/RealtimeContext';
import { formatDateTime, relativeTime } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Field';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';

export function AdminIncidentsPage() {
  const { subscribe } = useRealtime();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('all');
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
      category: category === 'all' ? undefined : category,
      sort: 'createdAt',
      order: 'desc',
    }),
    [page, search, status, category],
  );

  const { data, loading, error, refresh } = useFetch<{ items: IncidentReport[]; meta: PaginationMeta }>(
    async () => incidentApi.list(params),
    [JSON.stringify(params)],
  );

  useEffect(() => {
    const u1 = subscribe('incident:new', () => void refresh(true));
    const u2 = subscribe('incident:update', () => void refresh(true));
    return () => {
      u1();
      u2();
    };
  }, [subscribe, refresh]);

  const filtersActive = Boolean(search) || status !== 'all' || category !== 'all';

  return (
    <div>
      <PageHeader
        title="Incident reports"
        subtitle="Review safety concerns, investigate and keep students informed of progress."
        eyebrow="Staff console"
      />

      <div className="space-y-4">
        <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search reference, location or description..."
              className="ps-9"
              aria-label="Search incidents"
            />
          </div>
          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All statuses' },
              ...INCIDENT_STATUSES.map((value) => ({ value, label: STATUS_META[value]?.label ?? value })),
            ]}
          />
          <Select
            aria-label="Filter by category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All categories' },
              ...INCIDENT_CATEGORIES.map((item) => ({ value: item.value, label: item.label })),
            ]}
          />
        </div>

        {filtersActive && (
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Showing filtered results</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchInput('');
                setStatus('all');
                setCategory('all');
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
            icon={FileWarning}
            title="No incident reports match these filters"
            description="Clear the filters to see all reports. New reports arrive in real time."
          />
        ) : (
          <>
            <div className="card overflow-hidden">
              <div className="hidden grid-cols-[1fr_1.2fr_1fr_1fr_0.9fr_0.6fr] gap-3 border-b border-line bg-canvas px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted lg:grid">
                <span>Reference</span>
                <span>Category</span>
                <span>Location</span>
                <span>Reported by</span>
                <span>Status</span>
                <span>Received</span>
              </div>
              <ul className="divide-y divide-line">
                {data?.items.map((incident) => {
                  const categoryMeta = INCIDENT_CATEGORIES.find((item) => item.value === incident.category);
                  return (
                    <li key={incident.id}>
                      <Link
                        to={`/admin/incidents/${incident.id}`}
                        className="grid grid-cols-1 gap-1.5 px-4 py-3 transition hover:bg-canvas lg:grid-cols-[1fr_1.2fr_1fr_1fr_0.9fr_0.6fr] lg:items-center lg:gap-3"
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                            <FileWarning className="h-3.5 w-3.5 text-warning-700" aria-hidden />
                            {incident.referenceId}
                          </span>
                          <span className="lg:hidden">
                            <StatusBadge status={incident.status} />
                          </span>
                        </span>
                        <span className="flex items-center gap-2 text-sm text-ink">
                          <span className="truncate">{categoryMeta?.label ?? incident.category}</span>
                          {incident.anonymous && <Badge tone="neutral">Anonymous</Badge>}
                        </span>
                        <span className="inline-flex items-center gap-1.5 truncate text-sm text-muted">
                          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden /> {incident.location}
                        </span>
                        <span className="truncate text-sm text-muted">
                          {incident.student?.name ?? 'Anonymous reporter'}
                        </span>
                        <span className="hidden lg:block">
                          <StatusBadge status={incident.status} />
                        </span>
                        <span
                          className="flex items-center justify-between gap-2 text-xs text-muted"
                          title={formatDateTime(incident.createdAt)}
                        >
                          {relativeTime(incident.createdAt)}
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

        <p className="flex items-center gap-1.5 text-xs text-muted">
          <Eye className="h-3.5 w-3.5" aria-hidden />
          Anonymous reports never reveal the reporter&apos;s name to other students. Staff follow campus policy when
          handling these reports.
        </p>
      </div>
    </div>
  );
}
