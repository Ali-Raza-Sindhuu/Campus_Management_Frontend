import { Check } from 'lucide-react';
import { Card } from '@/shared/ui';

/** Renders CMS page sections (cms_pages.sections). Block types: text, cards, list, table, stats, timeline. */
export function CmsSections({ sections }) {
  return (
    <div className="space-y-16">
      {sections.map((section, index) => {
        const key = `${section.type}-${index}`;
        switch (section.type) {
          case 'text':
            return (
              <section key={key} className="grid gap-6 md:grid-cols-[1fr_2fr]">
                <h2 className="text-2xl font-extrabold md:text-3xl">{section.title}</h2>
                <p className="text-lg leading-8 text-ink-600">{section.text}</p>
              </section>
            );
          case 'cards':
            return (
              <section key={key}>
                {section.title && <h2 className="mb-8 text-2xl font-extrabold md:text-3xl">{section.title}</h2>}
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {section.items.map((item) => (
                    <Card key={item.title} className="p-6">
                      <span className="mb-4 block h-1 w-10 rounded-full bg-brand-600" aria-hidden="true" />
                      <h3 className="text-lg font-bold">{item.title}</h3>
                      <p className="mt-2 text-ink-500">{item.text}</p>
                    </Card>
                  ))}
                </div>
              </section>
            );
          case 'list':
            return (
              <section key={key} className="grid gap-6 md:grid-cols-[1fr_2fr]">
                <h2 className="text-2xl font-extrabold md:text-3xl">{section.title}</h2>
                <ul className="space-y-3">
                  {section.items.map((item) => (
                    <li key={item} className="flex gap-3 text-lg text-ink-700"><Check className="mt-1 size-5 shrink-0 text-success-700" aria-hidden="true" />{item}</li>
                  ))}
                </ul>
              </section>
            );
          case 'table':
            return (
              <section key={key}>
                <h2 className="mb-6 text-2xl font-extrabold md:text-3xl">{section.title}</h2>
                <div className="overflow-x-auto rounded-xl border border-ink-200">
                  <table className="w-full min-w-[480px] text-left">
                    <thead className="bg-ink-50 text-sm text-ink-600"><tr>{section.columns.map((column) => <th key={column} scope="col" className="px-5 py-3 font-semibold">{column}</th>)}</tr></thead>
                    <tbody className="divide-y divide-ink-100">{section.rows.map((row) => <tr key={row.join('|')} className="hover:bg-ink-25">{row.map((cell, cellIndex) => <td key={cellIndex} className="px-5 py-3.5 text-ink-700">{cell}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              </section>
            );
          case 'stats':
            return (
              <section key={key} className="grid grid-cols-2 gap-4 rounded-2xl bg-brand-800 p-8 text-white md:grid-cols-4 md:p-10">
                {section.items.map((item) => (
                  <div key={item.label}>
                    <p className="font-display text-4xl font-extrabold">{item.value}</p>
                    <p className="mt-1 text-white/70">{item.label}</p>
                  </div>
                ))}
              </section>
            );
          case 'timeline':
            return (
              <ol key={key} className="relative space-y-10 border-l-2 border-brand-100 pl-8">
                {section.items.map((item) => (
                  <li key={item.year} className="relative">
                    <span className="absolute -left-[41px] top-1 flex size-5 items-center justify-center rounded-full border-4 border-white bg-brand-600 shadow-xs" aria-hidden="true" />
                    <p className="font-display text-sm font-bold tracking-[0.1em] text-brand-600">{item.year}</p>
                    <h3 className="mt-1 text-xl font-bold">{item.title}</h3>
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
