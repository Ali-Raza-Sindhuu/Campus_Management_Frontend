import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CalendarClock, Pencil, Plus } from 'lucide-react';
import { saveWindow } from '@/features/registration/api';
import { useRegistrationMutation, useWindows } from '@/features/registration/queries';
import { useStudentLookups } from '@/features/students/queries';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, Drawer, EmptyState, Field, Input, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDateTime } from '@/shared/lib/format';

const TYPES = { regular: 'Regular', add_drop: 'Add / drop', late: 'Late (fee)' };
const toLocal = (value) => { if (!value) return ''; const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const toIso = (local) => (local ? new Date(local).toISOString() : '');

/** A-241 Registration windows — docs/13 RG1. Status is computed from the dates; a late window charges the late fee once per term. */
export default function RegistrationWindowsPage() {
  useDocumentTitle('Registration windows');
  const { data: me } = useMe();
  const windows = useWindows();
  const lookups = useStudentLookups();
  const [editing, setEditing] = useState(null);
  const terms = lookups.data?.terms ?? [];
  const programs = lookups.data?.programs ?? [];
  const batches = lookups.data?.batches ?? [];
  const appliesTo = (value) => {
    if (!value || (!value.programIds?.length && !value.batchIds?.length)) return <span className="text-ink-500">All programmes</span>;
    return [...(value.programIds ?? []).map((id) => programs.find((row) => Number(row.id) === Number(id))?.code), ...(value.batchIds ?? []).map((id) => batches.find((row) => Number(row.id) === Number(id))?.code)].filter(Boolean).join(', ');
  };
  return (
    <div>
      <PageHeader title="Registration windows" description="When students may register (regular), change courses (add / drop, first two teaching weeks) or register late with a fee. A window can be limited to programmes or batches."
        actions={hasPermission(me, 'registration.windows.create') && <Button onClick={() => setEditing({})}><Plus className="size-4" />New window</Button>} />
      <TableCard className="mt-6">
        <DataTable caption="Registration windows" rows={windows.data ?? []} loading={windows.isLoading} error={windows.error} onRetry={windows.refetch}
          columns={[
            { key: 'termCode', header: 'Term', cell: (row) => <span className="font-mono font-semibold">{row.termCode}</span> },
            { key: 'windowType', header: 'Type', cell: (row) => <Badge intent={row.windowType === 'late' ? 'warning' : row.windowType === 'add_drop' ? 'info' : 'brand'}>{TYPES[row.windowType]}</Badge> },
            { key: 'opensAt', header: 'Opens', cell: (row) => formatDateTime(row.opensAt) },
            { key: 'closesAt', header: 'Closes', cell: (row) => formatDateTime(row.closesAt) },
            { key: 'appliesTo', header: 'Applies to', cell: (row) => <span className="text-[12.5px]">{appliesTo(row.appliesTo)}</span> },
            { key: 'currentStatus', header: 'Status', cell: (row) => <StatusBadge status={row.currentStatus === 'open' ? 'active' : row.currentStatus === 'closed' ? 'closed' : 'pending'} label={row.currentStatus === 'open' ? 'Open now' : row.currentStatus === 'closed' ? 'Closed' : 'Scheduled'} /> },
          ]}
          rowActions={(row) => hasPermission(me, 'registration.windows.update') && [{ label: 'Edit', icon: Pencil, onSelect: () => setEditing(row) }]}
          empty={<EmptyState icon={CalendarClock} title="No registration windows" description="Create the regular window for the next term first." />} />
      </TableCard>
      <WindowDrawer value={editing} onClose={() => setEditing(null)} terms={terms} programs={programs} batches={batches} />
    </div>
  );
}

function WindowDrawer({ value, onClose, terms, programs, batches }) {
  const [form, setForm] = useState({});
  const save = useRegistrationMutation(saveWindow);
  useEffect(() => {
    if (!value) return;
    setForm({ termId: String(value.termId ?? terms.find((term) => term.status === 'planned')?.id ?? terms[0]?.id ?? ''), windowType: value.windowType ?? 'regular', opensAt: toLocal(value.opensAt), closesAt: toLocal(value.closesAt),
      programIds: (value.appliesTo?.programIds ?? []).map(String), batchIds: (value.appliesTo?.batchIds ?? []).map(String), status: value.status ?? 'scheduled' });
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (patch) => setForm((current) => ({ ...current, ...patch }));
  const multi = (event) => [...event.target.selectedOptions].map((option) => option.value);
  const submit = () => {
    const body = { termId: Number(form.termId), windowType: form.windowType, opensAt: toIso(form.opensAt), closesAt: toIso(form.closesAt), status: form.status,
      appliesTo: form.programIds.length || form.batchIds.length ? { programIds: form.programIds.map(Number), batchIds: form.batchIds.map(Number) } : null };
    save.mutate({ id: value.id, body }, { onSuccess: () => { toast.success(value.id ? 'Window updated' : 'Window created'); onClose(); }, onError: (error) => toast.error(error.message) });
  };
  return (
    <Drawer open={Boolean(value)} onOpenChange={(open) => !open && onClose()} title={value?.id ? 'Edit window' : 'New registration window'} description="Students can act only while a window is open; the Registrar can register at any time."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={save.isPending} disabled={!form.termId || !form.opensAt || !form.closesAt}>Save window</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Term" required>{(field) => <Select id={field.id} value={form.termId ?? ''} onChange={(event) => set({ termId: event.target.value })}>{terms.map((term) => <option key={term.id} value={String(term.id)}>{term.code} · {term.name}</option>)}</Select>}</Field>
        <Field label="Type" required helper={form.windowType === 'late' ? 'Each student registering in this window is charged the late fee once (Finance → Fines).' : undefined}>
          {(field) => <Select id={field.id} value={form.windowType ?? 'regular'} onChange={(event) => set({ windowType: event.target.value })}>{Object.entries(TYPES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</Select>}
        </Field>
        <Field label="Opens" required>{(field) => <Input id={field.id} type="datetime-local" value={form.opensAt ?? ''} onChange={(event) => set({ opensAt: event.target.value })} />}</Field>
        <Field label="Closes" required>{(field) => <Input id={field.id} type="datetime-local" value={form.closesAt ?? ''} onChange={(event) => set({ closesAt: event.target.value })} />}</Field>
        <Field label="Programmes" helper="None selected = all programmes. Ctrl-click to choose several.">
          {(field) => <select id={field.id} multiple className="h-32 rounded-lg border border-ink-300 px-2 py-1 text-sm" value={form.programIds ?? []} onChange={(event) => set({ programIds: multi(event) })}>{programs.map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name}</option>)}</select>}
        </Field>
        <Field label="Batches" helper="Optional: limit to these batches.">
          {(field) => <select id={field.id} multiple className="h-32 rounded-lg border border-ink-300 px-2 py-1 text-sm" value={form.batchIds ?? []} onChange={(event) => set({ batchIds: multi(event) })}>{batches.map((row) => <option key={row.id} value={String(row.id)}>{row.code}</option>)}</select>}
        </Field>
        <Field label="Status" helper="Closed stops the window early; otherwise the dates decide.">
          {(field) => <Select id={field.id} value={form.status ?? 'scheduled'} onChange={(event) => set({ status: event.target.value })}><option value="scheduled">Follow the dates</option><option value="closed">Closed</option></Select>}
        </Field>
      </div>
    </Drawer>
  );
}
