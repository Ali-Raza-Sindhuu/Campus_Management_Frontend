import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { Award, GraduationCap, Plus, Star } from 'lucide-react';
import { useGrowth, useHrLookups, useHrMutation } from '@/features/hr/queries';
import { approveAppraisal, closeAppraisalCycle, createAppraisalCycle, createTrainingProgram, nominateEmployee, setNominationStatus, submitAppraisal } from '@/features/hr/api';
import { ActionDialog, EmployeeCell, Progress, rupees, today } from '@/features/hr/components/HrUi';
import { Badge, Button, Card, EmptyState, Field, FilterSelect, Input, PageHeader, QueryState, Select, Skeleton, StatusBadge, Textarea } from '@/shared/ui';
import { DataTable, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

const CRITERIA = ['Teaching', 'Research', 'Service', 'Conduct'];
const parseScores = (value) => { try { return Array.isArray(value) ? value : JSON.parse(value ?? '[]'); } catch { return []; } };
const fail = (error) => toast.error(error.message);

/** A-711 Appraisals and A-712 Training — docs/13 §11.0 HR18 (design ref 08). */
export default function HrGrowthPage() {
  const training = useLocation().pathname.endsWith('/training');
  useDocumentTitle(training ? 'Training' : 'Appraisals');
  const growth = useGrowth();
  return <QueryState query={growth} loading={<Skeleton className="h-96 rounded-xl" />}>{(data) => (training ? <Training data={data} /> : <Appraisals data={data} />)}</QueryState>;
}

function Appraisals({ data }) {
  const [cycleId, setCycleId] = useState(String(data.cycles.find((cycle) => cycle.status === 'open')?.id ?? data.cycles[0]?.id ?? ''));
  const [dialog, setDialog] = useState(null);
  const approve = useHrMutation(({ id, version }) => approveAppraisal(id, version));
  const close = useHrMutation(closeAppraisalCycle);
  const rows = data.appraisals.filter((row) => !cycleId || String(row.cycleId) === cycleId);
  const columns = [
    { key: 'fullName', header: 'Employee', cell: (row) => <EmployeeCell id={row.employeeId} name={row.fullName} no={row.employeeNo} /> },
    ...CRITERIA.map((criterion) => ({ key: criterion, header: criterion, align: 'right', cell: (row) => parseScores(row.scores).find((score) => score.criterion === criterion)?.rating ?? '—' })),
    { key: 'totalRating', header: 'Overall', align: 'right', cell: (row) => <span className="inline-flex items-center gap-1 font-semibold text-ink-900"><Star className="size-3.5 text-gold-500" aria-hidden="true" />{Number(row.totalRating).toFixed(2)}</span> },
    { key: 'reviewerName', header: 'Reviewer', priority: 1 },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
    { key: 'actions', header: '', cell: (row) => row.status === 'submitted' && <Button can="hr.appraisals.approve" size="sm" variant="soft" loading={approve.isPending && approve.variables?.id === row.id} onClick={() => approve.mutate({ id: row.id, version: row.version }, { onSuccess: () => toast.success('Appraisal approved'), onError: fail })}>Approve</Button> },
  ];
  const cycle = data.cycles.find((row) => String(row.id) === cycleId);
  return (
    <div>
      <PageHeader title="Appraisals"
        actions={<>{cycle?.status === 'open' && <Button can="hr.appraisals.approve" variant="secondary" loading={close.isPending} onClick={() => close.mutate(cycle.id, { onSuccess: () => toast.success('Cycle closed'), onError: fail })}>Close cycle</Button>}<Button can="hr.appraisals.create" variant="secondary" onClick={() => setDialog('cycle')}>New cycle</Button><Button can="hr.appraisals.create" onClick={() => setDialog('review')} disabled={!cycle || cycle.status !== 'open'}><Plus className="size-4" />New review</Button></>} />
      <TableCard>
        <TableToolbar actions={<FilterSelect label="Cycle" value={cycleId} onChange={setCycleId} options={data.cycles.map((row) => ({ value: String(row.id), label: `${row.code} · ${row.status}` }))} allLabel="All cycles" />}>
          {cycle ? <p className="text-[13px] text-ink-600">{cycle.name} · {formatDate(cycle.startsOn)} – {formatDate(cycle.endsOn)}</p> : <span />}
        </TableToolbar>
        <DataTable caption="Appraisals" columns={columns} rows={rows} empty={<EmptyState icon={Award} title="No reviews in this cycle" description="Add a review for each employee." />} />
      </TableCard>
      {dialog === 'review' && <ReviewDialog cycle={cycle} selfAssessments={data.selfAssessments ?? []} onClose={() => setDialog(null)} />}
      {dialog === 'cycle' && <CycleDialog onClose={() => setDialog(null)} />}
    </div>
  );
}

function ReviewDialog({ cycle, selfAssessments, onClose }) {
  const lookups = useHrLookups();
  const [form, setForm] = useState({ employeeId: '', reviewerEmployeeId: '', comments: '', outcome: '', ...Object.fromEntries(CRITERIA.map((key) => [key, 3])) });
  const save = useHrMutation(submitAppraisal);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const overall = CRITERIA.reduce((sum, key) => sum + Number(form[key]), 0) / CRITERIA.length;
  const employees = lookups.data?.employees ?? [];
  const self = selfAssessments.find((row) => String(row.cycleId) === String(cycle.id) && String(row.employeeId) === form.employeeId);
  return (
    <ActionDialog open onOpenChange={(open) => !open && onClose()} title={`New review · ${cycle.code}`} description="The reviewer cannot review themselves, and each employee has one review per cycle."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={!form.employeeId || !form.reviewerEmployeeId} onClick={() => save.mutate({ cycleId: cycle.id, employeeId: Number(form.employeeId), reviewerEmployeeId: Number(form.reviewerEmployeeId), scores: CRITERIA.map((criterion) => ({ criterion, rating: Number(form[criterion]) })), comments: form.comments || undefined, outcome: form.outcome || undefined }, { onSuccess: () => { toast.success('Review submitted for approval'); onClose(); }, onError: fail })}>Submit review</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Employee" required>{(field) => <Select id={field.id} value={form.employeeId} onChange={set('employeeId')}><option value="">Choose</option>{employees.map((row) => <option key={row.id} value={String(row.id)}>{row.fullName}</option>)}</Select>}</Field>
        <Field label="Reviewer" required>{(field) => <Select id={field.id} value={form.reviewerEmployeeId} onChange={set('reviewerEmployeeId')}><option value="">Choose</option>{employees.filter((row) => String(row.id) !== form.employeeId).map((row) => <option key={row.id} value={String(row.id)}>{row.fullName}</option>)}</Select>}</Field>
      </div>
      {self && (
        <dl className="mt-5 space-y-3 rounded-xl bg-ink-50 p-4 text-[13.5px]">
          {[['Achieved this year', self.achievements], ['Plans', self.plans], ['Support needed', self.supportNeeded]].filter(([, text]) => text).map(([label, text]) => <div key={label}><dt className="font-medium text-ink-900">{label}</dt><dd className="mt-0.5 whitespace-pre-line text-ink-700">{text}</dd></div>)}
        </dl>
      )}
      <fieldset className="mt-5 space-y-3">
        <legend className="text-[13.5px] font-medium text-ink-900">Ratings (1 = poor, 5 = outstanding)</legend>
        {CRITERIA.map((criterion) => (
          <div key={criterion} className="flex items-center gap-3">
            <span className="w-24 text-sm text-ink-700">{criterion}</span>
            <div role="radiogroup" aria-label={criterion} className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((value) => (
                <button key={value} type="button" role="radio" aria-checked={Number(form[criterion]) === value} onClick={() => setForm({ ...form, [criterion]: value })}
                  className={cn('size-8 rounded-lg border text-sm font-semibold transition', Number(form[criterion]) === value ? 'border-brand-600 bg-brand-600 text-night-0' : 'border-ink-200 text-ink-600 hover:border-ink-300')}>{value}</button>
              ))}
            </div>
          </div>
        ))}
        <p className="text-sm text-ink-600">Overall <span className="font-semibold text-ink-900">{overall.toFixed(2)}</span></p>
      </fieldset>
      <div className="mt-4 grid gap-4">
        <Field label="Comments">{(field) => <Textarea id={field.id} rows={2} value={form.comments} onChange={set('comments')} />}</Field>
        <Field label="Outcome" helper="e.g. annual increment, training need">{(field) => <Input id={field.id} value={form.outcome} onChange={set('outcome')} />}</Field>
      </div>
    </ActionDialog>
  );
}

