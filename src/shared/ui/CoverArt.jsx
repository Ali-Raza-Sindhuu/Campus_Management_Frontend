import { cn } from '@/shared/lib/cn';
import { resolveMediaUrl } from '@/shared/lib/media';

const palettes = [
  ['#b01030', '#4f0716'], ['#0e9384', '#134e48'], ['#444ce7', '#1e1b6b'], ['#d4a017', '#7a4f05'],
  ['#0284c7', '#0c3a5c'], ['#7c3aed', '#3b1574'], ['#059669', '#064e3b'], ['#ea580c', '#7c2d12'],
];

const hash = (text) => [...String(text)].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);

/**
 * Image when available; otherwise a generated, on-brand pattern so cards never look broken.
 * @param {{ src?: string, seed: string, label?: string, icon?: any, className?: string }} props
 */
export function CoverArt({ src, seed, label, icon: Icon, className, alt = '' }) {
  if (src) return <img src={resolveMediaUrl(src)} alt={alt} loading="lazy" className={cn('h-full w-full object-cover', className)} />;
  const value = hash(seed);
  const [from, to] = palettes[value % palettes.length];
  const angle = 120 + (value % 90);
  return (
    <div
      role="img"
      aria-label={alt || label || ''}
      className={cn('relative flex h-full w-full items-center justify-center overflow-hidden', className)}
      style={{ backgroundImage: `linear-gradient(${angle}deg, ${from}, ${to})` }}
    >
      <svg className="absolute inset-0 h-full w-full opacity-[0.14]" aria-hidden="true">
        <defs>
          <pattern id={`p-${value}`} width="28" height="28" patternUnits="userSpaceOnUse" patternTransform={`rotate(${value % 45})`}>
            <circle cx="2" cy="2" r="1.6" fill="white" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#p-${value})`} />
      </svg>
      <div className="absolute -right-10 -top-10 size-44 rounded-full bg-white/10" aria-hidden="true" />
      <div className="absolute -bottom-16 -left-8 size-52 rounded-full bg-black/10" aria-hidden="true" />
      {Icon ? <Icon className="relative size-12 text-white/90" strokeWidth={1.5} aria-hidden="true" />
        : label ? <span className="relative font-display text-4xl font-extrabold tracking-tight text-white/95">{label}</span> : null}
    </div>
  );
}
