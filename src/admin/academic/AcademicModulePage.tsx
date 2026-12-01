import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, RefreshCw, Search, TriangleAlert } from 'lucide-react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getAcademicDashboard, getAcademicProgramCurricula, getAcademicProgramOfferings, getAcademicResource } from '@/services/academicModuleService';
import type { AcademicDashboardData, AcademicRecord } from '@/types/academicModule';

const labels: Record<string, string> = {
  faculties: 'Faculties', departments: 'Departments', programs: 'Programs', specializations: 'Specializations', courses: 'Course Catalog', curricula: 'Curricula', prerequisites: 'Prerequisites', 'academic-years': 'Academic Years', terms: 'Terms', offerings: 'Course Offerings', sections: 'Sections', instructors: 'Instructor Assignment', timetable: 'Timetable and Rooms', batches: 'Batches', 'registration-windows': 'Registration Windows', 'add-drop': 'Add/Drop Requests', 'advisor-approvals': 'Advisor Approvals', 'grading-schemes': 'Grading Scheme', results: 'Marks and Result Processing', 'result-approval': 'Result Approval and Publishing', transcripts: 'Transcripts and Degree Audit', 'program-offerings': 'Program Offerings', 'catalog-pages': 'Program and Course Pages', 'publishing-queue': 'Publishing Queue',
};

function value(row: AcademicRecord, keys: string[]): string { const found = keys.find((key) => row[key] !== undefined && row[key] !== null); return found ? String(row[found]) : '—'; }

function Dashboard({ data }: { data: AcademicDashboardData }) {
  const summary = data.summary;
  const cards = [['active_students', 'Active Students'], ['active_programs', 'Active Programs'], ['offerings_this_term', 'Offerings This Term'], ['sections_this_term', 'Sections This Term'], ['seat_utilization_percent', 'Seat Utilization'], ['pending_approvals', 'Pending Approvals']];
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Academic Module</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Academic Dashboard</h1><p className="mt-1 text-sm text-slate-500">Live aggregates from the academic records and current term.</p></div><Link to="/admin/academic/program-offerings" className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white">New Offering</Link></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">{cards.map(([key, label]) => <div key={key} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs text-slate-500">{label}</p><p className="type-kpi mt-2 text-slate-950">{summary[key] ?? 0}{key === 'seat_utilization_percent' ? '%' : ''}</p></div>)}</div>
    <div className="grid gap-6 xl:grid-cols-2"><DataPanel title="Enrollment by Faculty" rows={data.enrollmentByFaculty} columns={['faculty', 'enrolled_students']} /><DataPanel title="Seat Utilization by Department" rows={data.seatUtilizationByDepartment} columns={['department', 'utilization_percent']} suffix="%" /><DataPanel title="Grade Distribution — Last Published Term" rows={data.gradeDistributionLastPublishedTerm} columns={['letter_grade', 'grade_count']} /><DataPanel title="Action Queue" rows={Object.entries(data.actionQueue).map(([name, count]) => ({ name, count }))} columns={['name', 'count']} /></div>
    <div className="grid gap-6 xl:grid-cols-2"><DataPanel title="Upcoming Calendar Dates" rows={data.upcomingCalendarDates} columns={['title', 'starts_at']} /><DataPanel title="Recent Activity" rows={data.recentActivity} columns={['action', 'entity_type', 'created_at']} /></div>
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4"><div className="flex items-center gap-2 font-semibold text-amber-900"><TriangleAlert className="size-4" /> Alerts and attention</div><pre className="mt-3 overflow-auto text-xs text-amber-950">{JSON.stringify(data.alerts, null, 2)}</pre></div>
  </div>;
}

function DataPanel({ title, rows, columns, suffix = '' }: { title: string; rows: Array<Record<string, unknown>>; columns: string[]; suffix?: string }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><h2 className="font-semibold text-slate-900">{title}</h2><BarChart3 className="size-4 text-primary" /></div><div className="mt-3 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{columns.map((column) => <th key={column} className="border-b border-slate-100 px-2 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{column.replaceAll('_', ' ')}</th>)}</tr></thead><tbody>{rows.slice(0, 10).map((row, index) => <tr key={`${title}-${index}`}><td className="px-2 py-2 font-medium text-slate-800">{String(row[columns[0]] ?? '—')}</td>{columns.slice(1).map((column) => <td key={column} className="px-2 py-2 text-slate-600">{String(row[column] ?? '—')}{column.includes('percent') ? suffix : ''}</td>)}</tr>)}</tbody></table>{rows.length === 0 ? <p className="py-5 text-center text-sm text-slate-500">No records found.</p> : null}</div></section>;
}

