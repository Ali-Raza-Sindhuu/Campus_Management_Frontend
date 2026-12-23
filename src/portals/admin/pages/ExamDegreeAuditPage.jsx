import { useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, ClipboardCheck, GraduationCap, ListChecks, XCircle } from 'lucide-react';
import { runDegreeAudit } from '@/features/exams/api';
import { useDegreeAudits, useExamBatches, useExamMutation } from '@/features/exams/queries';
import { ExamStudentPicker, PersonCell } from '@/features/exams/components/ExamUi';
import { ActionDialog, Section, Tile } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, Drawer, EmptyState, Field, FilterSelect, PageHeader, SegmentedControl, Select } from '@/shared/ui';
import { DataTable, SearchInput, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDateTime } from '@/shared/lib/format';

/** A-506 Degree audit — docs/13 §9.0 EX14: required courses, electives, credits, CGPA and holds against the curriculum. */
export default function ExamDegreeAuditPage() {
  useDocumentTitle('Degree audit');
  const { data: me } = useMe();
  const list = useDegreeAudits();
  const [running, setRunning] = useState(false);
  const [open, setOpen] = useState(null);
  const [filters, setFilters] = useState({ search: '', batch: '', eligible: '' });
  const set = (patch) => setFilters((value) => ({ ...value, ...patch }));
  const all = list.data ?? [];
  const text = filters.search.trim().toLowerCase();
  const isEligible = (row) => Boolean(Number(row.eligible));
  const rows = all.filter((row) => (!filters.batch || row.batchCode === filters.batch) && (!filters.eligible || String(isEligible(row)) === filters.eligible) && (!text || `${row.fullName} ${row.registrationNo}`.toLowerCase().includes(text)));
  const batches = [...new Set(all.map((row) => row.batchCode).filter(Boolean))].sort();
  const clear = () => setFilters({ search: '', batch: '', eligible: '' });
  const eligible = all.filter(isEligible).length;
  return (
    <div>
      <PageHeader title="Degree audit" description="Checks a student against the curriculum of their batch. Run it again after new results are published; only the latest audit counts for convocation."
        actions={hasPermission(me, 'exams.degree-audits.create') && <Button onClick={() => setRunning(true)}><ListChecks className="size-4" />Run audit</Button>} />
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Tile label="Students audited" value={all.length} foot="Latest audit of each student" icon={ClipboardCheck} />
        <Tile label="Eligible for the degree" value={eligible} foot="Every requirement met" icon={GraduationCap} />
        <Tile label="Requirements open" value={all.length - eligible} foot="Open a row to see what is missing" icon={ListChecks} />
      </div>
      <TableCard className="mt-6">
        <TableToolbar onClearAll={clear} chips={[['batch', `Batch: ${filters.batch}`], ['eligible', filters.eligible === 'true' ? 'Eligible' : 'Not eligible']].filter(([key]) => filters[key]).map(([key, label]) => ({ key, label, onRemove: () => set({ [key]: '' }) }))}
          actions={<div className="flex gap-2"><FilterSelect label="Batch" value={filters.batch} onChange={(batch) => set({ batch })} options={batches.map((value) => ({ value, label: value }))} /><FilterSelect label="Result" value={filters.eligible} onChange={(value) => set({ eligible: value })} options={[{ value: 'true', label: 'Eligible' }, { value: 'false', label: 'Not eligible' }]} /></div>}>
          <SearchInput value={filters.search} onChange={(search) => set({ search })} placeholder="Student or reg no…" />
        </TableToolbar>
        <DataTable key={JSON.stringify(filters)} caption="Degree audits" rows={rows} loading={list.isLoading} error={list.error} onRetry={list.refetch} paginate onRowClick={setOpen} filtered={Boolean(text || filters.batch || filters.eligible)} onClearFilters={clear}
          columns={[
            { key: 'fullName', header: 'Student', priority: 1, cell: (row) => <PersonCell name={row.fullName} registrationNo={row.registrationNo} hint={row.batchCode} /> },
            { key: 'required', header: 'Required courses', cell: (row) => <Progress done={row.result.passedRequired} total={row.result.requiredCount} /> },
            { key: 'credits', header: 'Credits', cell: (row) => <Progress done={row.result.earnedCredits} total={row.result.requiredCredits} /> },
            { key: 'cgpa', header: 'CGPA', align: 'right', cell: (row) => <span className={row.result.cgpa < row.result.minCgpa ? 'tabular-nums text-danger-700' : 'tabular-nums'}>{Number(row.result.cgpa ?? 0).toFixed(2)}</span> },
            { key: 'eligible', header: 'Result', priority: 1, cell: (row) => (isEligible(row) ? <Badge intent="success" dot>Eligible</Badge> : <Badge intent="warning" dot>{row.result.outstanding?.length ?? 0} open</Badge>) },
            { key: 'runAt', header: 'Audited', cell: (row) => <span className="text-[12.5px]">{formatDateTime(row.runAt)}</span> },
          ]}
          empty={<EmptyState icon={ClipboardCheck} title="No audits yet" description="Run an audit for one student or a whole batch." />} />
      </TableCard>
      <RunDialog open={running} onOpenChange={setRunning} />
      <AuditDrawer audit={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function Progress({ done = 0, total = 0 }) {
  const percent = total ? Math.min(100, Math.round((100 * done) / total)) : 0;
  return <span className="flex items-center gap-2"><span className="h-1.5 w-20 overflow-hidden rounded-full bg-ink-100"><span className="block h-full bg-brand-600" style={{ width: `${percent}%` }} /></span><span className="text-[12.5px] tabular-nums text-ink-600">{done} of {total}</span></span>;
}

function RunDialog({ open, onOpenChange }) {
  const batches = useExamBatches();
  const [scope, setScope] = useState('student');
  const [student, setStudent] = useState(null);
  const [batchId, setBatchId] = useState('');
  const run = useExamMutation(runDegreeAudit);
  const submit = () => run.mutate(scope === 'batch' ? { batchId: Number(batchId) } : { studentId: Number(student.id) }, {
    onSuccess: (result) => { toast.success(scope === 'batch' ? `${result.audits.length} students audited · ${result.eligible} eligible` : `${result.student.fullName}: ${result.eligible ? 'eligible' : `${result.outstanding.length} requirements open`}`); setStudent(null); onOpenChange(false); },
    onError: (error) => toast.error(error.errors?.[0]?.message ?? error.message),
  });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title="Run degree audit" footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit} loading={run.isPending} disabled={scope === 'batch' ? !batchId : !student}>Run audit</Button></>}>
      <div className="space-y-4">
        <SegmentedControl label="Audit" value={scope} onChange={setScope} items={[{ value: 'student', label: 'One student' }, { value: 'batch', label: 'Whole batch' }]} />
        {scope === 'student' ? <ExamStudentPicker value={student} onChange={setStudent} />
          : <Field label="Batch" required>{(field) => <Select id={field.id} value={batchId} onChange={(event) => setBatchId(event.target.value)}><option value="">Choose a batch</option>{(batches.data ?? []).map((row) => <option key={row.id} value={row.id} disabled={!row.students}>{row.code} · {row.students} active student{row.students === 1 ? '' : 's'}</option>)}</Select>}</Field>}
      </div>
    </ActionDialog>
  );
}

