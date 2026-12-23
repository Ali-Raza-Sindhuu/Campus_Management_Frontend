import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, EyeOff, Images, Plus } from 'lucide-react';
import { deleteItem, deletePhoto, errorsOf, fromLocalInput, orderItems, saveItem, toLocalInput, updatePhoto, useItems, useMedia, useMediaFile, useWebsiteMutation } from '@/features/website/api';
import { moveItem } from '@/features/website/components/BlockEditor';
import { Photo, PhotoField, PhotoMeta, UploadButton } from '@/features/website/components/WebsiteUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, Checkbox, ConfirmDialog, Dialog, Drawer, EmptyState, Field, Input, PageHeader, Pagination, QueryState, SearchInput, Skeleton, Tabs, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { formatDate, formatNumber } from '@/shared/lib/format';

const scheduleOf = (row) => { const now = Date.now(); if (row.endsAt && new Date(row.endsAt) < now) return ['Ended', 'neutral']; if (row.startsAt && new Date(row.startsAt) > now) return [`From ${formatDate(row.startsAt)}`, 'info']; return [row.endsAt ? `Until ${formatDate(row.endsAt)}` : 'Showing', 'success']; };
const KINDS = {
  banners: { tab: 'Home banners', one: 'banner', code: 'banners', hint: 'The large photos at the top of the home page. The first five that are due are shown, in this order.', title: (row) => row.title, detail: (row) => row.subtitle, photo: (row) => row.imageUrl, wide: true, badge: (row) => { const [label, intent] = scheduleOf(row); return <Badge intent={intent} dot>{label}</Badge>; }, start: { eyebrow: '', title: '', subtitle: '', ctaLabel: '', ctaUrl: '', secondaryCtaLabel: '', secondaryCtaUrl: '', imageUrl: '', startsAt: '', endsAt: '' } },
  faqs: { tab: 'Questions', one: 'question', code: 'faqs', hint: 'Shown on the questions page, grouped by subject.', title: (row) => row.question, detail: (row) => row.answer, group: (row) => row.category, badge: (row) => !row.isPublic && <Badge><EyeOff className="mr-1 inline size-3" />Hidden</Badge>, start: { category: '', question: '', answer: '', isPublic: true } },
  leadership: { tab: 'Leadership', one: 'person', code: 'leadership', hint: 'The people on the leadership page, in order.', title: (row) => row.name, detail: (row) => row.title, photo: (row) => row.photoUrl, start: { name: '', title: '', message: '', photoUrl: '' } },
  testimonials: { tab: 'Quotes', one: 'quote', code: 'banners', hint: 'Words of students and graduates on the home page. Ask them before you publish their name.', title: (row) => row.name, detail: (row) => row.quote, photo: (row) => row.photoUrl, badge: (row) => !row.isPublic && <Badge>Hidden</Badge>, start: { name: '', programLabel: '', quote: '', photoUrl: '', isPublic: true } },
};

/** A-903 Banners, questions, people and photos — docs/13 §13.0, WB6, WB7. */
export default function WebsiteContentPage() {
  useDocumentTitle('Banners and photos');
  const { data: me } = useMe(); const [params, setParams] = useListParams({ tab: 'banners' });
  const tabs = [...Object.entries(KINDS).filter(([, kind]) => hasPermission(me, `content.${kind.code}.view`)).map(([value, kind]) => ({ value, label: kind.tab, content: <ItemList key={value} kind={value} me={me} /> })), ...(hasPermission(me, 'content.media.view') ? [{ value: 'photos', label: 'Photos', content: <PhotoLibrary me={me} /> }] : [])];
  return <div><PageHeader title="Banners, questions and people" description="Small parts of the website that appear in more than one place. Changes are online at once." />{me && <Tabs label="Kind" value={params.tab} onValueChange={(tab) => setParams({ tab })} tabs={tabs} />}</div>;
}

