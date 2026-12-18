import { Check } from 'lucide-react';

/** Renders CMS page sections (cms_pages.sections). Block types: text, cards, list, table, stats, timeline. */
export function CmsSections({ sections }) {
  return (
    <div className="space-y-20">
      {sections.map((section, index) => {
        const key = `${section.type}-${index}`;
        switch (section.type) {
          case 'text':
            return (
              <section key={key} className="grid gap-6 border-t border-ink-200 pt-6 md:grid-cols-[1fr_2fr] md:gap-12">
                <h2 className="text-2xl font-medium leading-tight md:text-[32px]">{section.title}</h2>
                <p className="text-[17px] leading-8 text-ink-600">{section.text}</p>
              </section>
            );
          case 'cards':
            return (
              <section key={key}>
                {section.title && <h2 className="mb-8 border-t border-ink-200 pt-6 text-2xl font-medium leading-tight md:text-[32px]">{section.title}</h2>}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {section.items.map((item, itemIndex) => (
                    <div key={item.title} className="flex flex-col rounded-xl bg-ink-50 p-6">
                      <span className="font-display text-[12.5px] tabular-nums text-brand-600">{String(itemIndex + 1).padStart(2, '0')}</span>
                      <h3 className="mt-8 text-[18px] font-medium">{item.title}</h3>
                      <p className="mt-2 text-[15px] leading-7 text-ink-500">{item.text}</p>
                    </div>
                  ))}
                </div>
              </section>
            );
          case 'list':
            return (
              <section key={key} className="grid gap-6 border-t border-ink-200 pt-6 md:grid-cols-[1fr_2fr] md:gap-12">
                <h2 className="text-2xl font-medium leading-tight md:text-[32px]">{section.title}</h2>
                <ul className="divide-y divide-ink-100 border-y border-ink-100">
                  {section.items.map((item) => (
                    <li key={item} className="flex gap-3 py-3.5 text-[16px] text-ink-700"><Check className="mt-1 size-4 shrink-0 text-brand-600" aria-hidden="true" />{item}</li>
                  ))}
                </ul>
              </section>
            );
          case 'table':
            return (
              <section key={key}>
                <h2 className="mb-6 border-t border-ink-200 pt-6 text-2xl font-medium leading-tight md:text-[32px]">{section.title}</h2>
                <div className="overflow-x-auto rounded-xl border border-ink-200">
                  <table className="w-full min-w-[480px] text-left text-[15px]">
                    <thead className="bg-ink-50 text-[13px] text-ink-500"><tr>{section.columns.map((column) => <th key={column} scope="col" className="px-5 py-3 font-medium">{column}</th>)}</tr></thead>
                    <tbody className="divide-y divide-ink-100">{section.rows.map((row) => <tr key={row.join('|')} className="hover:bg-ink-25">{row.map((cell, cellIndex) => <td key={cellIndex} className="px-5 py-3.5 text-ink-700">{cell}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              </section>
            );
          case 'stats':
            return (
              <section key={key} className="grid grid-cols-2 gap-2 rounded-2xl bg-night-950 p-2 md:grid-cols-4">
                {section.items.map((item) => (
                  <div key={item.label} className="rounded-xl bg-white/[0.04] p-6">
                    <p className="font-display text-[40px] font-medium leading-none tabular-nums text-white">{item.value}</p>
                    <p className="mt-3 text-[13.5px] text-white/55">{item.label}</p>
                  </div>
                ))}
              </section>
            );
          case 'timeline':
            return (
              <ol key={key} className="relative space-y-10 border-l border-ink-200 pl-8">
                {section.items.map((item) => (
                  <li key={item.year} className="relative">
                    <span className="absolute -left-[38px] top-1.5 size-3 rounded-full border-2 border-white bg-brand-600 ring-1 ring-brand-600" aria-hidden="true" />
                    <p className="font-display text-[13px] font-medium tabular-nums text-brand-600">{item.year}</p>
                    <h3 className="mt-1 text-xl font-medium">{item.title}</h3>
                    <p className="mt-1 text-ink-600">{item.text}</p>
                  </li>
                ))}
              </ol>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
