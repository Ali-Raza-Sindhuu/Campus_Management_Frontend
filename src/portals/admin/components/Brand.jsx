import { cn } from '@/shared/lib/cn';

export function BrandMark({ className }) {
  return (
    <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 shadow-xs', className)}>
      <svg viewBox="0 0 64 64" className="size-6" aria-hidden="true"><path d="M18 46V18h6l16 19V18h6v28h-6L24 27v19z" fill="#fff" /></svg>
    </span>
  );
}

export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

export function Avatar({ name, size = 'md', className }) {
  return (
    <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-display font-semibold text-brand-700', size === 'sm' ? 'size-8 text-xs' : size === 'lg' ? 'size-16 text-xl' : 'size-9 text-sm', className)} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
