import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageLink } from '@/shared/ui/PageLink';
import { toast } from 'sonner';
import { Ban, Plus, UserRound } from 'lucide-react';
import { addBeds, addIncident, closeIncident, endStay, saveCharges, setBed, useHostel, useServiceMutation } from '@/features/services/api';
import { BedDialog } from '@/features/services/BedDialog';
import { fail, sharingWord } from '@/features/services/ui';
import { errorsOf } from '@/features/website/api';
import { hasPermission, useMe } from '@/features/identity/queries';
import { nowInPakistan } from '@/portals/shared/kit';
import { Badge, Button, Dialog, Field, Input, PageHeader, QueryState, Select, Tabs, Textarea, usePrompt } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatDateTime } from '@/shared/lib/format';

const CATEGORIES = { discipline: 'Discipline', health: 'Health', damage: 'Damage', theft: 'Theft', safety: 'Safety', other: 'Other' };
/** A-811 One hostel: every bed on a map of floors, charges and incidents — docs/13 §12.2. */
export default function HostelPage() { const { id } = useParams(); const query = useHostel(id); useDocumentTitle(query.data?.name ?? 'Hostel'); return <QueryState query={query}>{(hostel) => <Hostel hostel={hostel} />}</QueryState>; }

function Hostel({ hostel }) {
  const { data: me } = useMe(); const beds = useServiceMutation(addBeds); const [bed, setBedOpen] = useState(null); const all = hostel.floors.flatMap((floor) => floor.rooms.flatMap((room) => room.beds.map((item) => ({ ...item, room })))); const current = all.find((item) => item.id === bed);
  const open = hostel.incidents.filter((row) => row.status === 'open').length;
  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Hostels', to: '/admin/hostel' }, { label: hostel.name }]} title={hostel.name} description={`${all.filter((item) => item.studentId).length} of ${all.length} beds are taken.`} actions={hostel.missingBeds > 0 && hasPermission(me, 'hostel.hostels.create') && <Button loading={beds.isPending} onClick={() => beds.mutate(hostel.id, { onSuccess: () => toast.success('Beds added'), onError: fail })}><Plus className="size-4" />Add {hostel.missingBeds} beds</Button>} />
      <Tabs label="Hostel" tabs={[{ value: 'beds', label: 'Beds', content: <Beds hostel={hostel} onOpen={setBedOpen} /> }, { value: 'charges', label: 'Charges', content: <Charges key={JSON.stringify(hostel.charges)} hostel={hostel} canEdit={hasPermission(me, 'hostel.fee-plans.update')} /> }, ...(hasPermission(me, 'hostel.incidents.view') ? [{ value: 'incidents', label: 'Incidents', count: open || undefined, content: <Incidents hostel={hostel} me={me} /> }] : [])]} />
      {current && <BedCard bed={current} me={me} onClose={() => setBedOpen(null)} />}
    </div>
  );
}

function Beds({ hostel, onOpen }) {
  return (
    <div>
      <ul className="mb-5 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-ink-600" aria-label="Key"><li className="flex items-center gap-2"><span className="flex size-6 items-center justify-center rounded-md bg-brand-600 text-night-0"><UserRound className="size-3.5" /></span>Taken</li><li className="flex items-center gap-2"><span className="size-6 rounded-md border border-ink-300 bg-white" />Free</li><li className="flex items-center gap-2"><span className="flex size-6 items-center justify-center rounded-md bg-ink-100 text-ink-500"><Ban className="size-3.5" /></span>Closed</li></ul>
      <div className="space-y-6">{hostel.floors.map((floor) => (
        <section key={floor.id} className="rounded-2xl border border-ink-200 bg-white p-5"><h2 className="mb-4 text-[15px] font-semibold text-ink-900">{floor.name}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">{floor.rooms.map((room) => (
            <li key={room.id} className={cn('rounded-xl border p-3', room.status === 'active' ? 'border-ink-200' : 'border-dashed border-ink-300 bg-ink-50')}><PageLink can="campus.rooms.view" to={`/admin/campus/rooms/${room.id}`} className="font-mono text-[14px] font-semibold text-ink-900 hover:text-brand-700 hover:underline">{room.code}</PageLink><p className="text-[12.5px] text-ink-500">{room.status === 'active' ? sharingWord(room.capacity) : 'Room closed'}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">{room.beds.map((bed) => { const closed = !bed.studentId && (bed.status !== 'available' || room.status !== 'active'); const words = bed.studentId ? bed.fullName : closed ? 'closed' : 'free'; return <button key={bed.id} type="button" onClick={() => onOpen(bed.id)} title={bed.studentId ? `${bed.fullName}, ${bed.registrationNo}` : `Bed ${bed.bedNo}: ${words}`} aria-label={`Room ${room.code}, bed ${bed.bedNo}: ${words}`} className={cn('flex size-10 items-center justify-center rounded-lg text-[13px] font-semibold transition focus-visible:shadow-focus focus-visible:outline-none', bed.studentId ? 'bg-brand-600 text-night-0 hover:bg-brand-700' : closed ? 'bg-ink-100 text-ink-500' : 'border border-ink-300 bg-white text-ink-700 hover:border-brand-600')}>{closed ? <Ban className="size-4" /> : bed.bedNo}</button>; })}{!room.beds.length && <span className="text-[12.5px] text-ink-500">No beds</span>}</div></li>
          ))}</ul></section>
      ))}</div>
    </div>
  );
}

