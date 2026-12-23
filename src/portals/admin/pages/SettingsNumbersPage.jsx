import { useNumbers } from '@/features/settings/admin';
import { PageHeader, QueryState } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatNumber } from '@/shared/lib/format';

/** A-952 Numbers — docs/13 §14.1, ST4: which number means what, and where each series stands. */
export default function SettingsNumbersPage() {
  useDocumentTitle('Numbers');
  const query = useNumbers();
  return (
    <div>
      <PageHeader title="Numbers" description="How each number is built and the last one given. The formats are fixed, because banks, printed documents and labels already carry them." />
      <QueryState query={query}>
        {(items) => (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
            {[...new Set(items.map((item) => item.module))].map((module) => (
              <section key={module} className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xs">
                <h2 className="border-b border-ink-100 px-5 py-3.5 text-[15px] font-semibold text-ink-900">{module}</h2>
                <ul className="divide-y divide-ink-100">{items.filter((item) => item.module === module).map((item) => (
                  <li key={item.name} className="grid gap-x-6 gap-y-1 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <div><p className="text-[14px] font-medium text-ink-900">{item.name}</p><p className="mt-0.5 text-[13px] leading-5 text-ink-500">{item.note}</p></div>
                    <div className="sm:text-right"><p className="font-mono text-[14px] font-medium text-ink-900">{item.last ?? item.format ?? 'None yet'}</p><p className="text-[12.5px] text-ink-500">{item.last ? `Last of ${formatNumber(item.count)}` : item.format ? 'Example, none given yet' : 'Nothing issued'}</p></div>
                  </li>
                ))}</ul>
              </section>
            ))}
          </div>
        )}
      </QueryState>
    </div>
  );
}
