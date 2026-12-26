import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Award, CheckCheck, GraduationCap, Pencil, Plus, Square, X } from 'lucide-react';
import { useAwards, useFinanceLookups, useFinanceMutation, usePayers, useScholarshipApplications, useSchemes } from '@/features/finance/queries';
import { createAward, endAward, reviewApplication, saveScheme } from '@/features/finance/api';
import { ActionDialog, PayerCell, rupees } from '@/features/finance/components/FinanceUi';
import { Badge, Button, Checkbox, EmptyState, Field, Input, PageHeader, Select, StatusBadge, Tabs, Textarea } from '@/shared/ui';
import { DataTable, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, humanize } from '@/shared/lib/format';

const TYPES = ['merit', 'need_based', 'sports', 'employee_ward', 'hafiz', 'external'];
const value = (row) => (row.valueType === 'percent' ? `${Number(row.value)}% of tuition` : rupees(row.value));

/** A-606 Scholarships — docs/13 §10.0 F6, F21: schemes, applications → award, awards as tuition concessions on the next term's voucher. */
export default function FinanceScholarshipsPage() {
  useDocumentTitle('Scholarships');
  const [params, setParams] = useSearchParams();
  const applications = useScholarshipApplications();
  const waiting = (applications.data ?? []).filter((row) => row.status === 'submitted').length;
  return (
    <div>
      <PageHeader title="Scholarships" description="Awards become a concession line on the student's next term voucher, capped at tuition. Employee-ward awards end automatically when the employee leaves (HR)." />
      <Tabs className="mt-4" label="Scholarship sections" value={params.get('tab') ?? 'awards'} onValueChange={(tab) => setParams({ tab })}
        tabs={[{ value: 'awards', label: 'Awards', content: <Awards /> }, { value: 'applications', label: 'Applications', count: waiting || undefined, content: <Applications query={applications} /> }, { value: 'schemes', label: 'Schemes', content: <Schemes /> }]} />
    </div>
  );
}

