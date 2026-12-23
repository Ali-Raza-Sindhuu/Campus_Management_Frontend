import { useState } from 'react';
import { toast } from 'sonner';
import { Check, Inbox, X } from 'lucide-react';
import { reviewRequest } from '@/features/registration/api';
import { useChangeRequests, useRegistrationMutation } from '@/features/registration/queries';
import { StudentCell } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, EmptyState, PageHeader, SegmentedControl, StatusBadge, usePrompt } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';

const ACTION = { add: ['brand', 'Add'], drop: ['neutral', 'Drop'], swap: ['info', 'Swap section'], withdraw: ['warning', 'Withdraw (W)'] };

/** What the student's batch advisor recommended (TR6); the decision stays with the Registrar. */
function AdvisorView({ row }) {
  if (!['recommended', 'not_recommended'].includes(row.advisorStatus)) return <span className="text-[12.5px] text-ink-500">Not reviewed</span>;
  const yes = row.advisorStatus === 'recommended';
  return <span className="text-[12.5px]"><Badge intent={yes ? 'success' : 'danger'}>{yes ? 'Recommended' : 'Not recommended'}</Badge>{row.advisorNote && <span className="mt-0.5 line-clamp-2 block max-w-56 text-ink-500">{row.advisorNote}</span>}</span>;
}

/** A-243 Change requests — docs/13 RG11 (add / drop / swap in the add-drop window) and RG12 (withdraw until week 10). */
export default function RegistrationRequestsPage() {
  useDocumentTitle('Change requests');
  const { data: me } = useMe();
  const [status, setStatus] = useState('pending');
  const requests = useChangeRequests(status ? { status } : {});
  const review = useRegistrationMutation(reviewRequest);
  const [ask, promptDialog] = usePrompt();
  const canDecide = hasPermission(me, 'registration.add-drop.approve');

  const decide = async (row, decision) => {
    const values = await ask({
      title: decision === 'approve' ? `Approve ${ACTION[row.action][1].toLowerCase()} for ${row.fullName}?` : `Reject the request from ${row.fullName}?`,
      description: decision === 'approve' ? (row.action === 'add' || row.action === 'swap' ? 'The new section is checked again (prerequisites, credit load, clash, seats) before it is saved.' : row.action === 'withdraw' ? 'The course becomes W on the transcript and the seat is freed.' : 'The course is removed with no transcript entry.') : 'The student sees your note.',
      submitLabel: decision === 'approve' ? 'Approve' : 'Reject',
      fields: [{ name: 'note', label: decision === 'approve' ? 'Note (optional)' : 'Reason for the student', type: 'textarea', required: decision === 'reject' }],
    });
    if (!values) return;
    review.mutate({ id: row.id, decision, note: values.note?.trim() || undefined }, { onSuccess: () => toast.success(decision === 'approve' ? 'Request approved' : 'Request rejected'), onError: (error) => toast.error(error.message) });
  };

  return (
    <div>
      <PageHeader title="Change requests" description="Add, drop and section swaps during the add/drop window, and withdrawals (W) until week 10. Approval runs the registration rules again."
        actions={<SegmentedControl label="Show" size="sm" value={status} onChange={setStatus} items={[{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }, { value: '', label: 'All' }]} />} />
      <TableCard className="mt-6">
        <DataTable caption="Change requests" rows={requests.data ?? []} loading={requests.isLoading} error={requests.error} onRetry={requests.refetch} paginate defaultPageSize={15}
          columns={[
            { key: 'fullName', header: 'Student', cell: (row) => <StudentCell id={row.studentId} name={row.fullName} registrationNo={row.registrationNo} hint={row.batchCode} /> },
            { key: 'action', header: 'Action', cell: (row) => <Badge intent={ACTION[row.action][0]}>{ACTION[row.action][1]}</Badge> },
            { key: 'courseCode', header: 'Course', cell: (row) => <span className="text-[12.5px]"><span className="font-mono font-semibold">{row.courseCode}</span> · Sec {row.sectionCode}{row.toSectionCode && <> → Sec {row.toSectionCode}</>}<span className="block max-w-56 truncate text-ink-500">{row.courseTitle} · {row.termCode}</span></span> },
            { key: 'reason', header: 'Reason', cell: (row) => <span className="line-clamp-2 max-w-72 text-[12.5px] text-ink-700">{row.reason}</span> },
            { key: 'advisorStatus', header: 'Advisor', cell: (row) => <AdvisorView row={row} /> },
            { key: 'createdAt', header: 'Submitted', priority: 1, cell: (row) => <span className="text-[12.5px]">{formatDate(row.createdAt)}</span> },
            { key: 'status', header: 'Status', cell: (row) => <span><StatusBadge status={row.status} />{row.reviewNote && <span className="block max-w-56 truncate text-[11.5px] text-ink-500" title={row.reviewNote}>{row.reviewedByUsername}: {row.reviewNote}</span>}</span> },
          ]}
          rowActions={(row) => row.status === 'pending' && canDecide && [
            { label: 'Approve', icon: Check, onSelect: () => decide(row, 'approve') },
            { label: 'Reject', icon: X, onSelect: () => decide(row, 'reject') },
          ]}
          empty={<EmptyState icon={Inbox} title={status === 'pending' ? 'No pending requests' : 'No requests'} description="Students ask from Course registration in their portal." />} />
      </TableCard>
      {promptDialog}
    </div>
  );
}
