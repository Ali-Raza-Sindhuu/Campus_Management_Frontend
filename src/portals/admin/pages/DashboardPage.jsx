import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  Activity, ArrowRight, BookOpen, Briefcase, Building2, CalendarClock, CheckCircle2, DoorOpen,
  GraduationCap, Inbox, Library, Mail, MapPin, ShieldCheck, UserPlus, Users,
} from 'lucide-react';
import { useMe } from '@/features/identity/queries';
import { useAdminDashboard } from '@/features/reports/queries';
import { Button, ErrorState, Skeleton, StatusBadge } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatNumber, formatTime, humanize } from '@/shared/lib/format';
import { token } from '@/shared/lib/tokens';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const greeting = (hour) => (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');

export const relative = (value) => {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days < 7 ? `${days}d ago` : formatDate(value);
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

/* ---------- Stat card (clean, flat) ---------- */

function Stat({ label, value, icon: Icon, sub, to }) {
  const body = (
    <div className="flex h-full flex-col rounded-xl border border-ink-200 bg-white px-5 py-4 transition hover:border-ink-300 hover:shadow-card">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-[13px] font-medium text-ink-500">{label}</p>
        {Icon && <Icon className="size-4 shrink-0 text-ink-400" aria-hidden="true" />}
      </div>
      <p className="mt-2 text-[26px] font-semibold leading-none tracking-tight tabular-nums text-ink-900">{typeof value === 'number' ? formatNumber(value) : (value ?? '—')}</p>
      {sub && <p className="mt-2 truncate text-xs text-ink-500">{sub}</p>}
    </div>
  );
  return to ? <Link to={to} className="block h-full rounded-xl focus-visible:shadow-focus focus-visible:outline-none">{body}</Link> : body;
}

/* ---------- Chart tooltip ---------- */

function ChartTooltip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-xs shadow-card">
      {label && <p className="font-semibold text-ink-900">{label}</p>}
      {payload.map((entry) => <p key={entry.name} className="text-ink-600">{formatNumber(entry.value)} {unit ?? entry.name}</p>)}
    </div>
  );
}

/* ---------- Section card ---------- */

function Section({ title, description, action, className, children }) {
  return (
    <section className={cn('rounded-xl border border-ink-200 bg-white', className)}>
      <header className="flex items-center justify-between gap-3 border-b border-ink-100 px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-ink-900">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-ink-500">{description}</p>}
        </div>
        {action}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

/* ---------- Inquiries chart ---------- */

function InquiriesChart({ data }) {
  const total = data.reduce((sum, row) => sum + row.total, 0);
  const brand = token('--color-brand-600');
  return (
    <div className="relative h-56">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
          <defs>
            <linearGradient id="inqFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={brand} stopOpacity={0.08} />
              <stop offset="100%" stopColor={brand} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={token('--color-ink-100')} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: token('--color-ink-400') }} interval={1} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: token('--color-ink-400') }} />
          <Tooltip content={<ChartTooltip unit="inquiries" />} cursor={{ stroke: token('--color-ink-300'), strokeWidth: 1 }} />
          <Area type="monotone" dataKey="total" name="inquiries" stroke={brand} strokeWidth={2} fill="url(#inqFill)" dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff', fill: brand }} />
        </AreaChart>
      </ResponsiveContainer>
      {total === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="rounded-lg bg-ink-50 px-4 py-2 text-sm text-ink-500">No inquiries in the last 14 days</p>
        </div>
      )}
    </div>
  );
}

/* ---------- Attention panel ---------- */