function CycleDialog({ onClose }) {
  const year = new Date().getFullYear();
  const [form, setForm] = useState({ code: `APR-${year + 1}`, name: `Annual performance evaluation ${year + 1}`, year: String(year + 1), startsOn: `${year + 1}-12-01`, endsOn: `${year + 2}-01-31` });
  const save = useHrMutation(createAppraisalCycle);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  return (
    <ActionDialog open onOpenChange={(open) => !open && onClose()} title="New appraisal cycle"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate(form, { onSuccess: () => { toast.success('Cycle created'); onClose(); }, onError: fail })}>Create cycle</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code" required>{(field) => <Input id={field.id} value={form.code} onChange={set('code')} />}</Field>
        <Field label="Year" required>{(field) => <Input id={field.id} inputMode="numeric" value={form.year} onChange={set('year')} />}</Field>
        <Field label="Name" required className="sm:col-span-2">{(field) => <Input id={field.id} value={form.name} onChange={set('name')} />}</Field>
        <Field label="Opens" required>{(field) => <Input id={field.id} type="date" value={form.startsOn} onChange={set('startsOn')} />}</Field>
        <Field label="Closes" required>{(field) => <Input id={field.id} type="date" value={form.endsOn} onChange={set('endsOn')} />}</Field>
      </div>
    </ActionDialog>
  );
}