function BedCard({ bed, me, onClose }) {
  const [ask, prompt] = usePrompt(); const [moving, setMoving] = useState(false); const change = useServiceMutation(setBed); const end = useServiceMutation(endStay); const canUpdate = hasPermission(me, 'hostel.allocations.update');
  const leave = async () => { const values = await ask({ title: `End the stay of ${bed.fullName}`, description: 'The bed is free from today. Charges already billed stay.', submitLabel: 'End stay', fields: [{ name: 'reason', label: 'Reason', required: true }] }); if (values) end.mutate({ id: bed.allocationId, reason: values.reason }, { onSuccess: () => { toast.success('Stay ended'); onClose(); }, onError: (error) => toast.error(error.message) }); };
  if (moving) return <BedDialog student={bed} stayId={bed.allocationId} onClose={onClose} />;
  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose()} title={`Room ${bed.room.code}, bed ${bed.bedNo}`} className="max-w-md">
        {bed.studentId ? <div><PageLink can="students.students.view" to={`/admin/students/${bed.studentId}`} className="text-[17px] font-semibold text-ink-900 hover:text-brand-700 hover:underline">{bed.fullName}</PageLink><p className="text-[14px] text-ink-600">{bed.registrationNo}, {bed.programCode}</p><p className="mt-1 text-[14px] text-ink-600">Here since {formatDate(bed.fromDate)}</p>{canUpdate && <div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={leave}>End stay</Button><Button onClick={() => setMoving(true)}>Move to another bed</Button></div>}</div>
          : <div><p className="text-[14px] leading-6 text-ink-700">{bed.status === 'available' ? 'This bed is free. Give it to a student from the applications, or from Residents.' : 'This bed is closed and is not offered to students.'}</p><div className="mt-6 flex justify-end gap-2">{hasPermission(me, 'hostel.hostels.update') && <Button variant="secondary" loading={change.isPending} onClick={() => change.mutate({ id: bed.id, status: bed.status === 'available' ? 'out_of_service' : 'available' }, { onSuccess: () => { toast.success('Saved'); onClose(); }, onError: fail })}>{bed.status === 'available' ? 'Close this bed' : 'Open this bed'}</Button>}<Button asChild><Link to="/admin/hostel/applications">Applications</Link></Button></div></div>}
      </Dialog>
      {prompt}
    </>
  );
}

function Charges({ hostel, canEdit }) {
  const kinds = [...new Set([...hostel.floors.flatMap((floor) => floor.rooms.map((room) => room.capacity)), ...hostel.charges.map((row) => row.sharing)])].sort((a, b) => a - b); const start = Object.fromEntries(kinds.map((sharing) => [sharing, String(hostel.charges.find((row) => row.sharing === sharing)?.amount ?? '')]));
  const [form, setForm] = useState(start); const save = useServiceMutation(saveCharges); const errors = errorsOf(save.error); const changed = JSON.stringify(form) !== JSON.stringify(start); const filled = kinds.filter((sharing) => form[sharing] !== '');
  return <form noValidate className="max-w-xl rounded-2xl border border-ink-200 bg-white p-5 sm:p-6" onSubmit={(event) => { event.preventDefault(); save.mutate({ id: hostel.id, charges: filled.map((sharing) => ({ sharing, amount: form[sharing] })) }, { onSuccess: () => toast.success('Charges saved'), onError: fail }); }}><p className="mb-5 text-[14px] text-ink-600">For one student and one term. Bills already issued do not change.</p><fieldset disabled={!canEdit} className="grid gap-5 sm:grid-cols-3">{kinds.map((sharing) => <Field key={sharing} label={sharingWord(sharing)} error={errors[`charges.${filled.indexOf(sharing)}.amount`]}>{(field) => <Input {...field} inputMode="numeric" value={form[sharing]} onChange={(event) => setForm({ ...form, [sharing]: event.target.value.replace(/\D/g, '') })} />}</Field>)}</fieldset>{canEdit && <div className="mt-6 flex justify-end gap-2"><Button type="button" variant="secondary" disabled={!changed} onClick={() => setForm(start)}>Undo changes</Button><Button type="submit" disabled={!changed} loading={save.isPending}>Save</Button></div>}</form>;
}

