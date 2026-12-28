import { useState } from 'react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { Boxes, Plus, Printer } from 'lucide-react';
import { addAssets, moveAsset, saveAsset, useAsset, useAssets, useCampusLookups, useCampusMutation } from '@/features/campus/admin';
import { CampusListDialog } from '@/features/campus/components/CampusListDialog';
import { TicketForm, useForm } from '@/features/campus/components/CampusForms';
import { RoomPicker, State } from '@/features/campus/components/CampusUi';
import { ASSET_STATUS } from '@/features/campus/words';
import { hasPermission, useMe } from '@/features/identity/queries';
import { nowInPakistan } from '@/portals/shared/kit';
import { Button, Dialog, Drawer, EmptyState, Field, FilterSelect, FormSection, Input, PageHeader, SearchInput, Select, Skeleton, TableToolbar, Textarea } from '@/shared/ui';
import { DataTable, TableCard, TablePagination } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney, formatNumber } from '@/shared/lib/format';

const CLEAR = { q: '', categoryId: '', buildingId: '', roomId: '', status: '', warranty: '' };
const warrantyWord = (date) => { if (!date) return 'None'; const over = date.slice(0, 10) < nowInPakistan().date; return over ? `Ended ${formatDate(date)}` : formatDate(date); };

/** A-110 Assets — docs/13 §3.0, CA10. */
export default function CampusAssetsPage() {
  useDocumentTitle('Assets');
  const { data: me } = useMe(); const { data: lookups } = useCampusLookups();
  const [params, setParams, active] = useListParams({ page: 1, pageSize: 20, asset: '', ...CLEAR });
  const { asset, ...filters } = params;
  const assets = useAssets(filters);
  const [form, setForm] = useState(null); const [ticket, setTicket] = useState(null); const [categories, setCategories] = useState(false);
  const summary = assets.data?.summary; const canEdit = hasPermission(me, 'campus.assets.update');
  const tiles = [['Items', formatNumber(summary?.total), null], ['Bought for', formatMoney(summary?.value), null], ['Under repair', formatNumber(summary?.underRepair), { status: 'under_repair' }], ['Warranty ends within 60 days', formatNumber(summary?.warrantyEnding), { warranty: 'ending' }]];
  return (
    <div>
      <PageHeader title="Assets" actions={<>{assets.data?.rows?.length > 0 && <Button asChild variant="secondary"><Link to={`/print/asset-labels?${new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ''))}`} target="_blank"><Printer className="size-4" />Labels</Link></Button>}{canEdit && <Button variant="secondary" onClick={() => setCategories(true)}>Categories</Button>}{hasPermission(me, 'campus.assets.create') && <Button onClick={() => setForm({})}><Plus className="size-4" />Add items</Button>}</>} />
      <dl className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map(([label, value, filter]) => { const on = filter && Object.entries(filter).every(([key, item]) => params[key] === item); const Tag = filter ? 'button' : 'div'; return (
          <Tag key={label} {...(filter ? { type: 'button', 'aria-pressed': on, onClick: () => setParams(on ? Object.fromEntries(Object.keys(filter).map((key) => [key, ''])) : filter) } : {})} className={cn('stat-card px-5 py-3.5 text-left focus-visible:shadow-focus focus-visible:outline-none', on && '!border-ink-900')}><dt className="text-[13px] text-ink-600">{label}</dt><dd className="mt-1 text-[21px] font-semibold tabular-nums text-ink-900">{summary ? value : <Skeleton className="h-7 w-16" />}</dd></Tag>
        ); })}
      </dl>
      <TableCard>
        <TableToolbar>
          <SearchInput value={params.q} onChange={(q) => setParams({ q })} placeholder="Tag, name, model or serial number" />
          <FilterSelect label="Category" value={params.categoryId} onChange={(categoryId) => setParams({ categoryId })} options={(lookups?.categories ?? []).map((row) => ({ value: String(row.id), label: row.name }))} />
          <FilterSelect label="Building" value={params.buildingId} onChange={(buildingId) => setParams({ buildingId })} options={(lookups?.buildings ?? []).map((row) => ({ value: String(row.id), label: row.name }))} />
          <FilterSelect label="State" value={params.status} onChange={(status) => setParams({ status })} options={Object.entries(ASSET_STATUS).map(([value, [label]]) => ({ value, label }))} allLabel="All except disposed" />
          {params.roomId && <Button size="sm" variant="secondary" onClick={() => setParams({ roomId: '' })}>One room only. Show all</Button>}
        </TableToolbar>
        <DataTable caption="Assets" rows={assets.data?.rows} meta={assets.data?.meta} loading={assets.isLoading} error={assets.error} onRetry={assets.refetch} filtered={active.length > 0} onClearFilters={() => setParams(CLEAR)} onRowClick={(row) => setParams({ asset: String(row.id) })}
          columns={[
            { key: 'assetTag', header: 'Tag', cell: (row) => <span className="font-mono text-[13px] font-semibold text-ink-900">{row.assetTag}</span> },
            { key: 'name', header: 'Item', cell: (row) => <span><span className="block font-medium text-ink-900">{row.name}</span><span className="block text-[12.5px] text-ink-500">{row.makeModel ?? row.categoryName}</span></span> },
            { key: 'roomCode', header: 'Where', cell: (row) => (row.roomCode ? <span><span className="block font-mono text-[13px]">{row.roomCode}</span><span className="block text-[12.5px] text-ink-500">{row.buildingName}</span></span> : <span className="text-ink-500">Store</span>) },
            { key: 'purchaseCost', header: 'Cost', align: 'right', priority: 3, cell: (row) => <span className="tabular-nums">{formatMoney(row.purchaseCost)}</span> },
            { key: 'warrantyUntil', header: 'Warranty', priority: 2, cell: (row) => <span className="text-[13px] text-ink-700">{warrantyWord(row.warrantyUntil)}</span> },
            { key: 'status', header: 'State', cell: (row) => <State words={ASSET_STATUS} value={row.status} /> },
          ]}
          empty={<EmptyState icon={Boxes} title="No items here" description="Change the filters, or add items to the register." />} />
        <TablePagination meta={assets.data?.meta} onPageChange={(page) => setParams({ page })} onPageSizeChange={(pageSize) => setParams({ pageSize })} />
      </TableCard>
      {asset && !form && !ticket && <AssetDialog id={asset} canEdit={canEdit} canReport={hasPermission(me, 'campus.maintenance.create')} onEdit={setForm} onReport={setTicket} onClose={() => setParams({ asset: '' })} />}
      {categories && <CampusListDialog kind="asset-categories" canAdd={hasPermission(me, 'campus.assets.create')} canEdit={canEdit} canDelete={hasPermission(me, 'campus.assets.delete')} onClose={() => setCategories(false)} />}
      {form && <AssetForm asset={form.id ? form : null} lookups={lookups} onClose={() => setForm(null)} />}
      {ticket && <TicketForm start={{ assetId: ticket.id, roomId: ticket.roomId ?? '', placeLabel: `${ticket.assetTag}, ${ticket.name}${ticket.roomCode ? `, in ${ticket.roomCode}` : ''}`, category: 'other' }} onClose={() => setTicket(null)} />}
    </div>
  );
}

