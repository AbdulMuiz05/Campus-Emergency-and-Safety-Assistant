import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ambulance, LocateFixed, MapPin, Siren, Stethoscope, TriangleAlert } from 'lucide-react';
import { STATUS_META, type GeoPoint } from '@campus/shared';
import { locationApi, medicalApi, apiErrorMessage } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { getCurrentLocation } from '../../lib/geolocation';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Input, Select, Textarea } from '../../components/ui/Field';
import { Spinner } from '../../components/ui/States';

type Kind = 'sos' | 'ambulance' | 'assistance';

const CONFIG: Record<
  Kind,
  {
    icon: typeof Siren;
    title: string;
    subtitle: string;
    submit: string;
    success: string;
    accent: 'danger' | 'primary' | 'secondary';
  }
> = {
  sos: {
    icon: Siren,
    title: 'Medical emergency SOS',
    subtitle: 'Send an immediate medical emergency alert. Your location is shared with campus medical staff.',
    submit: 'Send medical SOS',
    success: 'Your medical SOS has been sent to campus medical staff. Help is being coordinated now.',
    accent: 'danger',
  },
  ambulance: {
    icon: Ambulance,
    title: 'Request an ambulance',
    subtitle: 'Request transport for urgent medical care. Provide as much detail as you can for the medical team.',
    submit: 'Request ambulance',
    success: 'Your ambulance request has been sent to campus medical staff. Help is on the way.',
    accent: 'primary',
  },
  assistance: {
    icon: Stethoscope,
    title: 'Request medical assistance',
    subtitle: 'Ask campus medical staff to come to you for assessment and support.',
    submit: 'Request medical staff',
    success: 'Your request for medical assistance has been sent. Campus medical staff will respond shortly.',
    accent: 'secondary',
  },
};

export function MedicalFormPage({ kind }: { kind: Kind }) {
  const navigate = useNavigate();
  const toast = useToast();
  const config = CONFIG[kind];
  const Icon = config.icon;

  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [destination, setDestination] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [sourceLabel, setSourceLabel] = useState('');
  const [detail, setDetail] = useState('');
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
    void locate();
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

  const submit = async () => {
    setFormError(null);
    setServerError(null);
    if (!location) {
      setFormError('Share your current location or select a campus location so staff can find you.');
      return;
    }
    if (kind !== 'sos' && description.trim().length < 5) {
      setFormError('Briefly describe what you need help with (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const response = await medicalApi.create({
        kind,
        description: description.trim() || undefined,
        notes: notes.trim() || undefined,
        destination: kind === 'ambulance' ? destination.trim() || undefined : undefined,
        location,
      });
      const request = response.data;
      toast.success('Medical request sent.');
      navigate('/success', {
        replace: true,
        state: {
          title: 'Request Sent Successfully!',
          message: config.success,
          referenceId: request.referenceId,
          statusLabel: STATUS_META[request.status]?.label ?? 'Submitted',
          submittedAt: request.createdAt,
          icon: 'medical',
          primaryAction: { label: 'View Request Status', to: `/medical/${request.id}` },
          homeTo: '/home',
        },
      });
    } catch (error) {
      setServerError(apiErrorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={config.title} subtitle={config.subtitle} back="/medical" eyebrow="Medical" />

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <section className="card p-5">
            <div className="flex items-start gap-3">
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${
                  kind === 'sos' ? 'bg-danger' : kind === 'ambulance' ? 'bg-brand-600' : 'bg-teal-600'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-ink">Your location</h2>
                <p className="text-xs text-muted">Responders need your exact location to reach you.</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="ms-auto"
                loading={locating}
                onClick={() => void locate()}
                icon={<LocateFixed className="h-4 w-4" />}
              >
                Locate me
              </Button>
            </div>

            {location ? (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-success/20 bg-success-50/50 p-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{location.label}</p>
                  <p className="text-xs text-muted">
                    {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-warning/20 bg-warning-50/60 p-3">
                {locating ? <Spinner className="h-5 w-5" /> : <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />}
                <p className="text-sm text-warning-700">
                  {locating ? 'Getting your location...' : locationError || 'No location selected yet. Select a campus location below.'}
                </p>
              </div>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Select
                label="Campus location"
                placeholder="Select a campus location"
                value=""
                onChange={(event) => handleCampusSelect(event.target.value)}
                options={(campusLocations ?? []).map((item) => ({ value: item.id, label: item.name }))}
              />
              <Input
                label="Location details"
                optional
                placeholder="e.g. Hostel C, room 214"
                value={detail}
                onChange={(event) => setDetail(event.target.value)}
                maxLength={120}
              />
            </div>
          </section>

          <section className="card space-y-4 p-5">
            <Textarea
              label={kind === 'sos' ? 'What is the medical emergency?' : 'What do you need help with?'}
              optional={kind === 'sos'}
              placeholder="Describe symptoms, injuries and what happened."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
              maxLength={1000}
            />
            {kind === 'ambulance' && (
              <Input
                label="Destination"
                optional
                placeholder="e.g. Campus Medical Centre or City Hospital"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                maxLength={200}
              />
            )}
            <Textarea
              label="Medical notes"
              optional
              placeholder="Allergies, medication, existing conditions or anything responders should know."
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              maxLength={1000}
              hint="Only visible to authorised responding staff."
            />
          </section>

          {(formError || serverError) && (
            <div className="rounded-xl border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
              {formError || serverError}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button variant="ghost" onClick={() => navigate('/medical')} disabled={submitting}>
              Cancel
            </Button>
            <Button
              size="lg"
              variant={config.accent === 'danger' ? 'danger' : config.accent === 'secondary' ? 'secondary' : 'primary'}
              loading={submitting}
              onClick={() => void submit()}
              icon={<Icon className="h-5 w-5" />}
            >
              {submitting ? 'Sending request...' : serverError ? 'Retry' : config.submit}
            </Button>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-ink">What happens next?</h2>
            <ol className="mt-3 space-y-3 text-sm text-muted">
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-700">1</span>
                Campus medical staff receive your request and location.
              </li>
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-700">2</span>
                A responder is assigned and you can track their status live.
              </li>
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-700">3</span>
                Message the responding team with any updates.
              </li>
            </ol>
          </div>
          <div className="rounded-xl border border-warning/25 bg-warning-50 p-4 text-sm text-warning-700">
            <p className="font-semibold">Life-threatening emergency?</p>
            <p className="mt-1 text-xs leading-relaxed">
              Call local emergency services immediately. This request complements, but does not replace, an emergency
              phone call.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
