import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Pencil, Plus } from 'lucide-react';
import { deleteBuilding, setBuildingStatus, useCampusBuilding, useCampusMutation } from '@/features/campus/admin';
import { BuildingForm, BulkRooms, RoomForm, TicketForm } from '@/features/campus/components/CampusForms';
import { BuildingPhoto, BuildingSection, State, UseHeatmap, UseKey } from '@/features/campus/components/CampusUi';
import { BUILDING_STATUS, plural, PRIORITY } from '@/features/campus/words';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, ConfirmDialog, PageHeader, QueryState, RowActions } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatNumber, humanize } from '@/shared/lib/format';

/** A-103 Building — docs/13 §3.0: a cross-section of its floors, when it is busy, and what is broken. */
export default function CampusBuildingPage() {
  const { id } = useParams();
  const query = useCampusBuilding(id);
  useDocumentTitle(query.data?.name ?? 'Building');
  return <QueryState query={query}>{(building) => <Building building={building} />}</QueryState>;
}

function Building({ building }) {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const can = (code) => hasPermission(me, code);
  const [open, setOpen] = useState(null);
  const status = useCampusMutation(setBuildingStatus); const remove = useCampusMutation(deleteBuilding);
  const close = () => setOpen(null);
  const move = (next) => status.mutate({ id: building.id, status: next }, { onSuccess: () => toast.success(`${building.name}: ${BUILDING_STATUS[next][0].toLowerCase()}`), onError: (error) => toast.error(error.message) });
  const seats = building.rooms.reduce((sum, room) => sum + room.capacity, 0);
  const facts = [['Rooms', formatNumber(building.rooms.length)], ['Seats', formatNumber(seats)], ['Teaching space used', building.use === null ? 'No teaching rooms' : `${building.use}%`], ['Assets', formatNumber(building.assets)], ['Built', building.yearBuilt ?? 'Not recorded'], ['Covered area', building.coveredAreaSqft ? `${formatNumber(building.coveredAreaSqft)} sq ft` : 'Not recorded'], ['Looked after by', building.departmentName ?? 'No department']];
  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Buildings', to: '/admin/campus/buildings' }, { label: building.name }]} title={building.name} badge={<State words={BUILDING_STATUS} value={building.status} />} description={`${humanize(building.buildingType)}, code ${building.code}`}
        actions={<>
          {can('campus.rooms.create') && <Button variant="secondary" onClick={() => setOpen({ kind: 'room' })}><Plus className="size-4" />Room</Button>}
          {can('campus.buildings.update') && <Button onClick={() => setOpen({ kind: 'edit' })}><Pencil className="size-4" />Edit</Button>}
          <RowActions label="More actions" items={[
            ...Object.entries(BUILDING_STATUS).filter(([key]) => key !== building.status && key !== 'planned').map(([key, [label]]) => ({ label: `Mark as ${label.toLowerCase()}`, onSelect: () => move(key), hidden: !can('campus.buildings.update') })),
            { label: 'Delete building', danger: true, onSelect: () => setOpen({ kind: 'delete' }), hidden: !can('campus.buildings.delete') || building.rooms.length > 0 },
          ]} />
        </>} />

      <div className="mb-8 grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xs lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="aspect-[16/9] lg:aspect-auto lg:min-h-[240px]"><BuildingPhoto src={building.photoUrl} name={building.name} /></div>
        <dl className="grid content-center gap-x-8 gap-y-4 p-6 sm:grid-cols-2">{facts.map(([label, value]) => <div key={label}><dt className="text-[12.5px] text-ink-500">{label}</dt><dd className="mt-0.5 text-[15px] font-semibold tabular-nums text-ink-900">{value}</dd></div>)}</dl>
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3"><h2 className="text-[16px] font-semibold text-ink-900">Floors and rooms</h2><UseKey /></div>
        <BuildingSection building={building} onAddRooms={can('campus.rooms.create') ? (floor) => setOpen({ kind: 'bulk', floor }) : undefined} />
      </section>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs">
          <h2 className="text-[15px] font-semibold text-ink-900">When it is busy</h2>
          <p className="mb-3 text-[13px] text-ink-500">{building.term ? `Rooms with a class, ${building.term.name}. ${plural(building.teachingRooms, 'teaching room')} in all.` : 'No timetable yet.'}</p>
          {building.teachingRooms > 0 && Object.keys(building.heat).length > 0 ? <UseHeatmap heat={building.heat} rooms={building.teachingRooms} /> : <p className="text-[13.5px] text-ink-600">No classes are timetabled here.</p>}
        </section>
        <section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs">
          <div className="mb-2 flex items-center justify-between gap-3"><h2 className="text-[15px] font-semibold text-ink-900">Open maintenance</h2>{can('campus.maintenance.create') && <Button size="sm" variant="ghost" onClick={() => setOpen({ kind: 'ticket' })}>New request</Button>}</div>
          {building.tickets.length ? <ul className="divide-y divide-ink-100">{building.tickets.map((ticket) => <li key={ticket.id} className="flex items-center justify-between gap-3 py-2.5"><Link to={`/admin/campus/maintenance?ticket=${ticket.id}`} className="min-w-0"><span className="block truncate text-[14px] font-medium text-ink-900 hover:text-brand-700">{ticket.title}</span><span className="text-[12.5px] text-ink-500">{ticket.roomCode ?? 'Whole building'}, {ticket.ticketNo}</span></Link><State words={PRIORITY} value={ticket.priority} /></li>)}</ul> : <p className="text-[13.5px] text-ink-600">Nothing is waiting for repair.</p>}
        </section>
      </div>

      {open?.kind === 'edit' && <BuildingForm building={building} onClose={close} onSaved={close} />}
      {open?.kind === 'room' && <RoomForm buildingId={building.id} onClose={close} onSaved={close} />}
      {open?.kind === 'bulk' && <BulkRooms building={building} floor={open.floor} onClose={close} />}
      {open?.kind === 'ticket' && <TicketForm start={{ buildingId: building.id, placeLabel: building.name }} onClose={close} />}
      <ConfirmDialog open={open?.kind === 'delete'} onOpenChange={(value) => !value && close()} title={`Delete ${building.name}?`} description="It has no rooms. It will no longer appear anywhere." confirmLabel="Delete building" loading={remove.isPending}
        onConfirm={() => remove.mutate(building.id, { onSuccess: () => { toast.success('Building deleted'); navigate('/admin/campus/buildings', { replace: true }); }, onError: (error) => { close(); toast.error(error.message); } })} />
    </div>
  );
}
