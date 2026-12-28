import { useEffect, useState } from 'react';
import { PageLink } from '@/shared/ui/PageLink';
import { toast } from 'sonner';
import { DoorClosed, Plus, UserRound, Wrench } from 'lucide-react';
import { addTicketPhotos, ticketPhotoUrl, updateTicket, useCampusLookups, useCampusMutation, useMaintenance } from '@/features/campus/admin';
import { TicketForm } from '@/features/campus/components/CampusForms';
import { PHOTO_LIMIT, PhotoButton, PhotoRow } from '@/features/campus/components/TicketPhotos';
import { State } from '@/features/campus/components/CampusUi';
import { plural, PRIORITY, TICKET_CATEGORY, TICKET_STATUS } from '@/features/campus/words';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, Dialog, EmptyState, Field, FilterSelect, PageHeader, QueryState, Select, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';

const age = (days) => (days < 1 ? 'today' : days === 1 ? '1 day' : `${days} days`);
/** A-109 Maintenance — docs/13 §3.0, CA9. A board; a card opens the request, where it is given to someone and closed. */
export default function CampusMaintenancePage() {
  useDocumentTitle('Maintenance');
  const { data: me } = useMe(); const { data: lookups } = useCampusLookups();
  const [params, setParams] = useListParams({ buildingId: '', category: '', assignedId: '', ticket: '' });
  const query = useMaintenance({ buildingId: params.buildingId, category: params.category, assignedId: params.assignedId });
  const [adding, setAdding] = useState(false);
  const list = query.data ?? [];
  const selected = list.find((row) => String(row.id) === params.ticket);
  const open = list.filter((row) => row.status !== 'resolved');
  const urgent = open.filter((row) => row.priority === 'urgent').length;
  return (
    <div>
      <PageHeader title="Maintenance" description={query.data ? `${plural(open.length, 'request')} to do${urgent ? `, ${urgent} urgent` : ''}. Resolved ones stay here for 30 days.` : undefined} actions={hasPermission(me, 'campus.maintenance.create') && <Button onClick={() => setAdding(true)}><Plus className="size-4" />New request</Button>} />
      <div className="mb-5 flex flex-wrap gap-2">
        <FilterSelect label="Building" value={params.buildingId} onChange={(buildingId) => setParams({ buildingId })} options={(lookups?.buildings ?? []).map((row) => ({ value: String(row.id), label: row.name }))} />
        <FilterSelect label="Work" value={params.category} onChange={(category) => setParams({ category })} options={Object.entries(TICKET_CATEGORY).map(([value, [label]]) => ({ value, label }))} />
        <FilterSelect label="Person" value={params.assignedId} onChange={(assignedId) => setParams({ assignedId })} options={(lookups?.employees ?? []).map((row) => ({ value: String(row.id), label: row.fullName }))} />
      </div>
      <QueryState query={query}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Object.entries(TICKET_STATUS).map(([status, [label]]) => {
            const cards = list.filter((row) => row.status === status);
            return (
              <section key={status} aria-label={label} className="rounded-2xl bg-ink-50 p-3">
                <h2 className="flex items-center justify-between px-1.5 pb-3 pt-1 text-[14px] font-semibold text-ink-900">{label}<span className="tabular-nums font-normal text-ink-500">{cards.length}</span></h2>
                <ul className="space-y-2.5">
                  {cards.map((ticket) => { const [work, Icon] = TICKET_CATEGORY[ticket.category]; return (
                    <li key={ticket.id}>
                      <button type="button" onClick={() => setParams({ ticket: String(ticket.id) })} className={cn('w-full rounded-xl border bg-white p-3.5 text-left shadow-xs transition hover:shadow-raised focus-visible:shadow-focus focus-visible:outline-none', ticket.priority === 'urgent' && status !== 'resolved' ? 'border-danger-200' : 'border-ink-200')}>
                        <span className="flex items-start justify-between gap-2"><span className="text-[14px] font-medium leading-snug text-ink-900">{ticket.title}</span><Icon className="mt-0.5 size-4 shrink-0 text-ink-400" aria-label={work} /></span>
                        {ticket.photos.length > 0 && <img src={ticketPhotoUrl(ticket.id, ticket.photos[0].id)} alt="" loading="lazy" className="mt-2.5 h-24 w-full rounded-lg object-cover" />}
                        <span className="mt-1 block text-[12.5px] text-ink-600">{ticket.roomCode ? <span className="font-mono">{ticket.roomCode}</span> : ticket.buildingName}</span>
                        {Boolean(ticket.blocksRoom) && status !== 'resolved' && <span className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-warning-700"><DoorClosed className="size-3.5" aria-hidden="true" />Room closed</span>}
                        <span className="mt-3 flex items-center justify-between gap-2"><State words={PRIORITY} value={ticket.priority} /><span className="text-[12px] tabular-nums text-ink-500">{status === 'resolved' ? `took ${age(ticket.ageDays)}` : age(ticket.ageDays)}</span></span>
                        <span className="mt-2.5 flex items-center gap-1.5 truncate border-t border-ink-100 pt-2.5 text-[12.5px] text-ink-600"><UserRound className="size-3.5 shrink-0 text-ink-400" aria-hidden="true" />{ticket.assignedName ?? 'Nobody yet'}</span>
                      </button>
                    </li>
                  ); })}
                  {!cards.length && <li className="px-1.5 pb-3 text-[13px] text-ink-500">Nothing here</li>}
                </ul>
              </section>
            );
          })}
        </div>
        {!list.length && <EmptyState icon={Wrench} title="No requests" description="Add one when something is broken." className="mt-5" />}
      </QueryState>
      {selected && <Ticket key={`${selected.id}-${selected.version}`} ticket={selected} people={lookups?.employees ?? []} can={hasPermission(me, 'campus.maintenance.update')} onClose={() => setParams({ ticket: '' })} />}
      {adding && <TicketForm onClose={() => setAdding(false)} />}
    </div>
  );
}

