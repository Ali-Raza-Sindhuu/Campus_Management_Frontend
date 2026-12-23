import { useNavigate } from 'react-router-dom';
import { ExternalLink, Newspaper, Plus } from 'lucide-react';
import { usePosts } from '@/features/website/api';
import { Photo, POST_STATE, POST_TYPES, StateBadge } from '@/features/website/components/WebsiteUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, FilterSelect, PageHeader, SearchInput, TableToolbar } from '@/shared/ui';
import { DataTable, TableCard, TablePagination } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatTime } from '@/shared/lib/format';

const TABS = [['', 'All'], ['news', 'News'], ['notice', 'Notices'], ['event', 'Events']];
/** A-902 News, notices and events — docs/13 §13.0. */
export default function WebsitePostsPage() {
  useDocumentTitle('News and events');
  const navigate = useNavigate(); const { data: me } = useMe();
  const [params, setParams, active] = useListParams({ page: 1, pageSize: 20, q: '', type: '', state: '' });
  const posts = usePosts(params); const counts = posts.data?.summary; const total = counts && Object.values(counts).reduce((sum, value) => sum + value, 0);
  return (
    <div>
      <PageHeader title="News and events" description="What visitors read on the website: news, notices and events." actions={hasPermission(me, 'content.posts.create') && <Button onClick={() => navigate(`/admin/website/posts/new${params.type ? `?type=${params.type}` : ''}`)}><Plus className="size-4" />Write</Button>} />
      <TableCard>
        <div className="flex gap-1 overflow-x-auto border-b border-ink-200 px-3 pt-2" role="group" aria-label="Type">{TABS.map(([value, label]) => <button key={label} type="button" aria-pressed={params.type === value} onClick={() => setParams({ type: value })} className={cn('flex shrink-0 items-baseline gap-2 border-b-2 px-3 pb-3 pt-2 text-sm transition', params.type === value ? 'border-brand-600 font-semibold text-brand-700' : 'border-transparent text-ink-600 hover:text-ink-900')}>{label}<span className="text-[12.5px] tabular-nums text-ink-500">{counts ? (value ? counts[value] ?? 0 : total) : ''}</span></button>)}</div>
        <TableToolbar><SearchInput value={params.q} onChange={(q) => setParams({ q })} placeholder="Title or summary" /><FilterSelect label="State" value={params.state} onChange={(state) => setParams({ state })} options={Object.entries(POST_STATE).map(([value, [label]]) => ({ value, label }))} /></TableToolbar>
        <DataTable caption="Posts" rows={posts.data?.rows} meta={posts.data?.meta} loading={posts.isLoading} error={posts.error} onRetry={posts.refetch} filtered={active.length > 0} onClearFilters={() => setParams({ q: '', type: '', state: '' })} onRowClick={(row) => navigate(`/admin/website/posts/${row.id}`)}
          columns={[
            { key: 'title', header: 'Post', cell: (row) => <span className="flex items-center gap-3"><span className="h-11 w-16 shrink-0 overflow-hidden rounded-md max-sm:hidden"><Photo src={row.coverImageUrl} /></span><span className="min-w-0"><span className="line-clamp-2 font-medium text-ink-900">{row.title}</span><span className="block text-[12.5px] text-ink-500">{POST_TYPES[row.postType]}</span></span></span> },
            { key: 'when', header: 'Date', cell: (row) => (row.postType === 'event' ? <span className="text-[13px]"><span className="block text-ink-900">{formatDate(row.eventStartsAt)}, {formatTime(row.eventStartsAt)}</span><span className="block max-w-[200px] truncate text-ink-500">{row.venueText}</span></span> : <span className="text-[13px] text-ink-700">{row.publishedAt ? formatDate(row.publishedAt) : 'Not published'}</span>) },
            { key: 'state', header: 'State', cell: (row) => <span className="block"><StateBadge state={row.state} />{row.state === 'scheduled' && <span className="mt-1 block text-[12px] text-ink-500">{formatDate(row.publishedAt)}, {formatTime(row.publishedAt)}</span>}</span> },
          ]}
          rowActions={(row) => (row.state === 'live' ? <a href={`/${row.postType === 'event' ? 'events' : 'news'}/${row.slug}`} target="_blank" rel="noreferrer" aria-label={`See ${row.title} on the website`} className="inline-flex size-8 items-center justify-center rounded-md text-ink-500 hover:bg-ink-100 hover:text-ink-900"><ExternalLink className="size-4" /></a> : null)}
          empty={<EmptyState icon={Newspaper} title="Nothing here yet" description="Write the first post, or change the filters." />} />
        <TablePagination meta={posts.data?.meta} onPageChange={(page) => setParams({ page })} onPageSizeChange={(pageSize) => setParams({ pageSize })} />
      </TableCard>
    </div>
  );
}
