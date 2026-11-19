import { Link } from 'react-router-dom';
import { useAppSelector } from '@/apps/campus-erp/store';
import { ArrowUpRight, Users, UserPlus, GraduationCap, FileCheck, Activity, CalendarDays, ShieldCheck, FileText, Award, Settings2 } from 'lucide-react';

const modules = [
  { slug: 'student-records', title: 'Student Records', description: 'Central student directory, profiles, identifiers, contact details and student status.', screens: 6, icon: Users, metric: 'Operational · directory and profile management', first: 'directory' },
  { slug: 'enrollment', title: 'Enrollment & Registration', description: 'Manage semester registration, course enrollment, add/drop requests and enrollment verification.', screens: 6, icon: UserPlus, metric: 'Registration lifecycle', first: 'registration' },
  { slug: 'academic-records', title: 'Academic Records', description: 'Maintain student academic history, transcripts, grades, credit completion and GPA records.', screens: 7, icon: GraduationCap, metric: 'Academic history and transcripts', first: 'transcripts' },
  { slug: 'student-progression', title: 'Student Progression', description: 'Review CGPA-based academic standing, probation and controlled student lifecycle decisions.', screens: 6, icon: Activity, metric: 'Academic standing and progression reviews', first: 'progression' },
  { slug: 'attendance', title: 'Student Attendance', description: 'Review student attendance, low-attendance cases, exemptions and correction requests.', screens: 5, icon: CalendarDays, metric: 'Attendance oversight', first: 'attendance-overview' },
  { slug: 'documents', title: 'Documents & Verification', description: 'Manage student documents, identity verification, certificates and record completion.', screens: 5, icon: FileCheck, metric: 'Document compliance', first: 'document-review' },
  { slug: 'discipline', title: 'Discipline & Conduct', description: 'Record conduct cases, disciplinary actions, appeals and case resolution.', screens: 4, icon: ShieldCheck, metric: 'Conduct case management', first: 'case-register' },
  { slug: 'graduation', title: 'Graduation & Clearance', description: 'Check degree completion, graduation eligibility, departmental clearance and awards.', screens: 5, icon: Award, metric: 'Completion and clearance', first: 'eligibility' },
  { slug: 'reports-settings', title: 'Reports & Settings', description: 'Student analytics, cohort reports, identifier policies, status rules and SIS configuration.', screens: 5, icon: FileText, metric: 'Reporting and configuration', first: 'reports-dashboard' },
];

export function SISDashboardPage() {
  const records = useAppSelector((state) => state.sisRecords.records);
  const applications = useAppSelector((state) => state.admissionManagement.applications);
  const pendingDocumentReviews = useAppSelector((state) => state.sisOperations.documents.filter((document) => document.status === 'Pending').length);
  const openConductCases = useAppSelector((state) => state.sisOperations.disciplineCases.filter((item) => ['Open', 'Under Review'].includes(item.status)).length);
  const pendingConversion = applications.filter((application) => application.applicationStatus === 'Enrolled' && !records.some((record) => record.sourceApplicationId === application.id)).length;
  const stats = [
    ['Total student records', String(records.length), 'Operational SIS records'],
    ['Currently enrolled', String(records.filter((record) => record.status === 'Active').length), 'Active student records'],
    ['Pending admission conversion', String(pendingConversion), 'Accepted applicants not yet converted'],
    ['Items requiring review', String(pendingDocumentReviews + openConductCases), `${pendingDocumentReviews} documents · ${openConductCases} conduct cases`],
  ];
  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Student Information System</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">SIS Workspace</h1><p className="mt-1 max-w-3xl text-sm text-slate-500">A dedicated administration workspace for the complete student lifecycle, from registration and academic records to progression and graduation.</p></div>
      <span className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800"><span className="size-2 rounded-full bg-amber-500" />SIS Core · 9 modules</span>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([label,value,note])=><div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold text-slate-900">{value}</p><p className="mt-2 text-xs text-slate-400">{note}</p></div>)}</div>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{modules.map((module)=>{const Icon=module.icon;return <article key={module.slug} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-start justify-between gap-3"><span className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Icon className="size-5"/></span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{['student-records','enrollment','academic-records','student-progression','attendance','documents','discipline','graduation','reports-settings'].includes(module.slug) ? 'Operational' : `${module.screens} screens planned`}</span></div><h2 className="mt-4 text-base font-bold text-slate-900">{module.title}</h2><p className="mt-2 min-h-10 text-sm leading-6 text-slate-500">{module.description}</p><p className="mt-4 text-xs font-semibold text-emerald-700">{module.metric}</p><Link to={`/admin/sis/${module.slug}`} className="mt-5 inline-flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50">Open module <ArrowUpRight className="size-4"/></Link></article>})}</div>
    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 px-5 py-4 text-xs leading-5 text-emerald-900">SIS owns the student master record and lifecycle. Academic Management supplies institutional structure, programs, sessions and sections; Admission supplies accepted applicants; Student Portal consumes approved student profile and academic data. These integrations must use shared identifiers and validated APIs, not duplicate student records.</div>
  </div>;
}
