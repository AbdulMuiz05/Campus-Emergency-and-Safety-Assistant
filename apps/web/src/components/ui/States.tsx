import type { LucideIcon } from 'lucide-react';
import { Inbox, RefreshCw, WifiOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Button } from './Button';

export function Spinner({ className, label = 'Loading' }: { className?: string; label?: string }) {
  return (
    <span
      role="status"
      aria-label={label}
      className={cn('inline-block h-5 w-5 animate-spin rounded-full border-2 border-brand-100 border-t-brand-600', className)}
    />
  );
}

export function LoadingBlock({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-muted">
      <Spinner className="h-7 w-7" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function SkeletonLine({ className }: { className?: string }) {
  return <div className={cn('skeleton h-4 w-full', className)} />;
}

export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="card p-5">
      <div className="skeleton mb-4 h-5 w-1/3" />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="skeleton h-3.5" style={{ width: `${90 - index * 12}%` }} />
        ))}
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading page">
      <div className="space-y-2">
        <SkeletonLine className="h-7 w-52" />
        <SkeletonLine className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="card p-5">
            <SkeletonLine className="mb-3 h-3 w-24" />
            <SkeletonLine className="h-7 w-16" />
          </div>
        ))}
      </div>
      <CardSkeleton rows={5} />
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center', className)}>
      <div className="mb-4 rounded-2xl bg-canvas p-3 text-muted">
        <Icon className="h-7 w-7" aria-hidden />
      </div>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  className,
  offline,
}: {
  message: string;
  onRetry?: () => void;
  className?: string;
  offline?: boolean;
}) {
  const Icon = offline ? WifiOff : RefreshCw;
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-2xl border border-danger/20 bg-danger-50/40 px-6 py-12 text-center', className)}>
      <div className="mb-3 rounded-full bg-white p-3 text-danger shadow-sm">
        <Icon className="h-6 w-6" aria-hidden />
      </div>
      <h3 className="text-base font-semibold text-ink">{offline ? 'You are offline' : 'Could not load this content'}</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry} icon={<RefreshCw className="h-4 w-4" />}>
          Retry
        </Button>
      )}
    </div>
  );
}
