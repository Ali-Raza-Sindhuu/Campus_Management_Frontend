import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarCheck,
  FileBarChart2,
  Users,
  Wallet,
  FileText,
  Target,
  GraduationCap,
  UserRound,
  Sparkles,
} from 'lucide-react';

const modules = [
  { title: 'Employee Management', slug: 'employees', description: 'Employee directory, profiles, onboarding, designations, documents and reporting hierarchy.', pages: 8, icon: UserRound, metric: '1,284 employee records', tint: 'bg-rose-50 text-primary border-rose-100', first: 'employee-directory' },
  { title: 'Recruitment & Selection', slug: 'recruitment', description: 'Hiring requisitions, candidate screening, interviews, selection and offers.', pages: 12, icon: Users, metric: '18 active requisitions', tint: 'bg-amber-50 text-amber-800 border-amber-100', first: 'eligibility-screening' },
  { title: 'Faculty Management', slug: 'faculty', description: 'Faculty directory, qualifications, research, teaching assignments and workload.', pages: 9, icon: GraduationCap, metric: '146 faculty profiles', tint: 'bg-rose-50 text-primary border-rose-100', first: 'faculty-directory' },
  { title: 'Attendance & Leave', slug: 'attendance', description: 'Daily attendance, shifts, leave policies, balances and regularization.', pages: 10, icon: CalendarCheck, metric: '92.4% avg. attendance', tint: 'bg-blue-50 text-blue-700 border-blue-100', first: 'attendance-dashboard' },
  { title: 'Payroll & Compensation', slug: 'payroll', description: 'Payroll runs, compensation, salary structures, payslips and statutory settings.', pages: 10, icon: Wallet, metric: 'PKR 28.6M monthly payroll', tint: 'bg-amber-50 text-amber-800 border-amber-100', first: 'payroll-dashboard' },
  { title: 'Contracts & Service', slug: 'contracts', description: 'Employment contracts, renewals, probation and service history.', pages: 10, icon: FileText, metric: '24 renewals scheduled', tint: 'bg-slate-100 text-slate-800 border-slate-200', first: 'contracts-dashboard' },
  { title: 'Performance Management', slug: 'performance', description: 'Performance cycles, reviews, goals, competencies and development plans.', pages: 10, icon: Target, metric: '76% review completion', tint: 'bg-rose-50 text-primary border-rose-100', first: 'performance-dashboard' },
  { title: 'Reports & Settings', slug: 'reports-settings', description: 'HR reports, report builder, scheduled reports, roles and organization settings.', pages: 10, icon: FileBarChart2, metric: 'Analytics & governance', tint: 'bg-slate-100 text-slate-700 border-slate-200', first: 'reports-dashboard' },
];

export function HRMSDashboardPage() {
  const stats = [
    { label: 'Total Employees', value: '1,284', note: 'Academic & administrative staff' },
    { label: 'Faculty Members', value: '146', note: 'Professors & teaching fellows' },
    { label: 'Open Requisitions', value: '18', note: 'Active hiring pipeline' },
    { label: 'Pending HR Actions', value: '32', note: 'Leave, probation & renewals' },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-primary" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Human Resource Management
            </p>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            HRMS Workspace
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Institutional personnel management, staff payroll, recruitment pipeline, and performance appraisal.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-900 shadow-xs">
          <Sparkles className="size-3 text-amber-600" />
          <span>8 HR Subsystems Active</span>
        </span>
      </div>

      {/* Stats */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md">
            <p className="text-xs font-semibold text-slate-500">{stat.label}</p>
            <p className="mt-2 text-3xl font-black text-slate-900">{stat.value}</p>
            <p className="mt-1 text-[11px] text-slate-400">{stat.note}</p>
          </div>
        ))}
      </div>

      {/* Modules */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {modules.map((module) => {
          const Icon = module.icon;
          return (
            <article
              key={module.slug}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className={`grid size-11 place-items-center rounded-2xl border ${module.tint}`}>
                    <Icon className="size-5" />
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">
                    {module.pages} screens
                  </span>
                </div>
                <h2 className="mt-4 text-base font-bold text-slate-900">{module.title}</h2>
                <p className="mt-1.5 min-h-10 text-xs leading-5 text-slate-500">{module.description}</p>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-3 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-primary">{module.metric}</span>
                <Link
                  to={`/admin/hrms/${module.slug}/${module.first}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-primary"
                >
                  <span>Open</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
