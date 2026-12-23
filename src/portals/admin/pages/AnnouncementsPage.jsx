import { useState } from 'react';
import { toast } from 'sonner';
import { Megaphone, Plus, Users } from 'lucide-react';
import { deleteAnnouncement, publishAnnouncement, saveAnnouncement, useAnnouncements, useAudienceCount, useAudienceOptions, useCommsMutation, withdrawAnnouncement } from '@/features/comms/api';
import { errorsOf } from '@/features/website/api';
import { hasPermission, useMe } from '@/features/identity/queries';
import { nowInPakistan } from '@/portals/shared/kit';
import { Badge, Button, Checkbox, Dialog, Drawer, EmptyState, Field, FormSection, Input, PageHeader, SearchInput, SegmentedControl, Select, TableToolbar, Textarea, usePrompt } from '@/shared/ui';
import { DataTable, TableCard, TablePagination } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/format';

const STATE = { draft: ['Draft', 'neutral'], scheduled: ['Planned', 'info'], live: ['Live', 'success'], ended: ['Ended', 'neutral'], withdrawn: ['Withdrawn', 'danger'] };
const GROUP = { everyone: 'Everyone', students: 'Students', teachers: 'Teachers', employees: 'All employees' };
const people = (row) => [GROUP[row.audience], row.batchName ?? row.programCode ?? row.departmentName].filter(Boolean).join(', ');

/** A-911 Announcements — docs/13 §13.1, AN1–AN6. */
export default function AnnouncementsPage() {
  useDocumentTitle('Announcements'); const { data: me } = useMe(); const [params, setParams] = useListParams({ q: '', state: '', page: 1, pageSize: 20 }); const list = useAnnouncements(params); const [editing, setEditing] = useState(null); const [publishing, setPublishing] = useState(null); const [ask, prompt] = usePrompt(); const withdraw = useCommsMutation(withdrawAnnouncement); const remove = useCommsMutation(deleteAnnouncement);
  const can = (action) => hasPermission(me, `comms.announcements.${action}`); const fail = (error) => toast.error(error.message);
  const takeBack = async (row) => { const values = await ask({ title: 'Withdraw this announcement', description: 'It disappears for everyone at once and cannot be published again.', submitLabel: 'Withdraw', fields: [{ name: 'reason', label: 'Reason', required: true }] }); if (values) withdraw.mutate({ id: row.id, ...values }, { onSuccess: () => toast.success('Announcement withdrawn'), onError: fail }); };
  return (
    <div>
      <PageHeader title="Announcements" description="News for students and employees, shown in their portals." actions={can('create') && <Button onClick={() => setEditing({})}><Plus className="size-4" />Write announcement</Button>} />
      <TableCard>
        <TableToolbar><SearchInput value={params.q} onChange={(q) => setParams({ q })} placeholder="Words in the title or text" /><SegmentedControl size="sm" label="State" value={params.state} onChange={(state) => setParams({ state })} items={[{ value: '', label: 'All' }, ...Object.entries(STATE).map(([value, [label]]) => ({ value, label }))]} /></TableToolbar>
        <DataTable caption="Announcements" rows={list.data?.items ?? list.data?.rows} meta={list.data?.meta} loading={list.isLoading} error={list.error} onRetry={list.refetch} filtered={Boolean(params.q || params.state)} onClearFilters={() => setParams({ q: '', state: '' })} columns={[
          { key: 'title', header: 'Announcement', cell: (row) => <span className="block max-w-md"><button type="button" className="text-left font-medium text-ink-900 hover:text-brand-700 hover:underline focus-visible:shadow-focus focus-visible:outline-none" onClick={() => setEditing(row)}>{row.title}</button><span className="line-clamp-1 text-[13px] text-ink-500">{row.withdrawnReason ?? row.body}</span></span> },
          { key: 'people', header: 'For', cell: (row) => <span className="text-[13.5px] text-ink-700">{people(row)}</span> },
          { key: 'when', header: 'From', cell: (row) => <span className="text-[13.5px] text-ink-700">{row.publishAt ? formatDateTime(row.publishAt) : 'Not published'}{row.expiresAt && <span className="block text-[12.5px] text-ink-500">until {formatDateTime(row.expiresAt)}</span>}</span> },
          { key: 'read', header: 'Read by', align: 'right', cell: (row) => (['live', 'ended', 'withdrawn'].includes(row.state) ? <span className="tabular-nums">{row.readers} of {row.people}</span> : null) },
          { key: 'state', header: 'State', cell: (row) => <Badge intent={STATE[row.state][1]} dot>{STATE[row.state][0]}</Badge> },
        ]} rowActions={(row) => [row.state === 'draft' && can('publish') && { label: 'Publish', onSelect: () => setPublishing(row) }, row.state !== 'withdrawn' && can('update') && { label: row.state === 'draft' ? 'Edit' : 'Correct the text', onSelect: () => setEditing(row) }, ['live', 'scheduled'].includes(row.state) && can('publish') && { label: 'Withdraw', danger: true, onSelect: () => takeBack(row) }, row.state === 'draft' && can('delete') && { label: 'Delete draft', danger: true, onSelect: () => remove.mutate(row.id, { onSuccess: () => toast.success('Draft deleted'), onError: fail }) }]}
          empty={<EmptyState icon={Megaphone} title="No announcements yet" description="Write the first one. You choose who sees it." />} />
        <TablePagination meta={list.data?.meta} onPageChange={(page) => setParams({ page })} onPageSizeChange={(pageSize) => setParams({ pageSize })} />
      </TableCard>
      {editing && <Editor item={editing} canPublish={can('publish')} readOnly={editing.id ? !can('update') || editing.state === 'withdrawn' : false} onClose={() => setEditing(null)} onPublish={(row) => { setEditing(null); setPublishing(row); }} />}{publishing && <PublishDialog item={publishing} onClose={() => setPublishing(null)} />}{prompt}
    </div>
  );
}