function AssetDialog({ id, canEdit, canReport, onEdit, onReport, onClose }) {
  const { data: asset, error } = useAsset(id);
  const move = useCampusMutation(moveAsset);
  const [moving, setMoving] = useState(null);
  const start = () => { move.reset(); setMoving({ status: 'in_use', roomId: null, reason: '' }); };
  const save = () => move.mutate({ id, ...moving, roomId: moving.roomId ?? '' }, { onSuccess: () => { toast.success(moving.status === 'disposed' ? 'Marked as disposed' : 'Saved'); setMoving(null); }, onError: (problem) => { if (!problem.errors?.length) toast.error(problem.message); } });
  const errors = Object.fromEntries((move.error?.errors ?? []).map((item) => [item.path, item.message]));
  if (!asset) return <Dialog open onOpenChange={(open) => !open && onClose()} title="Asset" className="max-w-xl">{error ? <p className="text-[14px] text-danger-700">{error.message}</p> : <Skeleton className="h-48" />}</Dialog>;
  const facts = [['Where', asset.roomCode ? `${asset.roomCode}, ${asset.buildingName}` : asset.status === 'disposed' ? 'Disposed' : 'Store'], ['Model', asset.makeModel ?? 'Not recorded'], ['Serial number', asset.serialNo ?? 'Not recorded'], ['Looked after by', asset.custodianName ?? 'Nobody'], ['Bought', asset.purchaseDate ? `${formatDate(asset.purchaseDate)}, ${formatMoney(asset.purchaseCost)}` : 'Not recorded'], ['Warranty', warrantyWord(asset.warrantyUntil)]];
  const final = asset.status === 'disposed';
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={asset.name} description={`${asset.assetTag}, ${asset.categoryName}`} className="max-w-xl">
      <div className="mb-3"><State words={ASSET_STATUS} value={asset.status} /></div>
      {moving ? (
        <div className="space-y-4">
          <Field label="What happens">{(field) => <Select {...field} value={moving.status} onChange={(event) => setMoving({ ...moving, status: event.target.value })}><option value="in_use">Move to a room</option><option value="in_store">Put in the store</option><option value="disposed">Dispose of it</option></Select>}</Field>
          {moving.status === 'in_use' && <Field label="Room" required error={errors.roomId}>{(field) => <RoomPicker {...field} value={moving.roomId} onChange={(roomId) => setMoving({ ...moving, roomId })} />}</Field>}
          <Field label="Reason" required={moving.status === 'disposed'} error={errors.reason} helper={moving.status === 'disposed' ? 'A disposed item stays in the register but cannot come back.' : undefined}>{(field) => <Input {...field} value={moving.reason} onChange={(event) => setMoving({ ...moving, reason: event.target.value })} maxLength={300} />}</Field>
          <div className="flex justify-end gap-2 pt-2"><Button variant="secondary" onClick={() => setMoving(null)}>Back</Button><Button variant={moving.status === 'disposed' ? 'danger' : 'primary'} loading={move.isPending} disabled={moving.status === 'in_use' ? !moving.roomId : moving.status === 'disposed' && moving.reason.trim().length < 3} onClick={save}>{moving.status === 'disposed' ? 'Dispose' : 'Move'}</Button></div>
        </div>
      ) : (
        <>
          <dl className="divide-y divide-ink-100 border-y border-ink-100">{facts.map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-2 text-[13.5px]"><dt className="text-ink-500">{label}</dt><dd className="text-right font-medium text-ink-900">{value}</dd></div>)}</dl>
          {asset.notes && <p className="mt-3 text-[13.5px] text-ink-700">{asset.notes}</p>}
          <h3 className="mb-2 mt-5 text-[14px] font-semibold text-ink-900">Where it has been</h3>
          <ol className="max-h-44 space-y-2.5 overflow-y-auto text-[13.5px]">{asset.movements.map((step) => <li key={step.id} className="border-l-2 border-ink-200 pl-3"><span className="text-ink-900">{step.toCode ? `${step.fromCode ? `${step.fromCode} to ` : ''}${step.toCode}` : ASSET_STATUS[step.statusAfter]?.[0]}</span><span className="block text-[12.5px] text-ink-500">{[formatDate(step.movedAt), step.movedByName, step.reason].filter(Boolean).join(', ')}</span></li>)}</ol>
          {!final && <div className="mt-6 flex flex-wrap justify-end gap-2">{canReport && <Button variant="ghost" onClick={() => onReport(asset)}>Report a problem</Button>}{canEdit && <><Button variant="secondary" onClick={() => onEdit(asset)}>Edit</Button><Button onClick={start}>Move or dispose</Button></>}</div>}
        </>
      )}
    </Dialog>
  );
}

