import { cn } from '@/shared/lib/cn';

/** DescriptionList — docs/10 §5.3: label/value grid, `—` for empty values. `items`: [{ label, value }]. */
export function DescriptionList({ items, columns = 3, className }) {
  return (
    <dl className={cn('grid gap-x-8 gap-y-5 sm:grid-cols-2', columns === 3 && 'lg:grid-cols-3', columns === 4 && 'lg:grid-cols-4', className)}>
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-[13px] text-ink-500">{item.label}</dt>
          <dd className="mt-1 break-words text-[15px] font-medium text-ink-900">{item.value === null || item.value === undefined || item.value === '' ? <span className="text-ink-400">—</span> : item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
