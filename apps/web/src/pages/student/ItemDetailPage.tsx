import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  Copy,
  Hash,
  ImageIcon,
  MapPin,
  MessageSquare,
  Package,
  PackageSearch,
  Palette,
  Send,
  Store,
  Tag,
  Trash2,
  TriangleAlert,
  UserRound,
  XCircle,
} from 'lucide-react';
import { LF_CATEGORY_LABELS, STATUS_META } from '@campus/shared';
import type { Claim } from '@campus/shared';
import { apiErrorMessage, lostFoundApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { formatDate, formatDateTime, relativeTime } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { Button, LinkButton } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Textarea } from '../../components/ui/Field';
import { CardSkeleton, ErrorState, SkeletonLine } from '../../components/ui/States';

function ClaimStatusPanel({ claim }: { claim: Claim }) {
  const tone =
    claim.status === 'approved'
      ? { wrap: 'border-success/30 bg-success-50/60', icon: CheckCircle2, color: 'text-success' }
      : claim.status === 'rejected'
        ? { wrap: 'border-danger/20 bg-danger-50/50', icon: XCircle, color: 'text-danger' }
        : { wrap: 'border-warning/30 bg-warning-50/60', icon: Clock, color: 'text-warning-700' };

  const Icon = tone.icon;
  const title =
    claim.status === 'approved'
      ? 'Your claim was approved'
      : claim.status === 'rejected'
        ? 'Your claim was not approved'
        : 'Claim submitted - under review';

  return (
    <div className={`rounded-xl border px-4 py-3 ${tone.wrap}`}>
      <div className="flex items-start gap-2.5">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${tone.color}`} aria-hidden />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{title}</p>
          <p className="mt-0.5 text-xs text-muted">
            Submitted {relativeTime(claim.createdAt)} · {formatDateTime(claim.createdAt)}
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm text-ink">{claim.message}</p>
          {claim.reviewNote && (
            <p className="mt-2 rounded-lg bg-white/70 px-3 py-2 text-xs text-ink">
              <span className="font-semibold">Staff note: </span>
              {claim.reviewNote}
            </p>
          )}
          {claim.status === 'approved' && (
            <p className="mt-2 text-xs font-medium text-success-700">
              Take your student ID to the Lost &amp; Found desk to collect the item.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function ItemDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();

  const { data: item, loading, error, refresh } = useFetch(
    async () => (await lostFoundApi.get(id)).data,
    [id],
  );

  const [activeImage, setActiveImage] = useState(0);
  const [claimMessage, setClaimMessage] = useState('');
  const [claimAnswer, setClaimAnswer] = useState('');
  const [claimErrors, setClaimErrors] = useState<{ message?: string; answer?: string }>({});
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setActiveImage(0);
  }, [id]);

  if (loading && !item) {
    return (
      <div className="space-y-5">
        <SkeletonLine className="h-8 w-64" />
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-5">
            <CardSkeleton rows={1} />
            <CardSkeleton rows={4} />
          </div>
          <CardSkeleton rows={3} />
        </div>
      </div>
    );
  }

  if (error && !item) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Lost & Found item" back="/lost-found" />
        <ErrorState message={error} onRetry={() => void refresh()} />
      </div>
    );
  }

  if (!item) return null;

  const isOwner = Boolean(user && item.reportedBy && item.reportedBy.id === user.id);
  const canClaim =
    !isOwner &&
    user?.role === 'student' &&
    !['returned', 'closed'].includes(item.status) &&
    item.myClaim?.status !== 'pending';
  const closed = ['returned', 'closed'].includes(item.status);
  const deleteBlocked = ['claim_requested', 'under_verification', 'returned'].includes(item.status);

  const copyReference = async () => {
    try {
      await navigator.clipboard.writeText(item.referenceId);
      toast.success('Reference ID copied.');
    } catch {
      toast.error('Could not copy the reference ID.');
    }
  };

  const submitClaim = async () => {
    const next: typeof claimErrors = {};
    if (claimMessage.trim().length < 10) {
      next.message = 'Describe why this item is yours (at least 10 characters).';
    }
    if (claimAnswer.trim().length > 300) {
      next.answer = 'Keep the identifying detail under 300 characters.';
    }
    setClaimErrors(next);
    setClaimError(null);
    if (Object.keys(next).length > 0) return;

    setClaiming(true);
    try {
      const response = await lostFoundApi.claim(item.id, {
        message: claimMessage.trim(),
        answer: claimAnswer.trim() || undefined,
      });
      const claim = response.data;
      toast.success('Claim submitted. Staff will verify your ownership.');
      navigate('/success', {
        replace: true,
        state: {
          title: 'Request Sent Successfully!',
          message: `Your claim for "${item.name}" has been submitted. Campus staff will review it and contact you once verified.`,
          referenceId: item.referenceId,
          statusLabel: STATUS_META[claim.status]?.label ?? 'Claim Requested',
          submittedAt: claim.createdAt,
          icon: 'claim',
          primaryAction: { label: 'View Claim Status', to: '/requests?tab=claims' },
          homeTo: '/lost-found',
        },
      });
    } catch (err) {
      setClaimError(apiErrorMessage(err));
      setClaiming(false);
    }
  };

  const removeItem = async () => {
    setDeleting(true);
    try {
      await lostFoundApi.remove(item.id);
      toast.success('Report deleted.');
      navigate('/lost-found', { replace: true });
    } catch (err) {
      toast.error(apiErrorMessage(err));
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const details = [
    item.color && { icon: Palette, label: 'Colour', value: item.color },
    item.brand && { icon: Tag, label: 'Brand', value: item.brand },
    { icon: MapPin, label: item.type === 'lost' ? 'Last seen' : 'Found at', value: item.location },
    item.currentLocation && { icon: Store, label: 'Item is now at', value: item.currentLocation },
    {
      icon: CalendarDays,
      label: item.type === 'lost' ? 'Date lost' : 'Date found',
      value: formatDate(item.occurredAt),
    },
    { icon: Hash, label: 'Reference', value: item.referenceId },
  ].filter(Boolean) as { icon: typeof MapPin; label: string; value: string }[];

  return (
    <div>
      <PageHeader
        title={item.name}
        subtitle={LF_CATEGORY_LABELS[item.category] ?? item.category}
        back="/lost-found"
        eyebrow={item.type === 'lost' ? 'Lost item' : 'Found item'}
        actions={
          <div className="flex gap-2">
            <Badge tone={item.type === 'lost' ? 'danger' : 'success'} className="capitalize">
              {item.type}
            </Badge>
            <StatusBadge status={item.status} />
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <section className="card overflow-hidden">
            <div className="flex aspect-[16/10] items-center justify-center bg-canvas">
              {item.images.length > 0 ? (
                <img
                  src={item.images[activeImage] ?? item.images[0]}
                  alt={`${item.name} photo ${activeImage + 1}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted/60">
                  <ImageIcon className="h-10 w-10" aria-hidden />
                  <p className="text-xs">No photos provided</p>
                </div>
              )}
            </div>
            {item.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-3">
                {item.images.map((image, index) => (
                  <button
                    key={image}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                      index === activeImage ? 'border-brand-600' : 'border-transparent hover:border-line'
                    }`}
                    aria-label={`Show photo ${index + 1}`}
                    aria-pressed={index === activeImage}
                  >
                    <img src={image} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Description</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">{item.description}</p>

            <dl className="mt-5 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
              {details.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-2.5">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
                  <div className="min-w-0">
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
                    <dd className="truncate text-sm text-ink" title={value}>
                      {value}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>

            {item.contactPreference && (
              <div className="mt-4 rounded-xl bg-brand-50/60 px-3.5 py-2.5 text-xs text-brand-800">
                <span className="font-semibold">Contact preference: </span>
                {item.contactPreference}
              </div>
            )}
          </section>

          {!isOwner && (
            <section className="card p-5">
              <div className="flex items-center gap-2">
                <BadgeCheck className="h-5 w-5 text-brand-600" aria-hidden />
                <h2 className="text-sm font-semibold text-ink">Is this yours?</h2>
              </div>

              {item.myClaim && <div className="mt-3"><ClaimStatusPanel claim={item.myClaim} /></div>}

              {closed ? (
                <p className="mt-3 rounded-xl bg-canvas px-4 py-3 text-sm text-muted">
                  This item has been {item.status === 'returned' ? 'returned to its owner' : 'closed'} and is no longer
                  accepting claims.
                </p>
              ) : item.myClaim?.status === 'pending' ? (
                <p className="mt-3 text-sm text-muted">
                  You will be notified when campus staff review your claim. If approved, collect the item from the
                  Lost &amp; Found desk with your student ID.
                </p>
              ) : user?.role !== 'student' ? (
                <p className="mt-3 text-sm text-muted">
                  Claims are submitted by students. Coordinate returns with the Lost &amp; Found desk.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  <p className="text-sm text-muted">
                    Explain why this item is yours. Campus staff verify every claim before releasing an item, and false
                    claims may be reported.
                  </p>
                  <Textarea
                    name="claim-message"
                    label="Why is this item yours?"
                    placeholder="Describe when you lost it, what it contains and any marks that identify it."
                    value={claimMessage}
                    onChange={(event) => setClaimMessage(event.target.value)}
                    error={claimErrors.message}
                    rows={4}
                    maxLength={1000}
                    required
                  />
                  <Textarea
                    name="claim-answer"
                    label="Identifying detail"
                    optional
                    placeholder="e.g. Serial number ending 4471, or a sticker on the back."
                    value={claimAnswer}
                    onChange={(event) => setClaimAnswer(event.target.value)}
                    error={claimErrors.answer}
                    hint="Only visible to the staff reviewing your claim."
                    rows={2}
                    maxLength={300}
                  />

                  {claimError && (
                    <div className="rounded-xl border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
                      {claimError}
                    </div>
                  )}

                  <Button
                    size="lg"
                    loading={claiming}
                    onClick={() => void submitClaim()}
                    icon={<Send className="h-5 w-5" />}
                  >
                    {claiming ? 'Submitting claim...' : claimError ? 'Retry claim' : 'Submit claim'}
                  </Button>
                </div>
              )}
            </section>
          )}

          {isOwner && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold text-ink">You reported this item</h2>
              <p className="mt-1 text-sm text-muted">
                {deleteBlocked
                  ? 'This report has an active claim, so it can no longer be edited or deleted.'
                  : 'If you found the item or no longer need this report, you can remove it.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <LinkButton to="/lost-found" variant="outline" size="sm" icon={<PackageSearch className="h-4 w-4" />}>
                  Browse Lost &amp; Found
                </LinkButton>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={deleteBlocked}
                  onClick={() => setConfirmDelete(true)}
                  icon={<Trash2 className="h-4 w-4" />}
                >
                  Delete report
                </Button>
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-5">
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Report details</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Reference</dt>
                <dd className="flex items-center gap-1.5 font-medium text-ink">
                  {item.referenceId}
                  <button
                    type="button"
                    onClick={() => void copyReference()}
                    className="rounded p-1 text-muted transition hover:bg-canvas hover:text-ink"
                    aria-label="Copy reference ID"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Type</dt>
                <dd className="font-medium capitalize text-ink">{item.type}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Status</dt>
                <dd>
                  <StatusBadge status={item.status} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Reported</dt>
                <dd className="font-medium text-ink">{formatDate(item.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Claims</dt>
                <dd className="font-medium text-ink">{item.claimCount}</dd>
              </div>
            </dl>

            {item.reportedBy && (
              <div className="mt-4 flex items-center gap-2.5 border-t border-line pt-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                  <UserRound className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-muted">Reported by</p>
                  <p className="truncate text-sm font-medium text-ink">
                    {isOwner ? 'You' : item.reportedBy.name}
                  </p>
                </div>
              </div>
            )}
          </section>

          <section className="card p-5">
            <div className="flex items-center gap-2 text-brand-700">
              <Package className="h-4 w-4" aria-hidden />
              <h2 className="text-sm font-semibold">Collecting an item</h2>
            </div>
            <ul className="mt-2 space-y-2 text-sm text-muted">
              <li className="flex gap-2">
                <MessageSquare className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                Submit a claim with details only the owner would know.
              </li>
              <li className="flex gap-2">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                Staff verify ownership before approving a claim.
              </li>
              <li className="flex gap-2">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                Bring your student ID when collecting the item.
              </li>
            </ul>
          </section>
        </aside>
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => (deleting ? undefined : setConfirmDelete(false))}
        title="Delete this report?"
        description="The report and any claims attached to it will be permanently removed."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)} disabled={deleting}>
              Keep report
            </Button>
            <Button variant="danger" loading={deleting} onClick={() => void removeItem()}>
              Delete report
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          Are you sure you want to delete the report for <span className="font-medium text-ink">{item.name}</span>?
        </p>
      </Modal>
    </div>
  );
}
