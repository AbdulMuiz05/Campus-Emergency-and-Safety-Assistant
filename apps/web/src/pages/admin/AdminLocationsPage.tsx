import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { MapPinned, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  DEFAULT_CAMPUS,
  LOCATION_CATEGORIES,
  type CampusLocation,
  type CampusLocationCategory,
} from '@campus/shared';
import { apiErrorMessage, locationApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../lib/utils';
import { iconByName } from '../../lib/icons';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Field';
import { Badge } from '../../components/ui/Badge';
import { Toggle } from '../../components/ui/Controls';
import { Modal } from '../../components/ui/Modal';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';

interface LocationForm {
  name: string;
  category: CampusLocationCategory;
  description: string;
  lat: string;
  lng: string;
  phone: string;
  active: boolean;
}

const EMPTY_FORM: LocationForm = {
  name: '',
  category: 'building',
  description: '',
  lat: String(DEFAULT_CAMPUS.lat),
  lng: String(DEFAULT_CAMPUS.lng),
  phone: '',
  active: true,
};

export function AdminLocationsPage() {
  const toast = useToast();
  const { subscribe } = useRealtime();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const { data, loading, error, refresh } = useFetch(
    async () =>
      (
        await locationApi.list({
          includeInactive: 1,
          category: category === 'all' ? undefined : category,
        })
      ).data,
    [category],
  );

  useEffect(() => {
    const unsubscribe = subscribe('locations:update', () => void refresh(true));
    return () => unsubscribe();
  }, [subscribe, refresh]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return data ?? [];
    return (data ?? []).filter((location) =>
      [location.name, location.description, location.phone].some((value) =>
        value?.toLowerCase().includes(term),
      ),
    );
  }, [data, search]);

  const [editing, setEditing] = useState<CampusLocation | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<LocationForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<CampusLocation | null>(null);
  const [removing, setRemoving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (location: CampusLocation) => {
    setEditing(location);
    setForm({
      name: location.name,
      category: location.category,
      description: location.description ?? '',
      lat: String(location.lat),
      lng: String(location.lng),
      phone: location.phone ?? '',
      active: location.active,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const update = <K extends keyof LocationForm>(key: K, value: LocationForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (form.name.trim().length < 2) {
      setFormError('Enter a location name.');
      return;
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setFormError('Latitude must be a number between -90 and 90.');
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setFormError('Longitude must be a number between -180 and 180.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const body = {
        name: form.name.trim(),
        category: form.category,
        description: form.description.trim() || undefined,
        lat,
        lng,
        phone: form.phone.trim() || undefined,
        active: form.active,
      };
      if (editing) {
        await locationApi.update(editing.id, body);
        toast.success('Campus location updated.');
      } else {
        await locationApi.create(body);
        toast.success('Campus location added.');
      }
      setFormOpen(false);
      await refresh(true);
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const useMyPosition = () => {
    if (!('geolocation' in navigator)) {
      setFormError('Location is not available in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        update('lat', position.coords.latitude.toFixed(6));
        update('lng', position.coords.longitude.toFixed(6));
      },
      () => setFormError('Could not read your location. Enter the coordinates manually.'),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const remove = async () => {
    if (!deleting) return;
    setRemoving(true);
    try {
      await locationApi.remove(deleting.id);
      toast.success('Campus location removed.');
      setDeleting(null);
      await refresh(true);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Campus locations"
        subtitle="Manage the security offices, medical points, safe zones, exits and buildings shown on the safety map."
        eyebrow="Staff console"
        actions={
          <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
            Add location
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search locations"
            aria-label="Search campus locations"
            className="ps-9"
          />
        </div>
        <Select
          aria-label="Filter by category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          options={[
            { value: 'all', label: 'All categories' },
            ...LOCATION_CATEGORIES.map((item) => ({ value: item.value, label: item.label })),
          ]}
          className="w-48"
        />
      </div>

      {loading && !data ? (
        <CardSkeleton rows={6} />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={() => void refresh()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MapPinned}
          title={search ? 'No locations match this search' : 'No locations yet'}
          description="Add security offices, medical rooms, safe zones, exits and emergency points so students can find help quickly."
          action={
            <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
              Add location
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((location) => {
            const meta = LOCATION_CATEGORIES.find((item) => item.value === location.category);
            const Icon = iconByName(meta?.icon);
            return (
              <article key={location.id} className={cn('card flex h-full flex-col p-4', !location.active && 'opacity-70')}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold text-ink">{location.name}</h2>
                      <p className="text-xs text-muted">{meta?.label ?? location.category}</p>
                    </div>
                  </div>
                  <Badge tone={location.active ? 'success' : 'neutral'} dot>
                    {location.active ? 'Active' : 'Hidden'}
                  </Badge>
                </div>

                {location.description && <p className="mt-3 line-clamp-2 text-sm text-muted">{location.description}</p>}

                <dl className="mt-3 space-y-1 text-xs text-muted">
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 font-medium text-ink/70">Coordinates</dt>
                    <dd>
                      {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
                    </dd>
                  </div>
                  {location.phone && (
                    <div className="flex gap-2">
                      <dt className="w-20 shrink-0 font-medium text-ink/70">Phone</dt>
                      <dd>
                        <a href={`tel:${location.phone}`} className="text-brand-700 hover:underline">
                          {location.phone}
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="mt-auto flex justify-end gap-2 pt-4">
                  <Button variant="outline" size="sm" onClick={() => openEdit(location)} icon={<Pencil className="h-3.5 w-3.5" />}>
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-danger/30 text-danger hover:bg-danger-50"
                    onClick={() => setDeleting(location)}
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    aria-label={`Delete ${location.name}`}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => (saving ? undefined : setFormOpen(false))}
        title={editing ? 'Edit campus location' : 'Add campus location'}
        description="Coordinates place the location on the campus safety map."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="location-form" loading={saving}>
              {editing ? 'Save changes' : 'Add location'}
            </Button>
          </>
        }
      >
        <form id="location-form" onSubmit={(event) => void submit(event)} className="space-y-4">
          <Input
            label="Name"
            name="name"
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            maxLength={120}
            placeholder="e.g. Main Security Office"
            required
          />
          <Select
            label="Category"
            name="category"
            value={form.category}
            onChange={(event) => update('category', event.target.value as CampusLocationCategory)}
            options={LOCATION_CATEGORIES.map((item) => ({ value: item.value, label: item.label }))}
          />
          <Textarea
            label="Description"
            name="description"
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            maxLength={500}
            rows={3}
            optional
            placeholder="Opening hours, landmark or access instructions."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Latitude"
              name="lat"
              type="number"
              step="any"
              value={form.lat}
              onChange={(event) => update('lat', event.target.value)}
              required
            />
            <Input
              label="Longitude"
              name="lng"
              type="number"
              step="any"
              value={form.lng}
              onChange={(event) => update('lng', event.target.value)}
              required
            />
          </div>
          <Button variant="outline" size="sm" onClick={useMyPosition} icon={<MapPinned className="h-4 w-4" />}>
            Use my current position
          </Button>
          <Input
            label="Phone"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={(event) => update('phone', event.target.value)}
            maxLength={32}
            optional
            placeholder="+92 51 000 0000"
          />
          <div className="rounded-xl border border-line p-3">
            <Toggle
              checked={form.active}
              onChange={(value) => update('active', value)}
              label="Show on the campus map"
              description="Hidden locations stay in the directory but are not shown to students."
            />
          </div>
          {formError && (
            <div className="rounded-xl border border-danger/20 bg-danger-50 px-3 py-2 text-sm text-danger-700" role="alert">
              {formError}
            </div>
          )}
        </form>
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => (removing ? undefined : setDeleting(null))}
        title="Remove this location?"
        description="It will disappear from the campus safety map. You can add it again later if needed."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={removing}>
              Cancel
            </Button>
            <Button variant="danger" loading={removing} onClick={() => void remove()}>
              Remove location
            </Button>
          </>
        }
      >
        {deleting && (
          <div className="rounded-xl bg-canvas px-3 py-2.5 text-sm">
            <p className="font-semibold text-ink">{deleting.name}</p>
            <p className="mt-0.5 text-xs text-muted">
              {LOCATION_CATEGORIES.find((item) => item.value === deleting.category)?.label ?? deleting.category}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
