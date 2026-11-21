import { BookOpen, ClipboardCheck, Library, CalendarCheck, BarChart3, CalendarDays, CreditCard, Users, UserRound, FileText, Award, MessageSquare, LayoutDashboard, ArrowUpRight, Activity, CheckCircle2, Search, Plus, Pencil, Trash2, Download, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';

type ModuleInfo = {
  key: string;
  title: string;
  description: string;
  icon: typeof BookOpen;
  metrics: { label: string; value: string; note: string }[];
  responsibilities: string[];
  records: { label: string; value: string; status: string }[];
};

const studentModules: ModuleInfo[] = [
  { key: 'courses', title: 'Course Management', description: 'Monitor student course registrations, course access, course progress and learning activity.', icon: BookOpen, metrics: [{ label: 'Active course offerings', value: '24', note: 'Demo data' }, { label: 'Student enrolments', value: '1,248', note: 'Demo data' }, { label: 'Course completion', value: '78%', note: 'Illustrative average' }], responsibilities: ['Review course catalogue and student registrations', 'Monitor course participation and completion', 'Track course access by academic session'], records: [{ label: 'CS-301 · Data Structures', value: '186 enrolled', status: 'Active' }, { label: 'CS-302 · Database Systems', value: '164 enrolled', status: 'Active' }, { label: 'CS-304 · Web Engineering', value: '142 enrolled', status: 'Active' }] },
  { key: 'assignments', title: 'Assignments', description: 'Oversee assignment publishing, due dates, student submissions and grading status.', icon: ClipboardCheck, metrics: [{ label: 'Published assignments', value: '86', note: 'Demo data' }, { label: 'Awaiting submission', value: '214', note: 'Demo data' }, { label: 'Grading completion', value: '82%', note: 'Illustrative average' }], responsibilities: ['Monitor assignment schedules and deadlines', 'Track submission and late-submission rates', 'Review grading progress across courses'], records: [{ label: 'Data Structures Project', value: '42 submissions pending', status: 'In progress' }, { label: 'Database Normalization', value: '18 submissions pending', status: 'Open' }, { label: 'Responsive Web Project', value: '96% graded', status: 'Review' }] },
  { key: 'learning-materials', title: 'Learning Materials', description: 'Manage the learning resources made available to students across courses.', icon: Library, metrics: [{ label: 'Published resources', value: '342', note: 'Demo data' }, { label: 'Courses with resources', value: '24', note: 'Demo data' }, { label: 'Recent uploads', value: '18', note: 'Demo data' }], responsibilities: ['Organize resources by course and topic', 'Review publication and visibility status', 'Monitor resource availability and usage'], records: [{ label: 'Week 05 · Lecture Slides', value: 'CS-301', status: 'Published' }, { label: 'SQL Practice Dataset', value: 'CS-302', status: 'Published' }, { label: 'Operating Systems Notes', value: 'CS-303', status: 'Draft' }] },
  { key: 'attendance', title: 'Attendance', description: 'Monitor student attendance records, attendance percentages and low-attendance alerts.', icon: CalendarCheck, metrics: [{ label: 'Average attendance', value: '88.4%', note: 'Illustrative average' }, { label: 'Students below threshold', value: '37', note: 'Demo data' }, { label: 'Classes recorded today', value: '64', note: 'Demo data' }], responsibilities: ['Review attendance by course, section and student', 'Identify students below attendance thresholds', 'Track missing or incomplete attendance sessions'], records: [{ label: 'CS-301 · Section A', value: '92% attendance', status: 'Healthy' }, { label: 'CS-303 · Section B', value: '74% attendance', status: 'Attention' }, { label: 'CS-304 · Section A', value: '96% attendance', status: 'Healthy' }] },
  { key: 'results', title: 'Results & Grades', description: 'Review published results, grade distributions and student academic performance.', icon: BarChart3, metrics: [{ label: 'Results published', value: '18 courses', note: 'Demo data' }, { label: 'Pending result sheets', value: '6', note: 'Demo data' }, { label: 'Average GPA', value: '3.18', note: 'Illustrative average' }], responsibilities: ['Monitor result publication status', 'Review grade distributions and academic trends', 'Identify incomplete or pending result sheets'], records: [{ label: 'Midterm · Fall 2026', value: '18 courses published', status: 'Published' }, { label: 'Quiz 03 · CS-302', value: 'Marks verification', status: 'Pending' }, { label: 'Final · CS-303', value: 'Result preparation', status: 'Draft' }] },
  { key: 'timetable', title: 'Timetable', description: 'Review student class schedules, room allocations and timetable changes.', icon: CalendarDays, metrics: [{ label: 'Scheduled weekly classes', value: '286', note: 'Demo data' }, { label: 'Active sections', value: '42', note: 'Demo data' }, { label: 'Schedule conflicts', value: '3', note: 'Demo data' }], responsibilities: ['Review published student timetables', 'Monitor room and section scheduling', 'Track timetable changes and conflicts'], records: [{ label: 'BSCS · Semester 5A', value: '28 weekly sessions', status: 'Published' }, { label: 'BSIT · Semester 3B', value: '24 weekly sessions', status: 'Published' }, { label: 'BSCS · Semester 7A', value: '1 conflict detected', status: 'Attention' }] },
  { key: 'fees', title: 'Fees & Payments', description: 'Monitor student fee statements, voucher status, payment history and outstanding balances.', icon: CreditCard, metrics: [{ label: 'Vouchers generated', value: '1,084', note: 'Demo data' }, { label: 'Payments received', value: 'PKR 18.4M', note: 'Illustrative amount' }, { label: 'Outstanding accounts', value: '126', note: 'Demo data' }], responsibilities: ['Review fee voucher generation and status', 'Monitor payment reconciliation', 'Identify overdue and outstanding student accounts'], records: [{ label: 'Fall 2026 tuition', value: '84% collected', status: 'In progress' }, { label: 'Transport fee', value: '42 accounts due', status: 'Attention' }, { label: 'Scholarship adjustments', value: '18 awaiting review', status: 'Pending' }] },
  { key: 'student-records', title: 'Student Records & Profiles', description: 'Review student profile completeness, academic identity and portal account status.', icon: UserRound, metrics: [{ label: 'Student accounts', value: '2,416', note: 'Demo data' }, { label: 'Profiles complete', value: '94%', note: 'Illustrative average' }, { label: 'Accounts requiring review', value: '29', note: 'Demo data' }], responsibilities: ['Review student profile and contact information', 'Monitor portal account activation', 'Track incomplete student records'], records: [{ label: 'Profile verification', value: '2,271 complete', status: 'Healthy' }, { label: 'New student accounts', value: '86 awaiting activation', status: 'Pending' }, { label: 'Missing documents', value: '29 records', status: 'Attention' }] },
];

const teacherModules: ModuleInfo[] = [
  { key: 'courses', title: 'Course Management', description: 'Oversee faculty course assignments, course delivery, teaching activity and course coverage.', icon: BookOpen, metrics: [{ label: 'Active course offerings', value: '24', note: 'Demo data' }, { label: 'Assigned instructors', value: '38', note: 'Demo data' }, { label: 'Course coverage', value: '96%', note: 'Illustrative average' }], responsibilities: ['Review course and instructor assignments', 'Monitor course delivery and progress', 'Track courses without assigned instructors'], records: [{ label: 'CS-301 · Data Structures', value: 'Dr. Ayesha Khan', status: 'Assigned' }, { label: 'CS-302 · Database Systems', value: 'Mr. Hamza Ali', status: 'Assigned' }, { label: 'CS-305 · Networks', value: 'Instructor required', status: 'Attention' }] },
  { key: 'class-roster', title: 'Class & Student Roster', description: 'Review class lists, section enrolments and student information available to teaching staff.', icon: Users, metrics: [{ label: 'Active sections', value: '42', note: 'Demo data' }, { label: 'Enrolled students', value: '1,248', note: 'Demo data' }, { label: 'Roster changes', value: '17', note: 'Demo data' }], responsibilities: ['Review class and section rosters', 'Track enrolment changes', 'Check roster completeness for each course'], records: [{ label: 'CS-301 · Section A', value: '42 students', status: 'Active' }, { label: 'CS-302 · Section B', value: '38 students', status: 'Active' }, { label: 'CS-304 · Section A', value: '36 students', status: 'Active' }] },
  { key: 'timetable', title: 'Teaching Timetable', description: 'Monitor teaching schedules, instructor availability, classroom assignments and schedule conflicts.', icon: CalendarDays, metrics: [{ label: 'Weekly teaching sessions', value: '286', note: 'Demo data' }, { label: 'Faculty schedules', value: '38', note: 'Demo data' }, { label: 'Conflicts to resolve', value: '3', note: 'Demo data' }], responsibilities: ['Review teaching schedules by instructor', 'Check room and time allocations', 'Resolve instructor and classroom conflicts'], records: [{ label: 'Dr. Ayesha Khan', value: '12 weekly sessions', status: 'Scheduled' }, { label: 'Mr. Hamza Ali', value: '10 weekly sessions', status: 'Scheduled' }, { label: 'Lab 04 · Thursday', value: 'Double booking', status: 'Attention' }] },
  { key: 'attendance', title: 'Attendance Management', description: 'Monitor faculty-submitted attendance, missing sessions and attendance correction requests.', icon: CalendarCheck, metrics: [{ label: 'Sessions recorded', value: '94%', note: 'Illustrative average' }, { label: 'Pending attendance', value: '12', note: 'Demo data' }, { label: 'Correction requests', value: '8', note: 'Demo data' }], responsibilities: ['Track attendance submission by instructor', 'Review missing attendance sessions', 'Monitor attendance correction requests'], records: [{ label: 'CS-301 · Monday', value: 'Attendance submitted', status: 'Complete' }, { label: 'CS-302 · Tuesday', value: 'Attendance not submitted', status: 'Pending' }, { label: 'CS-303 · Wednesday', value: 'Correction requested', status: 'Review' }] },
  { key: 'assignments', title: 'Assignment Management', description: 'Review assignment creation, publishing schedules and assessment workload across courses.', icon: ClipboardCheck, metrics: [{ label: 'Active assignments', value: '86', note: 'Demo data' }, { label: 'Due this week', value: '19', note: 'Demo data' }, { label: 'Courses with assignments', value: '22', note: 'Demo data' }], responsibilities: ['Monitor assignment creation and publication', 'Review due-date distribution', 'Track assessment coverage across courses'], records: [{ label: 'Binary Search Tree Implementation', value: 'CS-301 · Due Nov 18', status: 'Published' }, { label: 'Database Normalization', value: 'CS-302 · Due Nov 20', status: 'Published' }, { label: 'Process Scheduling Worksheet', value: 'CS-303 · Review', status: 'Draft' }] },
  { key: 'submissions', title: 'Submission Review', description: 'Monitor submitted work, late submissions, grading queues and review turnaround.', icon: FileText, metrics: [{ label: 'Submissions received', value: '1,032', note: 'Demo data' }, { label: 'Awaiting review', value: '148', note: 'Demo data' }, { label: 'Late submissions', value: '26', note: 'Demo data' }], responsibilities: ['Track incoming student submissions', 'Monitor grading and feedback queues', 'Identify late or missing submissions'], records: [{ label: 'CS-301 · Assignment 04', value: '42 awaiting review', status: 'Pending' }, { label: 'CS-302 · Assignment 02', value: 'Grading in progress', status: 'Review' }, { label: 'CS-304 · Project 01', value: 'All reviewed', status: 'Complete' }] },
  { key: 'assessments', title: 'Quizzes & Examinations', description: 'Monitor quizzes, tests, examination schedules and assessment publication.', icon: Award, metrics: [{ label: 'Active assessments', value: '31', note: 'Demo data' }, { label: 'Scheduled exams', value: '12', note: 'Demo data' }, { label: 'Results pending', value: '5', note: 'Demo data' }], responsibilities: ['Review assessment schedules', 'Monitor exam readiness and completion', 'Track result submission status'], records: [{ label: 'Quiz 04 · CS-301', value: 'Nov 19 · 10:00 AM', status: 'Scheduled' }, { label: 'Midterm · CS-302', value: 'Marks entry open', status: 'In progress' }, { label: 'Lab Assessment · CS-304', value: 'Result pending', status: 'Pending' }] },
  { key: 'gradebook', title: 'Gradebook & Marks', description: 'Review marks entry, grade submission, moderation and final grade publication.', icon: BarChart3, metrics: [{ label: 'Gradebooks active', value: '24', note: 'Demo data' }, { label: 'Marks awaiting submission', value: '6', note: 'Demo data' }, { label: 'Grade submission', value: '88%', note: 'Illustrative average' }], responsibilities: ['Track marks entry by course and assessment', 'Review grade submission and moderation', 'Monitor final grade publication readiness'], records: [{ label: 'CS-301 · Midterm', value: 'Marks submitted', status: 'Complete' }, { label: 'CS-302 · Quiz 03', value: 'Verification pending', status: 'Review' }, { label: 'CS-303 · Final', value: 'Marks not submitted', status: 'Pending' }] },
  { key: 'learning-materials', title: 'Learning Materials', description: 'Monitor teaching resources, course material uploads and publication status.', icon: Library, metrics: [{ label: 'Resources published', value: '342', note: 'Demo data' }, { label: 'Awaiting approval', value: '14', note: 'Demo data' }, { label: 'Active contributors', value: '38', note: 'Demo data' }], responsibilities: ['Review faculty resource uploads', 'Monitor resource approval and publication', 'Check course-wise material coverage'], records: [{ label: 'Week 05 · Lecture Slides', value: 'CS-301', status: 'Published' }, { label: 'SQL Practice Dataset', value: 'CS-302', status: 'Pending' }, { label: 'OS Lab Manual', value: 'CS-303', status: 'Published' }] },
  { key: 'student-progress', title: 'Student Progress', description: 'Review student engagement, academic performance and students who may need intervention.', icon: Activity, metrics: [{ label: 'Students on track', value: '86%', note: 'Illustrative average' }, { label: 'At-risk students', value: '42', note: 'Demo data' }, { label: 'Progress reviews', value: '68', note: 'Demo data' }], responsibilities: ['Monitor academic and course progress', 'Identify students requiring intervention', 'Review engagement and performance trends'], records: [{ label: 'CS-301 · Section A', value: '92% on track', status: 'Healthy' }, { label: 'CS-303 · Section B', value: '14 students flagged', status: 'Attention' }, { label: 'BSCS · Semester 7A', value: 'Progress review due', status: 'Pending' }] },
  { key: 'communications', title: 'Announcements & Messages', description: 'Oversee teacher-to-student communications, course announcements and message activity.', icon: MessageSquare, metrics: [{ label: 'Announcements published', value: '28', note: 'Demo data' }, { label: 'Messages this week', value: '416', note: 'Demo data' }, { label: 'Unread conversations', value: '37', note: 'Demo data' }], responsibilities: ['Review course announcements', 'Monitor message activity and response queues', 'Track communication visibility by course'], records: [{ label: 'Midterm schedule update', value: 'All BSCS students', status: 'Published' }, { label: 'CS-301 office hours', value: 'Section A', status: 'Published' }, { label: 'Student queries', value: '37 unread', status: 'Pending' }] },
  { key: 'teacher-records', title: 'Faculty & Teacher Records', description: 'Review teacher portal access, faculty teaching profiles and course assignment readiness.', icon: UserRound, metrics: [{ label: 'Teacher accounts', value: '38', note: 'Demo data' }, { label: 'Profiles complete', value: '95%', note: 'Illustrative average' }, { label: 'Access reviews due', value: '4', note: 'Demo data' }], responsibilities: ['Review faculty portal accounts', 'Monitor teaching profile completeness', 'Track account and role access status'], records: [{ label: 'Dr. Ayesha Khan', value: 'FAC-2020-014', status: 'Active' }, { label: 'Mr. Hamza Ali', value: 'FAC-2022-031', status: 'Active' }, { label: 'New faculty account', value: 'Profile incomplete', status: 'Review' }] },
];

function MetricCard({ label, value, note }: { label: string; value: string; note: string }) {
  return <Card className="rounded-xl border-slate-200 shadow-none"><CardContent className="p-4"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-[11px] text-slate-400">{note}</p></CardContent></Card>;
}

type PortalRecord = { label: string; value: string; status: string };

function isPortalRecord(value: unknown): value is PortalRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return typeof record.label === 'string' && typeof record.value === 'string' && typeof record.status === 'string';
}

