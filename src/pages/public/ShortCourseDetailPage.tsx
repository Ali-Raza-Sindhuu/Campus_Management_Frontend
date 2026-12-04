import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { PageHero } from '@/components/shared/PageHero';
import { getApiErrorMessage } from '@/services/apiErrors';
import { ApiError } from '@/shared/api/errors';
import { getPublicShortCourseBySlug } from '@/modules/academic/catalog/api/catalogApi';
import { NotFoundPage } from '@/pages/public/NotFoundPage';

export function ShortCourseDetailPage() {
  const { slug } = useParams();
  const query = useQuery({
    queryKey: ['public-short-course-detail', slug],
    queryFn: () => getPublicShortCourseBySlug(slug!),
    enabled: Boolean(slug),
    retry: false,
  });
  useEffect(() => {
    const course = query.data && !('redirectTo' in query.data) ? query.data : null;
    if (!course) return;
    document.title = course.seoTitle || `${course.title} | NorthBridge University`;
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.append(description);
    }
    description.content = course.seoDescription || course.summary || '';
  }, [query.data]);

  if (!slug) return <NotFoundPage />;
  if (query.isPending) return <p role="status" className="p-8">Loading short course…</p>;
  if (query.isError && query.error instanceof ApiError && query.error.status === 404) return <NotFoundPage />;
  if (query.isError) return <p role="alert" className="p-8 text-danger">{getApiErrorMessage(query.error, 'Unable to load short course.')}</p>;
  if (!query.data) return <NotFoundPage />;
  if ('redirectTo' in query.data) return <Navigate to={`/short-courses/${query.data.redirectTo}`} replace />;
  const course = query.data;

  return <>
    <PageHero eyebrow={course.course.code} title={course.title} description={course.summary ?? course.description ?? 'Course information is not available.'} />
    <main className="public-container grid gap-8 py-12 lg:grid-cols-[1fr_300px]">
      <article>
        {course.bannerUrl ? <img src={course.bannerUrl} alt="" className="mb-8 aspect-[16/7] w-full rounded-2xl object-cover" /> : null}
        <h2 className="text-2xl font-semibold">About this course</h2>
        <div className="prose mt-4 max-w-none" dangerouslySetInnerHTML={{ __html: course.description ?? '' }} />
        {course.highlights?.length ? <section className="mt-8"><h2 className="text-xl font-semibold">Highlights</h2><ul className="mt-3 list-disc space-y-2 pl-6">{course.highlights.map((item) => <li key={item.title}><strong>{item.title}:</strong> {item.text}</li>)}</ul></section> : null}
        {course.faqs?.length ? <section className="mt-8"><h2 className="text-xl font-semibold">Frequently asked questions</h2>{course.faqs.map((faq) => <details key={faq.position} className="border-b border-line py-4"><summary className="cursor-pointer font-medium">{faq.question}</summary><p className="mt-3 text-sm leading-6 text-ink-muted">{faq.answer}</p></details>)}</section> : null}
      </article>
      <aside className="h-fit rounded-2xl bg-primary-soft p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">{course.course.category ?? 'Short course'}</p>
        <h2 className="mt-2 text-xl font-semibold">{course.course.name}</h2>
        <p className="mt-3 text-sm text-ink-muted">{course.course.creditHours} credits · {course.course.courseType.replaceAll('_', ' ').toLowerCase()}</p>
        <p className="mt-2 text-sm text-ink-muted">{course.course.department ?? 'Department not specified'}</p>
        <Link to="/contact" className="mt-5 inline-flex min-h-11 items-center font-semibold text-primary">Ask about this course</Link>
      </aside>
    </main>
  </>;
}
