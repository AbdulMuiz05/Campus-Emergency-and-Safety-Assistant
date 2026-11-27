import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, LocateFixed, MapPin, Siren, TriangleAlert } from 'lucide-react';
import { EMERGENCY_TYPES, SEVERITIES, type EmergencyType, type GeoPoint, type Severity } from '@campus/shared';
import { locationApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { getCurrentLocation } from '../../lib/geolocation';
import { iconByName } from '../../lib/icons';
import type { EmergencyDraft } from '../../lib/types';
import { cn } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Input, Select, Textarea } from '../../components/ui/Field';
import { Spinner } from '../../components/ui/States';

const DRAFT_KEY = 'csa.emergencyDraft';

function readDraft(): EmergencyDraft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as EmergencyDraft) : null;
  } catch {
    return null;
  }
}

export function EmergencyTypePage() {
  const navigate = useNavigate();
  const existing = readDraft();
  const [type, setType] = useState<EmergencyType | null>(existing?.type ?? null);
  const [severity, setSeverity] = useState<Severity>(existing?.severity ?? 'high');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    existing?.location ? { lat: existing.location.lat, lng: existing.location.lng } : null,
  );
  const [sourceLabel, setSourceLabel] = useState(existing?.location.label ?? '');
  const [detail, setDetail] = useState('');
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: campusLocations } = useFetch(async () => (await locationApi.list()).data, []);

  const locate = async () => {
    setLocating(true);
    setLocationError(null);
    try {
      const current = await getCurrentLocation();
      setCoords({ lat: current.lat, lng: current.lng });
      setSourceLabel('Current location');
    } catch (error) {
      setLocationError(error instanceof Error ? error.message : 'Could not get your location.');
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    if (!existing?.location) void locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const location: GeoPoint | null = coords
    ? {
        lat: coords.lat,
        lng: coords.lng,
        label: [sourceLabel, detail.trim()].filter(Boolean).join(' – ') || 'Campus location',
      }
    : null;

  const handleCampusSelect = (value: string) => {
    const selected = campusLocations?.find((item) => item.id === value);
    if (!selected) return;
    setCoords({ lat: selected.lat, lng: selected.lng });
    setSourceLabel(selected.name);
    setLocationError(null);
  };

  const handleContinue = () => {
    setFormError(null);
    if (!type) {
      setFormError('Select the type of emergency.');
      return;
    }
    if (!location) {
      setFormError('Share your current location or select a campus location.');
      return;
    }
    const draft: EmergencyDraft = { type, severity, description: description.trim(), location };
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    navigate('/emergency/confirm', { state: { draft } });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="What is the emergency?"
        subtitle="Select the option that best describes your situation. Campus security will receive your request immediately after confirmation."
        back="/home"
        eyebrow="Emergency SOS"
      />

      <div className="space-y-6">
        <section className="card p-5" aria-labelledby="type-heading">
          <h2 id="type-heading" className="mb-3 text-sm font-semibold text-ink">
            1. Emergency type
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {EMERGENCY_TYPES.map((option) => {
              const Icon = iconByName(option.icon);
              const selected = type === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setType(option.value)}
                  aria-pressed={selected}
                  className={cn(
                    'flex items-start gap-3 rounded-xl border p-3.5 text-left transition',
                    selected
                      ? 'border-danger bg-danger-50 ring-2 ring-danger/15'
                      : 'border-line bg-surface hover:border-danger/30 hover:bg-danger-50/30',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                      selected ? 'bg-danger text-white' : 'bg-canvas text-danger',
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">{option.label}</span>
                      {selected && <Check className="h-4 w-4 shrink-0 text-danger" aria-hidden />}
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-muted">{option.description}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="card p-5" aria-labelledby="severity-heading">
          <h2 id="severity-heading" className="mb-3 text-sm font-semibold text-ink">
            2. Severity
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SEVERITIES.map((option) => {
              const selected = severity === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setSeverity(option.value)}
                  aria-pressed={selected}
                  className={cn(
                    'rounded-xl border px-3 py-2.5 text-sm font-medium transition',
                    selected
                      ? 'border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-600/15'
                      : 'border-line bg-surface text-muted hover:bg-canvas',
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-muted">
            Choose Critical if life is in immediate danger. When unsure, keep the default High severity.
          </p>
        </section>

        <section className="card p-5" aria-labelledby="details-heading">
          <h2 id="details-heading" className="mb-3 text-sm font-semibold text-ink">
            3. Details <span className="font-normal text-muted">(optional)</span>
          </h2>
          <Textarea
            label="What is happening?"
            placeholder="Describe what is happening, how many people are involved and any hazards."
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={1000}
            rows={4}
          />
          <p className="mt-1 text-xs text-muted">{description.length}/1000 characters</p>
        </section>

        <section className="card p-5" aria-labelledby="location-heading">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="location-heading" className="text-sm font-semibold text-ink">
              4. Your location
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={locating}
              onClick={() => void locate()}
              icon={<LocateFixed className="h-4 w-4" />}
            >
              Use current location
            </Button>
          </div>

          {coords ? (
            <div className="flex items-start gap-3 rounded-xl border border-success/20 bg-success-50/50 p-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink">{sourceLabel || 'Selected location'}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                </p>
              </div>
              {locating && <Spinner className="h-4 w-4" />}
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning-50/60 p-3">
              <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
              <p className="text-sm text-warning-700">
                {locating
                  ? 'Getting your current location...'
                  : locationError || 'No location selected yet. Share your location or choose a campus location below.'}
              </p>
            </div>
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Select
              label="Or select a campus location"
              placeholder="Choose a campus location"
              value=""
              onChange={(event) => handleCampusSelect(event.target.value)}
              options={(campusLocations ?? []).map((item) => ({ value: item.id, label: item.name }))}
            />
            <Input
              label="Location details"
              optional
              placeholder="e.g. Near the main gate, second floor"
              value={detail}
              onChange={(event) => setDetail(event.target.value)}
              maxLength={120}
            />
          </div>
        </section>

        {formError && (
          <div className="rounded-xl border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
            {formError}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button variant="ghost" onClick={() => navigate('/home')}>
            Cancel
          </Button>
          <Button size="lg" variant="danger" onClick={handleContinue} icon={<Siren className="h-5 w-5" />}>
            Continue to confirmation
          </Button>
        </div>
      </div>
    </div>
  );
}
