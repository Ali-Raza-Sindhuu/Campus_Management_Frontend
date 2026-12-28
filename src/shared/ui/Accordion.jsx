import { Accordion as Primitive } from 'radix-ui';
import { Plus } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

/** items: [{ id, title, content, meta? }] */
export function Accordion({ items, type = 'single', defaultValue, className }) {
  return (
    <Primitive.Root type={type} collapsible={type === 'single' ? true : undefined} defaultValue={defaultValue} className={cn('divide-y divide-ink-200 rounded-xl border border-ink-200 bg-white', className)}>
      {items.map((item) => (
        <Primitive.Item key={item.id} value={item.id}>
          <Primitive.Header>
            <Primitive.Trigger className="group flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-base font-semibold text-ink-900 transition hover:bg-ink-25 sm:px-6">
              <span className="flex flex-1 flex-wrap items-center gap-x-3 gap-y-1">{item.title}{item.meta && <span className="font-sans text-sm font-normal text-ink-500">{item.meta}</span>}</span>
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-600 transition group-hover:bg-brand-50 group-hover:text-brand-600 group-data-[state=open]:rotate-45 group-data-[state=open]:bg-brand-600 group-data-[state=open]:text-night-0">
                <Plus className="size-4" aria-hidden="true" />
              </span>
            </Primitive.Trigger>
          </Primitive.Header>
          <Primitive.Content className="overflow-hidden data-[state=closed]:animate-[accordion-up_200ms_ease-out] data-[state=open]:animate-[accordion-down_200ms_ease-out]">
            <div className="px-5 pb-5 text-ink-600 sm:px-6">{item.content}</div>
          </Primitive.Content>
        </Primitive.Item>
      ))}
    </Primitive.Root>
  );
}
