import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCheck, MessageSquareText, Plus } from 'lucide-react';
import { useAdmissionsOperations, useGrievances } from '@/features/admissions/queries';
import { GRIEVANCE_CATEGORIES } from '@/features/admissions/schemas';
import { ActionDialog } from '@/features/hr/components/HrUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, EmptyState, ErrorState, Field, Input, PageHeader, SegmentedControl, Select, Skeleton, StatusBadge, Textarea } from '@/shared/ui';
import { formatDate } from '@/shared/lib/format';

const STATUSES = [{ value: 'open', label: 'Open' }, { value: 'in_review', label: 'In review' }, { value: 'resolved', label: 'Resolved' }, { value: 'all', label: 'All' }];
const label = (value) => GRIEVANCE_CATEGORIES.find((row) => row.value === value)?.label ?? value;
const fail = (error) => toast.error(error.errors?.[0]?.message ?? error.message);

/** A-312 Applicant grievances — docs/13 §7.0 AD15: answer, keep a staff note, resolve. */
export default function AdmissionsGrievancesPage() {
  useDocumentTitle('Applicant grievances');
  const { data: me } = useMe();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'open';
  const query = useGrievances(status === 'all' ? {} : { status });
  const [adding, setAdding] = useState(false);
  return (
    <div>
      <PageHeader title="Applicant grievances" actions={hasPermission(me, 'admissions.grievances.create') && <Button onClick={() => setAdding(true)}><Plus className="size-4" />New grievance</Button>} />
      <SegmentedControl label="Status" value={status} onChange={(value) => setParams(value === 'open' ? {} : { status: value }, { replace: true })} items={STATUSES} />
      <div className="mt-5 space-y-4">
        {query.error ? <ErrorState error={query.error} onRetry={query.refetch} /> : query.isLoading ? <Skeleton className="h-64 rounded-2xl" />
          : query.data.length ? query.data.map((row) => <Grievance key={`${row.id}-${row.version}`} row={row} canAnswer={hasPermission(me, 'admissions.grievances.update')} />)
            : <EmptyState icon={MessageSquareText} title="No grievances here" />}
      </div>
      <NewGrievance open={adding} onOpenChange={setAdding} />
    </div>
  );
}

function Grievance({ row, canAnswer }) {
  const { respondGrievance } = useAdmissionsOperations();
  const [response, setResponse] = useState(row.response ?? '');
  const [internalNote, setInternalNote] = useState(row.internalNote ?? '');
  const save = (resolve) => respondGrievance.mutate({ id: row.id, body: { response: response.trim(), internalNote: internalNote.trim(), resolve, version: row.version } }, { onSuccess: () => toast.success(resolve ? 'Grievance resolved' : 'Response saved'), onError: fail });
  return (
    <article className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-ink-200">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-[15px] font-semibold text-ink-900">{row.applicantName}</h2><p className="mt-0.5 text-[13px] text-ink-500"><span className="font-mono">{row.applicationNo}</span> · {label(row.category)} · {formatDate(row.createdAt)}</p></div>
        <StatusBadge status={row.status} />
      </div>
      <p className="mt-3 whitespace-pre-line text-[14px] text-ink-800">{row.description}</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Field label="Response to the applicant">{(field) => <Textarea id={field.id} rows={3} readOnly={!canAnswer} value={response} onChange={(event) => setResponse(event.target.value)} />}</Field>
        <Field label="Internal note">{(field) => <Textarea id={field.id} rows={3} readOnly={!canAnswer} value={internalNote} onChange={(event) => setInternalNote(event.target.value)} />}</Field>
      </div>
      {canAnswer && row.status !== 'resolved' && (
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" loading={respondGrievance.isPending} onClick={() => save(false)}>Save response</Button>
          <Button loading={respondGrievance.isPending} disabled={!response.trim()} onClick={() => save(true)}><CheckCheck className="size-4" />Resolve grievance</Button>
        </div>
      )}
    </article>
  );
}

function NewGrievance({ open, onOpenChange }) {
  const { recordGrievance } = useAdmissionsOperations();
  const blank = { applicationNo: '', category: '', description: '' };
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const close = () => { setForm(blank); setErrors({}); onOpenChange(false); };
  const submit = () => recordGrievance.mutate({ ...form, applicationNo: form.applicationNo.trim(), description: form.description.trim() }, {
    onSuccess: () => { toast.success('Grievance recorded'); close(); },
    onError: (error) => { setErrors(Object.fromEntries((error.errors ?? []).map((item) => [item.path, item.message]))); if (!error.errors?.length) toast.error(error.message); },
  });
  return (
    <ActionDialog open={open} onOpenChange={(value) => !value && close()} title="New grievance"
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button loading={recordGrievance.isPending} disabled={form.applicationNo.trim().length < 5 || !form.category || form.description.trim().length < 20} onClick={submit}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Application number" required error={errors.applicationNo}>{(field) => <Input id={field.id} className="font-mono" value={form.applicationNo} onChange={set('applicationNo')} placeholder="APP-SP27-00001" />}</Field>
        <Field label="About" required error={errors.category}>{(field) => <Select id={field.id} value={form.category} onChange={set('category')}><option value="">Choose</option>{GRIEVANCE_CATEGORIES.map((row) => <option key={row.value} value={row.value}>{row.label}</option>)}</Select>}</Field>
        <Field label="Complaint" required className="sm:col-span-2" error={errors.description}>{(field) => <Textarea id={field.id} rows={4} value={form.description} onChange={set('description')} />}</Field>
      </div>
    </ActionDialog>
  );
}
