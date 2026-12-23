import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Badge, Button, EmptyState, QueryState } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/format';
import { useFeed, useMarkRead } from './api';

/** Announcements for this person: new ones first stand out, opening one marks it as read (AN4). */
export function AnnouncementList({ portal, limit, openId }) {
  const query = useFeed(portal); const read = useMarkRead(portal); const [open, setOpen] = useState(openId ? Number(openId) : null);
  const toggle = (item) => { setOpen(open === item.id ? null : item.id); if (!item.readAt) read.mutate(item.id); };
  return <QueryState query={query}>{({ items, unread }) => (items.length ? <div>
    {!limit && unread > 0 && <div className="mb-3 flex items-center justify-between gap-3 text-[14px] text-ink-600"><span>{unread} new</span><Button size="sm" variant="ghost" loading={read.isPending} onClick={() => read.mutate(null)}>Mark all as read</Button></div>}
    <ul className="divide-y divide-ink-100 overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xs">{items.slice(0, limit).map((item) => { const shown = open === item.id; return (
      <li key={item.id}><button type="button" aria-expanded={shown} onClick={() => toggle(item)} className="flex w-full items-start gap-3.5 px-5 py-4 text-left hover:bg-ink-25 focus-visible:shadow-focus focus-visible:outline-none"><span className={cn('mt-2 size-2 shrink-0 rounded-full', item.readAt ? 'bg-transparent' : 'bg-brand-600')}>{!item.readAt && <span className="sr-only">New</span>}</span><span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className={cn('text-[15px] text-ink-900', item.readAt ? 'font-medium' : 'font-semibold')}>{item.title}</span>{item.important && <Badge intent="warning">Important</Badge>}</span><span className="mt-0.5 block text-[13px] text-ink-500">{item.departmentName ? `${item.departmentName}, ` : ''}{formatDateTime(item.publishAt)}{item.correctedAt ? `, corrected ${formatDateTime(item.correctedAt)}` : ''}</span>{!shown && <span className="mt-1 line-clamp-1 text-[14px] text-ink-600">{item.body}</span>}</span><ChevronDown className={cn('mt-1 size-4 shrink-0 text-ink-400 transition-transform', shown && 'rotate-180')} aria-hidden="true" /></button>
        {shown && <p className="max-w-[70ch] whitespace-pre-line break-words pb-5 pl-[42px] pr-5 text-[15px] leading-7 text-ink-800">{item.body}</p>}</li>
    ); })}</ul></div> : <EmptyState title="No announcements" description="News from the university for you appears here." />)}</QueryState>;
}
