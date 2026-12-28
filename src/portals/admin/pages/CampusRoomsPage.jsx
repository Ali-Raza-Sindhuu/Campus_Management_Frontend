import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Accessibility, DoorOpen, Plus } from 'lucide-react';
import { useCampusLookups, useCampusRooms } from '@/features/campus/admin';
import { CampusListDialog } from '@/features/campus/components/CampusListDialog';
import { RoomForm } from '@/features/campus/components/CampusForms';
import { State, UseBar } from '@/features/campus/components/CampusUi';
import { roomIcon, ROOM_STATUS } from '@/features/campus/words';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, FilterSelect, PageHeader, SearchInput, TableToolbar } from '@/shared/ui';
import { DataTable, TableCard, TablePagination } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { cn } from '@/shared/lib/cn';
import { formatNumber, humanize } from '@/shared/lib/format';

const CLEAR = { q: '', buildingId: '', type: '', status: '', minCapacity: '', featureId: '', use: '' };
/** A-105 Rooms — docs/13 §3.0. */
export default function CampusRoomsPage() {
  useDocumentTitle('Rooms');
  const navigate = useNavigate();
  const { data: me } = useMe();
  const [params, setParams, active] = useListParams({ page: 1, pageSize: 20, sort: 'code', ...CLEAR });
  const rooms = useCampusRooms(params);
  const { data: lookups } = useCampusLookups();
  const [adding, setAdding] = useState(false);
  const [features, setFeatures] = useState(false);
  const summary = rooms.data?.summary;
  const views = [['', 'All rooms', summary?.total], ['teaching', 'Teaching rooms', summary?.teachingRooms]];
  const options = (list) => (list ?? []).map((row) => ({ value: String(row.id), label: row.name }));
  return (
    <div>
      <PageHeader title="Rooms" actions={<>{hasPermission(me, 'campus.rooms.update') && <Button variant="secondary" onClick={() => setFeatures(true)}>Features</Button>}{hasPermission(me, 'campus.rooms.create') && <Button onClick={() => setAdding(true)}><Plus className="size-4" />New room</Button>}</>} />
      {features && <CampusListDialog kind="features" canAdd={hasPermission(me, 'campus.rooms.create')} canEdit={hasPermission(me, 'campus.rooms.update')} canDelete={hasPermission(me, 'campus.rooms.delete')} onClose={() => setFeatures(false)} />}
      <TableCard>
        <div className="flex gap-1 overflow-x-auto border-b border-ink-200 px-3 pt-2" role="group" aria-label="Rooms shown">
          {[...views, ['closed', 'Not available', summary?.closed]].map(([value, label, count]) => {
            const on = value === 'closed' ? params.status === 'under_maintenance' : params.type === value && params.status !== 'under_maintenance';
            return <button key={label} type="button" aria-pressed={on} onClick={() => setParams(value === 'closed' ? { type: '', status: 'under_maintenance' } : { type: value, status: '' })} className={cn('flex shrink-0 items-baseline gap-2 border-b-2 px-3 pb-3 pt-2 text-sm transition', on ? 'border-brand-600 font-semibold text-brand-700' : 'border-transparent text-ink-600 hover:text-ink-900')}>{label}<span className="text-[12.5px] tabular-nums text-ink-500">{count ?? ''}</span></button>;
          })}
        </div>
        <TableToolbar>
          <SearchInput value={params.q} onChange={(q) => setParams({ q })} placeholder="Code or name" />
          <FilterSelect label="Building" value={params.buildingId} onChange={(buildingId) => setParams({ buildingId })} options={options(lookups?.buildings)} />
          <FilterSelect label="Type" value={params.type} onChange={(type) => setParams({ type })} options={[{ value: 'teaching', label: 'All teaching rooms' }, ...(lookups?.roomTypes ?? []).map((value) => ({ value, label: humanize(value) }))]} />
          <FilterSelect label="Seats" value={params.minCapacity} onChange={(minCapacity) => setParams({ minCapacity })} options={[20, 40, 60, 100, 200].map((value) => ({ value: String(value), label: `${value} or more` }))} />
          <FilterSelect label="Has" value={params.featureId} onChange={(featureId) => setParams({ featureId })} options={options(lookups?.features)} allLabel="Anything" />
          <FilterSelect label="State" value={params.status} onChange={(status) => setParams({ status })} options={Object.entries(ROOM_STATUS).map(([value, [label]]) => ({ value, label }))} />
          <FilterSelect label="Use" value={params.use} onChange={(use) => setParams({ use })} options={[{ value: 'unused', label: 'No classes this term' }]} />
        </TableToolbar>
        <DataTable caption="Rooms" rows={rooms.data?.rows} meta={rooms.data?.meta} loading={rooms.isLoading} error={rooms.error} onRetry={rooms.refetch} filtered={active.length > 0} onClearFilters={() => setParams(CLEAR)} sort={params.sort} onSort={(sort) => setParams({ sort })} onRowClick={(row) => navigate(`/admin/campus/rooms/${row.id}`)}
          columns={[
            { key: 'code', header: 'Room', sortKey: 'code', cell: (row) => { const Icon = roomIcon(row.roomType); return <span className="flex items-center gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-ink-50 text-ink-600"><Icon className="size-4" aria-hidden="true" /></span><span><span className="flex items-center gap-1.5 font-mono text-[13px] font-semibold text-ink-900">{row.code}{row.isAccessible && <Accessibility className="size-3.5 text-ink-400" aria-label="Wheelchair access" />}</span><span className="block text-[12.5px] text-ink-500">{row.name ?? humanize(row.roomType)}</span></span></span>; } },
            { key: 'buildingName', header: 'Place', priority: 1, cell: (row) => <span className="text-[13px]"><span className="block text-ink-800">{row.buildingName}</span><span className="block text-[12.5px] text-ink-500">{row.floorName}</span></span> },
            { key: 'capacity', header: 'Seats', sortKey: 'capacity', align: 'right', cell: (row) => <span className="tabular-nums">{formatNumber(row.capacity)}{row.examCapacity > 0 && <span className="block text-[12px] text-ink-500">{formatNumber(row.examCapacity)} in an exam</span>}</span> },
            { key: 'features', header: 'Has', priority: 3, cell: (row) => <span className="block max-w-[240px] truncate text-[13px] text-ink-600" title={row.features ?? undefined}>{row.features ?? 'Nothing listed'}</span> },
            { key: 'use', header: 'Week used', sortKey: 'use', priority: 2, cell: (row) => (row.use === null ? <span className="text-[13px] text-ink-500">Not for teaching</span> : <span className="block w-28"><span className="mb-1 block text-[12.5px] tabular-nums text-ink-700">{row.use}%</span><UseBar value={row.use} /></span>) },
            { key: 'status', header: 'State', cell: (row) => <State words={ROOM_STATUS} value={row.status} /> },
          ]}
          empty={<EmptyState icon={DoorOpen} title="No rooms here" description="Change the filters, or add a room." />} />
        <TablePagination meta={rooms.data?.meta} onPageChange={(page) => setParams({ page })} onPageSizeChange={(pageSize) => setParams({ pageSize })} />
      </TableCard>
      {adding && <RoomForm buildingId={params.buildingId} onClose={() => setAdding(false)} onSaved={(room) => navigate(`/admin/campus/rooms/${room.id}`)} />}
    </div>
  );
}
