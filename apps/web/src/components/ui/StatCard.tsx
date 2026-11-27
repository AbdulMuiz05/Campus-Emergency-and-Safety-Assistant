import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = 'brand',
  to,
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  hint?: string;
  tone?: 'brand' | 'danger' | 'success' | 'warning' | 'teal';
  to?: string;
}) {
  const tones = {
    brand: 'bg-brand-50 text-brand-700',
    danger: 'bg-danger-50 text-danger-700',
    success: 'bg-success-50 text-success-700',
    warning: 'bg-warning-50 text-warning-700',
    teal: 'bg-teal-50 text-teal-700',
  };

  const content = (
    <div className="card h-full p-5 transition hover:border-brand-200 hover:shadow-float">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-muted">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-ink">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
        </div>
        <span className={cn('rounded-xl p-2.5', tones[tone])}>
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      </div>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600">
        {content}
      </Link>
    );
  }
  return content;
}
