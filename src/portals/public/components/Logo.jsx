import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';

export function Logo({ compact = false, light = false }) {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="Northbridge University — home">
      <span className="flex size-9 items-center justify-center rounded-md bg-brand-600">
        <svg viewBox="0 0 64 64" className="size-6" aria-hidden="true"><path d="M18 46V18h6l16 19V18h6v28h-6L24 27v19z" fill="#fff" /></svg>
      </span>
      {!compact && (
        <span className="leading-none">
          <span className={cn('block font-display text-[20px] font-semibold tracking-[-0.015em]', light ? 'text-white' : 'text-ink-950')}>Northbridge</span>
          <span className={cn('mt-1 block text-[11.5px] font-semibold', light ? 'text-side-text' : 'text-ink-600')}>University</span>
        </span>
      )}
    </Link>
  );
}
