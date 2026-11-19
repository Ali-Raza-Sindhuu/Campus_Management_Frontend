import { Link } from 'react-router-dom';
import { ArrowUpRight, BriefcaseBusiness, CalendarCheck, FileBarChart2, Users, Wallet, FileText, Target, GraduationCap, UserRound } from 'lucide-react';

const modules = [
  { title: 'Employee Management', slug: 'employees', description: 'Employee directory, profiles, onboarding, designations, documents and reporting hierarchy.', pages: 8, icon: UserRound, metric: '1,284 sample employee records', tint: 'bg-emerald-50 text-emerald-700', first: 'employee-directory' },
  { title: 'Recruitment & Selection', slug: 'recruitment', description: 'Hiring requisitions, candidate screening, interviews, selection and offers.', pages: 12, icon: Users, metric: '18 open requisitions', tint: 'bg-emerald-50 text-emerald-700', first: 'eligibility-screening' },
  { title: 'Faculty Management', slug: 'faculty', description: 'Faculty directory, qualifications, research, teaching assignments and workload.', pages: 9, icon: GraduationCap, metric: '146 faculty records', tint: 'bg-lime-50 text-lime-700', first: 'faculty-directory' },
  { title: 'Attendance & Leave', slug: 'attendance', description: 'Daily attendance, shifts, leave policies, balances and regularization.', pages: 10, icon: CalendarCheck, metric: '92.4% attendance', tint: 'bg-emerald-50 text-emerald-700', first: 'attendance-dashboard' },
  { title: 'Payroll & Compensation', slug: 'payroll', description: 'Payroll runs, compensation, salary structures, payslips and statutory settings.', pages: 10, icon: Wallet, metric: 'PKR 28.6M sample payroll', tint: 'bg-amber-50 text-amber-700', first: 'payroll-dashboard' },
  { title: 'Contracts & Service', slug: 'contracts', description: 'Employment contracts, renewals, probation and service history.', pages: 10, icon: FileText, metric: '24 renewals due', tint: 'bg-emerald-50 text-emerald-700', first: 'contracts-dashboard' },
  { title: 'Performance Management', slug: 'performance', description: 'Performance cycles, reviews, goals, competencies and development plans.', pages: 10, icon: Target, metric: '76% review completion', tint: 'bg-lime-50 text-lime-700', first: 'performance-dashboard' },
  { title: 'Reports & Settings', slug: 'reports-settings', description: 'HR reports, report builder, scheduled reports, roles and organization settings.', pages: 10, icon: FileBarChart2, metric: '10 report and settings screens', tint: 'bg-slate-100 text-slate-700', first: 'reports-dashboard' },
];

export function HRMSDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Human Resource Management</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">HRMS Workspace</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">A separate HR workspace inside the NorthBridge frontend. All records and figures are illustrative local demo data.</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"><span className="size-2 rounded-full bg-emerald-500" /> Static demo workspace</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[['Employees','1,284','Across academic and administrative teams'],['Faculty members','146','Academic staff directory'],['Open requisitions','18','Recruitment pipeline'],['Pending HR actions','32','Leave, contracts and reviews']].map(([label,value,note]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold text-slate-900">{value}</p><p className="mt-2 text-xs text-slate-400">{note}</p></div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {modules.map((module) => {
          const Icon = module.icon;
          return <article key={module.slug} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between gap-3"><span className={`grid size-11 place-items-center rounded-xl ${module.tint}`}><Icon className="size-5" /></span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{module.pages} screens</span></div>
            <h2 className="mt-4 text-base font-bold text-slate-900">{module.title}</h2>
            <p className="mt-2 min-h-10 text-sm leading-6 text-slate-500">{module.description}</p>
            <p className="mt-4 text-xs font-semibold text-emerald-700">{module.metric}</p>
            <Link to={`/admin/hrms/${module.slug}/${module.first}`} className="mt-5 inline-flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50">Open module <ArrowUpRight className="size-4" /></Link>
          </article>;
        })}
      </div>
    </div>
  );
}