function AuditDrawer({ audit, onClose }) {
  const r = audit?.result;
  const courses = (r?.outstanding ?? []).filter((row) => row.type === 'course');
  const other = (r?.outstanding ?? []).filter((row) => row.type !== 'course');
  return (
    <Drawer open={Boolean(audit)} onOpenChange={(open) => !open && onClose()} title={audit ? `${audit.fullName} · degree audit` : 'Degree audit'} description={audit ? `${audit.registrationNo} · ${audit.batchCode ?? 'No batch'} · ${formatDateTime(audit.runAt)}` : undefined} formTitle="Requirements">
      {r && (
        <div className="space-y-5">
          <p className={r.eligible ? 'flex items-center gap-2 rounded-lg bg-success-50 px-4 py-3 text-[13.5px] font-medium text-success-700' : 'flex items-center gap-2 rounded-lg bg-warning-50 px-4 py-3 text-[13.5px] font-medium text-warning-700'}>
            {r.eligible ? <CheckCircle2 className="size-5" /> : <XCircle className="size-5" />}{r.eligible ? 'Every requirement is met. The degree can be conferred after graduation clearance.' : `${r.outstanding.length} requirement${r.outstanding.length === 1 ? '' : 's'} still open.`}</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Tile label="Required courses" value={`${r.passedRequired} / ${r.requiredCount}`} /><Tile label="Credits earned" value={`${r.earnedCredits} / ${r.requiredCredits}`} /><Tile label="CGPA" value={Number(r.cgpa).toFixed(2)} foot={`Minimum ${Number(r.minCgpa).toFixed(2)}`} />
          </div>
          {r.electiveGroups?.length > 0 && <Section title="Elective groups"><ul className="space-y-2">{r.electiveGroups.map((group) => <li key={group.name} className="flex items-center justify-between text-[13px]"><span>{group.name}</span><Progress done={group.earnedCredits} total={group.minCredits} /></li>)}</ul></Section>}
          {other.length > 0 && <Section title="Other requirements"><ul className="space-y-1.5 text-[13px] text-warning-700">{other.map((row) => <li key={row.reason}>{row.reason}</li>)}</ul></Section>}
          {courses.length > 0 && <Section title={`Required courses not passed (${courses.length})`} bodyClassName="p-0"><ul className="max-h-96 divide-y divide-ink-100 overflow-y-auto">{courses.map((row) => <li key={row.courseId} className="flex justify-between gap-3 px-5 py-2 text-[13px]"><span><span className="font-mono font-semibold">{row.code}</span> {row.title}</span><span className="shrink-0 text-ink-500">Semester {row.semester}</span></li>)}</ul></Section>}
        </div>
      )}
    </Drawer>
  );
}
