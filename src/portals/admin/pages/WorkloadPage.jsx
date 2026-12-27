import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useTermLookup, useWorkload } from '@/features/academic/queries';
import { EmptyState, PageHeader, StatCard } from '@/shared/ui';
import { DataTable, FilterSelect, TableCard, TableToolbar } from '@/shared/ui/DataTable';

export default function WorkloadPage() {
  useDocumentTitle('Faculty workload — Admin');
  const [chosen, setTermId] = useState('');
  const { data: terms = [] } = useTermLookup();
  // The term being taught, or the next one when none is.
  const termId = chosen || String((terms.find((term) => ['in_progress', 'exams'].includes(term.status)) ?? terms.find((term) => term.status !== 'closed') ?? terms[0])?.id ?? '');
  const { data, isLoading, error, refetch } = useWorkload(termId);
  const instructors = data?.instructors ?? [];
  const columns = [
    { key: 'instructor', header: 'Instructor', className: 'font-medium', cell: (row) => (
      <div><p>{row.instructorName ?? `Employee #${row.instructorId}`}</p>{row.designationTitle && <p className="text-xs font-normal text-ink-500">{row.designationTitle}</p>}</div>
    ) },
    { key: 'department', header: 'Department', cell: (row) => `${row.departmentCode} · ${row.departmentName}` },
    { key: 'sections', header: 'Sections', align: 'right', cell: (row) => row.sectionCount },
    { key: 'credits', header: 'Assigned credit hours', align: 'right', cell: (row) => row.assignedCreditHours },
    { key: 'allowed', header: 'Allowed load', align: 'right', cell: (row) => `${row.allowedLoad} cr` },
    // S19: green up to 100 %, amber to 110 %, red above (docs/13 A-227).
    { key: 'load', header: 'Load', cell: (row) => (
      <div className="w-36">
        <div className="h-2 rounded-full bg-ink-100"><div className={`h-2 rounded-full ${row.loadPercent > 110 ? 'bg-danger-700' : row.loadPercent > 100 ? 'bg-warning-700' : 'bg-success-700'}`} style={{ width: `${Math.min(100, row.loadPercent)}%` }} /></div>
        <p className="mt-1 text-xs tabular-nums text-ink-500">{row.loadPercent} %</p>
      </div>
    ) },
    {
      key: 'drilldown',
      header: '',
      cell: (row) => (
        <Link
          className="text-sm font-semibold text-brand-700 hover:text-brand-800"
          to={`/admin/academic/sections?filter%5BtermId%5D=${termId}&filter%5BinstructorId%5D=${row.instructorId}`}
        >
          View sections
        </Link>
      ),
    },
  ];
  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Scheduling' }, { label: 'Faculty workload' }]}
        title="Faculty workload"
      />
      <div className="mb-4 grid grid-cols-2 gap-4">
        <StatCard label="Teachers with sections" value={data?.instructors.length ?? '—'} />
        <StatCard label="Sections without a teacher" value={data?.unstaffedSections ?? '—'} />
      </div>
      <TableCard>
        <TableToolbar>
          <FilterSelect label="Term" required value={termId} onChange={setTermId} options={terms.map((term) => ({ value: String(term.id), label: `${term.code}, ${term.name}` }))} />
        </TableToolbar>
        <DataTable caption="Faculty teaching workload" columns={columns} rows={instructors} rowKey="instructorId" paginate defaultPageSize={20} loading={isLoading || !termId} error={error} onRetry={refetch}
          empty={<EmptyState title="No teacher has a section in this term" />} />
      </TableCard>
    </div>
  );
}
