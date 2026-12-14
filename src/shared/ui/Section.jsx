import { cn } from '@/shared/lib/cn';

/** Public section wrapper with consistent vertical rhythm — docs/10 §4. */
export function Section({ className, tone = 'white', children, id, ...props }) {
  const tones = { white: 'bg-white', subtle: 'bg-ink-50', brand: 'bg-brand-800 text-white', dark: 'bg-ink-900 text-white' };
  return (
    <section id={id} className={cn('py-16 md:py-24', tones[tone], className)} {...props}>
      <div className="container-page">{children}</div>
    </section>
  );
}

export function SectionHeading({ eyebrow, title, description, align = 'left', action, light = false, className }) {
  return (
    <div className={cn('mb-10 flex flex-col gap-6 md:mb-12', align === 'center' ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between', className)}>
      <div className={cn('max-w-2xl', align === 'center' && 'mx-auto')}>
        {eyebrow && <p className={cn('mb-3 text-xs font-semibold uppercase tracking-[0.14em]', light ? 'text-gold-300' : 'text-brand-600')}>{eyebrow}</p>}
        <h2 className={cn('text-balance text-3xl font-extrabold leading-tight md:text-[40px] md:leading-[1.15]', light && 'text-white')}>{title}</h2>
        {description && <p className={cn('mt-4 text-lg leading-8', light ? 'text-white/75' : 'text-ink-500')}>{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
