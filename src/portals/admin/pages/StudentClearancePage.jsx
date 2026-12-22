import { useState } from 'react';
import { toast } from 'sonner';
import { ClipboardCheck } from 'lucide-react';
import { updateClearanceItem } from '@/features/students/api';
import { useClearanceDetail, useClearanceList, useStudentMutation } from '@/features/students/queries';
import { StudentCell } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, Drawer, EmptyState, Input, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatMoney, humanize } from '@/shared/lib/format';

/** A-409 Clearance — docs/13 §8.0 ST14: every office clears; finance only at a zero balance. */
export default function StudentClearancePage() {
  useDocumentTitle('Clearance');
  const list = useClearanceList();
  const [openId, setOpenId] = useState(null);
  return (
    <div>
      <PageHeader title="Clearance" description="Graduation and withdrawal clearance. Each office marks its item; the request completes when every item is cleared or not applicable. Finance can clear only when nothing is outstanding." />
      <TableCard className="mt-6">
        <DataTable caption="Clearance requests" rows={list.data ?? []} loading={list.isLoading} error={list.error} onRetry={list.refetch} paginate onRowClick={(row) => setOpenId(row.id)}
          columns={[
            { key: 'fullName', header: 'Student', cell: (row) => <StudentCell id={row.studentId} name={row.fullName} registrationNo={row.registrationNo} hint={row.programCode} /> },
            { key: 'purpose', header: 'Purpose', cell: (row) => humanize(row.purpose) },
            { key: 'progress', header: 'Progress', cell: (row) => {
              const percent = Math.round((100 * Number(row.clearedItems ?? 0)) / Math.max(1, Number(row.totalItems)));
              return <span className="flex items-center gap-2"><span className="h-1.5 w-24 overflow-hidden rounded-full bg-ink-100"><span className="block h-full bg-brand-600" style={{ width: `${percent}%` }} /></span><span className="text-[12.5px] tabular-nums text-ink-600">{row.clearedItems ?? 0}/{row.totalItems}</span></span>;
            } },
            { key: 'createdAt', header: 'Started', cell: (row) => formatDate(row.createdAt) },
            { key: 'status', header: 'Status', cell: (row) => <span><StatusBadge status={row.status} />{row.completedAt && <span className="block text-[11.5px] text-ink-500">{formatDate(row.completedAt)}</span>}</span> },
          ]}
          empty={<EmptyState icon={ClipboardCheck} title="No clearance requests" description="Clearance starts when a student applies to graduate or withdraws." />} />
      </TableCard>
      <ClearanceDrawer id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

function ClearanceDrawer({ id, onClose }) {
  const { data: me } = useMe();
  const detail = useClearanceDetail(id);
  const save = useStudentMutation(updateClearanceItem);
  const [remarks, setRemarks] = useState({});
  const canAct = hasPermission(me, 'students.clearance.approve');
  const request = detail.data;
  const act = (item, status) => save.mutate({ id: item.id, status, remarks: remarks[item.id] || undefined }, { onSuccess: () => toast.success(`${humanize(item.office)}: ${humanize(status).toLowerCase()}`), onError: (error) => toast.error(error.message) });
  return (
    <Drawer open={Boolean(id)} onOpenChange={(value) => !value && onClose()} title={request ? `${request.fullName} · ${humanize(request.purpose)} clearance` : 'Clearance'} description={request ? `${request.registrationNo} · ${request.programCode}` : undefined}>
      {detail.isLoading || !request ? <Skeleton className="h-64" /> : (
        <ul className="divide-y divide-ink-100 rounded-xl border border-ink-200">
          {request.items.map((item) => (
            <li key={item.id} className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink-900">{humanize(item.office)}</p>
                  {item.office === 'finance' && request.financeOutstanding !== null && <p className={request.financeOutstanding > 0 ? 'text-[12.5px] font-semibold text-danger-700' : 'text-[12.5px] text-success-700'}>Outstanding: {formatMoney(request.financeOutstanding)}</p>}
                  {item.remarks && <p className="text-[12.5px] text-ink-600">{item.remarks}</p>}
                  {item.clearedByName && <p className="text-[11.5px] text-ink-500">{item.clearedByName} · {formatDate(item.updatedAt)}</p>}
                </div>
                <StatusBadge status={item.status} label={humanize(item.status)} />
              </div>
              {canAct && request.status !== 'completed' && (
                <div className="flex flex-wrap items-center gap-2">
                  <Input aria-label={`${item.office} remarks`} className="min-w-48 flex-1" placeholder="Remarks (optional)" value={remarks[item.id] ?? ''} onChange={(event) => setRemarks({ ...remarks, [item.id]: event.target.value })} />
                  <Button size="sm" disabled={item.status === 'cleared' || (item.office === 'finance' && request.financeOutstanding > 0)} onClick={() => act(item, 'cleared')}>Clear</Button>
                  <Button size="sm" variant="secondary" disabled={item.status === 'not_applicable'} onClick={() => act(item, 'not_applicable')}>Not applicable</Button>
                  <Button size="sm" variant="ghost" disabled={item.status === 'blocked'} onClick={() => act(item, 'blocked')}>Block</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
