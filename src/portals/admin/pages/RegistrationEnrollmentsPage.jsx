import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BookCheck, ClipboardList, Layers, LogOut, Search, ShieldCheck, TriangleAlert, Undo2, UserPlus, Users } from 'lucide-react';
import { closeEnrollment } from '@/features/registration/api';
import { useEnrollments, useRegistrationMutation, useRegistrationSummary } from '@/features/registration/queries';
import { TermSelect, TypeBadge, defaultTerm } from '@/features/registration/components/RegistrationUi';
import { RegisterStudentDrawer } from '@/features/registration/components/RegisterStudentDrawer';
import { BulkRegisterWizard } from '@/features/registration/components/BulkRegisterWizard';
import { useStudentLookups } from '@/features/students/queries';
import { StudentCell, Tile } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, FilterSelect, PageHeader, StatusBadge, usePrompt } from '@/shared/ui';
import { DataTable, SearchInput, TableCard, TablePagination, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useListParams } from '@/shared/hooks/useListParams';
import { formatDate, humanize } from '@/shared/lib/format';

const DEFAULTS = { termId: '', page: 1, pageSize: 25, search: '', batchId: '', status: 'registered', type: '', flag: '' };

/** A-242 Enrollments — docs/13 RG2–RG10, RG12, RG15, RG16. */
export default function RegistrationEnrollmentsPage() {
  useDocumentTitle('Enrollments');
  const { data: me } = useMe();
  const lookups = useStudentLookups();
  const terms = lookups.data?.terms ?? [];
  const [params, update, active] = useListParams(DEFAULTS);
  const termId = params.termId || defaultTerm(terms, 'next');
  const [search, setSearch] = useState(params.search);
  const debounced = useDebouncedValue(search, 300);
  useEffect(() => { if (debounced !== params.search) update({ search: debounced, page: 1 }); }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps
  const query = Object.fromEntries(Object.entries({ ...params, termId }).filter(([, value]) => value !== ''));
  const list = useEnrollments(query);
  const summary = useRegistrationSummary(termId);
  const close = useRegistrationMutation(closeEnrollment);
  const [ask, promptDialog] = usePrompt();
  const [drawer, setDrawer] = useState(null);
  const term = terms.find((row) => String(row.id) === termId);
  const k = summary.data ?? {};

  const act = async (row, action) => {
    const values = await ask({ title: action === 'drop' ? `Drop ${row.courseCode} for ${row.fullName}?` : `Withdraw ${row.fullName} from ${row.courseCode} (W)?`, description: action === 'drop' ? 'Dropped courses leave no transcript entry. The seat is freed.' : 'The transcript will show W, which does not count in the CGPA. The seat is freed.',
      submitLabel: action === 'drop' ? 'Drop course' : 'Withdraw', fields: [{ name: 'reason', label: 'Reason', type: 'textarea', required: true }] });
    const reason = values?.reason?.trim();
    if (!reason) return;
    close.mutate({ id: row.id, action, reason }, { onSuccess: () => toast.success(action === 'drop' ? 'Course dropped' : 'Course withdrawn (W)'), onError: (error) => toast.error(error.message) });
  };
  const chips = [['batchId', 'Batch', (lookups.data?.batches ?? []).find((batch) => String(batch.id) === params.batchId)?.code], ['status', 'Status', humanize(params.status)], ['type', 'Type', humanize(params.type)], ['flag', 'Flag', params.flag === 'override' ? 'Registrar override' : 'Provisional prerequisite']]
    .filter(([name]) => active.includes(name) && params[name]).map(([name, label, value]) => ({ key: name, label: `${label}: ${value}`, onRemove: () => update({ [name]: '', page: 1 }) }));
  const mode = k.mode === 'drop' ? 'drop' : k.mode === 'withdraw' ? 'withdraw' : null;

  return (
    <div>
      <PageHeader title="Enrollments" description="Course registrations per term. Every registration — student, Registrar or bulk — passes the same rules: activation, holds, prerequisites, credit load, clashes and seats."
        actions={<>
          <TermSelect terms={terms} value={termId} onChange={(value) => update({ termId: value, page: 1 })} />
          {hasPermission(me, 'registration.enrollments.create') && <>
            <Button variant="secondary" onClick={() => setDrawer('bulk')}><Layers className="size-4" />Bulk register</Button>
            <Button onClick={() => setDrawer('student')}><UserPlus className="size-4" />Register student</Button>
          </>}
        </>} />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Registered students" value={k.registeredStudents ?? '—'} foot={`${k.activated ?? 0} activated · ${k.notYetRegistered ?? 0} not yet registered`} icon={Users} />
        <Tile label="Under 12 credits" value={k.underLoad ?? '—'} foot="Warning only (RG7)" icon={TriangleAlert} tone={k.underLoad ? 'warn' : 'default'} />
        <Tile label="Repeat / improvement" value={k.repeats ?? '—'} foot={`${k.provisional ?? 0} with a prerequisite still in progress`} icon={BookCheck} />
        <Tile label="Registrar overrides" value={k.overrides ?? '—'} foot={k.mode === 'withdraw' ? `Withdrawal (W) until ${formatDate(k.withdrawUntil)}` : k.mode === 'closed' ? 'Changes closed for this term' : 'Changes are drops (no record)'} icon={ShieldCheck} />
      </div>
      <TableCard className="mt-6">
        <TableToolbar chips={chips} onClearAll={() => update({ batchId: '', status: '', type: '', flag: '', page: 1 })}
          actions={<div className="flex flex-wrap items-center gap-2">
            <FilterSelect label="Batch" value={params.batchId} onChange={(batchId) => update({ batchId, page: 1 })} options={(lookups.data?.batches ?? []).map((batch) => ({ value: String(batch.id), label: batch.code }))} />
            <FilterSelect label="Status" value={params.status} onChange={(status) => update({ status, page: 1 })} options={['registered', 'dropped', 'withdrawn', 'completed'].map((value) => ({ value, label: humanize(value) }))} />
            <FilterSelect label="Type" value={params.type} onChange={(type) => update({ type, page: 1 })} options={['regular', 'repeat', 'improvement'].map((value) => ({ value, label: humanize(value) }))} />
            <FilterSelect label="Flag" value={params.flag} onChange={(flag) => update({ flag, page: 1 })} options={[{ value: 'override', label: 'Registrar override' }, { value: 'provisional', label: 'Provisional prerequisite' }]} allLabel="Any" />
          </div>}>
          <SearchInput value={search} onChange={setSearch} placeholder="Student, reg no or course…" />
        </TableToolbar>
        <DataTable caption="Enrollments" rows={list.data?.items ?? []} loading={list.isLoading} error={list.error} onRetry={list.refetch} filtered={chips.length > 0 || Boolean(params.search)}
          onClearFilters={() => { setSearch(''); update({ search: '', batchId: '', status: '', type: '', flag: '', page: 1 }); }}
          columns={[
            { key: 'fullName', header: 'Student', cell: (row) => <StudentCell id={row.studentId} name={row.fullName} registrationNo={row.registrationNo} hint={row.batchCode} /> },
            { key: 'courseCode', header: 'Course', cell: (row) => <span><span className="font-mono text-[12.5px] font-semibold">{row.courseCode}</span> <span className="text-ink-500">· Sec {row.sectionCode}</span><span className="block max-w-64 truncate text-[12px] text-ink-600">{row.courseTitle} · {row.credits} cr</span></span> },
            { key: 'enrollmentType', header: 'Type', cell: (row) => <TypeBadge type={row.enrollmentType} /> },
            { key: 'status', header: 'Status', cell: (row) => <span><StatusBadge status={row.status === 'registered' ? 'active' : row.status === 'withdrawn' ? 'cancelled' : row.status} label={row.status === 'withdrawn' ? 'Withdrawn (W)' : humanize(row.status)} />{row.statusReason && <span className="block max-w-56 truncate text-[11.5px] text-ink-500" title={row.statusReason}>{row.statusReason}</span>}</span> },
            { key: 'overrideReason', header: 'Notes', priority: 1, cell: (row) => <span className="block max-w-60 overflow-hidden text-[12px]">
              {row.overrideReason && <span className="block truncate text-warning-700" title={`Override by ${row.overrideByUsername}: ${row.overrideReason}`}>Override · {row.overrideByUsername}: {row.overrideReason}</span>}
              {Number(row.provisionalPrerequisite) === 1 && <span className="block text-info-700">Prerequisite in progress</span>}
              {!row.overrideReason && Number(row.provisionalPrerequisite) !== 1 && <span className="text-ink-400">—</span>}</span> },
            { key: 'registeredAt', header: 'Registered', priority: 1, cell: (row) => <span className="text-[12.5px]">{formatDate(row.registeredAt)}</span> },
          ]}
          rowActions={(row) => row.status === 'registered' && hasPermission(me, 'registration.enrollments.update') && mode && [
            mode === 'drop' ? { label: 'Drop course', icon: Undo2, onSelect: () => act(row, 'drop') } : { label: 'Withdraw (W)', icon: LogOut, onSelect: () => act(row, 'withdraw') },
          ]}
          empty={<EmptyState icon={params.search ? Search : ClipboardList} title="No enrollments" description={`Nothing registered in ${term?.code ?? 'this term'} with these filters yet.`} />} />
        <TablePagination meta={list.data?.meta} onPageChange={(page) => update({ page })} onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })} />
      </TableCard>
      <RegisterStudentDrawer open={drawer === 'student'} onOpenChange={(open) => setDrawer(open ? 'student' : null)} termId={termId} termCode={term?.code} canOverride={hasPermission(me, 'registration.enrollments.approve')} />
      {promptDialog}
      <BulkRegisterWizard open={drawer === 'bulk'} onOpenChange={(open) => setDrawer(open ? 'bulk' : null)} termId={termId} termCode={term?.code} batches={lookups.data?.batches} sections={lookups.data?.sections} />
    </div>
  );
}
