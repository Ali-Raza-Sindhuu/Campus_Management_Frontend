import { displayFont } from '@/lib/theme';
import type { FaqItem } from '@/types/university';

export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className={`divide-y divide-slate-900/10 rounded-xl bg-white ring-1 ring-slate-900/5 ${displayFont}`}>
      {items.map((item) => (
        <details key={item.question} className="group p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            {item.question}
            <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm text-primary transition-transform group-open:rotate-45">+</span>
          </summary>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
