import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { BedDouble, Receipt } from 'lucide-react';
import { endStay, refuseApplication, useApplications, useHostels, useResidents, useServiceMutation } from '@/features/services/api';
import { BedDialog } from '@/features/services/BedDialog';
import { APPLICATION, BillDialog, BillState, sharingWord, TermSelect, Word } from '@/features/services/ui';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, FilterSelect, PageHeader, SearchInput, SegmentedControl, TableToolbar, Tabs, usePrompt } from '@/shared/ui';
import { DataTable, TableCard, TablePagination } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { formatDate, formatMoney } from '@/shared/lib/format';

const Student = ({ row }) => <span><Link to={`/admin/students/${row.studentId}`} className="font-medium text-ink-900 hover:text-brand-700 hover:underline">{row.fullName}</Link><span className="block text-[12.5px] text-ink-500">{row.registrationNo}, {row.programCode}</span></span>;
/** A-812 Applications and residents — docs/13 §12.2, HS1–HS6. */
export default function HostelApplicationsPage() {
  useDocumentTitle('Hostel residents'); const { data: me } = useMe(); const [params, setParams] = useListParams({ tab: 'applications', status: 'submitted', q: '', buildingId: '', termId: '', page: 1, pageSize: 20 });
  return <div><PageHeader title="Applications and residents" description="Give beds, move students and bill a term." />{me && <Tabs label="Hostel" value={params.tab} onValueChange={(tab) => setParams({ tab, q: '', page: 1 })} tabs={[{ value: 'applications', label: 'Applications', content: <Applications me={me} params={params} setParams={setParams} /> }, ...(hasPermission(me, 'hostel.allocations.view') ? [{ value: 'residents', label: 'Residents', content: <Residents me={me} params={params} setParams={setParams} /> }] : [])]} />}</div>;
}

function Applications({ me, params, setParams }) {
  const { status, q, page, pageSize } = params; const list = useApplications({ status: status === 'all' ? '' : status, q, page, pageSize }); const refuse = useServiceMutation(refuseApplication); const [ask, prompt] = usePrompt(); const [giving, setGiving] = useState(null); const waiting = list.data?.summary?.submitted ?? 0;
  const no = async (row) => { const values = await ask({ title: `Refuse ${row.fullName}`, description: 'The student sees the reason.', submitLabel: 'Refuse', fields: [{ name: 'reason', label: 'Reason', required: true, type: 'textarea' }] }); if (values) refuse.mutate({ id: row.id, ...values }, { onSuccess: () => toast.success('Application refused'), onError: (error) => toast.error(error.message) }); };
  return (
    <><TableCard>
      <TableToolbar><SearchInput value={q} onChange={(value) => setParams({ q: value })} placeholder="Name or registration number" /><SegmentedControl size="sm" label="Applications shown" value={status} onChange={(value) => setParams({ status: value })} items={[{ value: 'submitted', label: waiting ? `Waiting ${waiting}` : 'Waiting' }, { value: 'accepted', label: 'Accepted' }, { value: 'refused', label: 'Refused' }, { value: 'all', label: 'All' }]} /></TableToolbar>
      <DataTable caption="Hostel applications" rows={list.data?.rows} meta={list.data?.meta} loading={list.isLoading} error={list.error} onRetry={list.refetch} filtered={Boolean(q)} onClearFilters={() => setParams({ q: '' })} columns={[
        { key: 'student', header: 'Student', cell: (row) => <Student row={row} /> },
        { key: 'wish', header: 'Wants', cell: (row) => <span className="text-[13.5px]"><span className="block text-ink-900">{row.buildingName ?? 'Any hostel'}{row.sharing ? `, ${sharingWord(row.sharing).toLowerCase()}` : ''}</span><span className="text-ink-500">{row.termName}</span></span> },
        { key: 'note', header: 'Note', cell: (row) => <span className="line-clamp-2 max-w-xs text-[13.5px] text-ink-700">{row.status === 'submitted' ? row.note : row.decisionNote ?? row.note}</span> },
        { key: 'state', header: 'State', cell: (row) => <span><Word map={APPLICATION} value={row.status} /><span className="mt-1 block text-[12.5px] text-ink-500">{formatDate(row.createdAt)}</span></span> },
        { key: 'act', header: '', align: 'right', cell: (row) => (row.status === 'submitted' ? <span className="flex justify-end gap-1.5">{hasPermission(me, 'hostel.applications.approve') && <Button size="sm" variant="ghost" onClick={() => no(row)}>Refuse</Button>}{hasPermission(me, 'hostel.allocations.create') && <Button size="sm" onClick={() => setGiving(row)}>Give a bed</Button>}</span> : null) },
      ]} empty={<EmptyState icon={BedDouble} title={status === 'submitted' ? 'Nobody is waiting' : 'Nothing here'} description="Students apply in their portal, under Hostel." />} />
      <TablePagination meta={list.data?.meta} onPageChange={(value) => setParams({ page: value })} onPageSizeChange={(value) => setParams({ pageSize: value })} />
    </TableCard>{giving && <BedDialog student={giving} wish={giving} onClose={() => setGiving(null)} />}{prompt}</>
  );
}

