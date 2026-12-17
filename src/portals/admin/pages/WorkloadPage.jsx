import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useTermLookup, useWorkload } from '@/features/academic/queries';
import { PageHeader } from '@/shared/ui';
import { DataTable } from '@/shared/ui/DataTable';
import { Field, Select } from '@/shared/ui/Field';

export default function WorkloadPage() {
  useDocumentTitle('Faculty workload — Admin');
  const [termId, setTermId] = useState('');
  const { data: terms = [] } = useTermLookup();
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
        description="Review instructor assignments and identify sections without an assigned instructor."
      />
      <section className="mt-5 rounded-lg border border-ink-200 bg-white p-4 shadow-xs">
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Term" required>
            {(props) => (
              <Select {...props} value={termId} onChange={(event) => setTermId(event.target.value)}>
                <option value="">Select term…</option>
                {terms.map((term) => (
                  <option key={term.id} value={term.id}>
                    {term.code} · {term.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="rounded-lg bg-danger-50 p-3">
            <p className="text-xs font-semibold uppercase text-danger-700">Unstaffed sections</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums text-danger-800">{data?.unstaffedSections ?? '—'}</p>
          </div>
          <div className="rounded-lg bg-ink-50 p-3">
            <p className="text-xs font-semibold uppercase text-ink-500">Assigned instructors</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums text-ink-900">{data?.instructors.length ?? '—'}</p>
          </div>
        </div>
        {termId && (
          <div className="mt-5 overflow-hidden rounded-lg border border-ink-200">
            <DataTable
              caption="Faculty teaching workload"
              columns={columns}
              rows={instructors}
              paginate
              loading={isLoading}
              error={error}
              onRetry={refetch}
              empty={
                <p className="p-8 text-center text-sm text-ink-500">No instructor assignments are available for this term.</p>
              }
            />
          </div>
        )}
        {termId && (
          <p className="mt-3 text-xs text-ink-500">
            Allowed load is the default {data?.allowedLoad ?? 12} credit hours a term until HR designations carry their own.
            Instructors are HR faculty records; until HR employees are added, every section shows as unstaffed.
          </p>
        )}
      </section>
    </div>
  );
}
