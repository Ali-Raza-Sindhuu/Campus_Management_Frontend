import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Library,
  RefreshCw,
  Search,
} from 'lucide-react';
import { getPublicLibraryCatalogue } from '@/services/libraryService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/services/apiErrors';

const pageSize = 12;

export function LibraryCataloguePage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const catalogueQuery = useQuery({
    queryKey: ['public', 'library', 'titles', { page, search }],
    queryFn: () =>
      getPublicLibraryCatalogue({
        page,
        pageSize,
        search: search.trim() || undefined,
      }),
  });

  const titles = catalogueQuery.data?.items ?? [];

  return (
    <div className="bg-slate-50 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Hero Banner */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-8 sm:p-12 shadow-sm">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <Library className="size-3.5" />
              University Library System
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Public Library Catalogue
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              Explore the university's central academic collection. Check current shelf availability across textbooks, research volumes, journals, and literature before visiting.
            </p>
          </div>

          {/* Search Box */}
          <div className="mt-8 flex max-w-2xl gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by title, author name, or subject keywords..."
                className="h-12 pl-10 text-sm shadow-xs"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => void catalogueQuery.refetch()}
              disabled={catalogueQuery.isLoading}
              className="h-12 px-4"
            >
              <RefreshCw className={`size-4 ${catalogueQuery.isLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {/* Results Container */}
        <div>
          {catalogueQuery.isLoading ? (
            <div className="rounded-3xl border border-slate-200 bg-white py-20 text-center">
              <div className="inline-block size-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
              <p className="mt-3 text-sm font-medium text-slate-500">Searching library collection…</p>
            </div>
          ) : catalogueQuery.isError ? (
            <div role="alert" className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-xs">
              <p className="text-sm font-bold text-rose-600">Unable to load the library catalogue.</p>
              <p className="mt-1 text-xs text-slate-500">{getApiErrorMessage(catalogueQuery.error)}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void catalogueQuery.refetch()}
                className="mt-4"
              >
                Try Again
              </Button>
            </div>
          ) : titles.length === 0 ? (
            /* Genuine empty state: no mock titles, no demo mode */
            <div className="rounded-3xl border border-slate-200 bg-white py-20 px-6 text-center shadow-xs">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <BookOpen className="size-7" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-800">
                {search ? 'No Matching Titles Found' : 'No Catalogue Titles Available'}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-xs text-slate-500 leading-relaxed">
                {search
                  ? `No published books matched "${search}". Try checking your spelling or using broader search terms.`
                  : 'The university library database does not have any active titles registered at this time. Newly acquired volumes will appear here once catalogued.'}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {titles.map((title, idx) => (
                  <div
                    key={`${title.title}-${idx}`}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          {title.category || 'General Collection'}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            title.availabilityCount > 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {title.availabilityCount > 0
                            ? `${title.availabilityCount} on shelf`
                            : 'Currently unavailable'}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {title.title}
                      </h3>

                      <p className="text-xs text-slate-500">
                        {Array.isArray(title.authors) ? title.authors.join(', ') : title.authors}
                      </p>
                    </div>

                    <div className="mt-6 border-t border-slate-100 pt-3 flex items-center justify-between text-[11px] text-slate-400">
                      <span>Status: {title.availabilityCount > 0 ? 'In Stock' : 'On Loan'}</span>
                      <span className="text-blue-600 font-medium">University Main Library</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Server Pagination */}
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-xs text-slate-500 shadow-xs">
                <span>
                  Showing {titles.length} item{titles.length === 1 ? '' : 's'} on page {page}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="h-8 gap-1"
                  >
                    <ChevronLeft className="size-3.5" /> Previous
                  </Button>
                  <span className="font-semibold text-slate-800">Page {page}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={titles.length < pageSize}
                    onClick={() => setPage((p) => p + 1)}
                    className="h-8 gap-1"
                  >
                    Next <ChevronRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