function Training({ data }) {
  const [dialog, setDialog] = useState(null);
  const transition = useHrMutation(({ id, ...body }) => setNominationStatus(id, body));
  const move = (row, status) => transition.mutate({ id: row.id, status, version: row.version }, { onSuccess: () => toast.success(`Nomination ${status}`), onError: fail });
  const columns = [
    { key: 'fullName', header: 'Employee', cell: (row) => <EmployeeCell id={row.employeeId} name={row.fullName} no={row.employeeNo} /> },
    { key: 'programName', header: 'Programme' },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
    { key: 'actions', header: '', cell: (row) => (
      <span className="flex justify-end gap-1">
        {row.status === 'nominated' && <><Button can="hr.training.update" size="sm" variant="ghost" onClick={() => move(row, 'rejected')}>Reject</Button><Button can="hr.training.update" size="sm" variant="soft" onClick={() => move(row, 'approved')}>Approve</Button></>}
        {row.status === 'approved' && <Button can="hr.training.update" size="sm" variant="soft" onClick={() => move(row, 'completed')}>Mark completed</Button>}
      </span>
    ) },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Training"
        actions={<><Button can="hr.training.create" variant="secondary" onClick={() => setDialog('nominate')} disabled={!data.programs.some((row) => row.status === 'open')}>Nominate</Button><Button can="hr.training.create" onClick={() => setDialog('program')}><Plus className="size-4" />New programme</Button></>} />
      {data.programs.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.programs.map((program) => {
            const taken = data.nominations.filter((row) => row.programId === program.id && ['approved', 'completed'].includes(row.status)).length;
            return (
              <Card key={program.id} className="p-5">
                <div className="flex items-start justify-between gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><GraduationCap className="size-[18px]" aria-hidden="true" /></span><StatusBadge status={program.status} /></div>
                <p className="mt-3 font-semibold text-ink-900">{program.name}</p>
                <p className="text-[12.5px] text-ink-500">{program.provider} · {formatDate(program.startsOn)} – {formatDate(program.endsOn)}</p>
                <p className="mt-2 line-clamp-2 text-[13px] text-ink-600">{program.description}</p>
                <div className="mt-4"><Progress value={(taken / Math.max(1, program.capacity)) * 100} label={`${taken} of ${program.capacity} seats`} /></div>
                <p className="mt-2 text-[12px] text-ink-500">Budget {rupees(program.budget)}</p>
              </Card>
            );
          })}
        </div>
      ) : <EmptyState icon={GraduationCap} title="No programmes" description="Add a development programme to start taking nominations." />}
      <TableCard><DataTable caption="Nominations" columns={columns} rows={data.nominations} empty={<EmptyState title="No nominations" description="Nominate employees to an open programme." />} /></TableCard>
      {dialog === 'program' && <ProgramDialog onClose={() => setDialog(null)} />}
      {dialog === 'nominate' && <NominateDialog programs={data.programs.filter((row) => row.status === 'open')} onClose={() => setDialog(null)} />}
    </div>
  );
}

