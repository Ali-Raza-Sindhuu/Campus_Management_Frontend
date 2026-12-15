import { cn } from '@/shared/lib/cn';
import { Skeleton } from './States';

/**
 * Loaders — docs/10 §5.5 v2.2. One family, three uses:
 *  - BrandLoader   first load of a portal / the app: the Northbridge mark inside a crimson orbit.
 *  - PageSkeleton  a page that is still loading: the shape of a real page (header, figures, table) so nothing jumps.
 *  - RouteProgress a 2 px crimson bar under the top bar, run on every navigation.
 */
export function BrandLoader({ label = 'Loading', className }) {
  return (
    <div className={cn('flex min-h-[60vh] flex-col items-center justify-center gap-4', className)} role="status" aria-live="polite">
      <div className="relative size-16">
        <svg viewBox="0 0 64 64" className="absolute inset-0 animate-[loader-orbit_1.1s_linear_infinite]" aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="none" stroke="var(--color-brand-100)" strokeWidth="3" />
          <circle cx="32" cy="32" r="29" fill="none" stroke="var(--color-brand-600)" strokeWidth="3" strokeLinecap="round" strokeDasharray="46 200" />
        </svg>
        <span className="absolute inset-[13px] flex animate-[loader-pulse_1.6s_ease-in-out_infinite] items-center justify-center rounded-[10px] bg-brand-600 shadow-xs">
          <svg viewBox="0 0 64 64" className="size-6" aria-hidden="true"><path d="M18 46V18h6l16 19V18h6v28h-6L24 27v19z" fill="#fff" /></svg>
        </span>
      </div>
      <p className="text-[13px] font-medium tracking-wide text-ink-500">{label}<span className="inline-block w-4 animate-pulse text-left">…</span></p>
    </div>
  );
}

export function PageSkeleton({ variant = 'list' }) {
  return (
    <div className="animate-[fade-in_200ms_ease-out]" role="status" aria-label="Loading page">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div className="space-y-2.5"><Skeleton className="h-3 w-32" /><Skeleton className="h-6 w-56" /><Skeleton className="h-3.5 w-80 max-w-full" /></div>
        <Skeleton className="hidden h-9 w-32 rounded-lg sm:block" />
      </div>
      {variant === 'dashboard' && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="space-y-3 rounded-xl border border-ink-200 bg-white p-5"><Skeleton className="h-3 w-24" /><Skeleton className="h-7 w-16" /><Skeleton className="h-3 w-28" /></div>
          ))}
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-ink-100 p-4"><Skeleton className="h-9 w-72 max-w-full rounded-md" /><Skeleton className="h-9 w-28 rounded-md" /></div>
        <div className="h-10 border-b border-ink-200 bg-ink-25" />
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex items-center gap-6 border-b border-ink-100 px-4 py-3.5 last:border-0">
            <Skeleton className="h-3.5 w-6" /><Skeleton className="h-3.5 w-20" /><Skeleton className="h-3.5 flex-1" /><Skeleton className="hidden h-3.5 w-24 md:block" /><Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Remount with `key={pathname}` to replay on each navigation. */
export function RouteProgress() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 overflow-hidden" aria-hidden="true">
      <span className="block h-full origin-left animate-[route-progress_650ms_var(--ease-out-soft)_forwards] bg-gradient-to-r from-brand-500 to-brand-700" />
    </div>
  );
}
