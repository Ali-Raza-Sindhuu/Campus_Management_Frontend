import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, BookOpen, CircleAlert, ListTodo, Megaphone } from 'lucide-react';
import { useFeed, useMarkRead, useNotifications, useReadNotification } from '@/features/comms/api';
import { useCoursePosts } from '@/features/teaching/studentApi';
import { useTeacherDashboard } from '@/features/teaching/api';
import { Popover, PopoverContent, PopoverTrigger, Skeleton } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';

/** The bell of the student and teacher portals — docs/14 "Announcements panel". What is inside is asked for only when it opens. */
export function AnnouncementsPanel({ portal, to, triggerClassName, onColour = false }) {
  const { data } = useFeed(portal); const { data: personal } = useNotifications(portal);
  const [open, setOpen] = useState(false);
  const unread = (data?.unread ?? 0) + (personal?.unread ?? 0);
  const Body = portal === 'student' ? StudentPanel : TeacherPanel;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={triggerClassName} aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'}>
        <Bell className="size-5" aria-hidden="true" />{unread > 0 && <span className={cn('absolute right-2.5 top-2 size-2 rounded-full', onColour ? 'bg-side-strong' : 'bg-brand-600')} />}
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={10} className="w-[400px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl p-0" aria-label="Notifications"><Body feed={data} to={to} close={() => setOpen(false)} /></PopoverContent>
    </Popover>
  );
}

const fromFeed = (feed, to) => (feed?.items ?? []).map((item) => ({ key: `a${item.id}`, icon: item.important ? CircleAlert : Megaphone, title: item.title, from: item.departmentName ?? 'University', at: item.publishAt, fresh: !item.readAt, to: `${to}?open=${item.id}` }));

function StudentPanel({ feed, to, close }) {
  const posts = useCoursePosts();
  const courses = (posts.data ?? []).map((post) => ({ key: `p${post.id}`, icon: BookOpen, title: post.title, from: post.courseTitle, at: post.createdAt, to: `/student/courses/${post.classSectionId}` }));
  return <Panel portal="student" feed={feed} to={to} close={close} loading={posts.isLoading} second={{ value: 'courses', label: 'Courses', items: courses, empty: 'Your teachers have not shared anything yet.' }} />;
}

function TeacherPanel({ feed, to, close }) {
  const { data, isLoading } = useTeacherDashboard();
  const tasks = (data?.tasks ?? []).map((task) => ({ key: task.key, icon: ListTodo, title: task.label, count: task.count, to: task.to }));
  return <Panel portal="teacher" feed={feed} to={to} close={close} loading={isLoading} second={{ value: 'todo', label: 'To do', items: tasks, empty: 'Nothing is waiting for you.' }} />;
}

function Panel({ portal, feed, to, close, loading, second }) {
  const [tab, setTab] = useState('all');
  const markRead = useMarkRead(portal); const readOne = useReadNotification(portal); const { data: personal } = useNotifications(portal);
  const news = fromFeed(feed, to);
  const own = (personal?.items ?? []).map((item) => ({ key: `n${item.id}`, icon: BellRing, title: item.title, from: item.body, at: item.createdAt, fresh: !item.readAt, to: item.link ?? to, onPick: () => !item.readAt && readOne.mutate(item.id) }));
  const readAll = () => { if (feed?.unread) markRead.mutate(null); if (personal?.unread) readOne.mutate(null); };
  // What is new comes first, then the tasks, then the newest.
  const byDate = (a, b) => Number(Boolean(b.fresh)) - Number(Boolean(a.fresh)) || (b.at ? new Date(b.at).getTime() : Infinity) - (a.at ? new Date(a.at).getTime() : Infinity) || 0;
  const items = tab === 'university' ? news : tab === 'own' ? own : tab === second.value ? second.items : [...own, ...news, ...second.items].sort(byDate);
  const tabs = [['all', 'All'], ['own', 'For me'], ['university', 'University'], [second.value, second.label]];
  return (
    <>
      <div className="flex h-14 items-center justify-between gap-3 px-5"><h2 className="text-[16px] font-semibold text-ink-900">Notifications</h2>
        {(feed?.unread > 0 || personal?.unread > 0) && <button type="button" onClick={readAll} disabled={markRead.isPending || readOne.isPending} className="rounded text-[13px] font-medium text-brand-700 hover:underline focus-visible:shadow-focus focus-visible:outline-none">Mark all as read</button>}</div>
      <div role="tablist" aria-label="Notifications" className="flex gap-5 border-b border-ink-200 px-5">
        {tabs.map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)} className={cn('-mb-px h-10 border-b-2 text-[13.5px] font-medium transition focus-visible:shadow-focus focus-visible:outline-none', tab === value ? 'border-brand-600 text-ink-900' : 'border-transparent text-ink-500 hover:text-ink-900')}>{label}</button>)}
      </div>
      <div className="max-h-[min(420px,60vh)] overflow-y-auto p-2" role="tabpanel">
        {loading && !['university', 'own'].includes(tab) ? <Skeleton className="h-24 rounded-xl" /> : items.length ? <ul>{items.slice(0, 8).map((item) => <li key={item.key}><Line item={item} onPick={() => { item.onPick?.(); close(); }} /></li>)}</ul>
          : <p className="px-3 py-8 text-center text-[13.5px] text-ink-500">{tab === 'university' ? 'News from the university appears here.' : tab === 'own' ? 'Answers of the offices appear here.' : second.empty}</p>}
      </div>
      <Link to={to} onClick={close} className="block border-t border-ink-100 py-3 text-center text-[13.5px] font-medium text-brand-700 hover:bg-ink-50">See all announcements</Link>
    </>
  );
}

function Line({ item, onPick }) {
  const Icon = item.icon;
  return (
    <Link to={item.to} onClick={onPick} className="flex gap-3 rounded-xl px-3 py-3 transition hover:bg-ink-50 focus-visible:shadow-focus focus-visible:outline-none">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"><Icon className="size-[18px]" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1"><span className={cn('block text-[14px] leading-snug text-ink-900', item.fresh ? 'font-semibold' : 'font-medium')}>{item.count ? `${item.count} ${item.title}` : item.title}</span>{item.from && <span className="mt-0.5 block truncate text-[12.5px] text-ink-500">{item.at ? `${item.from.replace(/[.\s]+$/, '')}, ${formatDate(item.at)}` : item.from}</span>}</span>
      {item.fresh && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-600" aria-label="New" />}
    </Link>
  );
}
