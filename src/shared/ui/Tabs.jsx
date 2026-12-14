import { Tabs as Primitive } from 'radix-ui';
import { cn } from '@/shared/lib/cn';

/** Tabs — docs/10 §5.3 underline style for pages; counts shown as a neutral badge. `tabs`: [{ value, label, count?, content }]. */
export function Tabs({ value, onValueChange, tabs, label, className }) {
  return (
    <Primitive.Root value={value} onValueChange={onValueChange} className={className}>
      <Primitive.List aria-label={label} className="mb-6 flex gap-6 overflow-x-auto border-b border-ink-200">
        {tabs.map((tab) => (
          <Primitive.Trigger key={tab.value} value={tab.value}
            className="-mb-px flex shrink-0 items-center gap-2 border-b-2 border-transparent px-1 pb-3 text-sm font-semibold text-ink-500 transition hover:text-ink-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 data-[state=active]:border-brand-600 data-[state=active]:text-brand-700">
            {tab.label}
            {typeof tab.count === 'number' && <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-semibold text-ink-600">{tab.count}</span>}
          </Primitive.Trigger>
        ))}
      </Primitive.List>
      {tabs.map((tab) => <Primitive.Content key={tab.value} value={tab.value} className={cn('focus-visible:outline-none')}>{tab.content}</Primitive.Content>)}
    </Primitive.Root>
  );
}