function Awards() {
  const awards = useAwards();
  const [adding, setAdding] = useState(false);
  const [ending, setEnding] = useState(null);
  const [reason, setReason] = useState('');
  const end = useFinanceMutation(endAward);
  const columns = [
    { key: 'fullName', header: 'Student', cell: (row) => <PayerCell payerType="student" payerId={row.studentId} name={row.fullName} reference={row.registrationNo} hint={row.programCode} /> },
    { key: 'schemeName', header: 'Scheme', cell: (row) => <span>{row.schemeName}<span className="block text-[12px] text-ink-500">{humanize(row.schemeType)}</span></span> },
    { key: 'value', header: 'Value', cell: value },
    { key: 'terms', header: 'Terms', cell: (row) => (row.termFrom === row.termTo ? row.termFrom : `${row.termFrom} – ${row.termTo}`) },
    { key: 'employeeName', header: 'Linked employee', cell: (row) => (row.employeeName ? <span className="text-[12.5px]">{row.employeeName}<span className="block font-mono text-ink-500">{row.employeeNo}</span></span> : <span className="text-ink-400">—</span>) },
    { key: 'status', header: 'Status', cell: (row) => <span><StatusBadge status={row.status === 'ended' ? 'closed' : row.status} label={humanize(row.status)} />{row.endedReason && <span className="block max-w-48 truncate text-[11.5px] text-ink-500">{row.endedReason}</span>}</span> },
  ];
  return (
    <TableCard>
      <TableToolbar actions={<Button onClick={() => setAdding(true)}><Plus className="size-4" />Award scholarship</Button>}><p className="text-[13px] text-ink-500">Approver must not be the person who applied it to a voucher; awards apply to vouchers issued after approval.</p></TableToolbar>
      <DataTable caption="Awards" columns={columns} rows={awards.data ?? []} loading={awards.isLoading} error={awards.error} onRetry={awards.refetch} paginate
        rowActions={(row) => row.status === 'active' && [{ label: 'End award', icon: Square, danger: true, onSelect: () => setEnding(row) }]}
        empty={<EmptyState icon={Award} title="No awards yet" description="Award from an application or directly." />} />
      <AwardDialog open={adding} onOpenChange={setAdding} />
      <ActionDialog open={Boolean(ending)} onOpenChange={(open) => !open && setEnding(null)} title={`End ${ending?.schemeName}?`} description={`${ending?.fullName} · vouchers already issued keep their concession.`}
        footer={<><Button variant="secondary" onClick={() => setEnding(null)}>Cancel</Button><Button variant="danger" loading={end.isPending} disabled={reason.trim().length < 3} onClick={() => end.mutate({ id: ending.id, reason }, { onSuccess: () => { toast.success('Award ended'); setEnding(null); setReason(''); }, onError: (error) => toast.error(error.message) })}>End award</Button></>}>
        <Field label="Reason" required>{(field) => <Textarea id={field.id} rows={2} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. CGPA below the renewal minimum" />}</Field>
      </ActionDialog>
    </TableCard>
  );
}

function AwardDialog({ open, onOpenChange, application = null }) {
  const lookups = useFinanceLookups();
  const schemes = useSchemes();
  const [term, setTerm] = useState('');
  const payers = usePayers(term);
  const [student, setStudent] = useState(null);
  const [form, setForm] = useState({ schemeId: '', termFromId: '', termToId: '', value: '', employeeId: '' });
  useEffect(() => { if (open) { setStudent(application ? { id: application.studentId, name: application.fullName, reference: application.registrationNo } : null); setForm({ schemeId: application ? String(application.schemeId) : '', termFromId: '', termToId: '', value: '', employeeId: '' }); } }, [open, application]);
  const create = useFinanceMutation(createAward);
  const review = useFinanceMutation(reviewApplication);
  const scheme = (schemes.data ?? []).find((row) => String(row.id) === form.schemeId);
  const ward = scheme?.schemeType === 'employee_ward';
  const terms = lookups.data?.terms ?? [];
  const body = { termFromId: Number(form.termFromId), termToId: Number(form.termToId), value: form.value ? Number(form.value) : undefined, employeeId: form.employeeId ? Number(form.employeeId) : undefined };
  const submit = () => (application
    ? review.mutate({ id: application.id, decision: 'approve', version: application.version, ...body }, { onSuccess: () => { toast.success('Scholarship awarded'); onOpenChange(false); }, onError: (error) => toast.error(error.message) })
    : create.mutate({ schemeId: Number(form.schemeId), studentId: student.id, ...body }, { onSuccess: () => { toast.success('Scholarship awarded'); onOpenChange(false); }, onError: (error) => toast.error(error.message) }));
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title={application ? `Award ${application.schemeName}` : 'Award scholarship'} description="Applies to the chosen terms' vouchers as a concession on tuition."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button loading={create.isPending || review.isPending} disabled={!student || !form.schemeId || !form.termFromId || !form.termToId || (ward && !form.employeeId)} onClick={submit}>Award</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        {student ? <div className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2 text-[13px] sm:col-span-2"><span><span className="font-semibold">{student.name}</span> · <span className="font-mono">{student.reference}</span></span>{!application && <Button variant="ghost" size="sm" onClick={() => setStudent(null)}>Change</Button>}</div> : (
          <Field label="Student" required className="sm:col-span-2">{(field) => <div><Input id={field.id} value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Name or registration number" autoComplete="off" />
            {term.length >= 2 && <ul className="mt-1 rounded-lg border border-ink-200">{(payers.data ?? []).filter((row) => row.payerType === 'student').map((row) => <li key={row.id}><button type="button" className="w-full px-3 py-2 text-left text-[13px] hover:bg-ink-50" onClick={() => setStudent(row)}>{row.name} <span className="font-mono text-ink-500">{row.reference}</span></button></li>)}</ul>}</div>}</Field>
        )}
        <Field label="Scheme" required className="sm:col-span-2">{(field) => <Select id={field.id} value={form.schemeId} disabled={Boolean(application)} onChange={(event) => setForm({ ...form, schemeId: event.target.value })}><option value="">Choose</option>{(schemes.data ?? []).filter((row) => row.status === 'active').map((row) => <option key={row.id} value={String(row.id)}>{row.name} · {value(row)}</option>)}</Select>}</Field>
        <Field label="From term" required>{(field) => <Select id={field.id} value={form.termFromId} onChange={(event) => setForm({ ...form, termFromId: event.target.value, termToId: form.termToId || event.target.value })}><option value="">Choose</option>{terms.map((row) => <option key={row.id} value={String(row.id)}>{row.code}</option>)}</Select>}</Field>
        <Field label="To term" required>{(field) => <Select id={field.id} value={form.termToId} onChange={(event) => setForm({ ...form, termToId: event.target.value })}><option value="">Choose</option>{terms.map((row) => <option key={row.id} value={String(row.id)}>{row.code}</option>)}</Select>}</Field>
        <Field label={`Value override (${scheme?.valueType === 'fixed' ? 'PKR' : '%'})`} helper={scheme ? `Scheme default: ${value(scheme)}` : undefined}>{(field) => <Input id={field.id} type="number" min="1" value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} />}</Field>
        {ward && <Field label="Employee (parent)" required helper="Must be an active employee; ends with their separation.">{(field) => <Select id={field.id} value={form.employeeId} onChange={(event) => setForm({ ...form, employeeId: event.target.value })}><option value="">Choose</option>{(lookups.data?.employees ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.fullName} · {row.employeeNo}</option>)}</Select>}</Field>}
      </div>
    </ActionDialog>
  );
}

