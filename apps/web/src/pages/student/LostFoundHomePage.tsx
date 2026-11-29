import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Briefcase,
  CalendarDays,
  FileText,
  KeyRound,
  MapPin,
  Package,
  PackagePlus,
  PackageSearch,
  Search,
  Shirt,
  Smartphone,
  Watch,
  X,
} from 'lucide-react';
import { LF_CATEGORIES, LF_CATEGORY_LABELS } from '@campus/shared';
import { lostFoundApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { cn, formatDate } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { Input, Select } from '../../components/ui/Field';
import { Button, LinkButton } from '../../components/ui/Button';
import { StatusBadge, Badge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState, ErrorState, CardSkeleton } from '../../components/ui/States';

const CATEGORY_ICONS = {
  electronics: Smartphone,
  bags: Briefcase,
  keys: KeyRound,
  documents: FileText,
  clothing: Shirt,
  accessories: Watch,
  books: BookOpen,
  other: Package,
} as const;

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'occurred', label: 'Date lost / found' },
  { value: 'name', label: 'Item name' },
];

export function LostFoundHomePage() {
  const [searchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState<'all' | 'lost' | 'found'>('all');
  const [category, setCategory] = useState('all');
  const [location, setLocation] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState('newest');
  const [mine, setMine] = useState(() => searchParams.get('mine') === '1');
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const params = useMemo(() => {
    const sortMap: Record<string, { sort: string; order: string }> = {
      newest: { sort: 'createdAt', order: 'desc' },
      oldest: { sort: 'createdAt', order: 'asc' },
      occurred: { sort: 'occurredAt', order: 'desc' },
      name: { sort: 'name', order: 'asc' },
    };
    const selectedSort = sortMap[sort] ?? sortMap.newest;
    return {
      page,
      limit: 12,
      search: search || undefined,
      type: type === 'all' ? undefined : type,
      category: category === 'all' ? undefined : category,
      location: location || undefined,
      from: from || undefined,
      to: to || undefined,
      reporter: mine ? 'me' : undefined,
      ...selectedSort,
    };
  }, [page, search, type, category, location, from, to, mine, sort]);

  const { data, loading, error, refresh } = useFetch(
    async () => lostFoundApi.list(params),
    [JSON.stringify(params)],
  );

  const resetFilters = () => {
    setType('all');
    setCategory('all');
    setLocation('');
    setFrom('');
    setTo('');
    setMine(false);
    setPage(1);
  };

  const filtersActive = type !== 'all' || category !== 'all' || Boolean(location) || Boolean(from) || Boolean(to) || mine;

  return (
    <div>
      <PageHeader
        title="Lost & Found"
        subtitle="Search reported items or report something you lost or found on campus."
        back="/home"
        eyebrow="Campus community"
        actions={
          <>
            <LinkButton to="/lost-found/report/lost" variant="outline" size="sm" icon={<PackagePlus className="h-4 w-4" />}>
              Report lost
            </LinkButton>
            <LinkButton to="/lost-found/report/found" size="sm" icon={<PackagePlus className="h-4 w-4" />}>
              Report found
            </LinkButton>
          </>
        }
      />

      <div className="space-y-4">
        <div className="card p-3 sm:p-4">
          <div className="flex flex-col gap-2 lg:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by item, brand or location..."
                className="ps-9"
                aria-label="Search lost and found items"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <div className="min-w-0 sm:contents">
                <Select
                  aria-label="Filter by item type"
                  value={type}
                  onChange={(event) => {
                    setType(event.target.value as 'all' | 'lost' | 'found');
                    setPage(1);
                  }}
                  options={[
                    { value: 'all', label: 'All items' },
                    { value: 'lost', label: 'Lost items' },
                    { value: 'found', label: 'Found items' },
                  ]}
                  className="min-w-0 sm:min-w-[130px]"
                />
              </div>
              <div className="min-w-0 sm:contents">
                <Select
                  aria-label="Sort results"
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setPage(1);
                  }}
                  options={SORTS}
                  className="min-w-0 sm:min-w-[150px]"
                />
              </div>
              <Button
                variant={showFilters || filtersActive ? 'primary' : 'outline'}
                onClick={() => setShowFilters((value) => !value)}
                aria-expanded={showFilters}
                className="col-span-2 w-full sm:w-auto"
              >
                Filters{filtersActive ? ' ·' : ''}
              </Button>
            </div>
          </div>

          {showFilters && (
            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <Select
                label="Category"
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
              <Input
                label="Location"
                placeholder="e.g. Library"
                value={location}
                onChange={(event) => {
                  setLocation(event.target.value);
                  setPage(1);
                }}
              />
              <Input
                label="From date"
                type="date"
                value={from}
                onChange={(event) => {
                  setFrom(event.target.value);
                  setPage(1);
                }}
              />
              <Input
                label="To date"
                type="date"
                value={to}
                onChange={(event) => {
                  setTo(event.target.value);
                  setPage(1);
                }}
              />
              <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
                <Button
                  variant={mine ? 'secondary' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setMine((value) => !value);
                    setPage(1);
                  }}
                  aria-pressed={mine}
                >
                  My reports only
                </Button>
                {filtersActive && (
                  <Button variant="ghost" size="sm" onClick={resetFilters} icon={<X className="h-4 w-4" />}>
                    Clear filters
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>

        {loading && !data ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <CardSkeleton key={index} rows={2} />
            ))}
          </div>
        ) : error && !data ? (
          <ErrorState message={error} onRetry={() => void refresh()} />
        ) : data && data.items.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title="No items match your search"
            description="Try a different keyword, clear the filters or report the item so the community can help."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <LinkButton to="/lost-found/report/lost" variant="outline" size="sm">
                  Report lost item
                </LinkButton>
                <LinkButton to="/lost-found/report/found" size="sm">
                  Report found item
                </LinkButton>
              </div>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data?.items.map((item) => {
                const Icon = CATEGORY_ICONS[item.category as keyof typeof CATEGORY_ICONS] ?? Package;
                return (
                  <Link
                    key={item.id}
                    to={`/lost-found/${item.id}`}
                    className="card group flex min-w-0 flex-col overflow-hidden transition hover:border-brand-200 hover:shadow-float"
                  >
                    <div className="relative flex h-36 items-center justify-center bg-canvas">
                      {item.images[0] ? (
                        <img src={item.images[0]} alt={item.name} className="h-full w-full object-cover" />
                      ) : (
                        <Icon className="h-10 w-10 text-muted/50" aria-hidden />
                      )}
                      <div className="absolute left-3 top-3 flex gap-1.5">
                        <Badge tone={item.type === 'lost' ? 'danger' : 'success'} className="capitalize">
                          {item.type}
                        </Badge>
                      </div>
                      {item.status !== 'available' && (
                        <div className="absolute right-3 top-3">
                          <StatusBadge status={item.status} />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="min-w-0 break-words text-sm font-semibold text-ink">{item.name}</h2>
                        <span className="shrink-0 text-[11px] font-medium uppercase tracking-wide text-muted">
                          {LF_CATEGORY_LABELS[item.category] ?? item.category}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-muted">{item.description}</p>
                      <div className="mt-3 space-y-1 text-xs text-muted">
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5" aria-hidden /> {item.location}
                        </p>
                        <p className="flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5" aria-hidden /> {formatDate(item.occurredAt)}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {data && <Pagination meta={data.meta} onPageChange={setPage} />}
          </>
        )}
      </div>
    </div>
  );
}