export function AcademicModulePage() {
  const { resource } = useParams<{ resource?: string }>();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const programIdValue = searchParams.get('programId');
  const programId = programIdValue && /^\d+$/.test(programIdValue) ? Number(programIdValue) : null;
  const isDashboard = location.pathname.endsWith('/dashboard');
  const title = isDashboard ? 'Academic Dashboard' : labels[resource ?? ''] ?? 'Academic Workspace';
  const [dashboard, setDashboard] = useState<AcademicDashboardData | null>(null);
  const [records, setRecords] = useState<AcademicRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (isDashboard) {
        setDashboard(await getAcademicDashboard());
      } else if (programId && resource === 'curricula') {
        const result = await getAcademicProgramCurricula(programId);
        const filtered = search.trim()
          ? result.filter((record) => JSON.stringify(record).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
          : result;
        setRecords(filtered);
        setTotal(filtered.length);
      } else if (programId && resource === 'program-offerings') {
        const result = await getAcademicProgramOfferings(programId);
        const filtered = search.trim()
          ? result.filter((record) => JSON.stringify(record).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
          : result;
        setRecords(filtered);
        setTotal(filtered.length);
      } else {
        const result = await getAcademicResource(resource ?? '', { page: 1, pageSize: 25, search });
        setRecords(result.items);
        setTotal(result.meta.total);
      }
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Unable to load this academic page.'));
    } finally {
      setLoading(false);
    }
  }, [isDashboard, programId, resource, search]);
  useEffect(() => { void load(); }, [load]);
  const columns = useMemo(() => records.length ? Object.keys(records[0]).filter((key) => key !== 'id').slice(0, 6) : [], [records]);
  if (loading) return <div className="p-8 text-sm text-slate-500">Loading {title}…</div>;
  if (error) return <div className="mx-auto max-w-xl rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800"><h1 className="font-semibold">Unable to load {title}</h1><p className="mt-2 text-sm">{error}</p><button type="button" onClick={() => void load()} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-rose-700 px-3 py-2 text-sm font-semibold text-white"><RefreshCw className="size-4" />Retry</button></div>;
  return <div className="space-y-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Academic</p><h1 className="mt-1 text-2xl font-bold text-slate-950">{title}</h1><p className="mt-1 text-sm text-slate-500">{isDashboard ? 'Read-only live overview.' : `${total} records returned by the backend.`}</p></div>{!isDashboard ? <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"><Search className="size-4 text-slate-400" /><input aria-label={`Search ${title}`} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records" className="w-52 bg-transparent text-sm outline-none" /></label> : null}</div>{isDashboard && dashboard ? <Dashboard data={dashboard} /> : <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50"><tr>{columns.map((column) => <th key={column} className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{column.replaceAll('_', ' ')}</th>)}</tr></thead><tbody>{records.map((record) => <tr key={record.id} className="border-t border-slate-100"><>{columns.map((column) => <td key={column} className="px-4 py-3 text-slate-700">{value(record, [column])}</td>)}</></tr>)}</tbody></table>{!records.length ? <p className="p-10 text-center text-sm text-slate-500">No records found.</p> : null}</div></section>}</div>;
}
