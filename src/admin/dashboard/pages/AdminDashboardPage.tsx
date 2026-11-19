import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Bell, BookOpen, Bus, CalendarDays, CheckCircle2, Clock3, GraduationCap, Layers3, Library, ShieldCheck, Users, Wallet, Zap, Building2, ClipboardList, School, BriefcaseBusiness, Landmark, BedDouble, FileText, UserPlus, ChartNoAxesCombined } from 'lucide-react';
import { Link } from 'react-router-dom';
import { canAccessAdminPath, getActiveAdminRole } from '@/admin/access/adminAccess';
import { Card, CardContent } from '@/components/ui/card';
import campusHero from '@/assets/campus-hero.png';

const applications = [
  { title: 'Academic Management', subtitle: 'University structure & academics', description: 'Manage faculties, programmes, curriculum, sessions and class scheduling.', href: '/admin/campus-erp', icon: School, tag: 'Academics' },
  { title: 'Campus Administration', subtitle: 'Facilities & operations', description: 'Manage buildings, rooms, assets, maintenance and campus services.', href: '/admin/administration', icon: Building2, tag: 'Operations' },
  { title: 'Library Management', subtitle: 'Library services & collections', description: 'Manage catalogues, circulation, members, fines and acquisitions.', href: '/admin/library', icon: Library, tag: 'Library' },
  { title: 'Hostel Management', subtitle: 'Residential life', description: 'Manage hostels, rooms, residents, complaints and accommodation.', href: '/admin/hostel', icon: BedDouble, tag: 'Student services' },
  { title: 'Transport Management', subtitle: 'Fleet & student mobility', description: 'Manage vehicles, routes, stops, assignments and maintenance.', href: '/admin/transport', icon: Bus, tag: 'Student services' },
  { title: 'HRMS', subtitle: 'Human resources', description: 'Manage employees, recruitment, attendance, leave and payroll.', href: '/admin/hrms', icon: BriefcaseBusiness, tag: 'People' },
  { title: 'Finance', subtitle: 'Financial management', description: 'Manage fees, vouchers, payments, expenses and accounting.', href: '/admin/finance', icon: Landmark, tag: 'Finance' },
  { title: 'Student Information System', subtitle: 'Student lifecycle & records', description: 'Manage student records, enrollment, academic history and progression.', href: '/admin/sis', icon: ClipboardList, tag: 'Students' },
  { title: 'Student Portal & LMS', subtitle: 'Student learning workspace', description: 'Manage learning activity, assignments, attendance and results.', href: '/admin/student-lms', icon: GraduationCap, tag: 'Portals' },
  { title: 'Teacher Portal & LMS', subtitle: 'Teaching workspace', description: 'Manage teaching assignments, rosters, attendance and assessments.', href: '/admin/teacher-lms', icon: Users, tag: 'Portals' },
];

const events = [
  { day: '20', month: 'NOV', title: 'Midterm Examination', detail: 'Undergraduate programmes', type: 'Examination', tone: 'lime' },
  { day: '24', month: 'NOV', title: 'Faculty Meeting', detail: 'Main Conference Hall', type: 'Meeting', tone: 'blue' },
  { day: '28', month: 'NOV', title: 'Admission Review', detail: 'Fall 2026 intake', type: 'Admissions', tone: 'violet' },
];

const activities = [
  { icon: FileText, title: 'Admission application submitted', detail: 'Admissions workspace', time: 'Recent activity' },
  { icon: GraduationCap, title: 'Student enrollment workflow', detail: 'Student Information System', time: 'Recent activity' },
  { icon: Layers3, title: 'Course catalogue workspace', detail: 'Academic Management', time: 'Recent activity' },
  { icon: Wallet, title: 'Finance workspace updated', detail: 'Finance Management', time: 'Recent activity' },
];

function useLiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function AdminDashboardPage() {
  const role = getActiveAdminRole();
  const now = useLiveClock();
  const visibleApplications = useMemo(() => applications.filter((item) => canAccessAdminPath(item.href, 'view', role)), [role]);
  const time = new Intl.DateTimeFormat('en-PK', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).format(now);
  const date = new Intl.DateTimeFormat('en-PK', { timeZone: 'Asia/Karachi', weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }).format(now);
  const greeting = new Intl.DateTimeFormat('en-PK', { timeZone: 'Asia/Karachi', hour: 'numeric', hour12: false }).format(now);
  const greetingText = Number(greeting) < 12 ? 'Good morning' : Number(greeting) < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="min-w-0 space-y-5 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">NorthBridge University</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Home Workspace</h1><p className="mt-1 text-sm text-slate-500">Your university operations, all in one place.</p></div>
        <div className="flex flex-wrap gap-2"><Link to="/admin/reports" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-800"><ChartNoAxesCombined className="size-4"/> View reports</Link><Link to="/admin/sis" className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-lime-300"><UserPlus className="size-4"/> Student records</Link></div>
      </div>

      <section className="relative isolate min-h-[280px] overflow-hidden rounded-[26px] bg-[#073b35] shadow-sm sm:min-h-[290px]">
        <img src={campusHero} alt="NorthBridge University campus" className="absolute inset-0 -z-20 h-full w-full object-cover object-center" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#042d2b]/95 via-[#063c35]/75 to-[#052d2a]/25" />
        <div className="grid min-h-[280px] items-center gap-6 p-6 sm:min-h-[290px] sm:p-8 lg:grid-cols-[1fr_auto] lg:p-10">
          <div className="max-w-xl text-white"><p className="text-sm font-medium text-white/80">{greetingText}, welcome back</p><h2 className="mt-3 text-3xl font-black leading-tight tracking-tight sm:text-4xl">Welcome to <span className="text-lime-300">NorthBridge University</span></h2><p className="mt-3 max-w-lg text-sm leading-6 text-white/80 sm:text-base">Oversee university operations, manage academic activities, and keep your campus moving forward.</p><Link to="/admin/campus-erp" className="mt-6 inline-flex items-center gap-2 rounded-full bg-lime-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-lime-300">Explore academic workspace <ArrowRight className="size-4"/></Link></div>
          <div className="w-full rounded-2xl border border-white/20 bg-[#062c29]/75 p-5 text-white shadow-2xl backdrop-blur-md sm:min-w-[300px] lg:w-[330px]"><div className="flex items-center justify-between"><div className="flex items-center gap-2 text-sm font-semibold"><span className="grid size-9 place-items-center rounded-full bg-lime-300 text-emerald-950"><Clock3 className="size-5"/></span><span>Live campus clock</span></div><span className="size-2 rounded-full bg-lime-300 shadow-[0_0_0_5px_rgba(190,242,100,.12)]"/></div><p className="mt-4 text-3xl font-extrabold tabular-nums tracking-tight sm:text-[2.1rem]">{time}</p><p className="mt-2 text-sm text-white/75">{date}</p><div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3 text-xs text-white/70"><span>Local campus time</span><span>Asia/Karachi · PKT</span></div></div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[{ label: 'Available workspaces', value: String(visibleApplications.length), note: 'Based on your access', icon: Layers3, color: 'bg-lime-50 text-lime-700' }, { label: 'University modules', value: String(applications.length), note: 'Registered in workspace', icon: Building2, color: 'bg-emerald-50 text-emerald-700' }, { label: 'Upcoming events', value: String(events.length), note: 'Sample planning items', icon: CalendarDays, color: 'bg-emerald-50 text-emerald-700' }, { label: 'Access role', value: role.replaceAll('_', ' '), note: 'Current workspace role', icon: ShieldCheck, color: 'bg-lime-50 text-lime-700' }].map((metric) => { const Icon = metric.icon; return <Card key={metric.label} className="rounded-2xl border-slate-200 shadow-sm"><CardContent className="flex items-center gap-3 p-4"><span className={`grid size-11 shrink-0 place-items-center rounded-xl ${metric.color}`}><Icon className="size-5"/></span><div className="min-w-0"><p className="text-xs font-medium text-slate-500">{metric.label}</p><p className="mt-0.5 truncate text-xl font-extrabold capitalize tracking-tight text-slate-900">{metric.value}</p><p className="mt-0.5 text-[11px] text-slate-400">{metric.note}</p></div></CardContent></Card>; })}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.35fr_.9fr_.9fr]">
        <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm"><CardContent className="p-5"><div className="flex items-center justify-between gap-3"><div><div className="flex items-center gap-2"><ChartNoAxesCombined className="size-5 text-emerald-700"/><h3 className="font-bold text-slate-900">University overview</h3></div><p className="mt-1 text-xs text-slate-500">Quick access to your operational areas</p></div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">Workspace</span></div><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">{visibleApplications.slice(0,6).map((app) => { const Icon = app.icon; return <Link key={app.href} to={app.href} className="group rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition hover:border-emerald-200 hover:bg-emerald-50"><span className="grid size-9 place-items-center rounded-lg bg-white text-emerald-700 shadow-sm"><Icon className="size-4"/></span><p className="mt-3 text-xs font-bold text-slate-800">{app.title}</p><p className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-500">{app.subtitle}</p></Link>; })}</div></CardContent></Card>

        <Card className="rounded-2xl border-slate-200 shadow-sm"><CardContent className="p-5"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><CalendarDays className="size-5 text-emerald-700"/><h3 className="font-bold text-slate-900">Upcoming events</h3></div><span className="text-[10px] font-semibold text-slate-400">NOV 2026</span></div><div className="mt-4 space-y-3">{events.map((event) => <div key={event.title} className="flex gap-3"><div className="grid h-12 w-12 shrink-0 place-content-center rounded-xl bg-slate-50 text-center"><span className="text-[9px] font-bold text-slate-400">{event.month}</span><span className="text-lg font-extrabold leading-5 text-slate-800">{event.day}</span></div><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-slate-800">{event.title}</p><p className="mt-1 truncate text-[11px] text-slate-500">{event.detail}</p><span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold ${event.tone === 'lime' ? 'bg-lime-100 text-lime-800' : event.tone === 'blue' ? 'bg-blue-100 text-emerald-700' : 'bg-violet-100 text-lime-700'}`}>{event.type}</span></div></div>)}</div><p className="mt-4 border-t border-slate-100 pt-3 text-[10px] text-slate-400">Illustrative events · connect the calendar for live schedules.</p></CardContent></Card>

        <Card className="rounded-2xl border-slate-200 shadow-sm"><CardContent className="p-5"><div className="flex items-center gap-2"><Zap className="size-5 text-emerald-700"/><h3 className="font-bold text-slate-900">Quick actions</h3></div><div className="mt-4 grid grid-cols-2 gap-2">{[{ label: 'Student records', href: '/admin/sis/student-records', icon: Users }, { label: 'Admissions', href: '/admin/campus-erp', icon: FileText }, { label: 'Create course', href: '/admin/campus-erp', icon: BookOpen }, { label: 'Finance', href: '/admin/finance', icon: Wallet }, { label: 'HRMS', href: '/admin/hrms', icon: BriefcaseBusiness }, { label: 'Access control', href: '/admin/access-control', icon: ShieldCheck }].map((action) => { const Icon = action.icon; return <Link key={action.label} to={action.href} className="flex min-h-[76px] flex-col items-start justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 text-left transition hover:border-emerald-200 hover:bg-emerald-50"><Icon className="size-5 text-emerald-700"/><span className="text-[11px] font-bold text-slate-700">{action.label}</span></Link>; })}</div></CardContent></Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_1.15fr]">
        <Card className="rounded-2xl border-slate-200 shadow-sm"><CardContent className="p-5"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><Bell className="size-5 text-emerald-700"/><h3 className="font-bold text-slate-900">Workspace activity</h3></div><span className="text-[10px] text-slate-400">Activity preview</span></div><div className="mt-4 divide-y divide-slate-100">{activities.map((activity) => { const Icon = activity.icon; return <div key={activity.title} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700"><Icon className="size-4"/></span><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-slate-800">{activity.title}</p><p className="mt-0.5 text-[11px] text-slate-500">{activity.detail}</p></div><span className="shrink-0 text-[10px] text-slate-400">{activity.time}</span></div>; })}</div><p className="mt-3 border-t border-slate-100 pt-3 text-[10px] text-slate-400">Preview content only. Connect the activity feed API for live audit events.</p></CardContent></Card>

        <div className="grid gap-4 sm:grid-cols-[1.2fr_.8fr]"><div className="relative min-h-[230px] overflow-hidden rounded-2xl bg-slate-900 shadow-sm"><img src={campusHero} alt="University campus at sunset" className="absolute inset-0 h-full w-full object-cover opacity-80"/><div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/10 to-transparent"/><div className="absolute bottom-0 p-5 text-white"><span className="text-[10px] font-bold uppercase tracking-[0.18em] text-lime-300">Discover NorthBridge</span><h3 className="mt-2 text-xl font-extrabold">Campus at a glance</h3><p className="mt-1 max-w-sm text-xs leading-5 text-white/75">A connected campus for learning, research and student life.</p></div></div><Card className="rounded-2xl border-slate-200 shadow-sm"><CardContent className="flex h-full flex-col p-5"><div className="flex items-center gap-2"><CheckCircle2 className="size-5 text-emerald-700"/><h3 className="font-bold text-slate-900">System status</h3></div><div className="mt-4 rounded-xl bg-amber-50 p-3"><p className="text-xs font-bold text-amber-800">Live health checks unavailable</p><p className="mt-1 text-[11px] leading-5 text-amber-700">Connect backend monitoring to display verified server and database status.</p></div><div className="mt-auto pt-4 text-[10px] text-slate-400">No simulated uptime metrics are shown.</div></CardContent></Card></div>
      </section>

      <section className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 sm:flex sm:items-center sm:justify-between"><div><p className="text-sm font-bold text-emerald-950">Your workspace, your university.</p><p className="mt-1 text-xs text-emerald-800/80">Open a module to continue managing campus operations.</p></div><Link to="/admin" className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-emerald-800 hover:text-emerald-950 sm:mt-0">All workspaces <ArrowUpRight className="size-4"/></Link></section>
    </div>
  );
}
