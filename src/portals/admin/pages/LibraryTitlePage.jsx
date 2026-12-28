import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Barcode, Pencil, Plus } from 'lucide-react';
import { cancelReservation, deleteTitle, useLibraryMutation, useTitle } from '@/features/library/api';
import { CopyDialog, TitleForm } from '@/features/library/forms';
import { CopyBadge, Due, ITEM_TYPES } from '@/features/library/ui';
import { hasPermission, useMe } from '@/features/identity/queries';
import { dayShort, nowInPakistan } from '@/portals/shared/kit';
import { Badge, Button, ConfirmDialog, PageHeader, QueryState, RowActions } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatMoney } from '@/shared/lib/format';

/** A-801 One title: copies, who is waiting, past loans — docs/13 §12.1. */
export default function LibraryTitlePage() {
  const { id } = useParams(); const query = useTitle(id);
  useDocumentTitle(query.data?.title ?? 'Title');
  return <QueryState query={query}>{(title) => <Title title={title} />}</QueryState>;
}
const Reader = ({ row }) => <Link className="font-medium text-ink-900 hover:text-brand-700 hover:underline" to={`/admin/library/circulation?reader=${row.borrowerType}-${row.borrowerId}`}>{row.borrowerName}<span className="block text-[12.5px] font-normal text-ink-500">{row.borrowerNo}</span></Link>;

function Title({ title }) {
  const navigate = useNavigate(); const { data: me } = useMe(); const [open, setOpen] = useState(null); const { date } = nowInPakistan();
  const remove = useLibraryMutation(deleteTitle); const cancel = useLibraryMutation(cancelReservation); const canEdit = hasPermission(me, 'library.catalogue.update');
  const facts = [['Type', ITEM_TYPES[title.itemType]], ['Call number', title.callNumber], ['ISBN', title.isbn], ['Publisher', [title.publisher, title.edition && `${title.edition} edition`, title.year].filter(Boolean).join(', ')], ['Language', title.language], ['Price', title.price === null ? null : formatMoney(title.price)], ['Subjects', title.subjects]].filter(([, value]) => value);
  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Library catalogue', to: '/admin/library' }, { label: title.title }]} title={title.title} badge={!title.isPublic && <Badge>Not on the website</Badge>} description={title.authors}
        actions={<>{title.copies.length > 0 && <Button asChild variant="secondary"><Link to={`/print/library-labels/${title.id}`} target="_blank"><Barcode className="size-4" />Print labels</Link></Button>}{canEdit && <Button variant="secondary" onClick={() => setOpen('edit')}><Pencil className="size-4" />Edit</Button>}{canEdit && <Button onClick={() => setOpen('copies')}><Plus className="size-4" />Add copies</Button>}{hasPermission(me, 'library.catalogue.delete') && <RowActions label="More actions" items={[{ label: 'Delete title', danger: true, onSelect: () => setOpen('delete') }]} />}</>} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <TableCard><h2 className="border-b border-ink-100 px-5 py-3.5 text-[15px] font-semibold text-ink-900">Copies</h2>
            <DataTable caption="Copies" rows={title.copies} numbered={false} columns={[
              { key: 'no', header: 'Copy', cell: (row) => <span className="font-mono text-[13px]"><span className="block font-semibold text-ink-900">{row.accessionNo}</span><span className="text-ink-500">{row.barcode}</span></span> },
              { key: 'where', header: 'Place', cell: (row) => <span className="text-[13px]"><span className="block text-ink-900">{row.roomName ?? 'No room set'}</span><span className="text-ink-500">{row.shelf}</span></span> },
              { key: 'status', header: 'State', cell: (row) => <CopyBadge status={row.status} /> },
              { key: 'reader', header: 'With', cell: (row) => (row.loanId ? <Reader row={row} /> : null) }, { key: 'due', header: 'Due', cell: (row) => (row.loanId ? <Due dueOn={row.dueOn} today={date} /> : null) },
            ]} rowActions={canEdit ? (row) => <><Button asChild size="icon-sm" variant="ghost"><Link to={`/print/library-labels/${title.id}?copy=${row.id}`} target="_blank" aria-label={`Print the label of ${row.accessionNo}`}><Barcode /></Link></Button><Button size="sm" variant="ghost" onClick={() => setOpen(row)}>Change</Button></> : undefined} empty={<p className="p-8 text-center text-[14px] text-ink-500">No copies yet.</p>} /></TableCard>
          <section className="rounded-2xl border border-ink-200 bg-white"><h2 className="border-b border-ink-100 px-5 py-3.5 text-[15px] font-semibold text-ink-900">Past and present loans</h2>
            {title.history.length ? <ol className="divide-y divide-ink-100">{title.history.map((row) => <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[13.5px]"><Reader row={row} /><span className="text-right text-ink-600">{dayShort(row.issuedOn)} to {row.returnedOn ? dayShort(row.returnedOn) : 'now'}<span className="block font-mono text-[12.5px] text-ink-500">{row.accessionNo}{row.outcome && row.outcome !== 'returned' ? `, ${row.outcome}` : ''}</span></span></li>)}</ol> : <p className="p-5 text-[14px] text-ink-500">Nobody has borrowed it yet.</p>}</section>
        </div>
        <aside className="space-y-6 self-start">
          <section className="rounded-2xl border border-ink-200 bg-white p-5"><h2 className="text-[15px] font-semibold text-ink-900">Details</h2><dl className="mt-3 space-y-3 text-[14px]">{facts.map(([label, value]) => <div key={label}><dt className="text-[12.5px] text-ink-500">{label}</dt><dd className="text-ink-900">{value}</dd></div>)}</dl></section>
          <section className="rounded-2xl border border-ink-200 bg-white p-5"><h2 className="text-[15px] font-semibold text-ink-900">Waiting for it</h2>{title.waiting.length ? <ol className="mt-2 divide-y divide-ink-100">{title.waiting.map((row) => <li key={row.id} className="flex items-start justify-between gap-3 py-3 text-[13.5px]"><span><Reader row={row} /><span className="text-ink-500">{row.status === 'ready' ? `Kept until ${formatDate(row.readyUntil)}` : `Since ${formatDate(row.createdAt)}`}</span></span>{hasPermission(me, 'library.reservations.update') && <Button size="sm" variant="ghost" disabled={cancel.isPending} onClick={() => cancel.mutate(row.id, { onSuccess: () => toast.success('Reservation cancelled'), onError: (error) => toast.error(error.message) })}>Cancel</Button>}</li>)}</ol> : <p className="mt-2 text-[14px] text-ink-500">Nobody. Reserve it for a reader at the desk.</p>}</section>
        </aside>
      </div>
      {open === 'edit' && <TitleForm title={title} onClose={() => setOpen(null)} />}
      {(open === 'copies' || open?.id) && <CopyDialog title={title} copy={open.id ? open : null} onClose={() => setOpen(null)} />}
      <ConfirmDialog open={open === 'delete'} onOpenChange={() => setOpen(null)} title="Delete this title?" description="Its copies are deleted with it. A title that was ever lent cannot be deleted." confirmLabel="Delete title" loading={remove.isPending} onConfirm={() => remove.mutate(title.id, { onSuccess: () => { toast.success('Title deleted'); navigate('/admin/library', { replace: true }); }, onError: (error) => { setOpen(null); toast.error(error.message); } })} />
    </div>
  );
}
