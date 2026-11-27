import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  HeartPulse,
  Megaphone,
  PackageSearch,
  Siren,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { SuccessScreenState } from '../lib/types';
import { formatDateTime } from '../lib/utils';
import { Button, LinkButton } from './ui/Button';

const ICONS = {
  success: CheckCircle2,
  emergency: Siren,
  medical: HeartPulse,
  item: PackageSearch,
  claim: ClipboardCheck,
  alert: Megaphone,
  incident: FileWarning,
};

export function SuccessScreen({ state }: { state: SuccessScreenState }) {
  const navigate = useNavigate();
  const homeTo = state.homeTo || '/home';
  const Icon = ICONS[state.icon ?? 'success'];

  return (
    <div className="mx-auto w-full max-w-lg">
      <button
        type="button"
        onClick={() => navigate(homeTo)}
        className="mb-4 inline-flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-medium text-muted transition hover:bg-canvas hover:text-ink"
        aria-label="Back to home"
      >
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
        Back
      </button>

      <div className="card overflow-hidden">
        <div className="flex flex-col items-center px-6 pb-6 pt-10 text-center">
          <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-success-50">
            <span className="absolute inset-0 rounded-full bg-success/10" aria-hidden />
            <Icon className="relative h-10 w-10 text-success" aria-hidden />
          </span>

          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-ink">
            {state.title ?? 'Request Sent Successfully!'}
          </h1>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{state.message}</p>

          {(state.referenceId || state.statusLabel || state.submittedAt) && (
            <dl className="mt-6 w-full space-y-2 rounded-2xl bg-canvas px-4 py-3 text-left text-sm">
              {state.referenceId && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Request ID</dt>
                  <dd className="font-semibold tracking-wide text-ink">{state.referenceId}</dd>
                </div>
              )}
              {state.statusLabel && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Status</dt>
                  <dd className="font-medium text-ink">{state.statusLabel}</dd>
                </div>
              )}
              {state.submittedAt && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">Submitted</dt>
                  <dd className="font-medium text-ink">{formatDateTime(state.submittedAt)}</dd>
                </div>
              )}
            </dl>
          )}
        </div>

        <div className="space-y-2 border-t border-line bg-canvas/60 px-6 py-5">
          {state.primaryAction && (
            <LinkButton to={state.primaryAction.to} fullWidth size="lg">
              {state.primaryAction.label}
            </LinkButton>
          )}
          <Button variant="outline" fullWidth size="lg" onClick={() => navigate(homeTo)}>
            Back to Home
          </Button>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-muted">
        Keep this reference ID. You can track the status any time from your requests page.
      </p>
    </div>
  );
}
