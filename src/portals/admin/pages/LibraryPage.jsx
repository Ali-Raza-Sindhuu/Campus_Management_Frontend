import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookMarked, Plus } from 'lucide-react';
import { useTitles } from '@/features/library/api';
import { TitleForm } from '@/features/library/forms';
import { ITEM_TYPES, Spine } from '@/features/library/ui';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, EmptyState, FilterSelect, PageHeader, SearchInput, TableToolbar } from '@/shared/ui';
import { DataTable, TableCard, TablePagination } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { formatNumber } from '@/shared/lib/format';

/** A-801 Library catalogue — docs/13 §12.1. */
export default function LibraryPage() {
  useDocumentTitle('Library catalogue');
  const navigate = useNavigate(); const { data: me } = useMe(); const [adding, setAdding] = useState(false);
  const [params, setParams, active] = useListParams({ page: 1, pageSize: 20, q: '', type: '', state: '' });
  const titles = useTitles(params); const summary = titles.data?.summary;
  return (
    <div>
      <PageHeader title="Library catalogue" description={summary ? `${formatNumber(summary.titles)} titles and ${formatNumber(summary.copies)} copies. ${formatNumber(summary.onLoan)} are on loan, ${formatNumber(summary.overdue)} of them overdue.` : 'Titles, copies and where they stand.'} actions={hasPermission(me, 'library.catalogue.create') && <Button onClick={() => setAdding(true)}><Plus className="size-4" />Add title</Button>} />
      <TableCard>
        <TableToolbar><SearchInput value={params.q} onChange={(q) => setParams({ q })} placeholder="Title, author, ISBN or barcode" /><FilterSelect label="Type" value={params.type} onChange={(type) => setParams({ type })} options={Object.entries(ITEM_TYPES).map(([value, label]) => ({ value, label }))} /><FilterSelect label="Copies" value={params.state} onChange={(state) => setParams({ state })} options={[{ value: 'available', label: 'On the shelf' }, { value: 'none', label: 'None on the shelf' }, { value: 'waiting', label: 'Readers waiting' }]} /></TableToolbar>
        <DataTable caption="Titles" rows={titles.data?.rows} meta={titles.data?.meta} loading={titles.isLoading} error={titles.error} onRetry={titles.refetch} filtered={active.length > 0} onClearFilters={() => setParams({ q: '', type: '', state: '' })} onRowClick={(row) => navigate(`/admin/library/titles/${row.id}`)}
          columns={[
            { key: 'title', header: 'Title', cell: (row) => <span className="flex items-center gap-3.5"><Spine callNumber={row.callNumber} className="max-sm:hidden" /><span className="min-w-0"><span className="line-clamp-2 font-medium text-ink-900">{row.title}</span><span className="block truncate text-[13px] text-ink-500">{row.authors}{row.edition ? `, ${row.edition} ed.` : ''}{row.year ? `, ${row.year}` : ''}</span></span></span> },
            { key: 'type', header: 'Type', cell: (row) => <span className="text-[13px] text-ink-700">{ITEM_TYPES[row.itemType] ?? row.itemType}{!row.isPublic && <span className="block text-ink-500">Not on the website</span>}</span> },
            { key: 'copies', header: 'On the shelf', cell: (row) => <span className="whitespace-nowrap tabular-nums"><b className={row.available ? 'text-ink-900' : 'text-danger-700'}>{row.available}</b><span className="text-ink-500"> of {row.copies}</span></span> },
            { key: 'waiting', header: 'Waiting', cell: (row) => (row.waiting ? <Badge intent="warning">{row.waiting} waiting</Badge> : null) },
          ]}
          empty={<EmptyState icon={BookMarked} title="The catalogue is empty" description="Add the first title." />} />
        <TablePagination meta={titles.data?.meta} onPageChange={(page) => setParams({ page })} onPageSizeChange={(pageSize) => setParams({ pageSize })} />
      </TableCard>
      {adding && <TitleForm onClose={() => setAdding(false)} onSaved={(title) => navigate(`/admin/library/titles/${title.id}`)} />}
    </div>
  );
}
