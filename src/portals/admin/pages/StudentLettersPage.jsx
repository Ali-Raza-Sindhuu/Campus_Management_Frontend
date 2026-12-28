import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Check, FileText, Pencil, Plus, Printer, X } from 'lucide-react';
import { createLetter, issueLetter, rejectLetter, saveLetterType, useLetter, useLetterMutation, useLetters, useLetterTypes } from '@/features/letters/api';
import { LetterDoc, PaperPreview } from '@/features/letters/LetterDoc';
import { SiteDoc } from '@/features/settings/SiteDoc';
import { ActionDialog, ChipChoice, HOLD_BLOCKS, STATUSES, StudentCell, StudentPicker } from '@/features/students/components/StudentUi';
import { errorsOf } from '@/features/website/api';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, Checkbox, Drawer, EmptyState, Field, Input, PageHeader, QueryState, SearchInput, Select, StatusBadge, Tabs, Textarea, usePrompt } from '@/shared/ui';
import { DataTable, FilterSelect, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney, humanize } from '@/shared/lib/format';

const LETTER_STATUSES = ['requested', 'issued', 'rejected', 'cancelled'];
const Fee = ({ fee }) => (!fee ? <span className="text-ink-500">Free</span> : <span className="tabular-nums">{formatMoney(fee.amount)}<span className={cn('block text-[12px]', fee.isCancelled ? 'text-ink-500' : fee.isPaid ? 'text-success-700' : 'text-warning-700')}>{fee.isCancelled ? 'Cancelled' : fee.isPaid ? 'Paid' : 'Not paid'}</span></span>);

