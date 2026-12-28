import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useTermLookup, useWorkload } from '@/features/academic/queries';
import { EmptyState, PageHeader, StatCard } from '@/shared/ui';
import { DataTable, FilterSelect, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { shortDepartment } from '@/shared/lib/format';

export default function WorkloadPage() {
  useDocumentTitle('Faculty workload — Admin');
  const navigate = useNavigate();
  const [chosen, setTermId] = useState('');
  const { data: terms = [] } = useTermLookup();
  // The term being taught, or the next one when none is.
  const termId = chosen || String((terms.find((term) => ['in_progress', 'exams'].includes(term.status)) ?? terms.find((term) => term.status !== 'closed') ?? terms[0])?.id ?? '');
  const { data, isLoading, error, refetch } = useWorkload(termId);
  const instructors = data?.instructors ?? [];
  const columns = [
    { key: 'instructor', header: 'Teacher', className: 'font-medium', cell: (row) => (
      <div><p>{row.instructorName ?? `Employee #${row.instructorId}`}</p>{row.designationTitle && <p className="text-xs font-normal text-ink-500">{row.designationTitle}</p>}</div>
    ) },
    { key: 'department', header: 'Department', cell: (row) => shortDepartment(row.departmentName) },
    { key: 'sections', header: 'Sections', align: 'right', cell: (row) => row.sectionCount },
    // S19: green up to 100 %, amber to 110 %, red above (docs/13 A-227).
    { key: 'load', header: 'Credit hours', cell: (row) => (
      <div className="flex max-w-72 items-center gap-3">
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-ink-100"><span className={`block h-full rounded-full ${row.loadPercent > 110 ? 'bg-danger-700' : row.loadPercent > 100 ? 'bg-warning-700' : 'bg-success-700'}`} style={{ width: `${Math.min(100, row.loadPercent)}%` }} /></span>
        <span className="w-16 whitespace-nowrap text-right tabular-nums text-ink-700">{row.assignedCreditHours} of {row.allowedLoad}</span>
      </div>
    ) },
  ];
  const sectionsOf = (row) => `/admin/academic/sections?${new URLSearchParams({ 'filter[termId]': termId, 'filter[instructorId]': row.instructorId })}`;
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
          <FilterSelect label="Term" required value={termId} onChange={setTermId} options={terms.map((term) => ({ value: String(term.id), label: term.code }))} />
        </TableToolbar>
        <DataTable caption="Faculty teaching workload" columns={columns} rows={instructors} rowKey="instructorId" paginate defaultPageSize={20} loading={isLoading || !termId} error={error} onRetry={refetch}
          rowActions={(row) => [{ label: 'See the sections', icon: Users, onSelect: () => navigate(sectionsOf(row)) }]}
          empty={<EmptyState title="No teacher has a section in this term" />} />
      </TableCard>
    </div>
  );
}
