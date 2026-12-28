import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ScanLine } from 'lucide-react';
import { errorsOf } from '@/features/website/api';
import { Button, Checkbox, Dialog, Drawer, Field, FormSection, Input, Select } from '@/shared/ui';
import { addCopies, lookupIsbn, saveCopy, saveTitle, useLibraryMutation, useLibraryRooms } from './api';
import { COPY_STATUS, ITEM_TYPES } from './ui';

const text = (value) => (value === null || value === undefined ? '' : String(value));
const failed = (error) => toast.error(error.errors?.length ? 'Some fields need your attention.' : error.message);
function RoomSelect({ field, value, onChange }) {
  const { data: rooms = [] } = useLibraryRooms();
  return <Select {...field} value={value} onChange={(event) => onChange(event.target.value)}><option value="">Not set</option>{rooms.map((room) => <option key={room.id} value={room.id}>{room.name ?? room.code}</option>)}</Select>;
}

export function TitleForm({ title, onClose, onSaved }) {
  const save = useLibraryMutation(saveTitle); const errors = errorsOf(save.error); const lookup = useMutation({ mutationFn: lookupIsbn });
  const [form, setForm] = useState(() => ({ itemType: title?.itemType ?? 'book', isPublic: title?.isPublic ?? true, language: title?.language ?? 'English', ...Object.fromEntries(['isbn', 'title', 'authors', 'publisher', 'edition', 'year', 'subjects', 'callNumber', 'price'].map((key) => [key, text(title?.[key])])), ...(title ? {} : { copies: '1', roomId: '' }) }));
  const input = (key, label, props = {}) => <Field label={label} required={props.required} error={errors[key]} helper={props.helper} className={props.className}>{(field) => <Input {...field} value={form[key]} inputMode={props.inputMode} maxLength={props.maxLength} placeholder={props.placeholder} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />}</Field>;
  // LB9: fills only what is still empty, so nothing the librarian typed is lost.
  const fill = () => { if (!form.isbn.trim() || lookup.isPending) return; lookup.mutate(form.isbn, { onSuccess: (book) => { setForm((now) => ({ ...now, ...Object.fromEntries(Object.entries(book).filter(([key]) => !now[key]).map(([key, value]) => [key, text(value)])) })); toast.success('Filled. Check the fields before you save.'); }, onError: (error) => toast.error(error.status === 404 ? 'No book found for this ISBN. Fill the form by hand.' : error.message) }); };
  return (
    <Drawer open onOpenChange={(open) => !open && onClose()} title={title ? 'Edit title' : 'Add title'} formTitle="Library catalogue" footer={({ requestClose }) => <><Button type="button" variant="secondary" onClick={() => requestClose(false)}>Cancel</Button><Button type="submit" form="title-form" loading={save.isPending}>Save</Button></>}>
      <form id="title-form" noValidate onSubmit={(event) => { event.preventDefault(); save.mutate({ ...(title ? { id: title.id, version: title.version } : {}), ...form }, { onSuccess: ({ data }) => { toast.success(title ? 'Saved' : 'Title added'); onSaved?.(data); onClose(); }, onError: failed }); }}>
        <FormSection title="The work"><div className="grid gap-5 sm:grid-cols-2"><Field label="ISBN" error={errors.isbn} className="sm:col-span-2">{(field) => <div className="flex gap-2"><Input {...field} autoFocus={!title} value={form.isbn} inputMode="numeric" maxLength={20} placeholder="Scan or type" onChange={(event) => setForm({ ...form, isbn: event.target.value })} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); fill(); } }} /><Button type="button" variant="secondary" className="shrink-0" disabled={!form.isbn.trim()} loading={lookup.isPending} onClick={fill}><ScanLine className="size-4" />Fill from ISBN</Button></div>}</Field>{input('title', 'Title', { required: true, maxLength: 300, className: 'sm:col-span-2' })}{input('authors', 'Authors', { required: true, maxLength: 300, className: 'sm:col-span-2', helper: 'Separate them with commas.' })}<Field label="Type">{(field) => <Select {...field} value={form.itemType} onChange={(event) => setForm({ ...form, itemType: event.target.value })}>{Object.entries(ITEM_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>}</Field></div></FormSection>
        <FormSection title="Publication"><div className="grid gap-5 sm:grid-cols-2">{input('publisher', 'Publisher', { maxLength: 190 })}{input('edition', 'Edition', { maxLength: 40, placeholder: '4th' })}{input('year', 'Year', { inputMode: 'numeric', maxLength: 4 })}{input('language', 'Language', { maxLength: 40 })}</div></FormSection>
        <FormSection title="In the library"><div className="grid gap-5 sm:grid-cols-2">{input('callNumber', 'Call number', { maxLength: 60, placeholder: '005.1 COR', helper: 'Printed on the spine label.' })}{input('price', 'Price in rupees', { inputMode: 'decimal', helper: 'Suggested charge when a copy is lost.' })}{input('subjects', 'Subjects', { maxLength: 300, className: 'sm:col-span-2', helper: 'Separate them with semicolons.' })}</div><Checkbox label="Show in the catalogue on the website" checked={form.isPublic} onChange={(event) => setForm({ ...form, isPublic: event.target.checked })} /></FormSection>
        {!title && <FormSection title="First copies"><div className="grid gap-5 sm:grid-cols-2">{input('copies', 'Copies', { inputMode: 'numeric' })}<Field label="Room" error={errors.roomId}>{(field) => <RoomSelect field={field} value={form.roomId} onChange={(roomId) => setForm({ ...form, roomId })} />}</Field></div></FormSection>}
      </form>
    </Drawer>
  );
}

/** Add copies to a title, or change one copy. */
export function CopyDialog({ title, copy, onClose }) {
  const save = useLibraryMutation(copy ? saveCopy : addCopies); const errors = errorsOf(save.error); const locked = copy && ['on_loan', 'reserved'].includes(copy.status);
  const [form, setForm] = useState({ count: '1', status: copy?.status, roomId: text(copy?.locationRoomId), shelf: text(copy?.shelf ?? title.callNumber) });
  const submit = (event) => { event.preventDefault(); const { count, status, ...place } = form; save.mutate({ id: copy?.id ?? title.id, ...place, ...(copy ? { status } : { count }) }, { onSuccess: () => { toast.success(copy ? 'Saved' : 'Copies added'); onClose(); }, onError: failed }); };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={copy ? `Copy ${copy.accessionNo}` : 'Add copies'} description={title.title} className="max-w-md">
      <form noValidate className="space-y-4" onSubmit={submit}>
        {copy ? <Field label="State" helper={locked ? 'Changes at the desk while a reader has it.' : undefined}>{(field) => <Select {...field} disabled={locked} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{Object.entries(COPY_STATUS).filter(([value]) => locked ? value === copy.status : !['on_loan', 'reserved'].includes(value)).map(([value, [label]]) => <option key={value} value={value}>{label}</option>)}</Select>}</Field>
          : <Field label="How many" error={errors.count}>{(field) => <Input {...field} autoFocus inputMode="numeric" value={form.count} onChange={(event) => setForm({ ...form, count: event.target.value })} />}</Field>}
        <Field label="Room" error={errors.roomId}>{(field) => <RoomSelect field={field} value={form.roomId} onChange={(roomId) => setForm({ ...form, roomId })} />}</Field>
        <Field label="Shelf" error={errors.shelf}>{(field) => <Input {...field} value={form.shelf} maxLength={40} onChange={(event) => setForm({ ...form, shelf: event.target.value })} />}</Field>
        <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending}>Save</Button></div>
      </form>
    </Dialog>
  );
}
