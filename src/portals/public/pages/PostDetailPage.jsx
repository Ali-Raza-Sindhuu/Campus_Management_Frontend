import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock, MapPin, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { usePost } from '@/features/content/queries';
import { Badge, Button, ErrorState, Skeleton } from '@/shared/ui';
import { CoverArt, Section } from '@/shared/ui/public';
import { formatDate, formatTime } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { PostCard } from '../components/Cards';
import NotFoundPage from './NotFoundPage';

/** P-07 News / event detail — docs/12. Body HTML is authored by staff in the CMS and sanitised server-side on save. */
export default function PostDetailPage() {
  const { slug } = useParams();
  const { data: post, isPending, isError, error, refetch } = usePost(slug);
  useDocumentTitle(post?.title);
  if (isPending) return <div className="container-page max-w-3xl py-16"><Skeleton className="h-96" /></div>;
  if (isError) return error.status === 404 ? <NotFoundPage /> : <div className="container-page py-16"><ErrorState error={error} onRetry={refetch} /></div>;

  const isEvent = post.postType === 'event';
  const back = isEvent ? ['/events', 'All events'] : ['/news', 'All news'];
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title: post.title, url }); } catch { /* cancelled */ } return; }
    await navigator.clipboard.writeText(url);
    toast.success('Link copied');
  };

  return (
    <>
      <article>
        <header className="bg-ink-50">
          <div className="container-page max-w-4xl pb-10 pt-10">
            <Link to={back[0]} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline"><ArrowLeft className="size-4" aria-hidden="true" />{back[1]}</Link>
            <div className="mt-6 flex items-center gap-3"><Badge intent={isEvent ? 'info' : post.postType === 'notice' ? 'gold' : 'brand'} className="capitalize">{post.postType}</Badge><time className="text-sm text-ink-500" dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time></div>
            <h1 className="mt-4 text-balance text-4xl font-semibold leading-tight md:text-5xl">{post.title}</h1>
            {post.excerpt && <p className="mt-4 text-xl leading-8 text-ink-600">{post.excerpt}</p>}
            {isEvent && (
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 rounded-xl bg-white p-4 text-ink-700 ring-1 ring-ink-200">
                <span className="flex items-center gap-2"><CalendarDays className="size-5 text-brand-600" aria-hidden="true" />{formatDate(post.eventStartsAt)}</span>
                <span className="flex items-center gap-2"><Clock className="size-5 text-brand-600" aria-hidden="true" />{formatTime(post.eventStartsAt)}{post.eventEndsAt ? ` – ${formatTime(post.eventEndsAt)}` : ''}</span>
                {post.venueText && <span className="flex items-center gap-2"><MapPin className="size-5 text-brand-600" aria-hidden="true" />{post.venueText}</span>}
              </div>
            )}
          </div>
        </header>
        <div className="container-page max-w-4xl py-10">
          <div className="mb-10 aspect-[16/7] overflow-hidden rounded-2xl"><CoverArt src={post.coverImageUrl} seed={post.slug} icon={CalendarDays} /></div>
          <div className="prose-cms mx-auto max-w-3xl" dangerouslySetInnerHTML={{ __html: post.bodyHtml }} />
          <div className="mx-auto mt-10 flex max-w-3xl justify-end border-t border-ink-200 pt-6"><Button variant="secondary" onClick={share}><Share2 aria-hidden="true" />Share</Button></div>
        </div>
      </article>
      {post.related.length > 0 && (
        <Section tone="subtle">
          <h2 className="mb-8 text-2xl font-semibold">More from Northbridge</h2>
          <div className="grid gap-6 md:grid-cols-3">{post.related.map((item) => <PostCard key={item.slug} post={item} />)}</div>
        </Section>
      )}
    </>
  );
}
