import { useSearchParams } from 'react-router-dom';
import { Newspaper } from 'lucide-react';
import { usePosts } from '@/features/content/queries';
import { CardGridSkeleton, EmptyState, ErrorState, Pagination } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { cn } from '@/shared/lib/cn';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { PostCard } from '../components/Cards';

const tabs = [['news', 'News'], ['notice', 'Notices']];

/** P-07 News & notices — docs/12. */
export default function NewsPage() {
  useDocumentTitle('News');
  const [params, setParams] = useSearchParams();
  const type = params.get('type') === 'notice' ? 'notice' : 'news';
  const page = Number(params.get('page') ?? 1);
  const query = usePosts({ type, page, pageSize: 9 });
  return (
    <>
      <PageHero title="News & notices" description="Stories, achievements and official announcements from Northbridge." breadcrumbs={[{ label: 'News' }]} />
      <Section>
        <div className="mb-8 inline-flex rounded-lg bg-ink-100 p-1" role="tablist" aria-label="Post type">
          {tabs.map(([value, label]) => (
            <button key={value} type="button" role="tab" aria-selected={type === value} onClick={() => setParams({ type: value })}
              className={cn('rounded-md px-5 py-2 text-sm font-semibold transition', type === value ? 'bg-white text-brand-700 shadow-xs' : 'text-ink-600 hover:text-ink-900')}>{label}</button>
          ))}
        </div>
        {query.isPending ? <CardGridSkeleton /> : query.isError ? <ErrorState error={query.error} onRetry={query.refetch} /> : query.data.items.length === 0 ? <EmptyState icon={Newspaper} title="Nothing published yet" /> : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{query.data.items.map((post) => <PostCard key={post.slug} post={post} />)}</div>
            <Pagination meta={query.data.meta} onPageChange={(next) => { setParams({ type, page: String(next) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
          </>
        )}
      </Section>
    </>
  );
}
