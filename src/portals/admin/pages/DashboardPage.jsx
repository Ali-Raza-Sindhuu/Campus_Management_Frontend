import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import { Briefcase, CalendarClock, CheckCircle2, ChevronRight, DoorOpen, GraduationCap, Inbox, Mail, RefreshCw, UserPlus } from 'lucide-react';
import { useMe } from '@/features/identity/queries';
import { activityText } from '@/features/reports/activity';
import { useAdminDashboard } from '@/features/reports/queries';
import { ErrorState, Masthead, SegmentedControl, StatusBadge } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatNumber, formatTime, humanize } from '@/shared/lib/format';
import { resolveMediaUrl } from '@/shared/lib/media';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import {
  BAR_RADIUS, ChartPanel, MetricRow, OverviewGrid, OverviewPage, OverviewPanel, OverviewSkeleton, OverviewTooltip,
  Primary, RankedList, SERIES, Support, chartAxis, chartCursor, chartGrid,
} from '../components/ModuleOverview';

const greeting = (hour) => (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');

const relative = (value) => {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'yesterday';
  return days < 7 ? `${days} days ago` : formatDate(value);
};

const dayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

const PanelLink = ({ to, children }) => <Link to={to} className="shrink-0 rounded text-[13px] font-medium text-brand-700 hover:underline">{children}</Link>;

function Empty({ icon: Icon, children }) {
  return <div className="flex h-full flex-col items-center justify-center gap-2 py-8 text-center text-sm text-ink-500"><Icon className="size-6 text-ink-300" strokeWidth={1.5} aria-hidden="true" />{children}</div>;
}

/* ---------- What waits for this person ---------- */

/** Each reminder opens the list where the work is done. */
const REMINDERS = {
  leads: [UserPlus, '/admin/admissions/leads'], messages: [Mail, '/admin/website/messages'],
  applications: [Briefcase, '/admin/hr/recruitment'], vacancies: [CalendarClock, '/admin/hr/recruitment'],
};

function AttentionPanel({ items, cycle }) {
  return (
    <OverviewPanel title="Needs attention" bodyClassName="flex flex-col p-0 pt-2">
      {items.length === 0 ? <Empty icon={CheckCircle2}>Nothing is waiting for you.</Empty> : (
        <ul className="divide-y divide-ink-100">
          {items.map((item) => {
            const [Icon, to] = REMINDERS[item.key] ?? [Inbox, '/admin'];
            return (
              <li key={item.key}>
                <Link to={to} className="flex items-center gap-3 px-5 py-2.5 transition hover:bg-ink-25 focus-visible:shadow-focus focus-visible:outline-none">
                  <Icon className="size-[17px] shrink-0 text-ink-400" strokeWidth={1.75} aria-hidden="true" />
                  <span className="min-w-0 flex-1 text-[13.5px] text-ink-700">{item.label}</span>
                  <span className="font-display text-base font-semibold tabular-nums text-ink-900">{item.count}</span>
                  <ChevronRight className="size-4 shrink-0 text-ink-300" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {cycle && (
        <Link to="/admin/admissions/cycles" className="mt-auto flex items-center gap-4 rounded-b-2xl bg-side-900 px-5 py-3.5 text-side-strong transition hover:bg-side-800 focus-visible:shadow-focus focus-visible:outline-none">
          <span className="font-display text-[28px] font-semibold leading-none tabular-nums">{Math.max(0, cycle.daysLeft)}</span>
          <span className="min-w-0 flex-1 text-[13px] leading-tight"><span className="block truncate font-medium">days left to apply</span><span className="block truncate text-side-muted">{cycle.name}, {formatNumber(cycle.seats)} seats</span></span>
          <ChevronRight className="size-4 shrink-0 text-side-muted" aria-hidden="true" />
        </Link>
      )}
    </OverviewPanel>
  );
}

/* ---------- Inbox ---------- */

const initialsOf = (name) => name.split(' ').filter(Boolean).map((part) => part[0]).slice(0, 2).join('').toUpperCase();

function InboxPanel({ widgets }) {
  const tabs = [
    widgets.latestLeads && { value: 'leads', label: 'Inquiries', to: '/admin/admissions/leads', rows: widgets.latestLeads },
    widgets.latestApplications && { value: 'jobs', label: 'Jobs', to: '/admin/hr/recruitment', rows: widgets.latestApplications },
    widgets.latestMessages && { value: 'messages', label: 'Messages', to: '/admin/website/messages', rows: widgets.latestMessages },
  ].filter(Boolean);
  const [active, setActive] = useState(tabs[0]?.value);
  const tab = tabs.find((item) => item.value === active) ?? tabs[0];
  if (!tab) return null;
  return (
    <OverviewPanel title="Inbox" bodyClassName="p-0 pt-3" action={tabs.length > 1 && <SegmentedControl label="Inbox" size="sm" items={tabs} value={tab.value} onChange={setActive} className="-my-1" />}>
      {tab.rows.length === 0 ? <Empty icon={Inbox}>No {tab.label.toLowerCase()} yet</Empty> : (
        <ul className="divide-y divide-ink-100 pb-1">
          {tab.rows.map((row) => {
            const title = row.name ?? row.fullName ?? '—';
            const sub = tab.value === 'leads' ? [row.program ?? 'Undecided', row.city].filter(Boolean).join(', ') : tab.value === 'jobs' ? row.vacancy : row.subject;
            const unread = tab.value === 'messages' && row.status === 'new';
            return (
              <li key={row.id ?? row.referenceNo}>
                <Link to={tab.to} className="flex items-center gap-3 px-5 py-2.5 transition hover:bg-ink-25 focus-visible:shadow-focus focus-visible:outline-none">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink-100 text-[11.5px] font-semibold text-ink-600" aria-hidden="true">{initialsOf(title)}</span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block truncate text-[13.5px] text-ink-900', unread ? 'font-semibold' : 'font-medium')}>{title}</span>
                    <span className="block truncate text-[12.5px] text-ink-500">{sub}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-0.5">
                    {tab.value === 'leads' && <StatusBadge status={row.status} />}
                    {unread && <span className="size-2 rounded-full bg-brand-600" role="img" aria-label="Unread" />}
                    <span className="text-[12px] text-ink-500">{relative(row.createdAt)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </OverviewPanel>
  );
}

/* ---------- Events and activity ---------- */

function EventsPanel({ events }) {
  return (
    <OverviewPanel title="Coming up" action={<PanelLink to="/admin/website/posts">All events</PanelLink>}>
      {events.length === 0 ? <Empty icon={CalendarClock}>No events planned</Empty> : (
        <ul className="space-y-3.5">
          {events.map((event) => {
            const date = new Date(event.eventStartsAt);
            return (
              <li key={event.slug} className="flex items-center gap-3.5">
                <span className="relative h-14 w-[74px] shrink-0 overflow-hidden rounded-lg bg-side-900">
                  {event.coverImageUrl && <img src={resolveMediaUrl(event.coverImageUrl)} alt="" loading="lazy" className="size-full object-cover" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium text-ink-900">{event.title}</span>
                  <span className="block truncate text-[12.5px] text-ink-500">{date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, {formatTime(event.eventStartsAt)}</span>
                  <span className="block truncate text-[12.5px] text-ink-500">{event.venueText ?? 'Main campus'}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </OverviewPanel>
  );
}

function ActivityPanel({ entries }) {
  return (
    <OverviewPanel title="Latest changes" action={<PanelLink to="/admin/access/audit-log">Audit log</PanelLink>}>
      {entries.length === 0 ? <Empty icon={CheckCircle2}>No changes yet</Empty> : (
        <ul className="space-y-3 text-[13.5px]">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-baseline justify-between gap-4">
              <p className="min-w-0 text-ink-600"><span className="font-medium text-ink-900">{entry.actor ?? 'System'}</span> {activityText(entry)}</p>
              <span className="shrink-0 text-[12.5px] text-ink-500">{relative(entry.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </OverviewPanel>
  );
}

/* ---------- Library and accounts ---------- */

function PulsePanel({ library, access }) {
  const share = library?.copies ? Math.round((library.available / library.copies) * 100) : 0;
  const facts = access ? [['Active users', access.users, '/admin/access/users'], ['Signed in now', access.activeSessions, '/admin/access/sessions'], ['Roles', access.roles, '/admin/access/roles']] : [];
  return (
    <OverviewPanel title={library ? 'Library and accounts' : 'Accounts'}>
      {library && (
        <Link to="/admin/library" className="block rounded-lg focus-visible:shadow-focus focus-visible:outline-none">
          <span className="flex items-baseline justify-between text-sm text-ink-800"><span>Copies on the shelf</span><span className="font-semibold tabular-nums text-ink-900">{formatNumber(library.available)} of {formatNumber(library.copies)}</span></span>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-ink-100" role="img" aria-label={`${share}% of the copies are on the shelf`}><span className="block h-full rounded-full bg-[var(--chart-key)]" style={{ width: `${share}%` }} /></span>
        </Link>
      )}
      {facts.length > 0 && (
        <dl className={cn('divide-y divide-ink-100', library && 'mt-4 border-t border-ink-100')}>
          {facts.map(([label, value, to]) => <div key={label} className="flex items-center justify-between py-2.5 text-sm"><dt><Link to={to} className="text-ink-600 hover:text-ink-900 hover:underline">{label}</Link></dt><dd className="font-semibold tabular-nums text-ink-900">{formatNumber(value)}</dd></div>)}
        </dl>
      )}
    </OverviewPanel>
  );
}

/** A-001 Dashboard — docs/13 §2: what waits, what came in and how the university stands today. */
export default function DashboardPage() {
  useDocumentTitle('Dashboard · Admin');
  const { data: me } = useMe();
  const { data, isPending, isError, error, refetch, isFetching } = useAdminDashboard();
  const now = useNow();

  const trend = useMemo(() => {
    const byDay = Object.fromEntries((data?.widgets.leadsTrend ?? []).map((row) => [String(row.day).slice(0, 10), row.total]));
    return Array.from({ length: 14 }, (_, index) => {
      const day = new Date();
      day.setDate(day.getDate() - 13 + index);
      return { label: day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), total: byDay[dayKey(day)] ?? 0 };
    });
  }, [data]);

  if (isPending) return <OverviewSkeleton label="Loading dashboard" />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const { widgets: w, attention } = data;
  const firstName = me?.user.fullName.split(' ')[0] ?? '';
  const name = /^(university|admin|super|system)$/i.test(firstName) ? '' : firstName;
  const change = w.leads ? Number(w.leads.thisWeek ?? 0) - Number(w.leads.lastWeek ?? 0) : 0;

  return (
    <OverviewPage>
      <Masthead photo="dashboard" title={`${greeting(now.getHours())}${name ? `, ${name}` : ''}`}
        note={now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        actions={<button type="button" onClick={() => refetch()} disabled={isFetching} className="inline-flex h-8 items-center gap-2 rounded-md bg-side-800 px-3 text-[13px] font-medium text-side-text transition hover:text-side-strong focus-visible:shadow-focus focus-visible:outline-none"><RefreshCw className={cn('size-3.5', isFetching && 'animate-spin')} aria-hidden="true" />Refresh</button>} />

      <MetricRow items={[
        w.academics && { label: 'Active programmes', value: w.academics.programs, icon: GraduationCap, footer: `in ${w.academics.faculties} faculties`, to: '/admin/academic/programs' },
        w.campus && { label: 'Teaching seats', value: w.campus.teachingSeats, icon: DoorOpen, footer: `in ${formatNumber(w.campus.rooms)} rooms`, to: '/admin/campus/rooms' },
        w.leads && { label: 'Inquiries this week', value: Number(w.leads.thisWeek ?? 0), icon: UserPlus, footer: change === 0 ? 'same as last week' : `${Math.abs(change)} ${change > 0 ? 'more' : 'fewer'} than last week`, to: '/admin/admissions/leads' },
        w.recruitment && { label: 'Job applications', value: w.recruitment.applications, icon: Briefcase, footer: `for ${w.recruitment.openVacancies} open vacancies`, to: '/admin/hr/recruitment' },
      ].filter(Boolean)} />

      <OverviewGrid>
        {w.leadsTrend && (
          <Primary>
            <ChartPanel title="Admission inquiries, last 14 days" height={210} empty={trend.every((row) => row.total === 0)} emptyText="No inquiries in the last 14 days"
              action={<PanelLink to="/admin/admissions/leads">{formatNumber(w.leads.total)} in total</PanelLink>}>
              <BarChart data={trend} margin={{ top: 8, right: 0, left: -28, bottom: 0 }}>
                <CartesianGrid {...chartGrid} />
                <XAxis dataKey="label" interval={1} {...chartAxis} />
                <YAxis allowDecimals={false} {...chartAxis} />
                <Tooltip content={<OverviewTooltip />} cursor={chartCursor} />
                <Bar dataKey="total" name="Inquiries" fill={SERIES[0]} radius={BAR_RADIUS} maxBarSize={26} />
              </BarChart>
            </ChartPanel>
          </Primary>
        )}
        <Support><AttentionPanel items={attention} cycle={w.openCycle} /></Support>
      </OverviewGrid>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <InboxPanel widgets={w} />
        {w.upcomingEvents && <EventsPanel events={w.upcomingEvents} />}
        {w.activity && <ActivityPanel entries={w.activity} />}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {w.programsByFaculty && <OverviewPanel title="Programmes by faculty"><RankedList items={w.programsByFaculty.map((row) => ({ label: row.name.replace('Faculty of ', ''), value: row.programs }))} /></OverviewPanel>}
        {w.roomsByType && (
          <OverviewPanel title="Rooms by type" action={w.campus?.plannedBuildings > 0 && <span className="text-[13px] text-ink-500">{w.campus.plannedBuildings} {w.campus.plannedBuildings === 1 ? 'building' : 'buildings'} planned</span>}>
            <RankedList items={w.roomsByType.filter((row) => row.total > 0).slice(0, 6).map((row) => ({ label: humanize(row.roomType), value: row.total }))} />
          </OverviewPanel>
        )}
        {(w.library || w.access) && <PulsePanel library={w.library} access={w.access} />}
      </div>
    </OverviewPage>
  );
}
