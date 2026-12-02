import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, BookOpen, ClipboardCheck, Gauge, GraduationCap, PanelsTopLeft, RefreshCw, TriangleAlert, UsersRound } from 'lucide-react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/ui/page-header';
import { paths } from '@/routes/paths';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getAcademicDashboard, getAcademicProgramCurricula, getAcademicProgramOfferings, getAcademicResource } from '@/services/academicModuleService';
import type { AcademicDashboardData, AcademicRecord } from '@/types/academicModule';
import { DataTable, type DataTableColumn } from './shared/DataTable';
import { StatusBadge } from './shared/StatusBadge';

const labels: Record<string, string> = {
  faculties: 'Faculties', departments: 'Departments', programs: 'Programs', specializations: 'Specializations', courses: 'Course Catalog', curricula: 'Curricula', prerequisites: 'Prerequisites', 'academic-years': 'Academic Years', terms: 'Terms', offerings: 'Course Offerings', sections: 'Sections', instructors: 'Instructor Assignment', timetable: 'Timetable and Rooms', batches: 'Batches', 'registration-windows': 'Registration Windows', 'add-drop': 'Add/Drop Requests', 'advisor-approvals': 'Advisor Approvals', 'grading-schemes': 'Grading Scheme', results: 'Marks and Result Processing', 'result-approval': 'Result Approval and Publishing', transcripts: 'Transcripts and Degree Audit', 'program-offerings': 'Program Offerings', 'catalog-pages': 'Program and Course Pages', 'publishing-queue': 'Publishing Queue',
};

const searchPlaceholders: Record<string, string> = {
  courses: 'Search by name, code or title',
  curricula: 'Search by name, code or program',
  prerequisites: 'Search by name, code or course',
  'academic-years': 'Search by name, code or year',
  terms: 'Search by name, code or session',
  offerings: 'Search by name, code or course',
  sections: 'Search by name, code or course',
  instructors: 'Search by name, code or instructor',
  timetable: 'Search by name, code or room',
  batches: 'Search by name, code or cohort',
  'registration-windows': 'Search by name, code or term',
  'add-drop': 'Search by name, code or student',
  'advisor-approvals': 'Search by name, code or advisor',
  'grading-schemes': 'Search by name, code or grade',
  results: 'Search by name, code or course',
  'result-approval': 'Search by name, code or course',
  transcripts: 'Search by name, code or student',
  'program-offerings': 'Search by name, code or program',
  'catalog-pages': 'Search by name, code or slug',
  'publishing-queue': 'Search by name, code or status',
};

