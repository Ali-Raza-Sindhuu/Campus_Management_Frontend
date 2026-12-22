import { useState } from 'react';
import { toast } from 'sonner';
import { CreditCard, Printer, RefreshCcw } from 'lucide-react';
import { issueCard } from '@/features/students/api';
import { useCards, useStudentMutation } from '@/features/students/queries';
import { ActionDialog, StudentCell, StudentPicker } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, Field, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, humanize } from '@/shared/lib/format';

/** A-408 ID cards — docs/13 §8.0 ST13: one valid card per student; reissue marks the old card and raises the fee. */
export default function StudentIdCardsPage() {
  useDocumentTitle('ID cards');
  const { data: me } = useMe();
  const cards = useCards();
  const [dialog, setDialog] = useState(null);
  const canIssue = hasPermission(me, 'students.id-cards.create');
  return (
    <div>
      <PageHeader title="ID cards" description="Issue cards to active students and print them. A lost or damaged card is reissued with a new number; the duplicate fee goes to Finance as a fine."
        actions={canIssue && <Button onClick={() => setDialog({ mode: 'issue' })}><CreditCard className="size-4" />Issue card</Button>} />
      <TableCard className="mt-6">
        <DataTable caption="ID cards" rows={cards.data ?? []} loading={cards.isLoading} error={cards.error} onRetry={cards.refetch} paginate defaultPageSize={15}
          columns={[
            { key: 'cardNo', header: 'Card no', cell: (row) => <span className="font-mono text-[12.5px]">{row.cardNo}</span> },
            { key: 'fullName', header: 'Student', cell: (row) => <StudentCell id={row.studentId} name={row.fullName} registrationNo={row.registrationNo} hint={`${row.programCode}${row.batchCode ? ` · ${row.batchCode}` : ''}`} /> },
            { key: 'issuedOn', header: 'Issued', cell: (row) => <span className="text-[12.5px]">{formatDate(row.issuedOn)}<span className="block text-ink-500">{row.issuedByName ?? '—'}</span></span> },
            { key: 'expiresOn', header: 'Valid until', cell: (row) => formatDate(row.expiresOn) },
            { key: 'reprintReason', header: 'Note', cell: (row) => <span className="text-[12.5px] text-ink-600">{row.reprintReason ?? '—'}</span> },
            { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} label={humanize(row.status)} /> },
          ]}
          rowActions={(row) => row.status === 'issued' && [
            { label: 'Print card', icon: Printer, onSelect: () => window.open(`/print/id-card/${row.studentId}`, '_blank') },
            canIssue && row.studentStatus === 'active' && { label: 'Reissue (lost / damaged)', icon: RefreshCcw, onSelect: () => setDialog({ mode: 'reissue', row }) },
          ]}
          empty={<EmptyState icon={CreditCard} title="No cards issued" description="Issue a card from here or from the student’s record." />} />
      </TableCard>
      {dialog && <CardDialog dialog={dialog} onClose={() => setDialog(null)} />}
    </div>
  );
}

function CardDialog({ dialog, onClose }) {
  const [student, setStudent] = useState(null);
  const [reason, setReason] = useState('lost');
  const save = useStudentMutation(issueCard);
  const reissue = dialog.mode === 'reissue';
  const id = reissue ? dialog.row.studentId : student?.id;
  return (
    <ActionDialog open onOpenChange={(value) => !value && onClose()} title={reissue ? `Reissue ${dialog.row.cardNo}` : 'Issue ID card'} description={reissue ? `${dialog.row.fullName} · the old card is marked ${reason} and a duplicate-card fee is raised.` : 'Only active students without a valid card.'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={!id}
        onClick={() => save.mutate({ id, reason: reissue ? reason : undefined }, { onSuccess: (result) => { toast.success(`Card ${result.cardNo} issued`); window.open(`/print/id-card/${id}`, '_blank'); onClose(); }, onError: (error) => toast.error(error.message) })}>{reissue ? 'Reissue and print' : 'Issue and print'}</Button></>}>
      {reissue
        ? <Field label="Reason" required>{(field) => <Select id={field.id} value={reason} onChange={(event) => setReason(event.target.value)}><option value="lost">Lost</option><option value="damaged">Damaged</option></Select>}</Field>
        : <StudentPicker value={student} onChange={setStudent} />}
    </ActionDialog>
  );
}
