import { cn } from '@/shared/lib/cn';

/** Public section wrapper — one vertical rhythm for every page (docs/10 §3.1, v3.0). */
export function Section({ className, tone = 'white', children, id, ...props }) {
  const tones = { white: 'bg-white', subtle: 'bg-ink-50', brand: 'bg-brand-700 text-white', dark: 'bg-night-950 text-white' };
  return (
    <section id={id} className={cn('py-16 md:py-24', tones[tone], className)} {...props}>
      <div className="container-page">{children}</div>
    </section>
  );
}

/**
 * Section heading — hairline on top, "(01) Eyebrow" index label left, title + description, optional action right.
 * `index` is optional; centred headings drop the hairline grid; `stacked` keeps the label above the title.
 */
export function SectionHeading({ eyebrow, index, title, description, align = 'left', action, light = false, stacked = false, className }) {
  const label = eyebrow && (
    <p className={cn('pub-index', light && 'pub-index-light')}>
      {index && <b>({index})</b>}{eyebrow}
    </p>
  );
  if (align === 'center') {
    return (
      <div className={cn('mx-auto mb-12 max-w-2xl text-center', className)}>
        {label}
        <h2 className={cn('mt-3 text-balance text-3xl font-medium leading-[1.1] md:text-[44px]', light ? 'text-white' : 'text-ink-950')}>{title}</h2>
        {description && <p className={cn('mt-4 text-[17px] leading-7', light ? 'text-white/70' : 'text-ink-500')}>{description}</p>}
      </div>
    );
  }
  // Side label column only when there is a label and room for it; `stacked` puts the label above the title (use inside columns).
  const sideLabel = Boolean(label) && !stacked;
  return (
    <div className={cn('mb-10 grid gap-4 border-t pt-5 md:mb-14 md:gap-8', sideLabel ? 'md:grid-cols-[200px_minmax(0,1fr)_auto]' : 'md:grid-cols-[minmax(0,1fr)_auto]', light ? 'border-white/15' : 'border-ink-200', className)}>
      {sideLabel && <div className="md:pt-1.5">{label}</div>}
      <div className="max-w-2xl">
        {!sideLabel && label && <div className="mb-3">{label}</div>}
        <h2 className={cn('text-balance text-3xl font-medium leading-[1.1] md:text-[40px]', light ? 'text-white' : 'text-ink-950')}>{title}</h2>
        {description && <p className={cn('mt-4 text-[17px] leading-7', light ? 'text-white/70' : 'text-ink-500')}>{description}</p>}
      </div>
      {action && <div className="shrink-0 md:self-end">{action}</div>}
    </div>
  );
}