function Applications({ query }) {
  const [awarding, setAwarding] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const review = useFinanceMutation(reviewApplication);
  const columns = [
    { key: 'fullName', header: 'Student', cell: (row) => <PayerCell payerType="student" payerId={row.studentId} name={row.fullName} reference={row.registrationNo} hint={row.cgpa !== null ? `CGPA ${Number(row.cgpa).toFixed(2)}` : row.programCode} /> },
    { key: 'schemeName', header: 'Scheme', cell: (row) => <span>{row.schemeName}<span className="block text-[12px] text-ink-500">{value(row)}</span></span> },
    { key: 'statement', header: 'Statement', cell: (row) => <span className="line-clamp-2 max-w-96 text-[12.5px] text-ink-600">{row.statement}</span> },
    { key: 'createdAt', header: 'Applied', cell: (row) => formatDate(row.createdAt) },
    { key: 'status', header: 'Status', cell: (row) => <span><StatusBadge status={row.status} />{row.reviewedByName && <span className="block text-[11.5px] text-ink-500">{row.reviewedByName}</span>}</span> },
  ];
  return (
    <TableCard>
      <DataTable caption="Scholarship applications" columns={columns} rows={query.data ?? []} loading={query.isLoading} error={query.error} onRetry={query.refetch} paginate
        rowActions={(row) => row.status === 'submitted' && [{ label: 'Approve and award', icon: CheckCheck, onSelect: () => setAwarding(row) }, { label: 'Reject', icon: X, danger: true, onSelect: () => setRejecting(row) }]}
        empty={<EmptyState icon={GraduationCap} title="No applications" description="Students apply from the student portal (Fees & scholarships)." />} />
      <AwardDialog open={Boolean(awarding)} onOpenChange={(open) => !open && setAwarding(null)} application={awarding} />
      <ActionDialog open={Boolean(rejecting)} onOpenChange={(open) => !open && setRejecting(null)} title="Reject application?" description={`${rejecting?.fullName} · ${rejecting?.schemeName}`}
        footer={<><Button variant="secondary" onClick={() => setRejecting(null)}>Cancel</Button><Button variant="danger" loading={review.isPending} onClick={() => review.mutate({ id: rejecting.id, decision: 'reject', version: rejecting.version }, { onSuccess: () => { toast.success('Application rejected'); setRejecting(null); }, onError: (error) => toast.error(error.message) })}>Reject</Button></>} />
    </TableCard>
  );
}

function Schemes() {
  const schemes = useSchemes();
  const [editing, setEditing] = useState(null);
  const columns = [
    { key: 'name', header: 'Scheme', cell: (row) => <span><span className="block font-medium text-ink-900">{row.name}</span><span className="font-mono text-[11.5px] text-ink-500">{row.code}</span></span> },
    { key: 'schemeType', header: 'Type', cell: (row) => humanize(row.schemeType) },
    { key: 'value', header: 'Value', cell: value },
    { key: 'renewalMinCgpa', header: 'Renewal CGPA', cell: (row) => (row.renewalMinCgpa ? Number(row.renewalMinCgpa).toFixed(2) : '—') },
    { key: 'activeAwards', header: 'Active awards', align: 'right' },
    { key: 'status', header: 'Status', cell: (row) => <span className="flex gap-1.5"><StatusBadge status={row.status} />{row.isPublic && <Badge intent="info">Public</Badge>}</span> },
  ];
  return (
    <TableCard>
      <TableToolbar actions={<Button onClick={() => setEditing({})}><Plus className="size-4" />New scheme</Button>}><p className="text-[13px] text-ink-500">Public schemes are listed on the website's Scholarships page.</p></TableToolbar>
      <DataTable caption="Schemes" columns={columns} rows={schemes.data ?? []} loading={schemes.isLoading} error={schemes.error} onRetry={schemes.refetch} onRowClick={setEditing}
        rowActions={(row) => [{ label: 'Edit', icon: Pencil, onSelect: () => setEditing(row) }]} />
      <SchemeDialog scheme={editing} onClose={() => setEditing(null)} />
    </TableCard>
  );
}

