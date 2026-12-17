import { cn } from '@/shared/lib/cn';

/**
 * FormSection — one block of a full-page form (docs/10 §5.5): title + hint in a 220 px column on the left (≥ lg),
 * fields on the right. Sections are separated by a hairline; the last one has none.
 */
export function FormSection({ title, description, children, className }) {
  return (
    <section className={cn('grid gap-x-10 gap-y-5 border-b border-ink-100 py-7 first:pt-0 last:border-0 last:pb-0 lg:grid-cols-[220px_1fr]', className)}>
      <div>
        <h3 className="text-[15px] font-semibold text-ink-900">{title}</h3>
        {description && <p className="mt-1 text-[13px] leading-5 text-ink-500">{description}</p>}
      </div>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  );
}
