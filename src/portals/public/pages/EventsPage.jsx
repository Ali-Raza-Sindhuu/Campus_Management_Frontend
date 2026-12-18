import { useSearchParams } from 'react-router-dom';
import { CalendarX } from 'lucide-react';
import { usePosts } from '@/features/content/queries';
import { EmptyState, ErrorState, Pagination, Skeleton } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { cn } from '@/shared/lib/cn';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { EventRow } from '../components/Cards';

/** P-07 Events — docs/12. */
export default function EventsPage() {
  useDocumentTitle('Events');
  const [params, setParams] = useSearchParams();
  const scope = params.get('scope') === 'past' ? 'past' : 'upcoming';
  const page = Number(params.get('page') ?? 1);
  const query = usePosts({ type: 'event', scope, page, pageSize: 10 });
  return (
    <>
      <PageHero title="Events" description="Open days, conferences, sports and cultural events — everyone is welcome." breadcrumbs={[{ label: 'News', to: '/news' }, { label: 'Events' }]} />
      <Section>
        <div className="mb-8 inline-flex rounded-lg bg-ink-100 p-1" role="tablist" aria-label="When">
          {[['upcoming', 'Upcoming'], ['past', 'Past events']].map(([value, label]) => (
            <button key={value} type="button" role="tab" aria-selected={scope === value} onClick={() => setParams({ scope: value })}
              className={cn('rounded-md px-5 py-2 text-sm font-semibold transition', scope === value ? 'bg-white text-brand-700 shadow-xs' : 'text-ink-600 hover:text-ink-900')}>{label}</button>
          ))}
        </div>
        <div className="max-w-4xl">
          {query.isPending ? <div className="space-y-4">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-24" />)}</div> : query.isError ? <ErrorState error={query.error} onRetry={query.refetch} /> : query.data.items.length === 0 ? (
            <EmptyState icon={CalendarX} title={scope === 'upcoming' ? 'No upcoming events' : 'No past events'} description="Check back soon — new events are added every week." />
          ) : (
            <>
              <div className="space-y-4">{query.data.items.map((event) => <EventRow key={event.slug} event={event} />)}</div>
              <Pagination meta={query.data.meta} onPageChange={(next) => setParams({ scope, page: String(next) })} />
            </>
          )}
        </div>
      </Section>
    </>
  );
}