function ItemList({ kind, me }) {
  const config = KINDS[kind]; const query = useItems(kind);
  const order = useWebsiteMutation(orderItems); const remove = useWebsiteMutation(deleteItem);
  const [editing, setEditing] = useState(null); const [removing, setRemoving] = useState(null);
  const can = (action) => hasPermission(me, `content.${config.code}.${action}`);
  const move = (index, to) => order.mutate({ kind, ids: moveItem(query.data, index, to).map((row) => Number(row.id)) }, { onError: (error) => toast.error(error.message) });
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="max-w-2xl text-[13.5px] text-ink-600">{config.hint}</p>{can('create') && <Button onClick={() => setEditing({})}><Plus className="size-4" />Add {config.one}</Button>}</div>
      <QueryState query={query}>
        {(items) => (items.length ? (
          <ol className="divide-y divide-ink-100 overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xs">
            {items.map((row, index) => (
              <li key={row.id} className="flex items-center gap-4 p-4">
                {can('update') && <div className="flex shrink-0 flex-col"><Button size="icon-sm" variant="ghost" aria-label={`Move ${config.title(row)} up`} disabled={!index || order.isPending} onClick={() => move(index, index - 1)}><ArrowUp /></Button><Button size="icon-sm" variant="ghost" aria-label={`Move ${config.title(row)} down`} disabled={index === items.length - 1 || order.isPending} onClick={() => move(index, index + 1)}><ArrowDown /></Button></div>}
                {config.photo && <div className={config.wide ? 'h-16 w-28 shrink-0 overflow-hidden rounded-lg max-sm:hidden' : 'size-12 shrink-0 overflow-hidden rounded-full'}><Photo src={config.photo(row)} /></div>}
                <div className="min-w-0 flex-1"><p className="font-medium text-ink-900">{config.title(row)}</p><p className="mt-0.5 line-clamp-2 text-[13.5px] text-ink-600">{config.detail(row)}</p>{config.group && <p className="mt-1 text-[12.5px] text-ink-500">{config.group(row)}</p>}</div>
                <div className="flex shrink-0 items-center gap-2 max-sm:flex-col">{config.badge?.(row)}{can('update') && <Button size="sm" variant="secondary" onClick={() => setEditing(row)}>Edit</Button>}{can('delete') && <Button size="sm" variant="ghost" onClick={() => setRemoving(row)}>Delete</Button>}</div>
              </li>
            ))}
          </ol>
        ) : <EmptyState icon={Images} title="Nothing here yet" description={config.hint} />)}
      </QueryState>
      {editing && <ItemForm kind={kind} config={config} item={editing} groups={[...new Set((query.data ?? []).map((row) => row.category).filter(Boolean))]} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={Boolean(removing)} onOpenChange={() => setRemoving(null)} title={`Delete this ${config.one}?`} description={removing ? config.title(removing) : ''} confirmLabel="Delete" loading={remove.isPending} onConfirm={() => remove.mutate({ kind, id: removing.id }, { onSuccess: () => { toast.success('Deleted'); setRemoving(null); }, onError: (error) => toast.error(error.message) })} />
    </div>
  );
}

function ItemForm({ kind, config, item, groups, onClose }) {
  const save = useWebsiteMutation(saveItem); const errors = errorsOf(save.error);
  const [form, setForm] = useState(() => Object.fromEntries(Object.entries(config.start).map(([key, value]) => [key, item.id ? (key.endsWith('At') ? toLocalInput(item[key]) : key === 'isPublic' ? Boolean(item[key]) : item[key] ?? '') : value])));
  const submit = (event) => { event.preventDefault(); save.mutate({ kind, id: item.id, ...Object.fromEntries(Object.entries(form).map(([key, value]) => [key, key.endsWith('At') ? fromLocalInput(value) : value])) }, { onSuccess: () => { toast.success('Saved'); onClose(); }, onError: (error) => { if (!error.errors?.length) toast.error(error.message); } }); };
  const input = (key, label, { required, rows, className, ...rest } = {}) => <Field label={label} required={required} error={errors[key]} className={className} helper={rest.helper}>{(field) => (rows ? <Textarea {...field} rows={rows} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} maxLength={rest.maxLength} /> : <Input {...field} type={rest.type ?? 'text'} list={rest.list} placeholder={rest.placeholder} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} maxLength={rest.maxLength} />)}</Field>;
  const photo = (key, ratio, required) => <PhotoField value={form[key]} required={required} ratio={ratio} error={errors[key]} onChange={(url) => setForm({ ...form, [key]: url })} />;
  const shown = <Checkbox label="Show on the website" checked={form.isPublic} onChange={(event) => setForm({ ...form, isPublic: event.target.checked })} />;
  return (
    <Drawer open onOpenChange={(open) => !open && onClose()} title={item.id ? `Edit ${config.one}` : `Add ${config.one}`} formTitle={config.tab} formHint={config.hint} footer={({ requestClose }) => <><Button type="button" variant="secondary" onClick={() => requestClose(false)}>Cancel</Button><Button type="submit" form="item-form" loading={save.isPending}>Save</Button></>}>
      <form id="item-form" onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
        {kind === 'banners' && <><div className="sm:col-span-2">{photo('imageUrl', 'aspect-[21/9]', true)}</div>{input('eyebrow', 'Small line above', { maxLength: 80 })}{input('title', 'Title', { required: true, maxLength: 190 })}{input('subtitle', 'Text', { rows: 2, maxLength: 300, className: 'sm:col-span-2' })}{input('ctaLabel', 'First button', { maxLength: 60, placeholder: 'Apply now' })}{input('ctaUrl', 'Opens', { maxLength: 255, placeholder: '/admissions' })}{input('secondaryCtaLabel', 'Second button', { maxLength: 60 })}{input('secondaryCtaUrl', 'Opens', { maxLength: 255 })}{input('startsAt', 'Show from', { type: 'datetime-local', helper: 'Empty means at once.' })}{input('endsAt', 'Show until', { type: 'datetime-local', helper: 'Empty means no end.' })}</>}
        {kind === 'faqs' && <>{input('category', 'Subject', { required: true, list: 'faq-groups', maxLength: 40 })}<datalist id="faq-groups">{groups.map((group) => <option key={group} value={group} />)}</datalist>{input('question', 'Question', { required: true, maxLength: 300, className: 'sm:col-span-2' })}{input('answer', 'Answer', { required: true, rows: 6, maxLength: 5000, className: 'sm:col-span-2' })}{shown}</>}
        {kind === 'leadership' && <><div>{photo('photoUrl', 'aspect-[4/5]')}</div><div className="space-y-5">{input('name', 'Name', { required: true, maxLength: 150 })}{input('title', 'Post', { required: true, maxLength: 150 })}</div>{input('message', 'Message', { rows: 6, maxLength: 3000, className: 'sm:col-span-2' })}</>}
        {kind === 'testimonials' && <><div>{photo('photoUrl', 'aspect-square')}</div><div className="space-y-5">{input('name', 'Name', { required: true, maxLength: 150 })}{input('programLabel', 'Programme and year', { required: true, maxLength: 150, placeholder: 'BS Computer Science, 2025' })}</div>{input('quote', 'Their words', { required: true, rows: 4, maxLength: 600, className: 'sm:col-span-2' })}{shown}</>}
      </form>
    </Drawer>
  );
}