function AttentionPanel({ items }) {
  const open = items.reduce((sum, item) => sum + item.count, 0);
  const icons = { content: Mail, hr: Briefcase, admissions: UserPlus };
  return (
    <Section title="Needs attention" action={open > 0 && <span className="rounded-full bg-danger-50 px-2 py-0.5 text-xs font-semibold text-danger-700">{open} open</span>}>
      {items.length === 0 ? (
        <div className="flex flex-col items-center py-8 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-success-50 text-success-700"><CheckCircle2 className="size-6" aria-hidden="true" /></span>
          <p className="mt-3 text-sm font-semibold text-ink-900">All clear</p>
          <p className="text-xs text-ink-500">Nothing is waiting for you.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => {
            const Icon = icons[item.module] ?? Inbox;
            return (
              <li key={item.key} className="flex items-center gap-3 rounded-lg bg-ink-25 px-4 py-3 transition hover:bg-ink-50">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-ink-500 shadow-xs"><Icon className="size-4" aria-hidden="true" /></span>
                <span className="flex-1 text-sm text-ink-700">{item.label}</span>
                <span className="font-display text-lg font-semibold tabular-nums text-ink-900">{item.count}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

/* ---------- Room mix ---------- */

function RoomMix({ rows, campus }) {
  const data = rows.filter((row) => row.total > 0).slice(0, 7);
  const max = Math.max(1, ...data.map((row) => row.total));
  return (
    <Section title="Campus room mix" description={`${formatNumber(campus.rooms)} rooms · ${formatNumber(campus.teachingSeats)} teaching seats`}
      action={campus.plannedBuildings > 0 ? <span className="rounded-full bg-warning-50 px-2 py-0.5 text-xs font-semibold text-warning-700">+{campus.plannedBuildings} planned</span> : null}>
      <ul className="space-y-3">
        {data.map((row) => (
          <li key={row.roomType}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-ink-700">{humanize(row.roomType)}</span>
              <span className="tabular-nums text-ink-500"><strong className="text-ink-900">{row.total}</strong> · {formatNumber(row.seats)} seats</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-100">
              <div className="h-full rounded-full bg-brand-600" style={{ width: `${(row.total / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/* ---------- Faculty donut ---------- */

const neutralPalette = ['#b01030', '#e4637f', '#f29bb0', '#4b5263', '#9aa3b2', '#cdd2da', '#e3e6eb'];

function FacultyDonut({ rows }) {
  const total = rows.reduce((sum, row) => sum + row.programs, 0);
  return (
    <Section title="Programmes by faculty" description="Active degree programmes">
      <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col 2xl:flex-row">
        <div className="relative size-44 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={rows} dataKey="programs" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={3} cornerRadius={6} stroke="none">
                {rows.map((_, index) => <Cell key={index} fill={neutralPalette[index % neutralPalette.length]} />)}
              </Pie>
              <Tooltip content={<ChartTooltip unit="programmes" />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-[26px] font-semibold text-ink-900">{formatNumber(total)}</span>
            <span className="text-[11px] text-ink-500">total</span>
          </div>
        </div>
        <ul className="w-full space-y-1">
          {rows.map((row, index) => (
            <li key={row.code} className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-ink-25">
              <span className="size-2.5 shrink-0 rounded-sm" style={{ background: neutralPalette[index % neutralPalette.length] }} aria-hidden="true" />
              <span className="flex-1 truncate text-ink-600">{row.name.replace('Faculty of ', '')}</span>
              <span className="font-semibold tabular-nums text-ink-900">{row.programs}</span>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

/* ---------- Inbox panel ---------- */

const initialsOf = (name) => name.split(' ').filter(Boolean).map((part) => part[0]).slice(0, 2).join('').toUpperCase();

function InboxPanel({ widgets }) {
  const tabs = [
    widgets.latestLeads && { key: 'leads', label: 'Inquiries', count: widgets.leads?.newCount ?? 0, rows: widgets.latestLeads },
    widgets.latestApplications && { key: 'jobs', label: 'Jobs', count: widgets.recruitment?.applications ?? 0, rows: widgets.latestApplications },
    widgets.latestMessages && { key: 'messages', label: 'Messages', count: widgets.messages?.newCount ?? 0, rows: widgets.latestMessages },
  ].filter(Boolean);
  const [active, setActive] = useState(tabs[0]?.key);
  const tab = tabs.find((item) => item.key === active) ?? tabs[0];
  if (!tab) return null;
  return (
    <Section title="Inbox" description="Newest from the website">
      <div role="tablist" aria-label="Inbox" className="mb-4 flex gap-1 rounded-lg bg-ink-50 p-1">
        {tabs.map((item) => (
          <button key={item.key} type="button" role="tab" aria-selected={item.key === tab.key} onClick={() => setActive(item.key)}
            className={cn('flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition', item.key === tab.key ? 'bg-white text-ink-900 shadow-xs' : 'text-ink-500 hover:text-ink-700')}>
            {item.label}{item.count > 0 && <span className="rounded-full bg-brand-600 px-1.5 py-px text-[10px] font-semibold text-white">{item.count}</span>}
          </button>
        ))}
      </div>
      {tab.rows.length === 0 ? (
        <div className="flex flex-col items-center py-8 text-center">
          <Inbox className="size-8 text-ink-300" aria-hidden="true" />
          <p className="mt-2 text-sm text-ink-500">No {tab.label.toLowerCase()} yet</p>
        </div>
      ) : (
        <ul className="-mx-5 divide-y divide-ink-100" role="tabpanel">
          {tab.rows.map((row) => {
            const title = row.name ?? row.fullName ?? '—';
            const sub = tab.key === 'leads' ? [row.program ?? 'Undecided', row.city].filter(Boolean).join(' · ') : tab.key === 'jobs' ? row.vacancy : row.subject;
            const unread = tab.key === 'messages' && row.status === 'new';
            return (
              <li key={row.id ?? row.referenceNo} className="flex items-center gap-3 px-5 py-3 transition hover:bg-ink-25">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink-100 text-xs font-semibold text-ink-600" aria-hidden="true">{initialsOf(title)}</span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block truncate text-sm', unread ? 'font-semibold text-ink-900' : 'text-ink-800')}>{title}</span>
                  <span className="block truncate text-xs text-ink-500">{sub}</span>
                </span>
                <span className="shrink-0 text-right">
                  {tab.key === 'leads' && <StatusBadge status={row.status} />}
                  {tab.key === 'jobs' && <span className="font-mono text-[11px] text-ink-500">{row.referenceNo}</span>}
                  {unread && <span className="inline-block size-2 rounded-full bg-brand-600" aria-label="Unread" />}
                  <span className="mt-0.5 block text-[11px] text-ink-400">{relative(row.createdAt)}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

/* ---------- Events ---------- */

function EventsPanel({ events }) {
  return (
    <Section title="Upcoming events" description="From the public calendar">
      {events.length === 0 ? (
        <div className="flex flex-col items-center py-8 text-center">
          <CalendarClock className="size-8 text-ink-300" aria-hidden="true" />
          <p className="mt-2 text-sm text-ink-500">No upcoming events</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {events.map((event) => {
            const date = new Date(event.eventStartsAt);
            return (
              <li key={event.slug} className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-ink-25">
                <span className="flex w-12 shrink-0 flex-col items-center rounded-lg border border-ink-200 bg-ink-25 py-1.5">
                  <span className="text-[10px] font-semibold uppercase text-ink-500">{date.toLocaleDateString('en-GB', { month: 'short' })}</span>
                  <span className="font-display text-lg font-semibold leading-none text-ink-900">{date.getDate()}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink-900">{event.title}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-xs text-ink-500"><MapPin className="size-3 shrink-0" aria-hidden="true" /><span className="truncate">{event.venueText ?? 'Campus'} · {formatTime(event.eventStartsAt)}</span></span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

/* ---------- Activity ---------- */

const activityLabels = { login: 'signed in', logout: 'signed out', login_failed: 'failed to sign in', password_change: 'changed password', session_revoke: 'revoked a session', create: 'created' };

function ActivityPanel({ entries }) {
  return (
    <Section title="Activity" description="Recent from the audit log">
      {entries.length === 0 ? (
        <div className="flex flex-col items-center py-8 text-center">
          <Activity className="size-8 text-ink-300" aria-hidden="true" />
          <p className="mt-2 text-sm text-ink-500">No activity yet</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {entries.map((entry) => (
            <li key={entry.id} className="flex gap-3">
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-ink-300" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm text-ink-700">
                  <span className="font-medium text-ink-900">{entry.actor ?? 'System'}</span> {activityLabels[entry.action] ?? humanize(entry.action)}{entry.action === 'create' ? ` a ${String(entry.entityType).replaceAll('_', ' ')}` : ''}
                </p>
                <p className="text-xs text-ink-400">{relative(entry.createdAt)}{entry.ip ? ` · ${entry.ip}` : ''}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/* ---------- Pulse (library + access) ---------- */

function PulseStack({ widgets }) {
  const { library, access } = widgets;
  if (!library && !access) return null;
  return (
    <div className="grid h-full content-start gap-6">
      {library && (
        <Section title="Library">
          <div className="flex items-center gap-5">
            <div className="relative size-20 shrink-0">
              <svg viewBox="0 0 36 36" className="size-full -rotate-90">
                <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" stroke="currentColor" className="text-ink-100" />
                <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" stroke="currentColor" strokeLinecap="round" className="text-brand-600"
                  strokeDasharray={`${library.copies ? (library.available / library.copies) * 100.5 : 0} 100.5`} />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-display text-sm font-semibold text-ink-900">{library.copies ? Math.round((library.available / library.copies) * 100) : 0}%</span>
            </div>
            <div className="text-sm text-ink-600">
              <p className="flex items-center gap-2"><Library className="size-4 text-ink-400" aria-hidden="true" /><strong className="text-ink-900">{formatNumber(library.titles)}</strong> titles</p>
              <p className="mt-1"><strong className="text-ink-900">{library.available}</strong> of {library.copies} on shelf</p>
            </div>
          </div>
        </Section>
      )}
      {access && (
        <Section title="Access control">
          <div className="grid grid-cols-3 gap-3">
            {[[Users, 'Users', access.users], [ShieldCheck, 'Roles', access.roles], [Activity, 'Sessions', access.activeSessions]].map(([Icon, label, value]) => (
              <div key={label} className="rounded-lg bg-ink-25 p-3 text-center">
                <Icon className="mx-auto size-4 text-ink-400" aria-hidden="true" />
                <p className="mt-1.5 font-display text-lg font-semibold text-ink-900">{formatNumber(value)}</p>
                <p className="text-[11px] text-ink-500">{label}</p>
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

/* ---------- Skeleton ---------- */

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <Skeleton className="h-20 rounded-xl" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-3"><Skeleton className="h-72 rounded-xl xl:col-span-2" /><Skeleton className="h-72 rounded-xl" /></div>
    </div>
  );
}

/** A-001 Dashboard — clean, minimal admin overview. */
export default function DashboardPage() {
  useDocumentTitle('Overview · Admin');
  const { data: me } = useMe();
  const { data, isPending, isError, error, refetch, dataUpdatedAt, isFetching } = useAdminDashboard();
  const now = useNow();

  const trend = useMemo(() => {
    const byDay = Object.fromEntries((data?.widgets.leadsTrend ?? []).map((row) => [String(row.day).slice(0, 10), row.total]));
    return Array.from({ length: 14 }, (_, index) => {
      const day = new Date();
      day.setDate(day.getDate() - 13 + index);
      return { label: day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), total: byDay[dayKey(day)] ?? 0 };
    });
  }, [data]);

  if (isPending) return <DashboardSkeleton />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const { widgets: w, attention } = data;
  const firstName = me?.user.fullName.split(' ')[0] ?? '';
  const name = /^(university|admin|super|system)$/i.test(firstName) ? '' : firstName;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-[22px] font-semibold text-ink-900">
            {greeting(now.getHours())}{name ? `, ${name}` : ''}
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            {now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-ink-400">Updated {formatTime(new Date(dataUpdatedAt))}</span>
          <Button variant="secondary" size="sm" loading={isFetching} onClick={() => refetch()}>Refresh</Button>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {w.academics && <Stat label="Active programmes" value={w.academics.programs} icon={GraduationCap} sub={`${w.academics.faculties} faculties`} to="/admin/academic" />}
        {w.campus && <Stat label="Teaching seats" value={w.campus.teachingSeats} icon={DoorOpen} sub={`${formatNumber(w.campus.rooms)} rooms`} to="/admin/campus/rooms" />}
        {w.leads && <Stat label="Inquiries this week" value={Number(w.leads.thisWeek ?? 0)} icon={UserPlus} sub={`${w.leads.thisWeek - w.leads.lastWeek >= 0 ? '+' : ''}${w.leads.thisWeek - w.leads.lastWeek} vs last week`} to="/admin/admissions/leads" />}
        {w.recruitment && <Stat label="Job applications" value={w.recruitment.applications} icon={Briefcase} sub={`${w.recruitment.openVacancies} open vacancies`} to="/admin/hr/recruitment" />}
      </div>

      {/* Chart + attention */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-3">
        {w.leadsTrend && (
          <div className="xl:col-span-2">
            <Section title="Admission inquiries" description="Last 14 days"
              action={<span className="text-xs font-medium tabular-nums text-ink-500">{formatNumber(w.leads.total)} all time</span>}>
              <InquiriesChart data={trend} />
            </Section>
          </div>
        )}
        <AttentionPanel items={attention} />
      </div>

      {/* Middle row */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2 xl:grid-cols-3">
        {w.roomsByType && <RoomMix rows={w.roomsByType} campus={w.campus} />}
        {w.programsByFaculty && <FacultyDonut rows={w.programsByFaculty} />}
        <PulseStack widgets={w} />
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <InboxPanel widgets={w} />
        {w.upcomingEvents && <EventsPanel events={w.upcomingEvents} />}
        {w.activity && <ActivityPanel entries={w.activity} />}
      </div>
    </div>
  );
}
