import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarCheck2, FileUp, GraduationCap, Lock, Search, ShieldAlert, UserPlus, Users } from 'lucide-react';
import { useStudentLookups, useStudents, useStudentSummary } from '@/features/students/queries';
import { AddStudentDrawer } from '@/features/students/components/AddStudentDrawer';
import { STANDINGS, STATUSES, StandingBadge, Tile } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, FilterSelect, PageHeader, StatusBadge } from '@/shared/ui';
import { DataTable, SearchInput, TableCard, TablePagination, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useListParams } from '@/shared/hooks/useListParams';
import { humanize } from '@/shared/lib/format';

const DEFAULTS = { page: 1, pageSize: 25, search: '', programId: '', batchId: '', status: '', standing: '', holds: '' };

/** A-401 Students — docs/13 §8.0. KPIs, filters, paged list; row → A-402 Student 360. */
export default function StudentsPage() {
  useDocumentTitle('Students');
  const navigate = useNavigate();
  const { data: me } = useMe();
  const [params, update, active] = useListParams(DEFAULTS);
  const [search, setSearch] = useState(params.search);
  const debounced = useDebouncedValue(search, 300);
  useEffect(() => { if (debounced !== params.search) update({ search: debounced }); }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps
  const query = Object.fromEntries(Object.entries(params).filter(([, value]) => value !== ''));
  const students = useStudents(query);
  const summary = useStudentSummary();
  const lookups = useStudentLookups();
  const [adding, setAdding] = useState(false);
  const programs = lookups.data?.programs ?? [];
  const batches = (lookups.data?.batches ?? []).filter((batch) => !params.programId || String(batch.programId) === params.programId);
  const k = summary.data ?? {};

  const chips = [
    ['programId', 'Programme', programs.find((program) => String(program.id) === params.programId)?.code],
    ['batchId', 'Batch', (lookups.data?.batches ?? []).find((batch) => String(batch.id) === params.batchId)?.code],
    ['status', 'Status', humanize(params.status)],
    ['standing', 'Standing', humanize(params.standing)],
    ['holds', 'Holds', 'Has active holds'],
  ].filter(([name]) => active.includes(name)).map(([name, label, value]) => ({ key: name, label: `${label}: ${value}`, onRemove: () => update({ [name]: '' }) }));

  const columns = [
    { key: 'registrationNo', header: 'Reg no', cell: (row) => <span className="font-mono text-[12.5px]">{row.registrationNo}</span> },
    { key: 'fullName', header: 'Student', cell: (row) => <span><span className="font-medium text-ink-900">{row.fullName}</span><span className="block text-[12px] text-ink-500">s/d/o {row.fatherName}</span></span> },
    { key: 'programCode', header: 'Programme', cell: (row) => <span title={row.programName}>{row.programCode}</span> },
    { key: 'batchCode', header: 'Batch / section', priority: 1, cell: (row) => <span>{row.batchCode ?? '—'}{row.sectionCode && <span className="text-ink-500"> · {row.sectionCode}</span>}</span> },
    { key: 'currentSemester', header: 'Sem', align: 'right', cell: (row) => row.currentSemester || '—' },
    { key: 'cgpa', header: 'CGPA', align: 'right', cell: (row) => <span className="tabular-nums">{Number(row.cgpa).toFixed(2)}</span> },
    { key: 'academicStanding', header: 'Standing', cell: (row) => <StandingBadge standing={row.academicStanding} /> },
    { key: 'activeHolds', header: 'Holds', align: 'right', cell: (row) => (row.activeHolds ? <span className="inline-flex items-center gap-1 font-semibold text-danger-700"><Lock className="size-3.5" aria-hidden="true" />{row.activeHolds}</span> : <span className="text-ink-400">0</span>) },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Students" description="Every student record — from Admissions, imported from the previous system, or added by the Registrar. Open a row for the full 360° record."
        actions={<>
          {hasPermission(me, 'students.term-activation.view') && <Button variant="secondary" asChild><Link to="/admin/students/term-activation"><CalendarCheck2 className="size-4" />Term activation</Link></Button>}
          {hasPermission(me, 'students.imports.create') && <Button variant="secondary" asChild><Link to="/admin/students/import"><FileUp className="size-4" />Import</Link></Button>}
          {hasPermission(me, 'students.students.create') && <Button onClick={() => setAdding(true)}><UserPlus className="size-4" />Add student</Button>}
        </>} />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Active" value={k.active ?? '—'} foot={`${k.total ?? 0} records in all`} icon={Users} />
        <Tile label="On leave" value={k.onLeave ?? '—'} foot="Frozen semester" icon={GraduationCap} />
        <Tile label="On probation" value={k.probation ?? '—'} foot="CGPA below the probation line" icon={ShieldAlert} tone={k.probation ? 'warn' : 'default'} />
        <Tile label="With holds" value={k.withHolds ?? '—'} foot="Blocked from registration or results" icon={Lock} tone={k.withHolds ? 'warn' : 'default'} />
      </div>
      <TableCard className="mt-6">
        <TableToolbar chips={chips} onClearAll={() => update({ programId: '', batchId: '', status: '', standing: '', holds: '' })}
          actions={<div className="flex flex-wrap items-center gap-2">
            <FilterSelect label="Programme" value={params.programId} onChange={(programId) => update({ programId, batchId: '' })} options={programs.map((program) => ({ value: String(program.id), label: program.code }))} allLabel="All" />
            <FilterSelect label="Batch" value={params.batchId} onChange={(batchId) => update({ batchId })} options={batches.map((batch) => ({ value: String(batch.id), label: batch.code }))} allLabel="All" />
            <FilterSelect label="Status" value={params.status} onChange={(status) => update({ status })} options={STATUSES.map((value) => ({ value, label: humanize(value) }))} allLabel="All" />
            <FilterSelect label="Standing" value={params.standing} onChange={(standing) => update({ standing })} options={STANDINGS.map((value) => ({ value, label: value === 'deans_list' ? "Dean's list" : humanize(value) }))} allLabel="All" />
            <FilterSelect label="Holds" value={params.holds} onChange={(holds) => update({ holds })} options={[{ value: '1', label: 'Has holds' }]} allLabel="Any" />
          </div>}>
          <SearchInput value={search} onChange={setSearch} placeholder="Name, reg no, father name or email…" />
        </TableToolbar>
        <DataTable caption="Students" columns={columns} rows={students.data?.items ?? []} loading={students.isLoading} error={students.error} onRetry={students.refetch}
          onRowClick={(row) => navigate(`/admin/students/${row.id}`)} filtered={chips.length > 0 || Boolean(params.search)} onClearFilters={() => { setSearch(''); update({ search: '', programId: '', batchId: '', status: '', standing: '', holds: '' }); }}
          empty={<EmptyState icon={Search} title="No students found" description="Try another search or clear the filters." />} />
        <TablePagination meta={students.data?.meta} onPageChange={(page) => update({ page })} onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })} />
      </TableCard>
      <AddStudentDrawer open={adding} onOpenChange={setAdding} onCreated={(result) => navigate(`/admin/students/${result.id}`, { state: { initialPassword: result.initialPassword, username: result.username } })} />
    </div>
  );
}
