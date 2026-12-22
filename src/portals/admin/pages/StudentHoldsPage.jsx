import { useState } from 'react';
import { toast } from 'sonner';
import { Lock, Unlock } from 'lucide-react';
import { releaseHold } from '@/features/students/api';
import { useHolds, useStudentMutation } from '@/features/students/queries';
import { StudentCell, StudentPicker } from '@/features/students/components/StudentUi';
import { HoldDialog } from '@/features/students/components/StudentActions';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, EmptyState, PageHeader, SegmentedControl, StatusBadge } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, humanize } from '@/shared/lib/format';

/** A-406 Holds — docs/13 §8.0 ST11. Registration, results, transcript and degree read these blocks. */
export default function StudentHoldsPage() {
  useDocumentTitle('Student holds');
  const { data: me } = useMe();
  const [active, setActive] = useState('1');
  const holds = useHolds(active === '1');
  const release = useStudentMutation(releaseHold);
  const [placing, setPlacing] = useState(false);
  return (
    <div>
      <PageHeader title="Holds" description="A hold blocks registration, results, transcripts or the degree until released. Finance places and lifts fee holds automatically when vouchers go overdue or are paid."
        actions={<>
          <SegmentedControl label="Show" size="sm" value={active} onChange={setActive} items={[{ value: '1', label: 'Active' }, { value: '', label: 'All' }]} />
          {hasPermission(me, 'students.holds.create') && <Button onClick={() => setPlacing(true)}><Lock className="size-4" />Place hold</Button>}
        </>} />
      <TableCard className="mt-6">
        <DataTable caption="Holds" rows={holds.data ?? []} loading={holds.isLoading} error={holds.error} onRetry={holds.refetch} paginate defaultPageSize={15}
          columns={[
            { key: 'fullName', header: 'Student', cell: (row) => <StudentCell id={row.studentId} name={row.fullName} registrationNo={row.registrationNo} hint={row.programCode} /> },
            { key: 'holdType', header: 'Type', cell: (row) => <Badge intent={row.holdType === 'FINANCE' ? 'warning' : 'danger'}>{humanize(row.holdType.toLowerCase())}</Badge> },
            { key: 'blocks', header: 'Blocks', cell: (row) => <span className="text-[12.5px]">{row.blocks.map(humanize).join(', ')}</span> },
            { key: 'reason', header: 'Reason', cell: (row) => <span className="line-clamp-2 max-w-80 text-[12.5px] text-ink-600">{row.reason}</span> },
            { key: 'placedAt', header: 'Placed', cell: (row) => <span className="text-[12.5px]">{formatDate(row.placedAt)}<span className="block text-ink-500">{row.placedByName ?? 'System'}</span></span> },
            { key: 'releasedAt', header: 'Status', cell: (row) => (row.releasedAt ? <span><StatusBadge status="closed" label="Released" /><span className="block text-[11.5px] text-ink-500">{formatDate(row.releasedAt)} · {row.releasedByName ?? 'System'}</span></span> : <StatusBadge status="locked" label="Active" />) },
          ]}
          rowActions={(row) => !row.releasedAt && hasPermission(me, 'students.holds.update') && [{ label: 'Release', icon: Unlock, onSelect: () => release.mutate({ id: row.id }, { onSuccess: () => toast.success('Hold released'), onError: (error) => toast.error(error.message) }) }]}
          empty={<EmptyState icon={Lock} title={active ? 'No active holds' : 'No holds'} description="Holds placed by any office appear here." />} />
      </TableCard>
      <HoldDialog open={placing} onOpenChange={setPlacing} picker={(value, onChange) => <StudentPicker value={value} onChange={onChange} />} />
    </div>
  );
}
