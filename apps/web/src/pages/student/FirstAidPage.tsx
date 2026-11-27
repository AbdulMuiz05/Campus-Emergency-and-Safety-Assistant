import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bone, ChevronRight, Droplets, Flame, HeartPulse, Search, Siren, UserRoundX, Wind } from 'lucide-react';
import { FIRST_AID_GUIDES } from '@campus/shared';
import { PageHeader } from '../../components/ui/PageHeader';
import { Input } from '../../components/ui/Field';
import { LinkButton } from '../../components/ui/Button';
import { cn } from '../../lib/utils';

const GUIDE_ICONS: Record<string, typeof Droplets> = {
  bleeding: Droplets,
  burns: Flame,
  fainting: UserRoundX,
  choking: Wind,
  fractures: Bone,
  cpr: HeartPulse,
};

export function FirstAidPage() {
  const [selectedKey, setSelectedKey] = useState(FIRST_AID_GUIDES[0]?.key ?? 'bleeding');
  const [query, setQuery] = useState('');

  const filtered = FIRST_AID_GUIDES.filter((guide) =>
    `${guide.title} ${guide.summary}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const selected = FIRST_AID_GUIDES.find((guide) => guide.key === selectedKey) ?? FIRST_AID_GUIDES[0];

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="First Aid guidance"
        subtitle="Clear, step-by-step guidance for common situations while professional help is on the way."
        back="/medical"
        eyebrow="First Aid"
      />

      <div className="mb-5 flex items-start gap-3 rounded-xl border border-warning/25 bg-warning-50 px-4 py-3">
        <Siren className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
        <p className="text-sm text-warning-700">
          This guidance does not replace professional medical help. For serious situations, send a medical SOS or call
          emergency services immediately.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search first aid topics..."
              className="ps-9"
              aria-label="Search first aid topics"
            />
          </div>

          <div className="card overflow-hidden">
            <ul className="divide-y divide-line">
              {filtered.map((guide) => {
                const Icon = GUIDE_ICONS[guide.key] ?? HeartPulse;
                const active = guide.key === selected?.key;
                return (
                  <li key={guide.key}>
                    <button
                      type="button"
                      onClick={() => setSelectedKey(guide.key)}
                      aria-current={active}
                      className={cn(
                        'flex w-full items-center gap-3 px-4 py-3 text-left transition',
                        active ? 'bg-brand-50/70' : 'hover:bg-canvas',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                          active ? 'bg-brand-600 text-white' : 'bg-canvas text-brand-600',
                        )}
                      >
                        <Icon className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn('block text-sm font-medium', active ? 'text-brand-700' : 'text-ink')}>
                          {guide.title}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted">{guide.summary}</span>
                      </span>
                      <ChevronRight className={cn('h-4 w-4 shrink-0 rtl:rotate-180', active ? 'text-brand-600' : 'text-muted/50')} aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
            {filtered.length === 0 && <p className="px-4 py-6 text-sm text-muted">No topics match your search.</p>}
          </div>
        </div>

        {selected && (
          <article className="card h-fit p-5 sm:p-6" aria-labelledby="guide-title">
            <div className="flex items-start gap-3">
              {(() => {
                const Icon = GUIDE_ICONS[selected.key] ?? HeartPulse;
                return (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-danger-50 text-danger">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                );
              })()}
              <div>
                <h2 id="guide-title" className="text-lg font-semibold text-ink">
                  {selected.title}
                </h2>
                <p className="mt-0.5 text-sm text-muted">{selected.summary}</p>
              </div>
            </div>

            <ol className="mt-5 space-y-4">
              {selected.steps.map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                    {index + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-ink">{step}</p>
                </li>
              ))}
            </ol>

            <div className="mt-6 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row">
              <LinkButton to="/medical/sos" variant="danger" icon={<Siren className="h-4 w-4" />}>
                Send medical SOS
              </LinkButton>
              <Link to="/medical" className="inline-flex h-11 items-center justify-center rounded-xl border border-line px-4 text-sm font-medium text-ink hover:bg-canvas">
                Back to medical help
              </Link>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
