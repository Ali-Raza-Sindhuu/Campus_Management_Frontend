import { useState } from 'react';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { addListEntry, deleteListEntry, fieldErrors, renameListEntry, useCampusList, useCampusMutation } from '@/features/campus/admin';
import { Button, Dialog, Field, Input, Skeleton } from '@/shared/ui';
import { plural } from '@/shared/lib/format';

const LISTS = {
  'asset-categories': { title: 'Asset categories', code: 'Tag letters', placeholder: 'FRN', max: 3, item: 'item' },
  features: { title: 'Room features', code: 'Code', placeholder: 'PROJECTOR', max: 30, item: 'room' },
};

/** The short lists behind assets and rooms — docs/13 §3.0 CA11. Names can change; codes are printed on tags and stay. */
export function CampusListDialog({ kind, canAdd, canEdit, canDelete, onClose }) {
  const words = LISTS[kind];
  const list = useCampusList(kind);
  const add = useCampusMutation(addListEntry); const rename = useCampusMutation(renameListEntry); const remove = useCampusMutation(deleteListEntry);
  const [form, setForm] = useState({ code: '', name: '' });
  const [editing, setEditing] = useState(null);
  const errors = fieldErrors(add.error); const renameErrors = fieldErrors(rename.error);
  const fail = (error) => { if (!error.errors?.length) toast.error(error.message); };
  const submit = (event) => { event.preventDefault(); add.mutate({ kind, ...form }, { onSuccess: () => { toast.success(`${form.name} added`); setForm({ code: '', name: '' }); }, onError: fail }); };
  const saveName = (event) => { event.preventDefault(); rename.mutate({ kind, ...editing }, { onSuccess: () => { toast.success('Name saved'); setEditing(null); }, onError: fail }); };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={words.title} className="max-w-lg">
      {list.isLoading ? <Skeleton className="h-48" /> : list.error ? <p className="text-[14px] text-danger-700">{list.error.message}</p> : (
        <ul className="max-h-[46vh] divide-y divide-ink-100 overflow-y-auto border-y border-ink-100">
          {list.data.map((row) => (
            <li key={row.id} className="py-2 text-[13.5px]">
              {editing?.id === row.id ? (
                <form onSubmit={saveName} className="flex flex-wrap items-start gap-2">
                  <Field label={`Name of ${row.code}`} error={renameErrors.name} className="min-w-48 flex-1">{(field) => <Input {...field} value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} maxLength={80} required />}</Field>
                  <Button type="submit" size="sm" className="mt-7" loading={rename.isPending}>Save</Button><Button size="sm" variant="ghost" className="mt-7" onClick={() => setEditing(null)}>Cancel</Button>
                </form>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="min-w-0 flex-1"><span className="block font-medium text-ink-900">{row.name}</span><span className="block font-mono text-[12px] text-ink-500">{row.code}</span></span>
                  <span className="text-ink-500">{row.uses ? plural(row.uses, words.item) : 'Not used'}</span>
                  {canEdit && <Button size="sm" variant="ghost" onClick={() => { rename.reset(); setEditing({ id: row.id, name: row.name }); }}>Rename</Button>}
                  {canDelete && !row.uses && <Button size="sm" variant="ghost" aria-label={`Delete ${row.name}`} onClick={() => remove.mutate({ kind, id: row.id }, { onSuccess: () => toast.success(`${row.name} deleted`), onError: fail })}><Trash2 className="size-4" /></Button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {canAdd && (
        <form onSubmit={submit} className="mt-5 grid items-start gap-4 sm:grid-cols-[150px_1fr_auto]">
          <Field label={words.code} error={errors.code}>{(field) => <Input {...field} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} placeholder={words.placeholder} maxLength={words.max} className="font-mono" required />}</Field>
          <Field label="Name" error={errors.name}>{(field) => <Input {...field} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength={80} required />}</Field>
          <Button type="submit" className="sm:mt-7" loading={add.isPending}>Add</Button>
        </form>
      )}
    </Dialog>
  );
}
