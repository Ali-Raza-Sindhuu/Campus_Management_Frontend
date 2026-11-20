import { useState } from 'react';
import { Calendar, Tag } from 'lucide-react';
import { newsArticlesData } from '@/data/universityData';
import { PageHero } from '@/components/shared/PageHero';
import { UniversityImage } from '@/components/shared/UniversityImage';
import { publicImages } from '@/data/publicImages';

const pageSize = 3;

export function NewsAnnouncementsPage() {
  const [page, setPage] = useState(0);
  const featured = newsArticlesData[0];
  const remaining = newsArticlesData.slice(1);
  const pageCount = Math.max(1, Math.ceil(remaining.length / pageSize));
  const articles = remaining.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <>
      <PageHero title="News & announcements" description="Ideas, discoveries, and moments from across the NorthBridge University community." />
      <section className="public-container py-20 md:py-24">
        {featured && (
          <article className="grid overflow-hidden rounded-3xl bg-slate-900 text-white md:grid-cols-2">
            <UniversityImage src={publicImages.campusWalk} alt="NorthBridge students sharing a moment on campus" className="aspect-[16/10] md:aspect-auto md:min-h-[380px]" />
            <div className="flex flex-col justify-center p-7 md:p-10 lg:p-14">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400"><Tag className="h-3.5 w-3.5" />Featured story · {featured.category}</span>
              <h2 className="mt-4 text-2xl font-semibold leading-tight md:text-3xl">{featured.title}</h2>
              <p className="mt-4 text-sm leading-6 text-slate-300">{featured.summary}</p>
              <p className="mt-4 text-xs text-slate-400">{featured.date} · {featured.author}</p>
            </div>
          </article>
        )}
        <div className="mt-14 flex items-end justify-between gap-4">
          <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">The latest</p><h2 className="mt-2 text-2xl font-semibold">More from NorthBridge</h2></div>
          <p className="text-xs text-ink-muted">Page {page + 1} of {pageCount}</p>
        </div>
        {articles.length ? (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((article, index) => (
              <article key={article.id} className="public-lift overflow-hidden rounded-2xl border border-line bg-white">
                <UniversityImage src={[publicImages.research, publicImages.students, publicImages.library][index % 3]} alt={`University story: ${article.title}`} className="aspect-[16/10]" />
                <div className="p-5">
                  <div className="flex items-center justify-between gap-3 text-xs text-ink-muted"><span className="rounded-full bg-primary-soft px-3 py-1 font-semibold text-primary">{article.category}</span><span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{article.date}</span></div>
                  <h3 className="mt-4 text-lg font-semibold leading-snug">{article.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-ink-muted">{article.summary}</p>
                  <p className="mt-4 text-xs text-ink-muted">{article.author}</p>
                </div>
              </article>
            ))}
          </div>
        ) : <p className="mt-6 rounded-xl bg-primary-soft p-6 text-sm text-ink-muted">There are no more stories on this page.</p>}
        <nav aria-label="News pages" className="mt-9 flex items-center justify-center gap-2">
          <button type="button" disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} className="min-h-11 rounded-full border border-line px-4 text-sm font-medium disabled:opacity-40">Previous</button>
          {Array.from({ length: pageCount }, (_, index) => <button key={index} type="button" aria-current={page === index ? 'page' : undefined} onClick={() => setPage(index)} className={`h-11 min-w-11 rounded-full text-sm font-semibold ${page === index ? 'bg-primary text-white' : 'border border-line hover:border-primary hover:text-primary'}`}>{index + 1}</button>)}
          <button type="button" disabled={page >= pageCount - 1} onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))} className="min-h-11 rounded-full border border-line px-4 text-sm font-medium disabled:opacity-40">Next</button>
        </nav>
      </section>
    </>
  );
}
