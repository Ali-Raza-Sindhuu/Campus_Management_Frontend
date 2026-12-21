import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, Plus, Search } from 'lucide-react';
import { useEmployees, useHrLookups } from '@/features/hr/queries';
import { EmployeeCell, typeLabel } from '@/features/hr/components/HrUi';
import { Button, EmptyState, FilterSelect, PageHeader, SegmentedControl, StatusBadge } from '@/shared/ui';
import { DataTable, SearchInput, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';

const TYPES = ['permanent', 'tenure_track', 'contract', 'visiting', 'daily_wage'];
const STATUSES = ['onboarding', 'active', 'on_leave', 'suspended', 'resigned', 'terminated', 'retired'];

/** A-702 Employees — docs/13 §11.0 (design ref 02: directory table with avatar and status chips). */
export default function HrEmployeesPage() {
  useDocumentTitle('Employees');
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ q: '', departmentId: '', designationId: '', employmentType: '', status: '', isFaculty: '' });
  const params = useMemo(() => Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '')), [filters]);
  const employees = useEmployees(params);
  const lookups = useHrLookups();
  const rows = employees.data ?? [];
  const set = (patch) => setFilters((current) => ({ ...current, ...patch }));
  const chips = [
    ['departmentId', 'Department', (lookups.data?.departments ?? []).find((d) => String(d.id) === filters.departmentId)?.code],
    ['designationId', 'Designation', (lookups.data?.designations ?? []).find((d) => String(d.id) === filters.designationId)?.title],
    ['employmentType', 'Type', typeLabel(filters.employmentType)],
    ['status', 'Status', filters.status.replace('_', ' ')],
  ].filter(([key]) => filters[key]).map(([key, label, value]) => ({ key, label: `${label}: ${value}`, onRemove: () => set({ [key]: '' }) }));

  const download = () => {
    const csv = [['Employee no.', 'Name', 'Department', 'Designation', 'BPS', 'Type', 'Joined', 'Status'], ...rows.map((r) => [r.employeeNo, r.fullName, r.departmentName, r.designationTitle, r.bpsGrade, typeLabel(r.employmentType), r.joiningDate, r.status])]
      .map((line) => line.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'employees.csv'; a.click(); URL.revokeObjectURL(url);
  };

  const columns = [
    { key: 'fullName', header: 'Employee', cell: (row) => <EmployeeCell name={row.fullName} no={row.employeeNo} /> },
    { key: 'departmentName', header: 'Department', priority: 1, cell: (row) => <span title={row.departmentName}>{row.departmentCode} <span className="text-ink-500">· {row.departmentName.replace(/^Department of /, '')}</span></span> },
    { key: 'designationTitle', header: 'Designation', cell: (row) => <span>{row.designationTitle}{row.bpsGrade && <span className="ml-1.5 text-[12px] text-ink-500">{row.bpsGrade}</span>}</span> },
    { key: 'employmentType', header: 'Type', cell: (row) => typeLabel(row.employmentType) },
    { key: 'joiningDate', header: 'Joined', cell: (row) => formatDate(row.joiningDate) },
    { key: 'portal', header: 'Portal', cell: (row) => (row.userId ? <span className="text-ink-700">Account active</span> : <span className="text-ink-400">No account</span>) },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Employees" description="Faculty and staff records. Open a row for the service record, teaching load, leave and pay."
        actions={<><Button variant="secondary" onClick={download} disabled={!rows.length}><Download className="size-4" />Export CSV</Button><Button asChild><Link to="/admin/hr/employees/new"><Plus className="size-4" />New employee</Link></Button></>} />
      <TableCard className="mt-6">
        <TableToolbar chips={chips} onClearAll={() => set({ departmentId: '', designationId: '', employmentType: '', status: '' })}
          actions={<div className="flex flex-wrap items-center gap-2">
            <SegmentedControl label="Staff group" size="sm" value={filters.isFaculty} onChange={(isFaculty) => set({ isFaculty })} items={[{ value: '', label: 'All' }, { value: '1', label: 'Faculty' }, { value: '0', label: 'Staff' }]} />
            <FilterSelect label="Department" value={filters.departmentId} onChange={(departmentId) => set({ departmentId })} options={(lookups.data?.departments ?? []).map((d) => ({ value: String(d.id), label: `${d.code} · ${d.name}` }))} allLabel="All departments" />
            <FilterSelect label="Designation" value={filters.designationId} onChange={(designationId) => set({ designationId })} options={(lookups.data?.designations ?? []).map((d) => ({ value: String(d.id), label: d.title }))} allLabel="All designations" />
            <FilterSelect label="Type" value={filters.employmentType} onChange={(employmentType) => set({ employmentType })} options={TYPES.map((value) => ({ value, label: typeLabel(value) }))} allLabel="All types" />
            <FilterSelect label="Status" value={filters.status} onChange={(status) => set({ status })} options={STATUSES.map((value) => ({ value, label: value.replace('_', ' ') }))} allLabel="All statuses" />
          </div>}>
          <SearchInput value={filters.q} onChange={(q) => set({ q })} placeholder="Name, employee no. or email…" />
        </TableToolbar>
        <DataTable caption="Employees" columns={columns} rows={rows} loading={employees.isLoading} error={employees.error} onRetry={employees.refetch}
          onRowClick={(row) => navigate(`/admin/hr/employees/${row.id}`)} paginate defaultPageSize={15} filtered={chips.length > 0 || Boolean(filters.q)}
          empty={<EmptyState icon={Search} title="No employees found" description="Try another search or clear the filters." />} />
      </TableCard>
    </div>
  );
}