function ProgramDialog({ onClose }) {
  const [form, setForm] = useState({ code: '', name: '', provider: '', description: '', startsOn: today(), endsOn: today(), capacity: '20', budget: '0' });
  const save = useHrMutation(createTrainingProgram);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  return (
    <ActionDialog open onOpenChange={(open) => !open && onClose()} title="New training programme"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate(form, { onSuccess: () => { toast.success('Programme created'); onClose(); }, onError: fail })}>Create programme</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code" required>{(field) => <Input id={field.id} value={form.code} onChange={set('code')} placeholder="OBE-2027" />}</Field>
        <Field label="Provider">{(field) => <Input id={field.id} value={form.provider} onChange={set('provider')} placeholder="NAHE, HEC" />}</Field>
        <Field label="Name" required className="sm:col-span-2">{(field) => <Input id={field.id} value={form.name} onChange={set('name')} />}</Field>
        <Field label="Starts" required>{(field) => <Input id={field.id} type="date" value={form.startsOn} onChange={set('startsOn')} />}</Field>
        <Field label="Ends" required>{(field) => <Input id={field.id} type="date" value={form.endsOn} onChange={set('endsOn')} />}</Field>
        <Field label="Seats" required>{(field) => <Input id={field.id} inputMode="numeric" value={form.capacity} onChange={set('capacity')} />}</Field>
        <Field label="Budget (PKR)">{(field) => <Input id={field.id} inputMode="numeric" value={form.budget} onChange={set('budget')} />}</Field>
        <Field label="Description" className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={3} value={form.description} onChange={set('description')} />}</Field>
      </div>
    </ActionDialog>
  );
}

function NominateDialog({ programs, onClose }) {
  const lookups = useHrLookups();
  const [form, setForm] = useState({ programId: String(programs[0]?.id ?? ''), employeeId: '', note: '' });
  const save = useHrMutation(nominateEmployee);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  return (
    <ActionDialog open onOpenChange={(open) => !open && onClose()} title="Nominate an employee"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={!form.programId || !form.employeeId} onClick={() => save.mutate({ programId: Number(form.programId), employeeId: Number(form.employeeId), note: form.note || undefined }, { onSuccess: () => { toast.success('Employee nominated'); onClose(); }, onError: fail })}>Nominate</Button></>}>
      <div className="grid gap-4">
        <Field label="Programme" required>{(field) => <Select id={field.id} value={form.programId} onChange={set('programId')}>{programs.map((row) => <option key={row.id} value={String(row.id)}>{row.name}</option>)}</Select>}</Field>
        <Field label="Employee" required>{(field) => <Select id={field.id} value={form.employeeId} onChange={set('employeeId')}><option value="">Choose</option>{(lookups.data?.employees ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.fullName} · {row.designationTitle}</option>)}</Select>}</Field>
        <Field label="Note">{(field) => <Input id={field.id} value={form.note} onChange={set('note')} />}</Field>
      </div>
    </ActionDialog>
  );
}
