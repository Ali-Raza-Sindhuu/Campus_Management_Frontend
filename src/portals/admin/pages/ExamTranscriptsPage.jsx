import { useState } from 'react';
import { toast } from 'sonner';
import { FileText, Printer, ScrollText } from 'lucide-react';
import { issueTranscript } from '@/features/exams/api';
import { useExamMutation, useTranscriptPreview, useTranscripts } from '@/features/exams/queries';
import { ExamStudentPicker, PersonCell } from '@/features/exams/components/ExamUi';
import { TranscriptDoc } from '@/features/exams/components/ExamDocuments';
import { SiteDoc } from '@/features/settings/SiteDoc';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, Card, Drawer, EmptyState, ErrorState, PageHeader, Skeleton } from '@/shared/ui';
import { DataTable, SearchInput, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';

const openPrint = (id) => window.open(`/print/transcript/${id}`, '_blank', 'noopener');

/** A-505 Transcripts — docs/13 §9.0 EX13: preview, issue with a number and snapshot, reprint exactly what was issued. */
export default function ExamTranscriptsPage() {
  useDocumentTitle('Transcripts');
  const { data: me } = useMe();
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search, 300);
  const list = useTranscripts(debounced);
  const [open, setOpen] = useState(false);
  return (
    <div>
      <PageHeader title="Transcripts" description="Each issued transcript gets a number and keeps a copy of what was printed, so a reprint always matches the original."
        actions={<Button onClick={() => setOpen(true)}><FileText className="size-4" />{hasPermission(me, 'exams.transcripts.create') ? 'Issue transcript' : 'Preview transcript'}</Button>} />
      <TableCard className="mt-6">
        <TableToolbar><SearchInput value={search} onChange={setSearch} placeholder="Student, reg no or transcript no…" /></TableToolbar>
        <DataTable caption="Issued transcripts" rows={list.data ?? []} loading={list.isLoading} error={list.error} onRetry={list.refetch} paginate filtered={Boolean(debounced)} onClearFilters={() => setSearch('')}
          columns={[
            { key: 'transcriptNo', header: 'Number', cell: (row) => <span className="font-mono text-[12.5px] font-semibold">{row.transcriptNo}</span> },
            { key: 'fullName', header: 'Student', priority: 1, cell: (row) => <PersonCell name={row.fullName} registrationNo={row.registrationNo} /> },
            { key: 'transcriptType', header: 'Type', priority: 1, cell: (row) => <Badge intent={row.transcriptType === 'final' ? 'success' : 'info'}>{row.transcriptType === 'final' ? 'Final' : 'Provisional'}</Badge> },
            { key: 'issuedOn', header: 'Issued', cell: (row) => <span className="text-[12.5px]">{formatDate(row.issuedOn)}<span className="block text-ink-500">{row.issuedByName}</span></span> },
            { key: 'print', header: 'Reprint', priority: 1, cell: (row) => <Button size="sm" variant="secondary" onClick={() => openPrint(row.id)}><Printer className="size-4" />Print</Button> },
          ]}
          empty={<EmptyState icon={ScrollText} title="No transcripts issued yet" description="Choose a student, check the preview, then issue." />} />
      </TableCard>
      <IssueDrawer open={open} onOpenChange={setOpen} canIssue={hasPermission(me, 'exams.transcripts.create')} />
    </div>
  );
}

function IssueDrawer({ open, onOpenChange, canIssue }) {
  const [student, setStudent] = useState(null);
  const preview = useTranscriptPreview(open ? student?.id : null);
  const issue = useExamMutation(issueTranscript);
  const conferred = Boolean(preview.data?.student.degreeNo);
  const hasResults = Boolean(preview.data?.terms.length);
  const go = (transcriptType) => issue.mutate({ studentId: Number(student.id), transcriptType }, { onSuccess: (row) => { toast.success(`Transcript ${row.transcriptNo} issued`, { action: { label: 'Print', onClick: () => openPrint(row.id) } }); setStudent(null); onOpenChange(false); }, onError: (error) => toast.error(error.message) });
  return (
    <Drawer open={open} onOpenChange={(value) => { if (!value) setStudent(null); onOpenChange(value); }} size="wide" title="Issue transcript" description="A final transcript is possible only after the degree is conferred." formTitle="Student and preview"
      footer={canIssue ? <><Button variant="secondary" disabled={!hasResults} loading={issue.isPending} onClick={() => go('provisional')}>Issue provisional</Button><Button disabled={!hasResults || !conferred} title={conferred ? undefined : 'The degree is not conferred yet'} loading={issue.isPending} onClick={() => go('final')}>Issue final</Button></> : undefined}>
      <ExamStudentPicker value={student} onChange={setStudent} />
      {preview.isLoading && student && <Skeleton className="mt-5 h-96" />}
      {preview.error && <div className="mt-5"><ErrorState error={preview.error} onRetry={preview.refetch} /></div>}
      {preview.data && student && (hasResults ? <Card className="mt-5 p-6"><SiteDoc as={TranscriptDoc} data={preview.data} type={conferred ? 'final' : 'provisional'} /></Card> : <div className="mt-5"><EmptyState icon={ScrollText} title="No published results" description="This student has no published results, so there is nothing to put on a transcript." /></div>)}
    </Drawer>
  );
}