function ModuleDashboard({ kind, modules }: { kind: 'student' | 'teacher'; modules: ModuleInfo[] }) {
  const student = kind === 'student';
  const moduleSummary = useMemo(() => modules.map((module) => {
    const saved = window.localStorage.getItem(`northbridge-${kind}-portal-${module.key}-records`);
    const parsed: unknown = saved === null ? module.records : JSON.parse(saved);
    if (!Array.isArray(parsed) || !parsed.every(isPortalRecord)) {
      throw new Error(`Saved ${module.title} records have an invalid format.`);
    }
    const records = parsed as PortalRecord[];
    return {
      module: module.title,
      records: records.length,
      attention: records.filter((record) => ['Attention', 'Pending', 'Review', 'Draft'].includes(record.status)).length,
      statuses: records,
    };
  }), [kind, modules]);
  const allRecords = moduleSummary.flatMap((item) => item.statuses);
  const needsAttention = allRecords.filter((record) => ['Attention', 'Pending', 'Review', 'Draft'].includes(record.status)).length;
  const activeRecords = allRecords.filter((record) => ['Active', 'Published', 'Complete', 'Healthy'].includes(record.status)).length;
  const stats = [
    { label: 'Demo records', value: String(allRecords.length), note: 'Seeded and browser-saved records' },
    { label: 'Items needing attention', value: String(needsAttention), note: 'Pending, review, draft, or attention' },
    { label: 'Completed / active', value: String(activeRecords), note: 'Current local record statuses' },
    { label: 'Areas with records', value: String(moduleSummary.filter((item) => item.records > 0).length), note: 'Functional area coverage' },
  ];
  return <div className="space-y-6">
    <PageHeader eyebrow="NorthBridge University · Administration" title={student ? 'Student Portal & LMS' : 'Teacher Portal & LMS'} description={student ? 'Manage student-facing portal and learning management modules from the university administration workspace.' : 'Manage teacher-facing portal and learning management modules from the university administration workspace.'} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map((metric) => <MetricCard key={metric.label} {...metric} />)}</div>
    <div className="grid gap-4 xl:grid-cols-2">
      <Card className="rounded-xl border-slate-200 shadow-none"><CardContent className="p-5">
        <h2 className="text-sm font-semibold text-slate-900">Records by functional area</h2>
        <p className="mt-1 text-xs text-slate-500">Counts from the current local demo records</p>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={moduleSummary} margin={{ top: 6, right: 12, bottom: 0, left: 8 }}>
              <CartesianGrid vertical={false} stroke="var(--color-line)" />
              <XAxis dataKey="module" tick={{ fill: 'var(--color-ink-muted)', fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={58} />
              <YAxis allowDecimals={false} tick={{ fill: 'var(--color-ink-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-line)', borderRadius: 10, color: 'var(--color-ink)', fontSize: 12 }} />
              <Legend />
              <Bar dataKey="records" name="Records" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="attention" name="Needs attention" fill="var(--color-ink-subtle)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent></Card>
      <Card className="rounded-xl border-slate-200 shadow-none"><CardContent className="p-5">
        <h2 className="text-sm font-semibold text-slate-900">Record status distribution</h2>
        <p className="mt-1 text-xs text-slate-500">A roll-up of the current demo record statuses</p>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={Object.entries(allRecords.reduce<Record<string, number>>((counts, record) => {
              counts[record.status] = (counts[record.status] ?? 0) + 1;
              return counts;
            }, {})).map(([status, count]) => ({ status, count }))} margin={{ top: 6, right: 12, bottom: 0, left: -12 }}>
              <CartesianGrid vertical={false} stroke="var(--color-line)" />
              <XAxis dataKey="status" tick={{ fill: 'var(--color-ink-muted)', fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={58} />
              <YAxis allowDecimals={false} tick={{ fill: 'var(--color-ink-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-line)', borderRadius: 10, color: 'var(--color-ink)', fontSize: 12 }} />
              <Bar dataKey="count" name="Records" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent></Card>
    </div>
    <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">Figures combine sample seed data with browser-local changes. They are not live database totals.</p>
  </div>;
}

function ModuleDetail({ kind, module }: { kind: 'student' | 'teacher'; module: ModuleInfo }) {
  const Icon = module.icon;
  const storageKey = `northbridge-${kind}-portal-${module.key}-records`;
  const [records, setRecords] = useState<PortalRecord[]>(() => {
    if (typeof window === 'undefined') return module.records;
    try {
      const saved = window.localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) as PortalRecord[] : module.records;
    } catch {
      return module.records;
    }
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');
  const [status, setStatus] = useState('Active');

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(records));
  }, [records, storageKey]);

  const statuses = useMemo(() => ['All', ...Array.from(new Set(records.map((record) => record.status)))], [records]);
  const filteredRecords = useMemo(() => records.filter((record) => {
    const matchesSearch = `${record.label} ${record.value} ${record.status}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (statusFilter === 'All' || record.status === statusFilter);
  }), [records, search, statusFilter]);

  const openCreate = () => {
    setEditingIndex(null);
    setLabel('');
    setValue('');
    setStatus('Active');
    setFormOpen(true);
  };

  const openEdit = (record: PortalRecord) => {
    setEditingIndex(records.indexOf(record));
    setLabel(record.label);
    setValue(record.value);
    setStatus(record.status);
    setFormOpen(true);
  };

  const saveRecord = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextRecord = { label: label.trim(), value: value.trim(), status };
    if (!nextRecord.label || !nextRecord.value) return;
    setRecords((current) => editingIndex === null
      ? [nextRecord, ...current]
      : current.map((record, index) => index === editingIndex ? nextRecord : record));
    setFormOpen(false);
  };

  const deleteRecord = (record: PortalRecord) => {
    if (window.confirm(`Delete "${record.label}" from this demo workspace?`)) {
      setRecords((current) => current.filter((item) => item !== record));
    }
  };

  const exportRecords = () => {
    const rows = [['Record', 'Details', 'Status'], ...filteredRecords.map((record) => [record.label, record.value, record.status])];
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${kind}-${module.key}-demo-records.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return <div className="space-y-6">
    <PageHeader eyebrow={`${kind === 'student' ? 'Student Portal & LMS' : 'Teacher Portal & LMS'} · Module Management`} title={module.title} description={module.description} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{module.metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}</div>
    <div className="grid gap-4 xl:grid-cols-[1.15fr_.85fr]">
      <Card className="rounded-xl border-slate-200 shadow-none"><CardContent className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2"><Icon className="size-4 text-emerald-700" /><div><h2 className="text-sm font-semibold text-slate-900">Operational records</h2><p className="mt-0.5 text-[11px] text-slate-400">{records.length} demo records · changes saved in this browser</p></div></div>
          <div className="flex gap-2">
            <button type="button" onClick={exportRecords} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"><Download className="size-3.5" /> Export</button>
            <button type="button" onClick={openCreate} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"><Plus className="size-3.5" /> Add record</button>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records..." className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></div>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-600 outline-none focus:border-emerald-500"><option value="All">All statuses</option>{statuses.filter((item) => item !== 'All').map((item) => <option key={item}>{item}</option>)}</select>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left">
            <thead><tr className="border-b border-slate-100 text-[10px] uppercase tracking-wide text-slate-400"><th className="py-3 pr-3 font-semibold">Record</th><th className="py-3 pr-3 font-semibold">Details</th><th className="py-3 pr-3 font-semibold">Status</th><th className="py-3 text-right font-semibold">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map((record) => <tr key={`${record.label}-${record.value}`} className="group">
                <td className="py-3 pr-3 text-xs font-medium text-slate-800">{record.label}</td>
                <td className="py-3 pr-3 text-xs text-slate-500">{record.value}</td>
                <td className="py-3 pr-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-medium ${record.status === 'Attention' || record.status === 'Pending' || record.status === 'Review' ? 'bg-amber-50 text-amber-700' : record.status === 'Draft' ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-700'}`}>{record.status}</span></td>
                <td className="py-3 text-right"><div className="inline-flex gap-1"><button type="button" aria-label={`Edit ${record.label}`} onClick={() => openEdit(record)} className="rounded-md p-2 text-slate-400 hover:bg-emerald-50 hover:text-emerald-700"><Pencil className="size-3.5" /></button><button type="button" aria-label={`Delete ${record.label}`} onClick={() => deleteRecord(record)} className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="size-3.5" /></button></div></td>
              </tr>)}
              {filteredRecords.length === 0 && <tr><td colSpan={4} className="py-10 text-center"><p className="text-xs font-medium text-slate-600">No records found</p><p className="mt-1 text-[11px] text-slate-400">Try another search or add a new demo record.</p></td></tr>}
            </tbody>
          </table>
        </div>
      </CardContent></Card>
      <Card className="rounded-xl border-slate-200 shadow-none"><CardContent className="p-5"><h2 className="text-sm font-semibold text-slate-900">Module responsibilities</h2><ul className="mt-4 space-y-3">{module.responsibilities.map((item) => <li key={item} className="flex gap-2 text-xs leading-5 text-slate-600"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />{item}</li>)}</ul><div className="mt-5 rounded-lg bg-slate-50 p-3"><p className="text-[11px] font-medium text-slate-700">Management workspace</p><p className="mt-1 text-[11px] leading-5 text-slate-500">This screen manages demo records for the selected module. Student and teacher sign-in portals remain separate and are not opened from this menu.</p></div></CardContent></Card>
    </div>
    <Link to={`/admin/${kind}-lms`} className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 hover:text-emerald-800"><LayoutDashboard className="size-4" /> Back to module dashboard</Link>
    <p className="text-[11px] text-slate-400">All figures and records are sample UI data. Changes are stored in browser localStorage only and do not update a university database.</p>
    {formOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-labelledby="portal-record-form-title">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between"><div><h2 id="portal-record-form-title" className="text-base font-semibold text-slate-900">{editingIndex === null ? 'Add demo record' : 'Edit demo record'}</h2><p className="mt-1 text-xs text-slate-500">{module.title}</p></div><button type="button" onClick={() => setFormOpen(false)} aria-label="Close form" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button></div>
        <form onSubmit={saveRecord} className="mt-5 space-y-4">
          <label className="block"><span className="text-xs font-medium text-slate-700">Record name</span><input required maxLength={100} value={label} onChange={(event) => setLabel(event.target.value)} placeholder="e.g. CS-401 · Software Engineering" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label>
          <label className="block"><span className="text-xs font-medium text-slate-700">Details</span><input required maxLength={160} value={value} onChange={(event) => setValue(event.target.value)} placeholder="Add a short description or value" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label>
          <label className="block"><span className="text-xs font-medium text-slate-700">Status</span><select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-emerald-500"><option>Active</option><option>Pending</option><option>Review</option><option>Attention</option><option>Published</option><option>Draft</option><option>Complete</option><option>Inactive</option></select></label>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</button><button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800">{editingIndex === null ? 'Create record' : 'Save changes'}</button></div>
        </form>
      </div>
    </div>}
  </div>;
}
export function PortalManagementPage({ kind }: { kind: 'student' | 'teacher' }) {
  const { module } = useParams();
  const modules = kind === 'student' ? studentModules : teacherModules;
  const activeModule = modules.find((item) => item.key === module);
  return activeModule ? <ModuleDetail kind={kind} module={activeModule} /> : <ModuleDashboard kind={kind} modules={modules} />;
}
