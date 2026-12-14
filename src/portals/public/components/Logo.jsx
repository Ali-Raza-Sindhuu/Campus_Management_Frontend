import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';

export function Logo({ compact = false, light = false }) {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-3" aria-label="Northbridge University — home">
      <span className="flex size-10 items-center justify-center rounded-lg bg-brand-600 shadow-xs">
        <svg viewBox="0 0 64 64" className="size-7" aria-hidden="true"><path d="M18 46V18h6l16 19V18h6v28h-6L24 27v19z" fill="#fff" /></svg>
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className={cn('block font-display text-lg font-extrabold tracking-tight', light ? 'text-white' : 'text-ink-900')}>Northbridge</span>
          <span className={cn('block text-[11px] font-semibold uppercase tracking-[0.2em]', light ? 'text-white/60' : 'text-ink-500')}>University</span>
        </span>
      )}
    </Link>
  );
}
