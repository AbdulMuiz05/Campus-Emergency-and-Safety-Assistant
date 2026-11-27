import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, FileWarning, ShieldCheck, TriangleAlert } from 'lucide-react';
import { INCIDENT_CATEGORIES, type IncidentCategory } from '@campus/shared';
import { incidentApi, apiErrorMessage } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { iconByName } from '../../lib/icons';
import { toDateTimeInput, cn } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Input, Textarea } from '../../components/ui/Field';
import { Checkbox } from '../../components/ui/Controls';
import { ImageUploader } from '../../components/ui/ImageUploader';

interface Errors {
  category?: string;
  description?: string;
  happenedAt?: string;
  location?: string;
}

export function ReportIncidentPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const anonymousAllowed = user?.privacy?.allowAnonymousReports !== false;

  const [category, setCategory] = useState<IncidentCategory | null>(null);
  const [description, setDescription] = useState('');
  const [happenedAt, setHappenedAt] = useState(toDateTimeInput());
  const [location, setLocation] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next: Errors = {};
    if (!category) next.category = 'Select the type of incident.';
    if (description.trim().length < 10) next.description = 'Describe what happened (at least 10 characters).';
    if (!happenedAt || Number.isNaN(Date.parse(happenedAt))) next.happenedAt = 'Enter when the incident happened.';
    if (location.trim().length < 2) next.location = 'Enter where the incident happened.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setServerError(null);
    if (!validate() || !category) return;
    setSubmitting(true);
    try {
      const response = await incidentApi.create({
        category,
        description: description.trim(),
        happenedAt: new Date(happenedAt).toISOString(),
        location: location.trim(),
        anonymous,
        imageUrls: images,
      });
      const incident = response.data;
      toast.success('Incident report submitted.');
      navigate('/success', {
        replace: true,
        state: {
          title: 'Request Sent Successfully!',
          message: 'Your incident report has been sent to campus security. They will review it and update you on progress.',
          referenceId: incident.referenceId,
          statusLabel: 'Submitted',
          submittedAt: incident.createdAt,
          icon: 'incident',
          primaryAction: { label: 'View Incident Status', to: `/incidents/${incident.id}` },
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
      <PageHeader
        title="Report a safety incident"
        subtitle="Your report helps campus security respond and prevent future incidents."
        back="/home"
        eyebrow="Incident report"
      />

      <div className="space-y-5">
        <section className="card p-5">
          <h2 className="mb-3 text-sm font-semibold text-ink">1. Incident type</h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {INCIDENT_CATEGORIES.map((option) => {
              const Icon = iconByName(option.icon);
              const selected = category === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setCategory(option.value);
                    setErrors((current) => ({ ...current, category: undefined }));
                  }}
                  aria-pressed={selected}
                  className={cn(
                    'flex items-start gap-3 rounded-xl border p-3 text-left transition',
                    selected
                      ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-600/15'
                      : 'border-line hover:border-brand-200 hover:bg-canvas',
                  )}
                >
                  <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', selected ? 'bg-brand-600 text-white' : 'bg-canvas text-brand-600')}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-ink">{option.label}</span>
                      {selected && <Check className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />}
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-muted">{option.description}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {errors.category && <p className="field-error">{errors.category}</p>}
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="text-sm font-semibold text-ink">2. Details</h2>
          <Textarea
            label="What happened?"
            placeholder="Describe the incident, people involved and any immediate risks."
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              setErrors((current) => ({ ...current, description: undefined }));
            }}
            error={errors.description}
            rows={5}
            maxLength={2000}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="When did it happen?"
              type="datetime-local"
              value={happenedAt}
              max={toDateTimeInput()}
              onChange={(event) => setHappenedAt(event.target.value)}
              error={errors.happenedAt}
              required
            />
            <Input
              label="Where did it happen?"
              placeholder="e.g. Library, second floor"
              value={location}
              onChange={(event) => {
                setLocation(event.target.value);
                setErrors((current) => ({ ...current, location: undefined }));
              }}
              error={errors.location}
              maxLength={200}
              required
            />
          </div>
          <ImageUploader value={images} onChange={setImages} max={3} label="Photos (optional)" />
        </section>

        <section className="card p-5">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden />
            <div className="flex-1">
              <h2 className="text-sm font-semibold text-ink">Privacy</h2>
              <p className="mt-0.5 text-xs text-muted">Choose whether your name is visible to staff reviewing this report.</p>
            </div>
          </div>
          <div className="mt-4">
            <Checkbox
              label="Report anonymously"
              description={
                anonymousAllowed
                  ? 'Your name will be hidden from staff. You can still track this report and receive updates.'
                  : 'Anonymous reporting is disabled in your privacy settings. Update it in your profile if needed.'
              }
              checked={anonymous}
              disabled={!anonymousAllowed}
              onChange={(event) => setAnonymous(event.target.checked)}
            />
          </div>
        </section>

        <div className="flex items-start gap-3 rounded-xl border border-brand/15 bg-brand-50/60 px-4 py-3">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden />
          <p className="text-sm text-brand-800">
            If someone is in immediate danger, send an emergency SOS instead of only filing a report.
          </p>
        </div>

        {serverError && (
          <div className="rounded-xl border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
            {serverError}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button variant="ghost" onClick={() => navigate('/home')} disabled={submitting}>
            Cancel
          </Button>
          <Button size="lg" loading={submitting} onClick={() => void submit()} icon={<FileWarning className="h-5 w-5" />}>
            {submitting ? 'Submitting report...' : serverError ? 'Retry submission' : 'Submit report'}
          </Button>
        </div>
      </div>
    </div>
  );
}
