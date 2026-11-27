import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Eye, MapPin, Package, PackageSearch, Search, Trash2, X } from 'lucide-react';
import {
  LF_CATEGORIES,
  LF_CATEGORY_LABELS,
  type LostFoundItem,
  type PaginationMeta,
} from '@campus/shared';
import { apiErrorMessage, lostFoundApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatDateTime, relativeTime } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Field';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'available', label: 'Available' },
  { value: 'claim_requested', label: 'Claim requested' },
  { value: 'under_verification', label: 'Under verification' },
  { value: 'returned', label: 'Returned' },
  { value: 'closed', label: 'Closed' },
];

export function AdminLostFoundPage() {
  const toast = useToast();
  const { subscribe } = useRealtime();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<LostFoundItem | null>(null);
  const [removing, setRemoving] = useState<LostFoundItem | null>(null);
  const [deleting, setDeleting] = useState(false);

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
      type: type === 'all' ? undefined : type,
      status: status === 'all' ? undefined : status,
      category: category === 'all' ? undefined : category,
      sort: 'createdAt',
      order: 'desc',
    }),
    [page, search, type, status, category],
  );

  const { data, loading, error, refresh } = useFetch<{ items: LostFoundItem[]; meta: PaginationMeta }>(
    async () => lostFoundApi.list(params),
    [JSON.stringify(params)],
  );

  useEffect(() => {
    const u1 = subscribe('lostfound:new', () => void refresh(true));
    const u2 = subscribe('lostfound:update', () => void refresh(true));
    const u3 = subscribe('lostfound:removed', () => void refresh(true));
    return () => {
      u1();
      u2();
      u3();
    };
  }, [subscribe, refresh]);

  const confirmRemove = async () => {
    if (!removing) return;
    setDeleting(true);
    try {
      await lostFoundApi.remove(removing.id);
      toast.success('Lost & Found report deleted.');
      setRemoving(null);
      await refresh(true);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const filtersActive = Boolean(search) || type !== 'all' || status !== 'all' || category !== 'all';

  return (
    <div>
      <PageHeader
        title="Lost & Found management"
        subtitle="Monitor reported items, keep statuses accurate and remove inappropriate reports."
        eyebrow="Staff console"
      />

      <div className="space-y-4">
        <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search item, brand, location..."
              className="ps-9"
              aria-label="Search items"
            />
          </div>
          <Select
            aria-label="Filter by item type"
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'Lost & found' },
              { value: 'lost', label: 'Lost items' },
              { value: 'found', label: 'Found items' },
            ]}
          />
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
            aria-label="Filter by category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All categories' },
              ...LF_CATEGORIES.map((value) => ({ value, label: LF_CATEGORY_LABELS[value] })),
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
                setType('all');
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
            icon={PackageSearch}
            title="No items match these filters"
            description="Student reports appear here as soon as they are submitted."
          />
        ) : (
          <>
            <div className="card overflow-hidden">
              <div className="hidden grid-cols-[1.4fr_0.8fr_1fr_0.9fr_0.9fr_0.6fr] gap-3 border-b border-line bg-canvas px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted lg:grid">
                <span>Item</span>
                <span>Type</span>
                <span>Location</span>
                <span>Reported by</span>
                <span>Status</span>
                <span>Reported</span>
              </div>
              <ul className="divide-y divide-line">
                {data?.items.map((item) => (
                  <li
                    key={item.id}
                    className="grid grid-cols-1 gap-2 px-4 py-3 lg:grid-cols-[1.4fr_0.8fr_1fr_0.9fr_0.9fr_0.6fr] lg:items-center lg:gap-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-canvas text-muted">
                        {item.images[0] ? (
                          <img src={item.images[0]} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Package className="h-4 w-4" aria-hidden />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
                        <p className="truncate text-xs text-muted">
                          {LF_CATEGORY_LABELS[item.category] ?? item.category} · {item.referenceId}
                        </p>
                      </div>
                      <span className="lg:hidden">
                        <StatusBadge status={item.status} />
                      </span>
                    </div>
                    <span>
                      <Badge tone={item.type === 'lost' ? 'danger' : 'success'} className="capitalize">
                        {item.type}
                      </Badge>
                    </span>
                    <span className="inline-flex items-center gap-1.5 truncate text-sm text-muted">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden /> {item.location}
                    </span>
                    <span className="truncate text-sm text-muted">{item.reportedBy?.name ?? 'Unknown'}</span>
                    <span className="hidden lg:block">
                      <StatusBadge status={item.status} />
                    </span>
                    <div className="flex items-center justify-between gap-2 lg:justify-end">
                      <span className="text-xs text-muted lg:hidden" title={formatDateTime(item.createdAt)}>
                        {relativeTime(item.createdAt)}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setSelected(item)}
                          className="rounded-lg p-1.5 text-muted transition hover:bg-canvas hover:text-brand-700"
                          aria-label={`View ${item.name}`}
                        >
                          <Eye className="h-4 w-4" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRemoving(item)}
                          className="rounded-lg p-1.5 text-muted transition hover:bg-danger-50 hover:text-danger"
                          aria-label={`Delete report for ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            {data && <Pagination meta={data.meta} onPageChange={setPage} />}
          </>
        )}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? 'Item details'}
        description={selected ? `${selected.referenceId} · reported ${formatDateTime(selected.createdAt)}` : undefined}
        size="lg"
        footer={
          <>
            {selected && (
              <Button
                variant="danger"
                onClick={() => {
                  setRemoving(selected);
                  setSelected(null);
                }}
                icon={<Trash2 className="h-4 w-4" />}
              >
                Delete report
              </Button>
            )}
            <Button variant="outline" onClick={() => setSelected(null)}>
              Close
            </Button>
          </>
        }
      >
        {selected && (
          <div className="space-y-4">
            {selected.images.length > 0 && (
              <div className="flex gap-2 overflow-x-auto">
                {selected.images.map((image) => (
                  <a
                    key={image}
                    href={image}
                    target="_blank"
                    rel="noreferrer"
                    className="h-28 w-36 shrink-0 overflow-hidden rounded-xl border border-line bg-canvas"
                  >
                    <img src={image} alt={selected.name} className="h-full w-full object-cover" />
                  </a>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={selected.type === 'lost' ? 'danger' : 'success'} className="capitalize">
                {selected.type}
              </Badge>
              <StatusBadge status={selected.status} />
              <Badge tone="neutral">{LF_CATEGORY_LABELS[selected.category] ?? selected.category}</Badge>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{selected.description}</p>
            <dl className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Colour</dt>
                <dd className="text-sm text-ink">{selected.color || '-'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Brand</dt>
                <dd className="text-sm text-ink">{selected.brand || '-'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Location</dt>
                <dd className="text-sm text-ink">{selected.location}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Item is now at</dt>
                <dd className="text-sm text-ink">{selected.currentLocation || '-'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Reported by</dt>
                <dd className="text-sm text-ink">{selected.reportedBy?.name ?? 'Unknown'}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Contact preference</dt>
                <dd className="text-sm text-ink">{selected.contactPreference || '-'}</dd>
              </div>
            </dl>
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden />
              {selected.type === 'lost' ? 'Lost on' : 'Found on'} {formatDate(selected.occurredAt)}
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(removing)}
        onClose={() => (deleting ? undefined : setRemoving(null))}
        title="Delete this report?"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRemoving(null)} disabled={deleting}>
              Keep report
            </Button>
            <Button variant="danger" loading={deleting} onClick={() => void confirmRemove()}>
              Delete report
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          The report for <span className="font-medium text-ink">{removing?.name}</span> and any claims on it will be
          permanently removed.
        </p>
      </Modal>
    </div>
  );
}