/** A-410 Letters — docs/13 §8.0 ST21–ST25: requests of students, and the letters the university gives. */
export default function StudentLettersPage() {
  useDocumentTitle('Letters');
  const [params, setParams] = useSearchParams(); const tab = params.get('tab') ?? 'requests';
  const { data: me } = useMe(); const [creating, setCreating] = useState(false); const [editing, setEditing] = useState(null);
  return (
    <div>
      <PageHeader title="Letters" actions={tab === 'requests' ? hasPermission(me, 'students.letters.create') && <Button onClick={() => setCreating(true)}><Plus className="size-4" />New letter</Button> : hasPermission(me, 'students.letters.update') && <Button onClick={() => setEditing({})}><Plus className="size-4" />New letter type</Button>} />
      <Tabs label="Letters" value={tab} onValueChange={(next) => setParams(next === 'requests' ? {} : { tab: next }, { replace: true })} tabs={[{ value: 'requests', label: 'Requests', content: <Requests /> }, { value: 'types', label: 'Letter types', content: <Types onEdit={setEditing} canEdit={hasPermission(me, 'students.letters.update')} /> }]} />
      {creating && <NewLetter onClose={() => setCreating(false)} />}
      {editing && <TypeEditor key={editing.id ?? 'new'} type={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function Requests() {
  const [params, setParams] = useSearchParams(); const [search, setSearch] = useState(''); const types = useLetterTypes();
  const status = params.get('status') ?? ''; const typeId = params.get('type') ?? ''; const open = params.get('open');
  const list = useLetters({ status: status || undefined, typeId: typeId || undefined, search: useDebouncedValue(search, 250) || undefined });
  const set = (key, value) => { const next = new URLSearchParams(params); if (value) next.set(key, value); else next.delete(key); setParams(next, { replace: true }); };
  return (
    <>
      <TableCard>
        <TableToolbar>
          <SearchInput value={search} onChange={setSearch} placeholder="Student or letter number" className="w-full sm:w-72" />
          <FilterSelect label="Letter" value={typeId} onChange={(value) => set('type', value)} options={(types.data?.types ?? []).map((row) => ({ value: String(row.id), label: row.name }))} />
          <FilterSelect label="Status" value={status} onChange={(value) => set('status', value)} options={LETTER_STATUSES.map((value) => ({ value, label: humanize(value) }))} />
        </TableToolbar>
        <DataTable caption="Letters" rows={list.data ?? []} loading={list.isLoading} error={list.error} onRetry={list.refetch} paginate defaultPageSize={15} onRowClick={(row) => set('open', String(row.id))}
          columns={[
            { key: 'typeName', header: 'Letter', cell: (row) => <span><span className="font-medium text-ink-900">{row.typeName}</span><span className="block font-mono text-[11.5px] text-ink-500">{row.letterNo}</span></span> },
            { key: 'fullName', header: 'Student', cell: (row) => <StudentCell id={row.studentId} name={row.fullName} registrationNo={row.registrationNo} hint={row.programCode} /> },
            { key: 'purpose', header: 'Purpose', cell: (row) => <span className="line-clamp-2 w-44 whitespace-normal" title={row.purpose}>{row.purpose}</span> },
            { key: 'createdAt', header: 'Asked', cell: (row) => <span className="whitespace-nowrap">{formatDate(row.createdAt)}</span> },
            { key: 'fee', header: 'Fee', cell: (row) => <Fee fee={row.fee} /> },
            { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
          ]}
          rowActions={(row) => [{ label: 'Open', icon: FileText, onSelect: () => set('open', String(row.id)) }, row.status === 'issued' && { label: 'Print', icon: Printer, onSelect: () => window.open(`/print/letter/${row.id}`, '_blank', 'noopener') }].filter(Boolean)}
          empty={<EmptyState icon={FileText} title={search || status || typeId ? 'No letter matches' : 'No letters yet'} />} />
      </TableCard>
      {open && <Review id={open} onClose={() => set('open', '')} />}
    </>
  );
}

/** The finished letter before it is given: the text comes from the server, with the reason when it cannot be given. */
function Review({ id, onClose }) {
  const query = useLetter(id); const issue = useLetterMutation(issueLetter); const reject = useLetterMutation(rejectLetter); const [ask, prompt] = usePrompt(); const row = query.data; const waiting = row?.status === 'requested';
  const give = () => issue.mutate({ id: row.id, version: row.version }, { onSuccess: () => toast.success('Letter issued'), onError: (error) => toast.error(error.message) });
  const refuse = async () => { const answer = await ask({ title: 'Reject this request', fields: [{ name: 'note', label: 'Reason for the student', type: 'textarea', required: true }], submitLabel: 'Reject' }); if (answer) reject.mutate({ id: row.id, version: row.version, note: answer.note }, { onSuccess: () => toast.success('Request rejected'), onError: (error) => toast.error(error.errors?.[0]?.message ?? error.message) }); };
  return (
    <Drawer open onOpenChange={(next) => !next && onClose()} size="preview" title={row?.typeName ?? 'Letter'} description={row && `${row.fullName}, ${row.registrationNo}`}
      footer={row && <>{waiting && <Button can="students.letters.approve" variant="secondary" loading={reject.isPending} disabled={row.fee?.paid > 0} onClick={refuse}><X className="size-4" />Reject</Button>}{waiting && <Button can="students.letters.approve" loading={issue.isPending} disabled={Boolean(row.refusal)} onClick={give}><Check className="size-4" />Issue letter</Button>}{row.status === 'issued' && <Button asChild><a href={`/print/letter/${row.id}`} target="_blank" rel="noopener noreferrer"><Printer className="size-4" />Print</a></Button>}</>}>
      <QueryState query={query}>{(letter) => (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,1fr)_260px]">
          <div className="bg-ink-100 p-3 sm:p-6">{letter.text ? <PaperPreview className="shadow-md"><SiteDoc as={LetterDoc} data={{ ...letter, issuedAt: letter.status === 'issued' ? letter.decidedAt : undefined, issuedBy: letter.status === 'issued' ? letter.decidedByName : undefined }} /></PaperPreview> : <p className="p-10 text-center text-[14px] text-ink-600">No text: {letter.refusal ?? letter.note ?? humanize(letter.status)}</p>}</div>
          <aside className="space-y-5 text-[14px]">
            <StatusBadge status={letter.status} />
            {waiting && letter.refusal && <p className="border-l-[3px] border-warning-600 bg-warning-50 px-3 py-2.5 text-warning-700">{letter.refusal}</p>}
            <dl className="space-y-3.5">{[['Number', <span key="n" className="font-mono">{letter.letterNo}</span>], ['Purpose', letter.purpose], ['Addressed to', letter.addressedTo ?? 'To whom it may concern'], ['Asked', formatDate(letter.createdAt)], ['Fee', <Fee key="f" fee={letter.fee} />], letter.voucherNo && ['Voucher', <span key="v" className="font-mono">{letter.voucherNo}</span>], letter.decidedAt && ['Decided', `${formatDate(letter.decidedAt)}, ${letter.decidedByName ?? ''}`], letter.note && ['Reason', letter.note]].filter(Boolean).map(([label, value]) => <div key={label}><dt className="text-[12.5px] text-ink-500">{label}</dt><dd className="text-ink-900">{value}</dd></div>)}</dl>
          </aside>
        </div>
      )}</QueryState>
      {prompt}
    </Drawer>
  );
}

function NewLetter({ onClose }) {
  const types = useLetterTypes(); const save = useLetterMutation(createLetter); const errors = errorsOf(save.error); const [form, setForm] = useState({ student: null, typeId: '', purpose: '', addressedTo: '' });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value }); const list = (types.data?.types ?? []).filter((row) => row.status === 'active' && (!form.student || row.statuses.includes(form.student.status)));
  const submit = () => save.mutate({ studentId: Number(form.student.id), typeId: Number(form.typeId), purpose: form.purpose, addressedTo: form.addressedTo || null }, { onSuccess: ({ data }) => { toast.success(data.voucherNo ? `Requested, voucher ${data.voucherNo}` : 'Requested'); onClose(); }, onError: (error) => { if (!error.errors?.length) toast.error(error.message); } });
  return (
    <ActionDialog open onOpenChange={(next) => !next && onClose()} title="New letter" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={!form.student || !form.typeId || form.purpose.trim().length < 3} onClick={submit}>Save request</Button></>}>
      <div className="space-y-4">
        <StudentPicker value={form.student} onChange={(student) => setForm({ ...form, student, typeId: '' })} />
        <Field label="Letter" required error={errors.typeId}>{(field) => <Select id={field.id} value={form.typeId} onChange={set('typeId')}><option value="">Choose</option>{list.map((row) => <option key={row.id} value={String(row.id)}>{row.name}{row.feeAmount ? `, ${formatMoney(row.feeAmount)}` : ', free'}</option>)}</Select>}</Field>
        <Field label="Purpose" required error={errors.purpose} helper="Stands in the letter">{(field) => <Input id={field.id} value={form.purpose} onChange={set('purpose')} maxLength={240} placeholder="Bank account" />}</Field>
        <Field label="Addressed to" error={errors.addressedTo}>{(field) => <Input id={field.id} value={form.addressedTo} onChange={set('addressedTo')} maxLength={160} placeholder="To whom it may concern" />}</Field>
      </div>
    </ActionDialog>
  );
}

