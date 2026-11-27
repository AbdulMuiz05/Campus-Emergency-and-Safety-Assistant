import { STATUS_META, type TimelineEntry } from '@campus/shared';
import { cn, formatDateTime } from '../lib/utils';

export function StatusTimeline({ entries }: { entries: TimelineEntry[] }) {
  if (!entries.length) {
    return <p className="text-sm text-muted">No status updates yet.</p>;
  }

  const ordered = [...entries].reverse();

  return (
    <ol className="space-y-0">
      {ordered.map((entry, index) => {
        const meta = STATUS_META[entry.status];
        const isLatest = index === 0;
        return (
          <li key={`${entry.status}-${entry.at}-${index}`} className="relative flex gap-3 pb-5 last:pb-0">
            {index < ordered.length - 1 && (
              <span className="absolute start-[9px] top-5 h-full w-px bg-line" aria-hidden />
            )}
            <span
              className={cn(
                'relative mt-1 h-[18px] w-[18px] shrink-0 rounded-full border-2',
                isLatest ? 'border-brand-600 bg-brand-600' : 'border-line bg-surface',
              )}
              aria-hidden
            >
              {isLatest && <span className="absolute inset-1 rounded-full bg-white/70" />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <p className={cn('text-sm font-medium', isLatest ? 'text-ink' : 'text-ink/80')}>
                  {meta?.label ?? entry.status.replace(/_/g, ' ')}
                </p>
                <p className="text-xs text-muted">{formatDateTime(entry.at)}</p>
              </div>
              {entry.note && <p className="mt-0.5 text-sm text-muted">{entry.note}</p>}
              {entry.by?.name && <p className="mt-0.5 text-xs text-muted/80">by {entry.by.name}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