function Ticket({ ticket, people, can, onClose }) {
  const update = useCampusMutation(updateTicket); const addPhotos = useCampusMutation(addTicketPhotos);
  const problem = ticket.photos.filter((photo) => photo.kind === 'problem'); const after = ticket.photos.filter((photo) => photo.kind === 'done');
  const upload = (files) => addPhotos.mutate({ id: ticket.id, kind: 'done-photos', files }, { onSuccess: () => toast.success(files.length > 1 ? 'Photos added' : 'Photo added'), onError: (error) => toast.error(error.message) });
  const [form, setForm] = useState({ priority: ticket.priority, assigned: String(ticket.assignedEmployeeId ?? '') });
  const [resolving, setResolving] = useState(false); const [resolution, setResolution] = useState('');
  useEffect(() => { if (!resolving) setResolution(''); }, [resolving]);
  const done = ticket.status === 'resolved';
  const changed = form.priority !== ticket.priority || form.assigned !== String(ticket.assignedEmployeeId ?? '');
  const send = (change, message) => update.mutate({ id: ticket.id, version: ticket.version, priority: form.priority, assignedEmployeeId: form.assigned ? Number(form.assigned) : null, ...change }, { onSuccess: () => { toast.success(message); if (change.status) onClose(); }, onError: (error) => toast.error(error.errors?.[0]?.message ?? error.message) });
  const facts = [['Place', ticket.roomId ? <PageLink can="campus.rooms.view" key="r" to={`/admin/campus/rooms/${ticket.roomId}`} className="text-brand-700 hover:underline">{ticket.roomCode}, {ticket.buildingName}</PageLink> : ticket.buildingName], ...(ticket.assetId ? [['Item', `${ticket.assetTag}, ${ticket.assetName}`]] : []), ['Kind of work', TICKET_CATEGORY[ticket.category][0]], ['Reported', `${formatDate(ticket.createdAt)} by ${ticket.reportedByName}`], ...(done ? [['Resolved', formatDate(ticket.resolvedAt)]] : [])];
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={ticket.title} description={`${ticket.ticketNo}, ${TICKET_STATUS[ticket.status][0].toLowerCase()}`} className="max-w-xl">
      {ticket.description && <p className="mb-4 whitespace-pre-line text-[14px] text-ink-700">{ticket.description}</p>}
      <dl className="mb-5 divide-y divide-ink-100 border-y border-ink-100">{facts.map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-2 text-[13.5px]"><dt className="text-ink-500">{label}</dt><dd className="text-right font-medium text-ink-900">{value}</dd></div>)}</dl>
      {problem.length > 0 && <div className="mb-5"><PhotoRow ticketId={ticket.id} photos={problem} label="Photo of the problem" /></div>}
      {done && <div className="rounded-xl bg-success-50 p-4 text-[14px] text-success-700"><p className="font-semibold">What was done</p><p className="mt-1 whitespace-pre-line">{ticket.resolution}</p></div>}
      {!done && can && !resolving && <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Who does it">{(field) => <Select {...field} value={form.assigned} onChange={(event) => setForm({ ...form, assigned: event.target.value })}><option value="">Nobody yet</option>{people.map((person) => <option key={person.id} value={String(person.id)}>{person.fullName}</option>)}</Select>}</Field>
        <Field label="Priority">{(field) => <Select {...field} value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>{Object.entries(PRIORITY).map(([value, [label]]) => <option key={value} value={value}>{label}</option>)}</Select>}</Field>
      </div>}
      {resolving && <Field label="What was done" required helper={ticket.blocksRoom ? 'The room opens again when you save.' : undefined}>{(field) => <Textarea {...field} autoFocus value={resolution} onChange={(event) => setResolution(event.target.value)} maxLength={1000} />}</Field>}
      {(after.length > 0 || (can && (done || ticket.status === 'in_progress'))) && <section className="mt-5 space-y-3"><h3 className="text-[13.5px] font-semibold text-ink-900">Finished work</h3><PhotoRow ticketId={ticket.id} photos={after} label="Photo of the finished work" />{can && <PhotoButton room={PHOTO_LIMIT - after.length} loading={addPhotos.isPending} onPick={upload} />}</section>}
      {can && <div className="mt-6 flex flex-wrap justify-end gap-2">
        {done ? <Button variant="secondary" loading={update.isPending} onClick={() => send({ status: 'open' }, 'Opened again')}>Open again</Button>
          : resolving ? <><Button variant="secondary" onClick={() => setResolving(false)}>Back</Button><Button loading={update.isPending} disabled={resolution.trim().length < 3} onClick={() => send({ status: 'resolved', resolution }, `${ticket.ticketNo} resolved`)}>Mark resolved</Button></>
            : <>
              {ticket.status !== 'on_hold' && <Button variant="ghost" loading={update.isPending} onClick={() => send({ status: 'on_hold' }, 'Put on hold')}>Put on hold</Button>}
              {ticket.status !== 'in_progress' ? <Button variant="secondary" disabled={!form.assigned || update.isPending} title={form.assigned ? undefined : 'Choose who does it first'} onClick={() => send({ status: 'in_progress' }, 'Work started')}>Start work</Button> : changed && <Button variant="secondary" disabled={update.isPending} onClick={() => send({}, 'Saved')}>Save changes</Button>}
              {ticket.status !== 'in_progress' && changed && <Button variant="secondary" disabled={update.isPending} onClick={() => send({}, 'Saved')}>Save changes</Button>}
              <Button onClick={() => setResolving(true)}>Resolve</Button>
            </>}
      </div>}
    </Dialog>
  );
}
