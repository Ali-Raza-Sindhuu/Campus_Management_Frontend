import { cn } from '@/shared/lib/cn';
import { resolveMediaUrl } from '@/shared/lib/media';

/* One flat colour per cover, picked by its name — docs/10 §12.1. */
const flats = ['bg-brand-600', 'bg-night-900', 'bg-night-700', 'bg-brand-800', 'bg-ink-600'];

const hash = (text) => [...String(text)].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);

/**
 * Public site only. Image when available; otherwise one flat colour with the label or icon, so cards never look broken.
 * @param {{ src?: string, seed: string, label?: string, icon?: any, className?: string }} props
 */
export function CoverArt({ src, seed, label, icon: Icon, className, alt = '' }) {
  if (src) return <img src={resolveMediaUrl(src)} alt={alt} loading="lazy" className={cn('h-full w-full object-cover', className)} />;
  const value = hash(seed);
  return (
    <div
      role="img"
      aria-label={alt || label || ''}
      className={cn('relative flex h-full w-full items-center justify-center overflow-hidden', flats[value % flats.length], className)}
    >
      {Icon ? <Icon className="relative size-10 text-white/85" strokeWidth={1.25} aria-hidden="true" />
        : label ? <span className="relative font-display text-4xl font-medium tracking-tight text-white/95">{label}</span> : null}
    </div>
  );
}
