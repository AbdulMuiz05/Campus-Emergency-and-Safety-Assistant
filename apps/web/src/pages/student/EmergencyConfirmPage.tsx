import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertOctagon, MapPin, Pencil, Siren, TriangleAlert } from 'lucide-react';
import { EMERGENCY_TYPES, SEVERITIES, STATUS_META } from '@campus/shared';
import { emergencyApi, apiErrorMessage } from '../../lib/api';
import { iconByName } from '../../lib/icons';
import type { EmergencyDraft } from '../../lib/types';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge } from '../../components/ui/Badge';

const DRAFT_KEY = 'csa.emergencyDraft';

function loadDraft(): EmergencyDraft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as EmergencyDraft) : null;
  } catch {
    return null;
  }
}

export function EmergencyConfirmPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const navDraft = (location.state as { draft?: EmergencyDraft } | null)?.draft;
  const [draft] = useState<EmergencyDraft | null>(() => navDraft ?? loadDraft());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!draft) navigate('/emergency', { replace: true });
  }, [draft, navigate]);

  if (!draft) return null;

  const typeMeta = EMERGENCY_TYPES.find((item) => item.value === draft.type);
  const severityMeta = SEVERITIES.find((item) => item.value === draft.severity);
  const Icon = iconByName(typeMeta?.icon);

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const response = await emergencyApi.create({
        type: draft.type,
        severity: draft.severity,
        description: draft.description || undefined,
        location: draft.location,
      });
      sessionStorage.removeItem(DRAFT_KEY);
      const emergency = response.data;
      toast.success('Emergency request sent to campus security.');
      navigate('/success', {
        replace: true,
        state: {
          title: 'Request Sent Successfully!',
          message:
            'Your emergency request has been sent to campus security. Help is being coordinated — keep your phone available.',
          referenceId: emergency.referenceId,
          statusLabel: STATUS_META[emergency.status]?.label ?? 'Submitted',
          submittedAt: emergency.createdAt,
          icon: 'emergency',
          primaryAction: { label: 'View Emergency Status', to: `/emergency/${emergency.id}` },
          homeTo: '/home',
        },
      });
    } catch (err) {
      setError(apiErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Confirm emergency request"
        subtitle="Campus security will be alerted immediately after you confirm."
        back="/emergency"
        eyebrow="Emergency SOS"
      />

      <div className="space-y-5">
        <section className="card overflow-hidden">
          <div className="flex items-start gap-4 border-b border-line bg-danger-50/60 p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-danger text-white">
              <Icon className="h-6 w-6" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-ink">{typeMeta?.label ?? 'Emergency'}</h2>
                <Badge tone={severityMeta?.tone ?? 'danger'}>{severityMeta?.label ?? draft.severity}</Badge>
              </div>
              <p className="mt-0.5 text-sm text-muted">Emergency SOS request · Campus security</p>
            </div>
          </div>

          <dl className="divide-y divide-line">
            <div className="flex items-start gap-3 p-4">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden />
              <div className="min-w-0">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">Location</dt>
                <dd className="mt-0.5 text-sm font-medium text-ink">
                  {draft.location.label || 'Campus location'}
                </dd>
                <dd className="text-xs text-muted">
                  {draft.location.lat.toFixed(5)}, {draft.location.lng.toFixed(5)}
                </dd>
              </div>
            </div>
            <div className="p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">Description</dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm text-ink">
                {draft.description || <span className="text-muted">No additional details provided.</span>}
              </dd>
            </div>
          </dl>

          <div className="border-t border-line px-4 py-3">
            <button
              type="button"
              onClick={() => navigate('/emergency')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              <Pencil className="h-4 w-4" aria-hidden /> Edit details
            </button>
          </div>
        </section>

        <div className="flex items-start gap-3 rounded-xl border border-warning/25 bg-warning-50 px-4 py-3">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
          <div>
            <p className="text-sm font-semibold text-warning-700">Only send a real emergency</p>
            <p className="mt-0.5 text-sm text-warning-700/90">
              False alerts delay help for others and may be treated as misuse. If you are unsure, cancel and contact
              campus security by phone.
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-danger/20 bg-danger-50 px-4 py-3" role="alert">
            <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden />
            <div className="flex-1">
              <p className="text-sm font-semibold text-danger">Request could not be sent</p>
              <p className="mt-0.5 text-sm text-danger-700">{error}</p>
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => navigate('/home')} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="danger"
            size="lg"
            loading={submitting}
            onClick={() => void submit()}
            icon={<Siren className="h-5 w-5" />}
          >
            {submitting ? 'Sending SOS...' : error ? 'Retry SOS' : 'Confirm SOS'}
          </Button>
        </div>
      </div>
    </div>
  );
}