function PhotoLibrary({ me }) {
  const [params, setParams] = useState({ q: '', page: 1, pageSize: 30 }); const media = useMedia(params); const [open, setOpen] = useState(null);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><SearchInput value={params.q} onChange={(q) => setParams({ ...params, q, page: 1 })} placeholder="Title or credit" />{hasPermission(me, 'content.media.create') && <UploadButton onUploaded={(file) => setOpen(file.id)} />}</div>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{media.isLoading ? Array.from({ length: 10 }, (_, index) => <li key={index}><Skeleton className="aspect-[4/3]" /></li>) : media.data?.rows.map((file) => <li key={file.id}><button type="button" onClick={() => setOpen(file.id)} className="group block w-full rounded-xl text-left focus-visible:shadow-focus focus-visible:outline-none"><span className="block aspect-[4/3] overflow-hidden rounded-xl ring-1 ring-ink-200"><Photo src={file.url} className="transition duration-500 group-hover:scale-[1.03] motion-reduce:transform-none" /></span><span className="mt-2 block truncate text-[13px] font-medium text-ink-800">{file.title}</span></button></li>)}</ul>
      {media.data?.rows.length === 0 && <EmptyState icon={Images} title="No photo matches" description="Try another word, or upload one." />}
      <Pagination meta={media.data?.meta} onPageChange={(page) => setParams({ ...params, page })} />
      {open && <PhotoDialog id={open} me={me} onClose={() => setOpen(null)} />}
    </div>
  );
}
function PhotoDialog({ id, me, onClose }) {
  const { data: file } = useMediaFile(id);
  return <Dialog open onOpenChange={(open) => !open && onClose()} title={file?.title ?? 'Photo'} className="max-w-3xl">{file ? <PhotoDetails file={file} me={me} onClose={onClose} /> : <Skeleton className="aspect-[16/9]" />}</Dialog>;
}
function PhotoDetails({ file, me, onClose }) {
  const [form, setForm] = useState({ title: file.title, credit: file.credit ?? '' }); const save = useWebsiteMutation(updatePhoto); const remove = useWebsiteMutation(deletePhoto);
  const done = { onSuccess: ({ message }) => { toast.success(message); onClose(); }, onError: (error) => toast.error(error.message) };
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="max-h-[60vh] overflow-hidden rounded-xl bg-ink-50"><Photo src={file.url} alt={file.title} className="object-contain" /></div>
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); save.mutate({ id: file.id, ...form }, done); }}>
        <PhotoMeta form={form} setForm={setForm} errors={errorsOf(save.error)} />
        <div className="text-[13.5px] text-ink-600"><p>{formatNumber(Math.max(1, Math.round(file.sizeBytes / 1024)))} KB, added {formatDate(file.createdAt)}{file.uploadedByName ? ` by ${file.uploadedByName}` : ''}</p>
          <p className="mt-3 font-medium text-ink-900">Used in</p>{file.uses.length ? <ul className="mt-1 space-y-1">{file.uses.map((use) => <li key={`${use.kind}-${use.id}`}>{use.kind}: {use.label}</li>)}</ul> : <p>Nowhere yet.</p>}</div>
        <div className="flex justify-end gap-2 pt-2">{file.uploadedBy && hasPermission(me, 'content.media.delete') && <Button type="button" variant="ghost" disabled={file.uses.length > 0} title={file.uses.length ? 'It is in use' : undefined} loading={remove.isPending} onClick={() => remove.mutate(file.id, done)}>Delete</Button>}{hasPermission(me, 'content.media.update') && <Button type="submit" loading={save.isPending}>Save</Button>}</div>
      </form>
    </div>
  );
}
