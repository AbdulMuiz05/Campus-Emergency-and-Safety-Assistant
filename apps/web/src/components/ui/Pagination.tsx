import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '@campus/shared';
import { Button } from './Button';

export function Pagination({
  meta,
  onPageChange,
}: {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
}) {
  if (meta.totalPages <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
      <p className="text-sm text-muted">
        Page {meta.page} of {meta.totalPages} · {meta.total} record{meta.total === 1 ? '' : 's'}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
          icon={<ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
          iconRight={<ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