function Residents({ me, params, setParams }) {
  const { q, buildingId, termId } = params; const list = useResidents({ q, buildingId, termId }); const all = useResidents({ termId }); const { data: lookup } = useHostels(); const end = useServiceMutation(endStay); const [ask, prompt] = usePrompt(); const [moving, setMoving] = useState(null); const [billing, setBilling] = useState(false); const term = list.data?.term; const canUpdate = hasPermission(me, 'hostel.allocations.update');
  const leave = async (row) => { const values = await ask({ title: `End the stay of ${row.fullName}`, description: 'The bed is free from today. Charges already billed stay.', submitLabel: 'End stay', fields: [{ name: 'reason', label: 'Reason', required: true }] }); if (values) end.mutate({ id: row.id, reason: values.reason }, { onSuccess: () => toast.success('Stay ended'), onError: (error) => toast.error(error.message) }); };
  return (
    <><TableCard>
      <TableToolbar><SearchInput value={q} onChange={(value) => setParams({ q: value })} placeholder="Name, number or room" /><FilterSelect label="Hostel" value={buildingId} onChange={(value) => setParams({ buildingId: value })} options={(lookup?.hostels ?? []).map((hostel) => ({ value: String(hostel.id), label: hostel.name }))} />{term && <span className="ml-auto flex items-center gap-2"><TermSelect terms={list.data.terms} value={term.id} onChange={(value) => setParams({ termId: value })} label="Bills for" />{hasPermission(me, 'hostel.fee-plans.create') && <Button variant="secondary" onClick={() => setBilling(true)}><Receipt className="size-4" />Bill term</Button>}</span>}</TableToolbar>
      <DataTable caption="Residents" paginate defaultPageSize={20} rows={list.data?.rows} loading={list.isLoading} error={list.error} onRetry={list.refetch} filtered={Boolean(q || buildingId)} onClearFilters={() => setParams({ q: '', buildingId: '' })} columns={[
        { key: 'student', header: 'Student', cell: (row) => <Student row={row} /> }, { key: 'room', header: 'Room', cell: (row) => <span className="text-[13.5px]"><span className="block font-mono font-semibold text-ink-900">{row.roomCode}, {row.bedNo}</span><span className="text-ink-500">{row.buildingName}</span></span> },
        { key: 'since', header: 'Since', cell: (row) => <span className="whitespace-nowrap text-[13.5px] text-ink-700">{formatDate(row.fromDate)}</span> }, { key: 'charge', header: 'Charge', align: 'right', cell: (row) => <span className="whitespace-nowrap tabular-nums">{row.amount === null ? 'Not set' : formatMoney(row.amount)}</span> }, { key: 'bill', header: term ? `Bill, ${term.code}` : 'Bill', cell: (row) => <BillState bill={row.bill} /> },
      ]} rowActions={canUpdate ? (row) => [{ label: 'Move to another bed', onSelect: () => setMoving(row) }, { label: 'End stay', danger: true, onSelect: () => leave(row) }] : undefined} empty={<EmptyState icon={BedDouble} title="Nobody lives here" description="Give a bed from the applications." />} />
    </TableCard>{moving && <BedDialog student={moving} stayId={moving.id} onClose={() => setMoving(null)} />}{billing && all.data && <BillDialog service="hostel" term={term} people={all.data.rows} onClose={() => setBilling(false)} />}{prompt}</>
  );
}
