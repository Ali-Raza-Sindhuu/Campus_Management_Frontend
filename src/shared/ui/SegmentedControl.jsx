import { cn } from '@/shared/lib/cn';

/**
 * SegmentedControl — docs/10 §5.3. The same pill the page groups use (Structure → Faculties | Departments), but driven
 * by a value instead of a route: for in-page filters such as a chart's Days | Weeks | Months period.
 *
 * `items`: [{ value, label }]. Renders as a radio group so arrow keys and screen readers behave like a real choice.
 */
export function SegmentedControl({ items, value, onChange, label, size = 'md', className, disabled = false }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex max-w-full gap-1 overflow-x-auto rounded-lg bg-ink-100/80 p-1 [scrollbar-width:none]', className)}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(item.value)}
            className={cn(
              'flex shrink-0 items-center rounded-md font-medium transition-[background-color,color,box-shadow] duration-150',
              'focus-visible:shadow-focus focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60',
              size === 'sm' ? 'h-7 px-3 text-[12.5px]' : 'h-8 px-3.5 text-[13px]',
              active ? 'bg-white text-ink-900 shadow-xs' : 'text-ink-500 hover:text-ink-900',
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