function formatColumnLabel(key: string): string {
  if (key === 'isActive' || key === 'is_active') return 'Status';
  const spaced = key.replaceAll('_', ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function Dashboard({ data }: { data: AcademicDashboardData }) {
  const summary = data.summary;
  const cards = [
    ['active_students', 'Active Students', UsersRound],
    ['active_programs', 'Active Programs', GraduationCap],
    ['offerings_this_term', 'Offerings This Term', BookOpen],
    ['sections_this_term', 'Sections This Term', PanelsTopLeft],
    ['seat_utilization_percent', 'Seat Utilization', Gauge],
    ['pending_approvals', 'Pending Approvals', ClipboardCheck],
  ] as const;
  return <div className="space-y-6">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">{cards.map(([key, label, Icon]) => <div key={key} className="academic-kpi-card rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><span className="academic-kpi-icon"><Icon aria-hidden="true" className="size-4" /></span><svg aria-hidden="true" viewBox="0 0 64 24" className="academic-kpi-sparkline"><path d="M2 19 13 14l10 2 11-8 10 5 17-9" /></svg></div><p className="mt-3 text-xs text-slate-500">{label}</p><p className="type-kpi mt-1 text-slate-950">{summary[key] ?? 0}{key === 'seat_utilization_percent' ? '%' : ''}</p></div>)}</div>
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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const programIdValue = searchParams.get('programId');
  const programId = programIdValue && /^\d+$/.test(programIdValue) ? Number(programIdValue) : null;
  const isDashboard = location.pathname.endsWith('/dashboard');
  const title = isDashboard ? 'Academic Dashboard' : labels[resource ?? ''] ?? 'Academic Workspace';
  const entityPlural = resource === 'courses' ? 'courses' : title.toLowerCase();
  const [dashboard, setDashboard] = useState<AcademicDashboardData | null>(null);
  const [records, setRecords] = useState<AcademicRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<number | string>>(() => new Set());

  useEffect(() => {
    setPage(1);
    setSearch('');
    setDebouncedSearch('');
    setStatusFilter('');
    setSelectedIds(new Set());
  }, [resource, programId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (isDashboard) {
        setDashboard(await getAcademicDashboard());
      } else if (programId && (resource === 'curricula' || resource === 'program-offerings')) {
        const result = resource === 'curricula'
          ? await getAcademicProgramCurricula(programId)
          : await getAcademicProgramOfferings(programId);
        let filtered = result;
        if (debouncedSearch) {
          const term = debouncedSearch.toLocaleLowerCase();
          filtered = filtered.filter((record) => JSON.stringify(record).toLocaleLowerCase().includes(term));
        }
        if (statusFilter) {
          filtered = filtered.filter((record) => {
            const row = record as Record<string, unknown>;
            if (typeof row.isActive === 'boolean') return row.isActive === (statusFilter === 'ACTIVE');
            if (typeof row.is_active === 'boolean') return row.is_active === (statusFilter === 'ACTIVE');
            if (typeof row.status === 'string') return row.status.toUpperCase() === statusFilter;
            return true;
          });
        }
        const start = (page - 1) * pageSize;
        setRecords(filtered.slice(start, start + pageSize));
        setTotal(filtered.length);
      } else {
        const result = await getAcademicResource(resource ?? '', {
          page,
          pageSize,
          search: debouncedSearch,
          status: statusFilter || undefined,
        });
        setRecords(result.items);
        setTotal(result.meta.total);
      }
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Unable to load this academic page.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, isDashboard, page, pageSize, programId, resource, statusFilter]);
  useEffect(() => { void load(); }, [load]);

  const columns = useMemo<DataTableColumn<AcademicRecord>[]>(() => {
    if (!records.length) return [];
    return Object.keys(records[0])
      .filter((key) => key !== 'id')
      .slice(0, 6)
      .map((key) => ({
        key,
        label: formatColumnLabel(key),
        render: (cellValue: unknown) => {
          if ((key === 'code' || key.endsWith('_code') || key.endsWith('Code')) && cellValue != null && cellValue !== '') {
            return <span className="nb-academic-code-badge">{String(cellValue)}</span>;
          }
          if ((key === 'isActive' || key === 'is_active') && typeof cellValue === 'boolean') {
            return <StatusBadge status={cellValue ? 'Active' : 'Inactive'} />;
          }
          if (key === 'status' && typeof cellValue === 'string' && cellValue) {
            const label = cellValue.charAt(0).toUpperCase() + cellValue.slice(1).toLowerCase().replaceAll('_', ' ');
            return <StatusBadge status={label} />;
          }
          if (cellValue === null || cellValue === undefined || cellValue === '') return '—';
          if (typeof cellValue === 'boolean') return cellValue ? 'Yes' : 'No';
          if (typeof cellValue === 'object') return JSON.stringify(cellValue) ?? '—';
          return String(cellValue);
        },
      }));
  }, [records]);

  const handleExport = () => {
    // TODO: Implement export for academic module resource
  };

  if (loading && isDashboard) return <div className="p-8 text-sm text-slate-500">Loading {title}…</div>;
  if (error && isDashboard) return <div className="mx-auto max-w-xl rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800"><h1 className="font-semibold">Unable to load {title}</h1><p className="mt-2 text-sm">{error}</p><button type="button" onClick={() => void load()} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-rose-700 px-3 py-2 text-sm font-semibold text-white"><RefreshCw className="size-4" />Retry</button></div>;

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        subtitle={isDashboard ? 'Live aggregates from the academic records and current term.' : `${total} records returned by the backend.`}
        breadcrumbs={isDashboard ? [{ label: 'Dashboard' }] : [{ label: 'Dashboard', route: paths.admin.academic.dashboard }, { label: title }]}
        primaryActionLabel={isDashboard ? 'New Offering' : undefined}
        onPrimaryAction={isDashboard ? () => navigate(paths.admin.academic.programOfferings) : undefined}
        onExport={handleExport}
      />
      {isDashboard && dashboard ? (
        <Dashboard data={dashboard} />
      ) : (
        <DataTable
          ariaLabel={title}
          entityPlural={entityPlural}
          columns={columns}
          rows={records}
          getRowId={(record) => record.id}
          getRowLabel={(record) => String(record.name ?? record.title ?? record.code ?? record.id)}
          loading={loading}
          error={error}
          onRetry={() => void load()}
          emptyTitle="No records found"
          emptyDescription={debouncedSearch || statusFilter ? 'Try adjusting the search or filters.' : `There are no ${entityPlural} available yet.`}
          selectable
          selectedIds={selectedIds}
          onToggleRow={(id, checked) => {
            setSelectedIds((current) => {
              const next = new Set(current);
              if (checked) next.add(id);
              else next.delete(id);
              return next;
            });
          }}
          onToggleAll={(checked) => {
            setSelectedIds((current) => {
              const next = new Set(current);
              for (const record of records) {
                if (checked) next.add(record.id);
                else next.delete(record.id);
              }
              return next;
            });
          }}
          page={page}
          pageSize={pageSize}
          totalCount={total}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
          searchValue={search}
          onSearchChange={(value) => {
            setSearch(value);
            if (!value) {
              setDebouncedSearch('');
              setPage(1);
            }
          }}
          searchPlaceholder={searchPlaceholders[resource ?? ''] ?? 'Search by name, code or details'}
          filters={[
            {
              key: 'status',
              label: 'Status',
              value: statusFilter,
              defaultLabel: 'All status',
              options: [
                { value: 'ACTIVE', label: 'Active' },
                { value: 'INACTIVE', label: 'Inactive' },
              ],
              onChange: (value) => {
                setStatusFilter(value);
                setPage(1);
              },
            },
          ]}
          onClearAllFilters={() => {
            setSearch('');
            setDebouncedSearch('');
            setStatusFilter('');
            setPage(1);
          }}
        />
      )}
    </div>
  );
}
