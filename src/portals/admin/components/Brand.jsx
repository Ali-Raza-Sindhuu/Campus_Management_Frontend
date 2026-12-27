import { cn } from '@/shared/lib/cn';
import { initials } from '@/shared/lib/names';

/** The N mark. `onColour` turns it white with a crimson letter, for a crimson surface. */
export function BrandMark({ className, onColour = false }) {
  return (
    <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', onColour ? 'bg-side-strong' : 'bg-logo', className)}>
      <svg viewBox="0 0 64 64" className="size-6" aria-hidden="true"><path d="M18 46V18h6l16 19V18h6v28h-6L24 27v19z" className={onColour ? 'fill-logo' : 'fill-side-strong'} /></svg>
    </span>
  );
}

export { initials };

export function Avatar({ name, size = 'md', className }) {
  return (
    <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-display font-semibold text-brand-700', size === 'sm' ? 'size-8 text-xs' : size === 'lg' ? 'size-16 text-xl' : 'size-9 text-sm', className)} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
