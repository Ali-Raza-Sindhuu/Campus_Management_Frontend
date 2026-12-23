import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
import { useFeed } from './api';

/** The three newest announcements, for a dashboard. */
export function NewsLines({ portal, to }) {
  const { data } = useFeed(portal); if (!data) return <div className="h-16" />;
  if (!data.items.length) return <p className="text-ink-500">News from the university appears here.</p>;
  return <ul className="-my-2 divide-y divide-ink-100">{data.items.slice(0, 3).map((item) => <li key={item.id}><Link to={`${to}?open=${item.id}`} className="group flex items-baseline gap-3 py-2.5"><span className={cn('size-2 shrink-0 self-center rounded-full', item.readAt ? 'bg-ink-200' : 'bg-brand-600')} /><span className={cn('min-w-0 flex-1 text-[14px] text-ink-900 group-hover:text-brand-700', !item.readAt && 'font-semibold')}>{item.title}</span><span className="shrink-0 text-[12.5px] text-ink-500">{formatDate(item.publishAt)}</span></Link></li>)}</ul>;
}
