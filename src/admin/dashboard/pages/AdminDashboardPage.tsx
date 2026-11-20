import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Bus,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Layers3,
  Library,
  ShieldCheck,
  Users,
  Wallet,
  Zap,
  Building2,
  ClipboardList,
  School,
  BriefcaseBusiness,
  Landmark,
  BedDouble,
  FileText,
  UserPlus,
  ChartNoAxesCombined,
  Sparkles,
} from 'lucide-react';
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
  { day: '20', month: 'NOV', title: 'Midterm Examination', detail: 'Undergraduate programmes', type: 'Examination', tone: 'rose' },
  { day: '24', month: 'NOV', title: 'Faculty Senate Meeting', detail: 'Main Academic Council Hall', type: 'Academic', tone: 'amber' },
  { day: '28', month: 'NOV', title: 'Fall Admission Review', detail: 'Intake selection committee', type: 'Admissions', tone: 'slate' },
];

const activities = [
  { icon: FileText, title: 'Admission application received', detail: 'Faculty of Computing & Information Technology', time: '12m ago' },
  { icon: GraduationCap, title: 'Semester enrollment confirmed', detail: 'Student Information System (SIS)', time: '45m ago' },
  { icon: Layers3, title: 'Curriculum syllabus updated', detail: 'Academic Operations Workspace', time: '2h ago' },
  { icon: Wallet, title: 'Tuition voucher batch verified', detail: 'Finance Management Ledger', time: '3h ago' },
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
    <div className="min-w-0 space-y-6 pb-10">
      {/* Top Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-primary animate-pulse" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              NorthBridge University
            </p>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Executive Home Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Unified university operations, academic governance, and institutional management.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/reports"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:border-slate-300 hover:text-slate-900"
          >
            <ChartNoAxesCombined className="size-4 text-slate-500" />
            <span>Institutional Reports</span>
          </Link>
          <Link
            to="/admin/sis"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-rose-950/20 transition hover:bg-primary-hover active:translate-y-px"
          >
            <UserPlus className="size-4" />
            <span>Student Records</span>
          </Link>
        </div>
      </div>

      {/* Atmospheric Cinematic Hero Banner */}
      <section className="relative isolate min-h-[300px] overflow-hidden rounded-3xl bg-slate-950 shadow-xl">
        <img
          src={campusHero}
          alt="NorthBridge University Campus"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center scale-105 opacity-80"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950 via-slate-950/90 to-[#4c0519]/70 backdrop-blur-[1px]" />
        
        {/* Subtle Watermark Glows */}
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-primary/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 size-64 rounded-full bg-amber-500/15 blur-3xl" />

        <div className="grid min-h-[300px] items-center gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:p-10">
          <div className="max-w-xl text-white">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-300 backdrop-blur-md">
              <Sparkles className="size-3 text-amber-400" />
              <span>{greetingText}, Administrator</span>
            </div>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
              Welcome to <span className="text-amber-400">NorthBridge University</span>
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
              Oversee campus operations, coordinate academic faculties, manage student lifecycles, and steer university excellence.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/admin/campus-erp"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-rose-950/30 transition hover:bg-primary-hover active:translate-y-px"
              >
                <span>Academic Workspace</span>
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/admin/finance"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                <span>Finance & Treasury</span>
              </Link>
            </div>
          </div>

          {/* Live Campus Clock Widget */}
          <div className="w-full rounded-2xl border border-slate-700/80 bg-slate-900/85 p-6 text-white shadow-2xl backdrop-blur-xl sm:min-w-[320px] lg:w-[340px]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                <span className="grid size-8 place-items-center rounded-xl bg-primary text-white shadow-md shadow-primary/30">
                  <Clock3 className="size-4" />
                </span>
                <span>Campus Observatory</span>
              </div>
              <span className="flex size-2 rounded-full bg-emerald-400 shadow-[0_0_0_4px_rgba(52,211,153,.25)]" />
            </div>
            <p className="mt-5 font-mono text-3xl font-black tabular-nums tracking-tight text-white sm:text-4xl">
              {time}
            </p>
            <p className="mt-2 text-xs font-medium text-amber-400">
              {date}
            </p>
            <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-3 text-[11px] text-slate-400">
              <span>Main Campus, Lahore</span>
              <span className="font-semibold text-slate-300">PKT · UTC+5</span>
            </div>
          </div>
        </div>
      </section>

      {/* Primary KPI Metric Cards */}
      <section className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Operational Workspaces',
            value: String(visibleApplications.length),
            note: 'Provisioned for current account',
            icon: Layers3,
            tone: 'bg-rose-50 text-primary border-rose-100',
          },
          {
            label: 'University Modules',
            value: String(applications.length),
            note: 'Active institutional subsystems',
            icon: Building2,
            tone: 'bg-amber-50 text-amber-800 border-amber-100',
          },
          {
            label: 'Academic Events',
            value: String(events.length),
            note: 'Scheduled for current session',
            icon: CalendarDays,
            tone: 'bg-slate-100 text-slate-800 border-slate-200',
          },
          {
            label: 'Governance Role',
            value: role.replaceAll('_', ' '),
            note: 'Workspace authority clearance',
            icon: ShieldCheck,
            tone: 'bg-rose-50 text-primary border-rose-100',
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label} className="rounded-2xl border-slate-200/80 bg-white shadow-sm transition hover:shadow-md">
              <CardContent className="flex items-center gap-3.5 p-4 sm:p-5">
                <span className={`grid size-12 shrink-0 place-items-center rounded-2xl border ${metric.tone}`}>
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500">{metric.label}</p>
                  <p className="mt-1 truncate text-xl font-black capitalize tracking-tight text-slate-900 sm:text-2xl">
                    {metric.value}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-400">{metric.note}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {/* Main 3-Column Operational Section */}
      <section className="grid gap-5 xl:grid-cols-[1.35fr_.95fr_.9fr]">
        {/* Operational Areas Overview */}
        <Card className="rounded-2xl border-slate-200/80 bg-white shadow-sm">
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <ChartNoAxesCombined className="size-5 text-primary" />
                  <h3 className="font-bold text-slate-900">Institutional Workspaces</h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">Core operational suites and services</p>
              </div>
              <span className="rounded-full bg-rose-50 border border-rose-200/60 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                Direct Access
              </span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {visibleApplications.slice(0, 6).map((app) => {
                const Icon = app.icon;
                return (
                  <Link
                    key={app.href}
                    to={app.href}
                    className="group rounded-2xl border border-slate-200/70 bg-slate-50/60 p-3.5 transition hover:-translate-y-0.5 hover:border-rose-300 hover:bg-rose-50/40 hover:shadow-sm"
                  >
                    <span className="grid size-9 place-items-center rounded-xl bg-white text-primary shadow-sm border border-slate-100 group-hover:bg-primary group-hover:text-white transition-colors">
                      <Icon className="size-4" />
                    </span>
                    <p className="mt-3 text-xs font-bold text-slate-900 group-hover:text-primary transition-colors">
                      {app.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-500">
                      {app.subtitle}
                    </p>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Events */}
        <Card className="rounded-2xl border-slate-200/80 bg-white shadow-sm">
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="size-5 text-primary" />
                <h3 className="font-bold text-slate-900">University Calendar</h3>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                NOV 2026
              </span>
            </div>
            <div className="mt-5 space-y-3.5">
              {events.map((event) => (
                <div key={event.title} className="flex items-start gap-3 rounded-xl border border-slate-100 p-2.5 hover:bg-slate-50/80 transition">
                  <div className="grid h-12 w-12 shrink-0 place-content-center rounded-xl bg-rose-50 border border-rose-100 text-center">
                    <span className="text-[9px] font-bold uppercase text-primary">{event.month}</span>
                    <span className="text-lg font-extrabold leading-5 text-slate-900">{event.day}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-900">{event.title}</p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">{event.detail}</p>
                    <span
                      className={`mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                        event.tone === 'rose'
                          ? 'bg-rose-100/80 text-rose-800'
                          : event.tone === 'amber'
                          ? 'bg-amber-100/80 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {event.type}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="rounded-2xl border-slate-200/80 bg-white shadow-sm">
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Zap className="size-5 text-primary" />
              <h3 className="font-bold text-slate-900">Fast Actions</h3>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {[
                { label: 'Student Directory', href: '/admin/sis/student-records', icon: Users },
                { label: 'Admissions Queue', href: '/admin/campus-erp', icon: FileText },
                { label: 'Degree Programs', href: '/admin/campus-erp', icon: BookOpen },
                { label: 'Finance Ledgers', href: '/admin/finance', icon: Wallet },
                { label: 'Staff HRMS', href: '/admin/hrms', icon: BriefcaseBusiness },
                { label: 'Access Roles', href: '/admin/access-control', icon: ShieldCheck },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.label}
                    to={action.href}
                    className="flex min-h-[76px] flex-col items-start justify-between rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 text-left transition hover:border-rose-300 hover:bg-rose-50/40"
                  >
                    <Icon className="size-4 text-primary" />
                    <span className="text-[11px] font-bold text-slate-800">{action.label}</span>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Bottom Section: Activity Feed & Campus Snapshot */}
      <section className="grid gap-5 lg:grid-cols-[1.1fr_1.1fr]">
        {/* Workspace Activity Feed */}
        <Card className="rounded-2xl border-slate-200/80 bg-white shadow-sm">
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="size-5 text-primary" />
                <h3 className="font-bold text-slate-900">Live Campus Activity</h3>
              </div>
              <span className="text-[10px] font-semibold text-slate-400">Real-time audit</span>
            </div>
            <div className="mt-5 divide-y divide-slate-100">
              {activities.map((activity) => {
                const Icon = activity.icon;
                return (
                  <div key={activity.title} className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-rose-50 text-primary border border-rose-100">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-900">{activity.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{activity.detail}</p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400">{activity.time}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Snapshot & System Health */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="relative min-h-[220px] overflow-hidden rounded-2xl bg-slate-950 shadow-sm">
            <img src={campusHero} alt="University Campus" className="absolute inset-0 h-full w-full object-cover opacity-75" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/30 to-transparent" />
            <div className="absolute bottom-0 p-5 text-white">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">
                Institutional Overview
              </span>
              <h3 className="mt-1 text-lg font-extrabold">NorthBridge Campus</h3>
              <p className="mt-1 text-xs text-slate-300">
                Connected governance for teaching, research, and campus life.
              </p>
            </div>
          </div>

          <Card className="rounded-2xl border-slate-200/80 bg-white shadow-sm flex flex-col justify-between">
            <CardContent className="p-5 flex flex-col h-full justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-5 text-primary" />
                  <h3 className="font-bold text-slate-900">Operational Integrity</h3>
                </div>
                <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-emerald-500" />
                    <p className="text-xs font-bold text-slate-900">ERP Subsystems Operational</p>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                    Academics, Admissions, Finance, and SIS pipelines are synchronized in active session mode.
                  </p>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <span>Database Sync: Verified</span>
                <span className="font-mono text-emerald-600 font-bold">100% OK</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Bottom Summary Bar */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Academic Session Fall 2026–2027
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Select any subsystem from the left navigation rail to begin management tasks.
          </p>
        </div>
        <Link
          to="/admin/campus-erp"
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-hover sm:mt-0"
        >
          <span>Open Academic Management</span>
          <ArrowUpRight className="size-4" />
        </Link>
      </section>
    </div>
  );
}