const EMPTY = { code: '', name: '', body: '', feeAmount: 0, statuses: ['active'], holdBlock: '', cleanRecord: false, status: 'active' };
function Types({ onEdit, canEdit }) {
  const query = useLetterTypes();
  return <QueryState query={query}>{({ types }) => <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{types.map((type) => (
    <li key={type.id}><button type="button" disabled={!canEdit} onClick={() => onEdit(type)} aria-label={`Edit ${type.name}`} className="group block w-full overflow-hidden rounded-2xl border border-ink-200 bg-white text-left transition enabled:hover:-translate-y-1 enabled:hover:shadow-md focus-visible:shadow-focus focus-visible:outline-none motion-reduce:transform-none">
      <div className="h-52 overflow-hidden bg-ink-100 px-8 pt-6"><PaperPreview className={cn('shadow-md transition duration-300 group-enabled:group-hover:-translate-y-2 motion-reduce:transform-none', type.status !== 'active' && 'opacity-50')}><SiteDoc as={LetterDoc} marked data={{ typeName: type.name, text: type.body }} /></PaperPreview></div>
      <span className="block border-t border-ink-200 p-4"><span className="flex items-start justify-between gap-3"><span className="text-[15px] font-semibold text-ink-900">{type.name}</span>{canEdit && <Pencil className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden="true" />}</span><span className="mt-1 flex items-center justify-between text-[13.5px] text-ink-600"><span>{type.feeAmount ? formatMoney(type.feeAmount) : 'Free'}</span>{type.status === 'active' ? <span>{type.letters} asked</span> : <Badge intent="neutral">Not in use</Badge>}</span></span>
    </button></li>))}</ul>}</QueryState>;
}

