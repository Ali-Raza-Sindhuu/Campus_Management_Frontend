import { Link } from 'react-router-dom';
import { useAppSelector } from '@/apps/campus-erp/store';
import {
  ArrowUpRight,
  Users,
  UserPlus,
  GraduationCap,
  FileCheck,
  Activity,
  CalendarDays,
  ShieldCheck,
  FileText,
  Award,
  Sparkles,
} from 'lucide-react';

const modules = [
  { slug: 'student-records', title: 'Student Records', description: 'Central student directory, profiles, identifiers, contact details and student status.', screens: 6, icon: Users, metric: 'Operational · Directory & profiles', first: 'directory' },
  { slug: 'enrollment', title: 'Enrollment & Registration', description: 'Manage semester registration, course enrollment, add/drop requests and enrollment verification.', screens: 6, icon: UserPlus, metric: 'Registration lifecycle', first: 'registration' },
  { slug: 'academic-records', title: 'Academic Records', description: 'Maintain student academic history, transcripts, grades, credit completion and GPA records.', screens: 7, icon: GraduationCap, metric: 'Transcripts & grade records', first: 'transcripts' },
  { slug: 'student-progression', title: 'Student Progression', description: 'Review CGPA-based academic standing, probation and controlled student lifecycle decisions.', screens: 6, icon: Activity, metric: 'Academic standing reviews', first: 'progression' },
  { slug: 'attendance', title: 'Student Attendance', description: 'Review student attendance, low-attendance cases, exemptions and correction requests.', screens: 5, icon: CalendarDays, metric: 'Attendance oversight', first: 'attendance-overview' },
  { slug: 'documents', title: 'Documents & Verification', description: 'Manage student documents, identity verification, certificates and record completion.', screens: 5, icon: FileCheck, metric: 'Document compliance', first: 'document-review' },
  { slug: 'discipline', title: 'Discipline & Conduct', description: 'Record conduct cases, disciplinary actions, appeals and case resolution.', screens: 4, icon: ShieldCheck, metric: 'Conduct case register', first: 'case-register' },
  { slug: 'graduation', title: 'Graduation & Clearance', description: 'Check degree completion, graduation eligibility, departmental clearance and awards.', screens: 5, icon: Award, metric: 'Degree audit & clearance', first: 'eligibility' },
  { slug: 'reports-settings', title: 'Reports & Settings', description: 'Student analytics, cohort reports, identifier policies, status rules and SIS configuration.', screens: 5, icon: FileText, metric: 'SIS analytics & policies', first: 'reports-dashboard' },
];

export function SISDashboardPage() {
  const records = useAppSelector((state) => state.sisRecords.records);
  const applications = useAppSelector((state) => state.admissionManagement.applications);
  const pendingDocumentReviews = useAppSelector((state) => state.sisOperations.documents.filter((document) => document.status === 'Pending').length);
  const openConductCases = useAppSelector((state) => state.sisOperations.disciplineCases.filter((item) => ['Open', 'Under Review'].includes(item.status)).length);
  const pendingConversion = applications.filter((application) => application.applicationStatus === 'Enrolled' && !records.some((record) => record.sourceApplicationId === application.id)).length;
  
  const stats = [
    { label: 'Total Student Records', value: String(records.length), note: 'Master student database', tone: 'bg-rose-50 text-primary border-rose-100' },
    { label: 'Currently Enrolled', value: String(records.filter((record) => record.status === 'Active').length), note: 'Active semester enrollment', tone: 'bg-amber-50 text-amber-800 border-amber-100' },
    { label: 'Pending Conversion', value: String(pendingConversion), note: 'Approved admissions awaiting enrollment', tone: 'bg-blue-50 text-blue-700 border-blue-100' },
    { label: 'Items Requiring Review', value: String(pendingDocumentReviews + openConductCases), note: `${pendingDocumentReviews} docs · ${openConductCases} conduct cases`, tone: 'bg-slate-100 text-slate-800 border-slate-200' },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-primary" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Student Information System
            </p>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            SIS Executive Workspace
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            Lifecycle student management: admission matriculation, semester registration, academic progression, and degree clearance.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-300/60 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-900 shadow-xs">
          <Sparkles className="size-3 text-amber-600" />
          <span>SIS Core · 9 Subsystems</span>
        </span>
      </div>

      {/* KPI Stats */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md">
            <p className="text-xs font-semibold text-slate-500">{stat.label}</p>
            <p className="mt-2 text-3xl font-black text-slate-900">{stat.value}</p>
            <p className="mt-1 text-[11px] text-slate-400">{stat.note}</p>
          </div>
        ))}
      </div>

      {/* Modules Grid */}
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
                  <span className="grid size-11 place-items-center rounded-2xl bg-rose-50 text-primary border border-rose-100">
                    <Icon className="size-5" />
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    Operational
                  </span>
                </div>
                <h2 className="mt-4 text-base font-bold text-slate-900">{module.title}</h2>
                <p className="mt-1.5 min-h-10 text-xs leading-5 text-slate-500">{module.description}</p>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-3 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-primary">{module.metric}</span>
                <Link
                  to={`/admin/sis/${module.slug}`}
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

      {/* Footer Info Notice */}
      <div className="rounded-2xl border border-rose-200/60 bg-rose-50/50 p-4 text-xs leading-relaxed text-slate-700">
        <strong className="text-primary font-bold">Institutional Data Policy: </strong>
        SIS holds the verified student master records. Academic Management provides departmental curricula, cohorts, and course catalog; Admissions supplies accepted applicants; Student & Teacher Portals consume approved student profiles. All modules synchronize on university candidate ID keys.
      </div>
    </div>
  );
}
