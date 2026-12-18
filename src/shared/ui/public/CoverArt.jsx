import { cn } from '@/shared/lib/cn';
import { resolveMediaUrl } from '@/shared/lib/media';

/* v3.0: one red + neutral night only — no teal / indigo / violet "colourful" covers. */
const palettes = [
  ['#94142f', '#4d0617'], ['#1a1b20', '#0b0c0f'], ['#343a48', '#111216'],
  ['#7d0f27', '#1a1b20'], ['#4b5263', '#1f2430'], ['#650a1f', '#111216'],
];

const hash = (text) => [...String(text)].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);

/**
 * Public site only. Image when available; otherwise a quiet generated cover (brand/night gradient,
 * fine grid, label or icon) so cards never look broken.
 * @param {{ src?: string, seed: string, label?: string, icon?: any, className?: string }} props
 */
export function CoverArt({ src, seed, label, icon: Icon, className, alt = '' }) {
  if (src) return <img src={resolveMediaUrl(src)} alt={alt} loading="lazy" className={cn('h-full w-full object-cover', className)} />;
  const value = hash(seed);
  const [from, to] = palettes[value % palettes.length];
  const angle = 135 + (value % 60);
  return (
    <div
      role="img"
      aria-label={alt || label || ''}
      className={cn('relative flex h-full w-full items-center justify-center overflow-hidden', className)}
      style={{ backgroundImage: `linear-gradient(${angle}deg, ${from}, ${to})` }}
    >
      <svg className="absolute inset-0 h-full w-full opacity-[0.09]" aria-hidden="true">
        <defs>
          <pattern id={`cover-${value}`} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0v32" fill="none" stroke="white" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#cover-${value})`} />
      </svg>
      {Icon ? <Icon className="relative size-10 text-white/85" strokeWidth={1.25} aria-hidden="true" />
        : label ? <span className="relative font-display text-4xl font-medium tracking-tight text-white/95">{label}</span> : null}
    </div>
  );
}
