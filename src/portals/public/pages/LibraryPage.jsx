import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookMarked, Clock, Search } from 'lucide-react';
import { useCatalogueSearch } from '@/features/library/queries';
import { useInstitution } from '@/features/settings/queries';
import { Badge, EmptyState, ErrorState, Input, Pagination, Select, Skeleton } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** P-06 Library catalogue (OPAC) — docs/12. */
export default function LibraryPage() {
  useDocumentTitle('Library');
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const type = params.get('type') ?? '';
  const page = Number(params.get('page') ?? 1);
  const [text, setText] = useState(search);
  useEffect(() => { setText(search); }, [search]);
  const query = useCatalogueSearch({ search: search || undefined, type: type || undefined, page, pageSize: 10 });
  const { data: institution } = useInstitution();
  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  return (
    <>
      <PageHero title="Northbridge Library" description="Search books, journals and theses held in the Central Library." breadcrumbs={[{ label: 'Library' }]}>
        <form className="flex max-w-2xl gap-2" role="search" onSubmit={(event) => { event.preventDefault(); update({ search: text.trim() }); }}>
          <label className="relative flex-1">
            <span className="sr-only">Search the catalogue</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-ink-400" aria-hidden="true" />
            <Input value={text} onChange={(event) => setText(event.target.value)} placeholder="Title, author, subject or ISBN" className="h-12 rounded-full pl-10" />
          </label>
          <button type="submit" className="h-12 rounded-full bg-ink-900 px-6 font-display font-medium text-white transition hover:bg-ink-950">Search</button>
        </form>
      </PageHero>
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-ink-600" aria-live="polite">{query.data ? `${query.data.meta.total} result${query.data.meta.total === 1 ? '' : 's'}${search ? ` for “${search}”` : ''}` : 'Searching…'}</p>
              <Select aria-label="Item type" className="w-44" value={type} onChange={(event) => update({ type: event.target.value })}>
                <option value="">All types</option>
                {['book', 'journal', 'thesis', 'ebook', 'dvd'].map((item) => <option key={item} value={item}>{humanize(item)}</option>)}
              </Select>
            </div>
            {query.isPending ? <div className="space-y-3">{[1, 2, 3, 4].map((item) => <Skeleton key={item} className="h-28" />)}</div> : query.isError ? <ErrorState error={query.error} onRetry={query.refetch} /> : query.data.items.length === 0 ? (
              <EmptyState icon={BookMarked} title="No items found" description="Try fewer words or a different spelling." />
            ) : (
              <>
                <ul className="divide-y divide-ink-100 rounded-xl border border-ink-200 bg-white">
                  {query.data.items.map((item) => (
                    <li key={`${item.callNumber}-${item.title}`} className="flex gap-5 p-5">
                      <span className="hidden h-24 w-16 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-raised sm:flex"><BookMarked className="size-6" aria-hidden="true" /></span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <h2 className="font-display text-lg font-semibold leading-snug">{item.title}</h2>
                          <Badge intent={item.availableCopies > 0 ? 'success' : 'warning'} dot>{item.availableCopies > 0 ? `${item.availableCopies} of ${item.totalCopies} available` : 'All copies on loan'}</Badge>
                        </div>
                        <p className="text-ink-700">{item.authors}</p>
                        <p className="mt-1 text-sm text-ink-500">{[item.publisher, item.edition && `${item.edition} ed.`, item.year].filter(Boolean).join(' · ')}</p>
                        <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-ink-500"><span>Call no. <span className="font-mono text-ink-700">{item.callNumber}</span></span>{item.isbn && <span>ISBN {item.isbn}</span>}<span className="capitalize">{item.itemType}</span></p>
                      </div>
                    </li>
                  ))}
                </ul>
                <Pagination meta={query.data.meta} onPageChange={(next) => update({ page: String(next) })} />
              </>
            )}
          </div>
          <aside className="space-y-4 self-start">
            <div className="rounded-xl bg-ink-50 p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><Clock className="size-5 text-brand-600" aria-hidden="true" />Opening hours</h2>
              <dl className="mt-4 space-y-2 text-[15px]">
                {institution?.libraryHours && [['Monday – Friday', institution.libraryHours.weekdays], ['Saturday', institution.libraryHours.saturday], ['Sunday', institution.libraryHours.sunday]].map(([days, hours]) => (
                  <div key={days} className="flex justify-between gap-4"><dt className="text-ink-600">{days}</dt><dd className="font-medium">{hours}</dd></div>
                ))}
              </dl>
            </div>
            <div className="rounded-xl border border-ink-200 p-6 text-[15px] text-ink-600">
              <h2 className="font-display text-lg font-semibold text-ink-900">Borrowing</h2>
              <p className="mt-2">Students borrow up to 4 items for 14 days; faculty up to 10 items for 30 days. Sign in to the student or faculty portal to reserve and renew.</p>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