function TypeEditor({ type, onClose }) {
  const { data } = useLetterTypes(); const save = useLetterMutation(saveLetterType); const errors = errorsOf(save.error); const area = useRef(null); const caret = useRef(null);
  const [form, setForm] = useState({ ...EMPTY, ...type, holdBlock: type.holdBlock ?? '' }); const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  // A word goes in where the cursor stood, and the cursor stays behind it.
  const insert = (word) => { const at = area.current?.selectionStart ?? form.body.length; const end = area.current?.selectionEnd ?? at; caret.current = at + word.length + 4; setForm({ ...form, body: `${form.body.slice(0, at)}{{${word}}}${form.body.slice(end)}` }); };
  useEffect(() => { if (caret.current !== null && area.current) { area.current.focus(); area.current.setSelectionRange(caret.current, caret.current); caret.current = null; } }, [form.body]);
  const submit = (event) => { event.preventDefault(); save.mutate({ id: type.id, version: type.version, code: form.code, name: form.name, body: form.body, feeAmount: Number(form.feeAmount), statuses: form.statuses, holdBlock: form.holdBlock || null, cleanRecord: form.cleanRecord, status: form.status }, { onSuccess: () => { toast.success('Letter saved'); onClose(); }, onError: (error) => toast.error(error.errors?.length ? 'Some fields need your attention.' : error.message) }); };
  return (
    <Drawer open onOpenChange={(next) => !next && onClose()} size="wide" title={type.id ? type.name : 'New letter type'} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="letter-type" loading={save.isPending}>Save letter</Button></>}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <form id="letter-type" noValidate onSubmit={submit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_160px]"><Field label="Name" required error={errors.name}>{(field) => <Input {...field} value={form.name} onChange={set('name')} maxLength={120} />}</Field><Field label="Code" required error={errors.code}>{(field) => <Input {...field} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '') })} maxLength={20} disabled={Boolean(type.id)} />}</Field></div>
          <Field label="Text" required error={errors.body}>{(field) => <Textarea {...field} ref={area} rows={11} value={form.body} onChange={set('body')} maxLength={4000} />}</Field>
          <div role="group" aria-label="Insert from the student record" className="flex flex-wrap gap-2">{Object.entries(data?.words ?? {}).map(([word, label]) => <button key={word} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => insert(word)} className="rounded-full border border-ink-300 bg-white px-3 py-1 text-[12.5px] text-ink-800 transition hover:border-brand-600 hover:text-brand-700 focus-visible:shadow-focus focus-visible:outline-none">{label}</button>)}</div>
          <div className="grid gap-5 sm:grid-cols-3"><Field label="Fee (PKR)" error={errors.feeAmount} helper="0 is free">{(field) => <Input {...field} type="number" min={0} value={form.feeAmount} onChange={set('feeAmount')} />}</Field><Field label="Stopped by a hold on" error={errors.holdBlock}>{(field) => <Select {...field} value={form.holdBlock} onChange={set('holdBlock')}><option value="">Nothing</option>{HOLD_BLOCKS.map((value) => <option key={value} value={value}>{humanize(value)}</option>)}</Select>}</Field><Field label="Status">{(field) => <Select {...field} value={form.status} onChange={set('status')}><option value="active">In use</option><option value="inactive">Not in use</option></Select>}</Field></div>
          <div><p className="mb-2 text-sm font-medium text-ink-800">Who may ask</p><ChipChoice label="Who may ask" options={STATUSES} value={form.statuses} onChange={(statuses) => setForm({ ...form, statuses })} />{errors.statuses && <p className="mt-1.5 text-[13px] text-danger-700">{errors.statuses}</p>}</div>
          <Checkbox label="Only without an open discipline case" checked={form.cleanRecord} onChange={(event) => setForm({ ...form, cleanRecord: event.target.checked })} />
        </form>
        <div className="self-start bg-ink-100 p-4 sm:p-6 lg:sticky lg:top-20"><PaperPreview className="shadow-md"><SiteDoc as={LetterDoc} marked data={{ typeName: form.name || 'Name of the letter', text: form.body || 'The text appears here.' }} /></PaperPreview></div>
      </div>
    </Drawer>
  );
}
