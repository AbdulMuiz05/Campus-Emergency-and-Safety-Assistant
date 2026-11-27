import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Contact, Info, Phone, Plus, ShieldCheck, Timer, TriangleAlert, XCircle } from 'lucide-react';
import { STATUS_META, type TrustedContact } from '@campus/shared';
import { contactApi, timerApi, apiErrorMessage } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { cn, formatCountdown, formatDateTime } from '../../lib/utils';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Input, Select } from '../../components/ui/Field';
import { Toggle } from '../../components/ui/Controls';
import { StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, PageSkeleton } from '../../components/ui/States';

const PRESETS = [10, 20, 30, 60];

interface TimerData {
  active: Awaited<ReturnType<typeof timerApi.active>>['data'];
  history: Awaited<ReturnType<typeof timerApi.mine>>['data'];
  contacts: TrustedContact[];
}

export function SafetyTimerPage() {
  const toast = useToast();
  const { subscribe } = useRealtime();
  const { data, loading, error, refresh } = useFetch<TimerData>(async () => {
    const [active, history, contacts] = await Promise.all([timerApi.active(), timerApi.mine(), contactApi.list()]);
    return { active: active.data, history: history.data, contacts: contacts.data };
  }, []);

  const [now, setNow] = useState(Date.now());
  const [duration, setDuration] = useState(20);
  const [customMinutes, setCustomMinutes] = useState('');
  const [contactId, setContactId] = useState('');
  const [shareLocation, setShareLocation] = useState(true);
  const [destination, setDestination] = useState('');
  const [starting, setStarting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [working, setWorking] = useState<'checkin' | 'extend' | 'cancel' | null>(null);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    const unsubscribeUpdate = subscribe('safety-timer:update', () => void refresh(true));
    const unsubscribeExpired = subscribe('safety-timer:expired', () => {
      toast.info('Your safety timer expired. Trusted contacts have been alerted.');
      void refresh(true);
    });
    const poll = window.setInterval(() => void refresh(true), 20000);
    return () => {
      unsubscribeUpdate();
      unsubscribeExpired();
      window.clearInterval(poll);
    };
  }, [subscribe, refresh, toast]);

  const active = data?.active ?? null;
  const remaining = active ? new Date(active.expiresAt).getTime() - now : 0;
  const expired = Boolean(active) && remaining <= 0;

  const progress = useMemo(() => {
    if (!active) return 0;
    const total = Math.max(1, new Date(active.expiresAt).getTime() - new Date(active.startedAt).getTime());
    return Math.min(100, Math.max(0, (remaining / total) * 100));
  }, [active, remaining]);

  const start = async () => {
    setFormError(null);
    const minutes = customMinutes ? Number(customMinutes) : duration;
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
      setFormError('Choose a duration between 1 and 1440 minutes.');
      return;
    }
    setStarting(true);
    try {
      await timerApi.create({
        durationMinutes: minutes,
        trustedContactId: contactId || undefined,
        shareLocation,
        destination: destination.trim() || undefined,
      });
      toast.success('Safety timer started. Stay safe!');
      setDestination('');
      setCustomMinutes('');
      await refresh(true);
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setStarting(false);
    }
  };

  const checkIn = async () => {
    if (!active) return;
    setWorking('checkin');
    try {
      await timerApi.checkIn(active.id, 'completed');
      toast.success('Check-in confirmed. Stay safe!');
      await refresh(true);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setWorking(null);
    }
  };

  const extend = async () => {
    if (!active) return;
    setWorking('extend');
    try {
      await timerApi.extend(active.id, 10);
      toast.success('Timer extended by 10 minutes.');
      await refresh(true);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setWorking(null);
    }
  };

  const cancel = async () => {
    if (!active) return;
    setWorking('cancel');
    try {
      await timerApi.checkIn(active.id, 'cancelled');
      setCancelOpen(false);
      toast.info('Safety timer cancelled.');
      await refresh(true);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setWorking(null);
    }
  };

  if (loading && !data) return <PageSkeleton />;
  if (error && !data) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!data) return null;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Safety Timer"
        subtitle="Set a timer for your trip. If you do not check in, your trusted contacts are alerted."
        back="/home"
        eyebrow="Walk with confidence"
      />

      {active ? (
        <div className="space-y-5">
          <section
            className={cn(
              'card overflow-hidden',
              expired ? 'border-danger/30' : 'border-warning/25',
            )}
            aria-labelledby="timer-heading"
          >
            <div className={cn('px-5 py-5 text-center sm:px-8', expired ? 'bg-danger-50/60' : 'bg-warning-50/50')}>
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-muted shadow-sm">
                <span className={cn('h-2 w-2 rounded-full', expired ? 'bg-danger' : 'bg-success')} aria-hidden />
                {expired ? 'Timer expired' : 'Timer active'}
              </div>
              <h2 id="timer-heading" className="mt-4 text-sm font-medium uppercase tracking-wide text-muted">
                Time remaining
              </h2>
              <p
                className={cn(
                  'mt-1 font-mono text-5xl font-semibold tabular-nums tracking-tight sm:text-6xl',
                  expired ? 'text-danger' : 'text-ink',
                )}
                aria-live="polite"
              >
                {expired ? '00:00' : formatCountdown(remaining)}
              </p>
              <p className="mt-2 text-sm text-muted">
                Expires at {formatDateTime(active.expiresAt)}
              </p>

              <div className="mx-auto mt-5 h-2 w-full max-w-md overflow-hidden rounded-full bg-white">
                <div
                  className={cn('h-full rounded-full transition-all', expired ? 'bg-danger' : 'bg-warning')}
                  style={{ width: `${expired ? 100 : progress}%` }}
                />
              </div>
            </div>

            <div className="grid gap-3 border-t border-line p-5 sm:grid-cols-2">
              <div className="rounded-xl bg-canvas px-3 py-2.5">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">Destination</p>
                <p className="mt-0.5 text-sm font-medium text-ink">{active.destination || 'Not specified'}</p>
              </div>
              <div className="rounded-xl bg-canvas px-3 py-2.5">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">Trusted contact</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-ink">
                  <Contact className="h-3.5 w-3.5 text-muted" aria-hidden />
                  {active.trustedContact?.name ?? 'No contact selected'}
                </p>
                {active.trustedContact?.phone && (
                  <a href={`tel:${active.trustedContact.phone}`} className="mt-0.5 inline-flex items-center gap-1 text-xs text-brand-600">
                    <Phone className="h-3 w-3" aria-hidden /> {active.trustedContact.phone}
                  </a>
                )}
              </div>
            </div>

            {expired && (
              <div className="flex items-start gap-3 border-t border-danger/20 bg-danger-50 px-5 py-3">
                <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden />
                <p className="text-sm text-danger-700">
                  Your timer expired. Trusted contacts are being notified and campus security has a safety event
                  recorded. Contact them directly if you are safe.
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2 border-t border-line p-5 sm:flex-row">
              <Button
                variant="success"
                size="lg"
                fullWidth
                loading={working === 'checkin'}
                onClick={() => void checkIn()}
                icon={<CheckCircle2 className="h-5 w-5" />}
                disabled={expired}
              >
                I am safe
              </Button>
              <Button
                variant="outline"
                size="lg"
                loading={working === 'extend'}
                onClick={() => void extend()}
                icon={<Plus className="h-5 w-5" />}
                disabled={expired}
              >
                Extend 10 min
              </Button>
              <Button
                variant="ghost"
                size="lg"
                onClick={() => setCancelOpen(true)}
                icon={<XCircle className="h-5 w-5" />}
              >
                Cancel
              </Button>
            </div>
          </section>

          <p className="flex items-start gap-2 text-xs text-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            Keep this tab open for the most reliable countdown. Browsers may throttle background timers; the server
            checks timers every 30 seconds and alerts your contacts if the timer expires.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <section className="card p-5" aria-labelledby="start-timer-heading">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning-50 text-warning">
                <Timer className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h2 id="start-timer-heading" className="text-base font-semibold text-ink">
                  Start a safety timer
                </h2>
                <p className="text-xs text-muted">You will be asked to check in before time runs out.</p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <p className="field-label">Duration</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setDuration(preset);
                        setCustomMinutes('');
                      }}
                      aria-pressed={!customMinutes && duration === preset}
                      className={cn(
                        'rounded-xl border px-3 py-2.5 text-sm font-medium transition',
                        !customMinutes && duration === preset
                          ? 'border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-600/15'
                          : 'border-line text-muted hover:bg-canvas',
                      )}
                    >
                      {preset} min
                    </button>
                  ))}
                </div>
              </div>

              <Input
                label="Custom duration"
                optional
                type="number"
                min={1}
                max={1440}
                placeholder="e.g. 45 minutes"
                value={customMinutes}
                onChange={(event) => setCustomMinutes(event.target.value)}
              />

              <Select
                label="Trusted contact"
                placeholder={data.contacts.length ? 'Select a trusted contact' : 'No trusted contacts yet'}
                value={contactId}
                onChange={(event) => setContactId(event.target.value)}
                options={data.contacts.map((contact) => ({
                  value: contact.id,
                  label: `${contact.name} · ${contact.relation}`,
                }))}
                disabled={data.contacts.length === 0}
                hint={
                  data.contacts.length === 0
                    ? 'Add a trusted contact to share your location and receive alerts.'
                    : 'This contact is notified if the timer expires.'
                }
              />

              <Input
                label="Destination or trip details"
                optional
                placeholder="e.g. Walking from Library to Hostel B"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                maxLength={200}
              />

              <div className="rounded-xl border border-line p-3">
                <Toggle
                  checked={shareLocation}
                  onChange={setShareLocation}
                  label="Share my location with this contact"
                  description="Your trusted contact receives your trip details if the timer expires."
                />
              </div>

              {formError && (
                <div className="rounded-xl border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
                  {formError}
                </div>
              )}

              <Button fullWidth size="lg" loading={starting} onClick={() => void start()} icon={<ShieldCheck className="h-5 w-5" />}>
                {starting ? 'Starting timer...' : 'Start safety timer'}
              </Button>
            </div>
          </section>

          <aside className="space-y-4">
            <div className="card p-5">
              <h2 className="text-sm font-semibold text-ink">How it works</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-muted">
                <li className="flex gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden /> Set how long your trip should take.</li>
                <li className="flex gap-2"><Contact className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden /> Choose who is alerted if you do not check in.</li>
                <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden /> Confirm “I am safe” when you arrive.</li>
              </ul>
            </div>
            <div className="rounded-xl border border-warning/25 bg-warning-50 p-4 text-xs leading-relaxed text-warning-700">
              Background timers may be limited by your browser or operating system. The server independently checks
              expired timers every 30 seconds, so alerts are sent even if this tab is closed.
            </div>
          </aside>
        </div>
      )}

      <section className="mt-6 card p-5" aria-labelledby="timer-history-heading">
        <h2 id="timer-history-heading" className="mb-3 text-sm font-semibold text-ink">
          Recent timers
        </h2>
        {data.history.length === 0 ? (
          <EmptyState
            icon={Timer}
            title="No safety timers yet"
            description="Your completed and expired timers will appear here."
            className="border-0 bg-canvas py-8"
          />
        ) : (
          <ul className="divide-y divide-line">
            {data.history.slice(0, 8).map((timer) => (
              <li key={timer.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">
                    {timer.destination || `${timer.durationMinutes} minute timer`}
                  </span>
                  <span className="block text-xs text-muted">
                    {formatDateTime(timer.startedAt)} · {timer.durationMinutes} min
                  </span>
                </span>
                <StatusBadge status={timer.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal
        open={cancelOpen}
        onClose={() => (working === 'cancel' ? null : setCancelOpen(false))}
        title="Cancel safety timer?"
        description="Your trusted contact will not be alerted when the timer would have expired."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCancelOpen(false)} disabled={working === 'cancel'}>
              Keep timer
            </Button>
            <Button variant="danger" loading={working === 'cancel'} onClick={() => void cancel()}>
              Cancel timer
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">You should only cancel if you have safely arrived and no longer need the timer.</p>
      </Modal>
    </div>
  );
}