function SchemeDialog({ scheme, onClose }) {
  const save = useFinanceMutation(saveScheme);
  const [form, setForm] = useState({});
  useEffect(() => { if (scheme) setForm({ code: scheme.code ?? '', name: scheme.name ?? '', type: scheme.schemeType ?? 'merit', funding: scheme.fundingSource ?? '', valueType: scheme.valueType ?? 'percent', value: scheme.value ?? '', summary: scheme.summary ?? '', eligibility: scheme.eligibility ?? '', howToApply: scheme.howToApply ?? '', renewalMinCgpa: scheme.renewalMinCgpa ?? '', isPublic: scheme.isPublic ?? true, status: scheme.status ?? 'active' }); }, [scheme]);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value });
  const submit = () => save.mutate({ id: scheme.id, version: scheme.version, code: form.code, name: form.name, type: form.type, funding: form.funding || undefined, valueType: form.valueType, value: Number(form.value), summary: form.summary || undefined, eligibility: form.eligibility || undefined, howToApply: form.howToApply || undefined, renewalMinCgpa: form.renewalMinCgpa === '' ? null : Number(form.renewalMinCgpa), isPublic: form.isPublic, status: form.status },
    { onSuccess: () => { toast.success('Scheme saved'); onClose(); }, onError: (error) => toast.error(error.message) });
  return (
    <ActionDialog open={Boolean(scheme)} onOpenChange={(open) => !open && onClose()} title={scheme?.id ? `Edit ${scheme.name}` : 'New scholarship scheme'} className="max-w-3xl"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={!form.code || !form.name || !(Number(form.value) > 0)} onClick={submit}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Code" required>{(field) => <Input id={field.id} value={form.code ?? ''} disabled={Boolean(scheme?.id)} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} />}</Field>
        <Field label="Name" required className="sm:col-span-2">{(field) => <Input id={field.id} value={form.name ?? ''} onChange={set('name')} />}</Field>
        <Field label="Type" required>{(field) => <Select id={field.id} value={form.type ?? 'merit'} onChange={set('type')}>{TYPES.map((type) => <option key={type} value={type}>{humanize(type)}</option>)}</Select>}</Field>
        <Field label="Value type" required>{(field) => <Select id={field.id} value={form.valueType ?? 'percent'} onChange={set('valueType')}><option value="percent">% of tuition</option><option value="fixed">Fixed PKR per term</option></Select>}</Field>
        <Field label="Value" required>{(field) => <Input id={field.id} type="number" min="1" value={form.value ?? ''} onChange={set('value')} />}</Field>
        <Field label="Funding source">{(field) => <Input id={field.id} value={form.funding ?? ''} onChange={set('funding')} />}</Field>
        <Field label="Renewal minimum CGPA">{(field) => <Input id={field.id} type="number" step="0.01" min="0" max="4" value={form.renewalMinCgpa ?? ''} onChange={set('renewalMinCgpa')} />}</Field>
        <div className="flex flex-col justify-end gap-2"><Checkbox label="Show on website" checked={Boolean(form.isPublic)} onChange={set('isPublic')} /><Checkbox label="Active" checked={form.status === 'active'} onChange={(event) => setForm({ ...form, status: event.target.checked ? 'active' : 'inactive' })} /></div>
        <Field label="Summary" className="sm:col-span-3">{(field) => <Input id={field.id} value={form.summary ?? ''} onChange={set('summary')} />}</Field>
        <Field label="Eligibility" className="sm:col-span-3">{(field) => <Textarea id={field.id} rows={2} value={form.eligibility ?? ''} onChange={set('eligibility')} />}</Field>
        <Field label="How to apply" className="sm:col-span-3">{(field) => <Textarea id={field.id} rows={2} value={form.howToApply ?? ''} onChange={set('howToApply')} />}</Field>
      </div>
    </ActionDialog>
  );
}
