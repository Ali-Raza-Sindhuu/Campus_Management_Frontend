import { cn } from '@/shared/lib/cn';

const tones = { white: 'bg-white', subtle: 'bg-ink-50', brand: 'bg-brand-600 text-night-0', dark: 'bg-side-900 text-night-0' };

/** Public section wrapper — one vertical rhythm for every page (docs/10 §13). */
export function Section({ className, tone = 'white', children, id, ...props }) {
  return (
    <section id={id} className={cn('py-12 md:py-16', tones[tone], className)} {...props}>
      <div className="container-page">{children}</div>
    </section>
  );
}

/** Section heading: the title, a sentence only when it adds a fact, and one action on the right. */
export function SectionHeading({ title, description, action, light = false, className }) {
  return (
    <div className={cn('mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-4', className)}>
      <div className="max-w-2xl">
        <h2 className={cn('text-[30px] font-medium leading-[1.12] md:text-[38px]', light ? 'text-white' : 'text-ink-950')}>{title}</h2>
        {description && <p className={cn('mt-3 text-[16px] leading-7', light ? 'text-white/80' : 'text-ink-600')}>{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