function Incidents({ hostel, me }) {
  const [ask, prompt] = usePrompt(); const [adding, setAdding] = useState(false); const close = useServiceMutation(closeIncident);
  const finish = async (row) => { const values = await ask({ title: 'Close this incident', submitLabel: 'Close', fields: [{ name: 'actionTaken', label: 'What was done', required: true, type: 'textarea' }] }); if (values) close.mutate({ id: row.id, ...values }, { onSuccess: () => toast.success('Incident closed'), onError: (error) => toast.error(error.message) }); };
  return (
    <div><div className="mb-4 flex justify-end">{hasPermission(me, 'hostel.incidents.create') && <Button onClick={() => setAdding(true)}><Plus className="size-4" />Record incident</Button>}</div>
      {hostel.incidents.length ? <ol className="divide-y divide-ink-100 rounded-2xl border border-ink-200 bg-white">{hostel.incidents.map((row) => <li key={row.id} className="flex flex-wrap items-start justify-between gap-4 px-5 py-4"><div className="min-w-0 max-w-2xl"><p className="flex flex-wrap items-center gap-2 text-[13px] text-ink-600"><b className="text-ink-900">{CATEGORIES[row.category]}</b>{formatDateTime(row.happenedAt)}</p><p className="mt-1 text-[14.5px] leading-6 text-ink-900">{row.description}</p>{row.fullName && <p className="mt-1 text-[13.5px] text-ink-600">{row.fullName}, {row.registrationNo}</p>}{row.actionTaken && <p className="mt-2 border-l-2 border-ink-200 pl-3 text-[13.5px] text-ink-700">{row.actionTaken}</p>}</div>{row.status === 'open' ? hasPermission(me, 'hostel.incidents.update') && <Button size="sm" variant="secondary" onClick={() => finish(row)}>Close</Button> : <Badge intent="success">Closed</Badge>}</li>)}</ol> : <p className="rounded-2xl border border-ink-200 bg-white p-6 text-[14px] text-ink-600">Nothing has been recorded in this hostel.</p>}
      {adding && <IncidentDialog hostel={hostel} onClose={() => setAdding(false)} />}{prompt}</div>
  );
}
function IncidentDialog({ hostel, onClose }) {
  const now = nowInPakistan(); const [form, setForm] = useState({ category: 'discipline', date: now.date, time: `${String(Math.floor(now.minutes / 60)).padStart(2, '0')}:${String(now.minutes % 60).padStart(2, '0')}`, registrationNo: '', description: '' }); const save = useServiceMutation(addIncident); const errors = errorsOf(save.error); const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  return <Dialog open onOpenChange={(open) => !open && onClose()} title="Record incident" description={hostel.name} className="max-w-lg"><form noValidate className="space-y-4" onSubmit={(event) => { event.preventDefault(); save.mutate({ buildingId: hostel.id, ...form }, { onSuccess: () => { toast.success('Incident recorded'); onClose(); }, onError: fail }); }}><div className="grid gap-4 sm:grid-cols-3"><Field label="Kind">{(field) => <Select {...field} value={form.category} onChange={set('category')}>{Object.entries(CATEGORIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>}</Field><Field label="Date" error={errors.date}>{(field) => <Input {...field} type="date" max={now.date} value={form.date} onChange={set('date')} />}</Field><Field label="Time" error={errors.time}>{(field) => <Input {...field} type="time" value={form.time} onChange={set('time')} />}</Field></div><Field label="What happened" required error={errors.description}>{(field) => <Textarea {...field} rows={4} maxLength={2000} value={form.description} onChange={set('description')} />}</Field><Field label="Registration number" error={errors.registrationNo} helper="Leave empty when no student is involved.">{(field) => <Input {...field} className="font-mono" value={form.registrationNo} onChange={set('registrationNo')} />}</Field><div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending}>Record</Button></div></form></Dialog>;
}
