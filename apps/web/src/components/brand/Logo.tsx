import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

export function Logo({
  to = '/home',
  compact = false,
  className,
}: {
  to?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link to={to} className={cn('flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600', className)}>
      <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
        <ShieldCheck className="h-6 w-6" aria-hidden />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-teal-600" aria-hidden />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-[15px] font-semibold tracking-tight text-ink">Campus Safety</span>
          <span className="block text-[11px] font-medium uppercase tracking-wide text-muted">Emergency Assistant</span>
        </span>
      )}
    </Link>
  );
}