function Editor({ item, canPublish, readOnly, onClose, onPublish }) {
  const { data: lists } = useAudienceOptions(); const save = useCommsMutation(saveAnnouncement); const errors = errorsOf(save.error); const sent = Boolean(item.id) && item.state !== 'draft';
  const [form, setForm] = useState({ title: item.title ?? '', body: item.body ?? '', important: Boolean(item.important), audience: item.audience ?? 'students', departmentId: String(item.departmentId ?? ''), programId: String(item.programId ?? ''), batchId: String(item.batchId ?? '') });
  const group = { audience: form.audience, departmentId: form.departmentId, programId: form.programId, batchId: form.batchId }; const count = useAudienceCount(group); const set = (patch) => setForm((before) => ({ ...before, ...patch }));
  const programs = (lists?.programs ?? []).filter((row) => !form.departmentId || String(row.departmentId) === form.departmentId); const batches = (lists?.batches ?? []).filter((row) => String(row.programId) === form.programId);
  const submit = (then) => save.mutate({ id: item.id, version: item.version, ...form }, { onSuccess: ({ data }) => { if (then) onPublish(data); else { toast.success(sent ? 'Text corrected' : 'Draft saved'); onClose(); } }, onError: (error) => toast.error(error.errors?.length ? 'Some fields need your attention.' : error.message) });
  return (
    <Drawer open onOpenChange={(open) => !open && onClose()} title={item.id ? item.title : 'Write announcement'} formTitle="Announcement" footer={({ requestClose }) => <><Button type="button" variant="secondary" onClick={() => requestClose(false)}>{readOnly ? 'Close' : 'Cancel'}</Button>{!readOnly && <Button type="submit" form="announcement-form" variant={sent || !canPublish ? 'primary' : 'secondary'} loading={save.isPending}>{sent ? 'Save correction' : 'Save draft'}</Button>}{!readOnly && !sent && canPublish && <Button type="button" disabled={save.isPending} onClick={() => submit(true)}>Continue to publish</Button>}</>}>
      <form id="announcement-form" noValidate onSubmit={(event) => { event.preventDefault(); submit(false); }}><fieldset disabled={readOnly}>
        <FormSection title="Message" description={sent ? 'Readers see that the text was corrected, and when.' : 'Say first what people have to do, then the details.'}><Field label="Title" required error={errors.title}>{(field) => <Input {...field} value={form.title} maxLength={160} onChange={(event) => set({ title: event.target.value })} />}</Field><Field label="Text" required error={errors.body}>{(field) => <Textarea {...field} rows={9} value={form.body} maxLength={5000} onChange={(event) => set({ body: event.target.value })} />}</Field><Checkbox label="Mark as important" checked={form.important} onChange={(event) => set({ important: event.target.checked })} /></FormSection>
        <FormSection title="People" description={sent ? 'The people cannot change after publishing.' : 'Leave a list on “All” to reach the whole group.'}>
          <div role="radiogroup" aria-label="Group" className="grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.entries(GROUP).map(([value, label]) => <button key={value} type="button" role="radio" aria-checked={form.audience === value} disabled={sent} onClick={() => set({ audience: value, ...(value !== 'students' && { programId: '', batchId: '' }) })} className={cn('rounded-xl border px-3 py-3 text-[14px] font-medium focus-visible:shadow-focus focus-visible:outline-none disabled:opacity-60', form.audience === value ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-200 text-ink-700 hover:bg-ink-50')}>{label}</button>)}</div>{errors.audience && <p className="text-[13px] text-danger-700">{errors.audience}</p>}
          <div className="grid gap-5 sm:grid-cols-3"><Field label="Department" error={errors.departmentId}>{(field) => <Select {...field} disabled={sent} value={form.departmentId} onChange={(event) => set({ departmentId: event.target.value, programId: '', batchId: '' })}><option value="">All</option>{lists?.departments.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select>}</Field>{form.audience === 'students' && <><Field label="Programme" error={errors.programId}>{(field) => <Select {...field} disabled={sent} value={form.programId} onChange={(event) => set({ programId: event.target.value, batchId: '' })}><option value="">All</option>{programs.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select>}</Field><Field label="Batch" error={errors.batchId}>{(field) => <Select {...field} disabled={sent || !form.programId} value={form.batchId} onChange={(event) => set({ batchId: event.target.value })}><option value="">All</option>{batches.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select>}</Field></>}</div>
          <p className="flex items-center gap-2.5 rounded-xl bg-ink-50 px-4 py-3 text-[14.5px] text-ink-700" aria-live="polite"><Users className="size-4 text-ink-500" aria-hidden="true" />{count.data ? <><b className="tabular-nums text-ink-900">{count.data.total}</b> people{count.data.students > 0 && count.data.employees > 0 ? `: ${count.data.students} students and ${count.data.employees} employees` : ''}</> : 'Counting'}</p>
        </FormSection>
      </fieldset></form>
    </Drawer>
  );
}

function PublishDialog({ item, onClose }) {
  const count = useAudienceCount({ audience: item.audience, departmentId: item.departmentId ?? '', programId: item.programId ?? '', batchId: item.batchId ?? '' }); const publish = useCommsMutation(publishAnnouncement); const errors = errorsOf(publish.error); const [later, setLater] = useState(false); const [ends, setEnds] = useState(false); const [form, setForm] = useState({ publishAt: `${nowInPakistan().date}T08:00`, expiresAt: '' });
  const submit = (event) => { event.preventDefault(); publish.mutate({ id: item.id, publishAt: later ? form.publishAt : '', expiresAt: ends ? form.expiresAt : '' }, { onSuccess: ({ data }) => { toast.success(data.state === 'scheduled' ? 'Announcement planned' : 'Announcement published'); onClose(); }, onError: (error) => { if (!error.errors?.length) toast.error(error.message); } }); };
  return <Dialog open onOpenChange={(open) => !open && onClose()} title="Publish announcement" description={item.title} className="max-w-md"><form noValidate className="space-y-4" onSubmit={submit}><p className="rounded-xl bg-ink-50 p-4 text-[14.5px] text-ink-700"><b className="text-ink-900">{count.data?.total ?? '…'}</b> people will see it: {people(item).toLowerCase()}.</p><Checkbox label="Publish at a later time" checked={later} onChange={(event) => setLater(event.target.checked)} />{later && <Field label="Publish at" error={errors.publishAt}>{(field) => <Input {...field} type="datetime-local" value={form.publishAt} onChange={(event) => setForm({ ...form, publishAt: event.target.value })} />}</Field>}<Checkbox label="Take it away after a date" checked={ends} onChange={(event) => setEnds(event.target.checked)} />{ends && <Field label="Show until" error={errors.expiresAt}>{(field) => <Input {...field} type="datetime-local" value={form.expiresAt} onChange={(event) => setForm({ ...form, expiresAt: event.target.value })} />}</Field>}<div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={publish.isPending}>{later ? 'Plan' : 'Publish now'}</Button></div></form></Dialog>;
}
