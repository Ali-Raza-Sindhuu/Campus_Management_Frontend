import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Plus, Wrench } from 'lucide-react';
import { useCampusBuildings } from '@/features/campus/admin';
import { BuildingForm } from '@/features/campus/components/CampusForms';
import { BuildingPhoto, State, UseBar } from '@/features/campus/components/CampusUi';
import { BUILDING_STATUS, plural } from '@/features/campus/words';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, FilterSelect, PageHeader, QueryState, SearchInput } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { formatNumber, humanize } from '@/shared/lib/format';

/** A-101 Buildings — docs/13 §3.0. A photo card for each building, with how much of its teaching space is used. */
export default function CampusBuildingsPage() {
  useDocumentTitle('Buildings');
  const navigate = useNavigate();
  const { data: me } = useMe();
  const query = useCampusBuildings();
  const [params, setParams] = useListParams({ q: '', type: '', status: '' });
  const [adding, setAdding] = useState(false);
  const all = query.data?.buildings ?? [];
  const list = all.filter((row) => (!params.type || row.buildingType === params.type) && (!params.status || row.status === params.status) && (!params.q || `${row.code} ${row.name}`.toLowerCase().includes(params.q.toLowerCase())));
  const sum = (key) => all.reduce((total, row) => total + row[key], 0);
  const options = (key) => [...new Set(all.map((row) => row[key]))].map((value) => ({ value, label: key === 'status' ? BUILDING_STATUS[value]?.[0] : humanize(value) }));
  return (
    <div>
      <PageHeader title="Buildings" description={query.data ? `${plural(all.length, 'building')}, ${formatNumber(sum('rooms'))} rooms and ${formatNumber(sum('teachingSeats'))} teaching seats.` : undefined}
        actions={hasPermission(me, 'campus.buildings.create') && <Button onClick={() => setAdding(true)}><Plus className="size-4" />New building</Button>} />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <SearchInput value={params.q} onChange={(q) => setParams({ q })} placeholder="Name or code" />
        <FilterSelect label="Type" value={params.type} onChange={(type) => setParams({ type })} options={options('buildingType')} />
        <FilterSelect label="State" value={params.status} onChange={(status) => setParams({ status })} options={options('status')} />
      </div>
      <QueryState query={query}>
        {list.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((building) => (
              <li key={building.id} className="group relative flex flex-col overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xs transition hover:shadow-raised focus-within:shadow-focus">
                <div className="aspect-[16/8] overflow-hidden"><BuildingPhoto src={building.photoUrl} name="" className="transition duration-500 group-hover:scale-[1.03] motion-reduce:transform-none" /></div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="min-w-0 text-[15.5px] font-semibold leading-snug text-ink-900"><Link to={`/admin/campus/buildings/${building.id}`} className="outline-none after:absolute after:inset-0">{building.name}</Link></h2>
                    {building.status !== 'active' ? <State words={BUILDING_STATUS} value={building.status} /> : <span className="font-mono text-[12.5px] text-ink-500">{building.code}</span>}
                  </div>
                  <p className="mt-1 text-[13px] text-ink-600">{humanize(building.buildingType)}, {plural(building.totalFloors + building.basementFloors, 'floor')}, {plural(building.rooms, 'room')}, {formatNumber(building.seats)} seats</p>
                  <div className="mt-auto pt-4">
                    {building.teachingRooms ? <><p className="mb-1.5 flex justify-between text-[12.5px] text-ink-600"><span>{plural(building.teachingRooms, 'teaching room')}</span><span className="tabular-nums">{building.use}% of the week used</span></p><UseBar value={building.use} /></> : <p className="text-[12.5px] text-ink-500">No teaching rooms</p>}
                    {(building.openTickets > 0 || building.closedRooms > 0) && <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-warning-700"><Wrench className="size-3.5" aria-hidden="true" />{[building.openTickets && plural(building.openTickets, 'open request'), building.closedRooms && `${plural(building.closedRooms, 'room')} not available`].filter(Boolean).join(', ')}</p>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : <EmptyState icon={Building2} title={all.length ? 'No building matches' : 'No buildings yet'} description={all.length ? 'Change the search or the filters.' : 'Add the first building, then its rooms.'} />}
        {query.data?.term && list.length > 0 && <p className="mt-5 text-[12.5px] text-ink-500">Use is the class hours of {query.data.term.name} against a {query.data.weekHours}-hour teaching week.</p>}
      </QueryState>
      {adding && <BuildingForm onClose={() => setAdding(false)} onSaved={(building) => navigate(`/admin/campus/buildings/${building.id}`)} />}
    </div>
  );
}
