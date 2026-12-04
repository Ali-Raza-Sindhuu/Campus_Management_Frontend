import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PageHero } from '@/components/shared/PageHero';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/data-table/Pagination';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getPublicShortCourseCatalog } from '@/modules/academic/catalog/api/catalogApi';

const pageSize = 12;

export function ShortCoursesPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') ?? '');
  const page = Math.max(1, Number(params.get('page')) || 1);
  const query = useQuery({
    queryKey: ['public-short-course-catalog', page, search],
    queryFn: () => getPublicShortCourseCatalog({ page, pageSize, search }),
  });
  const items = query.data?.items ?? [];

  function updateSearch(value: string) {
    setSearch(value);
    const next = new URLSearchParams(params);
    if (value) next.set('search', value);
    else next.delete('search');
    next.delete('page');
    setParams(next);
  }

  function changePage(nextPage: number) {
    const next = new URLSearchParams(params);
    if (nextPage > 1) next.set('page', String(nextPage));
    else next.delete('page');
    setParams(next);
  }

  return (
    <>
      <PageHero eyebrow="Professional learning" title="Short courses" description="Build practical skills with focused courses from our published catalog." />
      <main className="public-container py-12">
        <label htmlFor="short-course-search" className="mb-2 block text-sm font-medium">Search short courses</label>
        <Input id="short-course-search" type="search" value={search} onChange={(event) => updateSearch(event.target.value)} placeholder="Course title or topic" className="max-w-md" />
        {query.isPending ? <p role="status" className="py-12">Loading published short courses…</p>
          : query.isError ? <p role="alert" className="py-12 text-danger">{getApiErrorMessage(query.error, 'Short courses could not be loaded.')}</p>
            : items.length === 0 ? <p role="status" className="py-12 text-ink-muted">{search ? 'No published short courses match your search.' : 'No short courses are currently published.'}</p>
              : <>
                <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {items.map((course) => <article key={course.slug} className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                    {course.bannerUrl ? <img src={course.bannerUrl} alt="" className="aspect-[16/9] w-full object-cover" /> : null}
                    <div className="p-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-primary">{course.course.category ?? 'Short course'} · {course.course.creditHours} credits</p>
                      <h2 className="mt-2 text-lg font-semibold">{course.title}</h2>
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-ink-muted">{course.summary}</p>
                      <Link to={`/short-courses/${course.slug}`} className="mt-4 inline-flex min-h-11 items-center font-semibold text-primary">Explore course</Link>
                    </div>
                  </article>)}
                </div>
                <div className="mt-6"><Pagination page={page} pageSize={pageSize} totalCount={query.data?.total ?? 0} onPageChange={changePage} /></div>
              </>}
      </main>
    </>
  );
}
