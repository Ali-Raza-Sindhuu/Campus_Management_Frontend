import { Tabs as Primitive } from 'radix-ui';
import { cn } from '@/shared/lib/cn';

/**
 * Tabs — docs/10 §5.3 underline style for pages; counts shown as a neutral badge.
 * `tabs`: [{ value, label, icon?, count?, content }].
 * Controlled with `value` + `onValueChange`; without them it runs uncontrolled and opens
 * `defaultValue`, or the first tab.
 */
export function Tabs({ value, onValueChange, defaultValue, tabs, label, className }) {
  const controlled = value !== undefined;
  return (
    <Primitive.Root
      {...(controlled ? { value, onValueChange } : { defaultValue: defaultValue ?? tabs[0]?.value })}
      className={className}
    >
      <Primitive.List
        aria-label={label}
        className="mb-5 flex gap-5 overflow-x-auto overflow-y-hidden border-b border-ink-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Primitive.Trigger
              key={tab.value}
              value={tab.value}
              className="flex shrink-0 cursor-pointer items-center gap-2 border-b-2 border-transparent px-0.5 pb-2.5 text-[13.5px] font-medium text-ink-500 transition hover:text-ink-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 data-[state=active]:border-brand-600 data-[state=active]:text-brand-700"
            >
              {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className="rounded-md bg-ink-100 px-1.5 text-xs font-medium tabular-nums text-ink-600">
                  {tab.count}
                </span>
              )}
            </Primitive.Trigger>
          );
        })}
      </Primitive.List>
      {tabs.map((tab) => (
        <Primitive.Content key={tab.value} value={tab.value} className={cn('focus-visible:outline-none')}>
          {tab.content}
        </Primitive.Content>
      ))}
    </Primitive.Root>
  );
}
