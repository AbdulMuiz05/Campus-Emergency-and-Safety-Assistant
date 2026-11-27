import type { ReactNode } from 'react';
import { STATUS_META, type BadgeTone } from '@campus/shared';
import { cn } from '../../lib/utils';

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-canvas text-muted ring-line',
  info: 'bg-brand-50 text-brand-700 ring-brand-100',
  warning: 'bg-warning-50 text-warning-700 ring-warning-100',
  success: 'bg-success-50 text-success-700 ring-success-100',
  danger: 'bg-danger-50 text-danger-700 ring-danger-100',
};

export function Badge({
  tone = 'neutral',
  children,
  className,
  dot,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        TONES[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const meta = STATUS_META[status] ?? { label: status.replace(/_/g, ' '), tone: 'neutral' as BadgeTone };
  return (
    <Badge tone={meta.tone} dot className={cn('capitalize', className)}>
      {meta.label}
    </Badge>
  );
}
