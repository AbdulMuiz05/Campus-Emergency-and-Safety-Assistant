import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, ExternalLink, LocateFixed, MapPin, Phone, Search, ShieldAlert, Siren } from 'lucide-react';
import { LOCATION_CATEGORIES, LOCATION_CATEGORY_LABELS, type CampusLocation, type GeoPoint } from '@campus/shared';
import { locationApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { getCurrentLocation } from '../../lib/geolocation';
import { useToast } from '../../context/ToastContext';
import { MapView } from '../../components/MapView';
import { PageHeader } from '../../components/ui/PageHeader';
import { Input } from '../../components/ui/Field';
import { Button, LinkButton } from '../../components/ui/Button';
import { ErrorState, PageSkeleton } from '../../components/ui/States';
import { cn } from '../../lib/utils';
import { iconByName } from '../../lib/icons';

export function CampusMapPage() {
  const toast = useToast();
  const { data: locations, loading, error, refresh } = useFetch<CampusLocation[]>(
    async () => (await locationApi.list()).data,
    [],
  );
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [selected, setSelected] = useState<CampusLocation | null>(null);
  const [userLocation, setUserLocation] = useState<GeoPoint | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);

  const locate = async (announce = true) => {
    setLocating(true);
    try {
      const current = await getCurrentLocation();
      setUserLocation({ lat: current.lat, lng: current.lng, label: 'Your location' });
      setLocationNote(null);
      if (announce) toast.success('Location found. Showing you on the campus map.');
    } catch (err) {
      setLocationNote(err instanceof Error ? err.message : 'Location unavailable. Showing the campus centre.');
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    void locate(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    return (locations ?? []).filter((location) => {
      if (category !== 'all' && location.category !== category) return false;
      if (!text) return true;
      return `${location.name} ${location.description ?? ''} ${LOCATION_CATEGORY_LABELS[location.category]}`
        .toLowerCase()
        .includes(text);
    });
  }, [locations, query, category]);

  const copyCoords = async () => {
    if (!userLocation) return;
    try {
      await navigator.clipboard.writeText(`${userLocation.lat.toFixed(6)}, ${userLocation.lng.toFixed(6)}`);
      toast.success('Coordinates copied. Share them with campus security if needed.');
    } catch {
      toast.error('Could not copy coordinates on this device.');
    }
  };

  if (loading && !locations) return <PageSkeleton />;
  if (error && !locations) return <ErrorState message={error} onRetry={() => void refresh()} />;

  return (
    <div>
      <PageHeader
        title="Campus Safety Map"
        subtitle="Find security offices, medical facilities, safe zones and emergency points across campus."
        back="/home"
        eyebrow="Location"
        actions={
          <Button
            variant="outline"
            size="sm"
            loading={locating}
            onClick={() => void locate()}
            icon={<LocateFixed className="h-4 w-4" />}
          >
            Locate me
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          <div className="card p-3 sm:p-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search campus locations..."
                  className="ps-9"
                  aria-label="Search campus locations"
                />
              </div>
              {userLocation && (
                <Button variant="outline" onClick={() => void copyCoords()} icon={<Copy className="h-4 w-4" />}>
                  Copy my coordinates
                </Button>
              )}
            </div>

            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 scroll-thin" aria-label="Filter by category">
              <button
                type="button"
                onClick={() => setCategory('all')}
                className={cn(
                  'whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition',
                  category === 'all' ? 'bg-brand-600 text-white' : 'bg-canvas text-muted hover:text-ink',
                )}
              >
                All
              </button>
              {LOCATION_CATEGORIES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setCategory(option.value)}
                  className={cn(
                    'whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition',
                    category === option.value ? 'bg-brand-600 text-white' : 'bg-canvas text-muted hover:text-ink',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {locationNote && (
              <p className="mt-3 rounded-lg bg-warning-50 px-3 py-2 text-xs text-warning-700">{locationNote}</p>
            )}
          </div>

          <MapView
            locations={filtered}
            userLocation={userLocation}
            selectedId={selected?.id}
            onSelect={setSelected}
            height={520}
          />
        </div>

        <aside className="min-w-0 space-y-3">
          <div className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">Campus locations</h2>
              <span className="text-xs text-muted">{filtered.length} shown</span>
            </div>

            <ul className="mt-3 max-h-[440px] space-y-2 overflow-y-auto pe-1">
              {filtered.map((location) => {
                const Icon = iconByName(
                  LOCATION_CATEGORIES.find((item) => item.value === location.category)?.icon,
                );
                const active = selected?.id === location.id;
                return (
                  <li key={location.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(location)}
                      className={cn(
                        'w-full rounded-xl border p-3 text-left transition',
                        active ? 'border-brand-300 bg-brand-50/60' : 'border-line hover:bg-canvas',
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className={cn('mt-0.5 rounded-lg p-1.5', active ? 'bg-brand-600 text-white' : 'bg-canvas text-brand-600')}>
                          <Icon className="h-4 w-4" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink">{location.name}</p>
                          <p className="text-xs text-muted">{LOCATION_CATEGORY_LABELS[location.category]}</p>
                          {location.description && (
                            <p className="mt-1 line-clamp-2 text-xs text-muted/90">{location.description}</p>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
              {filtered.length === 0 && (
                <li className="rounded-xl bg-canvas px-3 py-6 text-center text-sm text-muted">
                  No locations match your search.
                </li>
              )}
            </ul>
          </div>

          {selected && (
            <div className="card p-4" aria-live="polite">
              <h3 className="text-sm font-semibold text-ink">{selected.name}</h3>
              <p className="mt-0.5 text-xs font-medium text-teal-700">
                {LOCATION_CATEGORY_LABELS[selected.category]}
              </p>
              {selected.description && <p className="mt-1 text-sm text-muted">{selected.description}</p>}
              <div className="mt-3 flex flex-col gap-2">
                {selected.phone && (
                  <a
                    href={`tel:${selected.phone}`}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line px-3 text-sm font-medium text-ink hover:bg-canvas"
                  >
                    <Phone className="h-4 w-4" aria-hidden /> {selected.phone}
                  </a>
                )}
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line px-3 text-sm font-medium text-ink hover:bg-canvas"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden /> Open directions
                </a>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-danger/20 bg-danger-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-danger">
              <ShieldAlert className="h-4 w-4" aria-hidden /> Need urgent help?
            </div>
            <p className="mt-1 text-xs leading-relaxed text-danger-700">
              Share your live location with campus security by sending an emergency SOS.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <LinkButton to="/emergency" variant="danger" size="sm" icon={<Siren className="h-4 w-4" />}>
                Send SOS
              </LinkButton>
              {userLocation && (
                <Link
                  to="/emergency"
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-danger/30 px-3 text-xs font-medium text-danger hover:bg-white"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden /> Share my location
                </Link>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