function AssetForm({ asset, lookups, onClose }) {
  const { form, patch, bind, errors, save, submit } = useForm(asset ? { ...asset, purchaseDate: asset.purchaseDate?.slice(0, 10), warrantyUntil: asset.warrantyUntil?.slice(0, 10) } : { categoryId: '', name: '', makeModel: '', serialNo: '', custodianEmployeeId: '', purchaseDate: '', purchaseCost: '', warrantyUntil: '', notes: '', roomId: '', quantity: 1 }, asset ? saveAsset : addAssets);
  const body = () => ({ ...(asset ? { id: asset.id, version: asset.version } : { roomId: form.roomId, quantity: form.quantity }), ...Object.fromEntries(['categoryId', 'name', 'makeModel', 'serialNo', 'custodianEmployeeId', 'purchaseDate', 'purchaseCost', 'warrantyUntil', 'notes'].map((key) => [key, form[key]])) });
  return (
    <Drawer open onOpenChange={(open) => !open && onClose()} title={asset ? `Edit ${asset.assetTag}` : 'Add items'} description={asset ? undefined : 'Each item gets its own tag number.'} formTitle="Item"
      footer={({ requestClose }) => <><Button type="button" variant="secondary" onClick={() => requestClose(false)}>Cancel</Button><Button type="submit" form="asset-form" loading={save.isPending}>{asset ? 'Save item' : 'Add to register'}</Button></>}>
      <form id="asset-form" onSubmit={submit(body, ({ data }) => { toast.success(asset ? 'Item saved' : `${data.created} added`); onClose(); })}>
        <FormSection title="Item">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Category" required error={errors.categoryId} helper={asset ? 'Part of the tag, so it stays.' : undefined}>{(field) => <Select {...field} value={String(form.categoryId)} onChange={bind('categoryId').onChange} disabled={Boolean(asset)} required><option value="">Choose</option>{lookups?.categories.map((row) => <option key={row.id} value={String(row.id)}>{row.name}</option>)}</Select>}</Field>
            <Field label="Name" required error={errors.name}>{(field) => <Input {...field} {...bind('name')} maxLength={160} required />}</Field>
            <Field label="Make and model" error={errors.makeModel}>{(field) => <Input {...field} {...bind('makeModel')} maxLength={160} />}</Field>
            <Field label="Serial number" error={errors.serialNo}>{(field) => <Input {...field} {...bind('serialNo')} maxLength={80} className="font-mono" />}</Field>
          </div>
        </FormSection>
        {!asset && <FormSection title="How many and where" description="Without a room, the items go to the store.">
          <div className="grid gap-5 sm:grid-cols-[120px_minmax(0,1fr)]">
            <Field label="Items" required error={errors.quantity}>{(field) => <Input {...field} type="number" min={1} max={100} {...bind('quantity')} required />}</Field>
            <Field label="Room" error={errors.roomId}>{(field) => <RoomPicker {...field} value={form.roomId || null} onChange={(roomId) => patch({ roomId: roomId ?? '' })} />}</Field>
          </div>
        </FormSection>}
        <FormSection title="Purchase">
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Bought on" error={errors.purchaseDate}>{(field) => <Input {...field} type="date" {...bind('purchaseDate')} />}</Field>
            <Field label="Cost of one (PKR)" error={errors.purchaseCost}>{(field) => <Input {...field} type="number" min={0} {...bind('purchaseCost')} />}</Field>
            <Field label="Warranty until" error={errors.warrantyUntil}>{(field) => <Input {...field} type="date" {...bind('warrantyUntil')} />}</Field>
          </div>
        </FormSection>
        <FormSection title="Care">
          <Field label="Looked after by" error={errors.custodianEmployeeId}>{(field) => <Select {...field} value={String(form.custodianEmployeeId)} onChange={bind('custodianEmployeeId').onChange}><option value="">Nobody</option>{lookups?.employees.map((row) => <option key={row.id} value={String(row.id)}>{row.fullName}</option>)}</Select>}</Field>
          <Field label="Notes" error={errors.notes}>{(field) => <Textarea {...field} rows={3} {...bind('notes')} maxLength={500} />}</Field>
        </FormSection>
      </form>
    </Drawer>
  );
}
