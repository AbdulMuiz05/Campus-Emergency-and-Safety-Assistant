import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, MessageSquare, PackageSearch, XCircle } from 'lucide-react';
import type { Claim, PaginationMeta } from '@campus/shared';
import { apiErrorMessage, claimApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, relativeTime } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Select, Textarea } from '../../components/ui/Field';
import { StatusBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';

export function AdminClaimsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { subscribe } = useRealtime();
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);

  const { data, loading, error, refresh } = useFetch<{ items: Claim[]; meta: PaginationMeta }>(
    async () => claimApi.list({ page, limit: 12, status: status === 'all' ? undefined : status }),
    [page, status],
  );

  useEffect(() => {
    const u1 = subscribe('claim:new', () => void refresh(true));
    const u2 = subscribe('claim:update', () => void refresh(true));
    return () => {
      u1();
      u2();
    };
  }, [subscribe, refresh]);

  const [reviewing, setReviewing] = useState<Claim | null>(null);
  const [decision, setDecision] = useState<'approved' | 'rejected'>('approved');
  const [note, setNote] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const openReview = (claim: Claim, next: 'approved' | 'rejected') => {
    setReviewing(claim);
    setDecision(next);
    setNote('');
    setReviewError(null);
  };

  const submitReview = async () => {
    if (!reviewing) return;
    setSubmitting(true);
    setReviewError(null);
    try {
      await claimApi.review(reviewing.id, decision, note.trim() || undefined);
      toast.success(decision === 'approved' ? 'Claim approved and item marked returned.' : 'Claim rejected.');
      setReviewing(null);
      await refresh(true);
    } catch (err) {
      setReviewError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const itemName = (claim: Claim) =>
    claim.itemName ?? (typeof claim.item === 'object' ? claim.item.name : 'Lost & Found item');

  return (
    <div>
      <PageHeader
        title="Lost & Found claims"
        subtitle="Verify ownership before releasing an item. Only administrators can approve or reject claims."
        eyebrow="Staff console"
        actions={
          <Select
            aria-label="Filter claims by status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            options={[
              { value: 'pending', label: 'Pending review' },
              { value: 'approved', label: 'Approved' },
              { value: 'rejected', label: 'Rejected' },
              { value: 'all', label: 'All claims' },
            ]}
          />
        }
      />

      {loading && !data ? (
        <CardSkeleton rows={6} />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={() => void refresh()} />
      ) : data && data.items.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={status === 'pending' ? 'No claims waiting for review' : 'No claims match this filter'}
          description="Students submit claims from Lost & Found item pages. New claims appear here automatically."
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {data?.items.map((claim) => (
              <article key={claim.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <PackageSearch className="h-5 w-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold text-ink">{itemName(claim)}</h2>
                      <p className="mt-0.5 text-xs text-muted">
                        Claimed by {claim.claimant?.name ?? 'Student'}
                        {claim.claimant?.email ? ` · ${claim.claimant.email}` : ''}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={claim.status} />
                </div>

                <p className="mt-3 whitespace-pre-wrap rounded-xl bg-canvas px-3 py-2.5 text-sm text-ink">
                  {claim.message}
                </p>

                {claim.reviewNote && (
                  <p className="mt-2 rounded-lg border border-line px-3 py-2 text-xs text-muted">
                    <span className="font-semibold text-ink">Review note: </span>
                    {claim.reviewNote}
                    {claim.reviewedBy?.name ? ` — ${claim.reviewedBy.name}` : ''}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted" title={formatDateTime(claim.createdAt)}>
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden /> {relativeTime(claim.createdAt)}
                  </span>
                  {claim.status === 'pending' && user?.role === 'admin' && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-danger/30 text-danger hover:bg-danger-50"
                        onClick={() => openReview(claim, 'rejected')}
                        icon={<XCircle className="h-4 w-4" />}
                      >
                        Reject
                      </Button>
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => openReview(claim, 'approved')}
                        icon={<CheckCircle2 className="h-4 w-4" />}
                      >
                        Approve
                      </Button>
                    </div>
                  )}
                  {claim.status === 'pending' && user?.role !== 'admin' && (
                    <span className="text-xs text-muted">Awaiting administrator review</span>
                  )}
                </div>
              </article>
            ))}
          </div>
          {data && <Pagination meta={data.meta} onPageChange={setPage} />}
        </div>
      )}

      <Modal
        open={Boolean(reviewing)}
        onClose={() => (submitting ? undefined : setReviewing(null))}
        title={decision === 'approved' ? 'Approve this claim?' : 'Reject this claim?'}
        description={
          decision === 'approved'
            ? 'The item will be marked as returned and the claimant will be told to collect it with their student ID.'
            : 'The claimant will be notified. Add a reason so they understand the decision.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setReviewing(null)} disabled={submitting}>
              Cancel
            </Button>
            <Button
              variant={decision === 'approved' ? 'success' : 'danger'}
              loading={submitting}
              onClick={() => void submitReview()}
            >
              {decision === 'approved' ? 'Approve claim' : 'Reject claim'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {reviewing && (
            <div className="rounded-xl bg-canvas px-3 py-2.5 text-sm">
              <p className="font-semibold text-ink">{itemName(reviewing)}</p>
              <p className="mt-0.5 text-xs text-muted">
                Claim by {reviewing.claimant?.name ?? 'Student'} · {formatDateTime(reviewing.createdAt)}
              </p>
              <p className="mt-2 text-sm text-ink">{reviewing.message}</p>
            </div>
          )}
          <Textarea
            label={decision === 'approved' ? 'Note to claimant' : 'Reason for rejection'}
            optional={decision === 'approved'}
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={500}
            placeholder={
              decision === 'approved'
                ? 'e.g. Bring your student ID to the security office between 9am and 5pm.'
                : 'e.g. The identifying details did not match the item.'
            }
          />
          {reviewError && (
            <div className="rounded-xl border border-danger/20 bg-danger-50 px-3 py-2 text-sm text-danger-700" role="alert">
              {reviewError}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
