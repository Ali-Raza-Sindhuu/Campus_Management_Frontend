import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowRight, FilePen, Plus } from 'lucide-react';
import { controllerApproveGradeChange, requestGradeChange, reviewGradeChange } from '@/features/exams/api';
import { useExamMutation, useGradeChanges, useResultsLookup, useSectionResultDetail } from '@/features/exams/queries';
import { ChangeStatusBadge, CourseCell, GradeBadge, PersonCell, SearchPicker } from '@/features/exams/components/ExamUi';
import { ActionDialog } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, Field, PageHeader, SegmentedControl, Select, Textarea, usePrompt } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';

const VIEWS = [{ value: 'open', label: 'Open' }, { value: 'approved', label: 'Changed' }, { value: 'rejected', label: 'Rejected' }, { value: 'all', label: 'All' }];
const daysSince = (value) => Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000));
const fail = (error) => toast.error(error.errors?.[0]?.message ?? error.message);

/** A-504 Grade changes — docs/13 §9.0 EX12: published results only, within the window, HOD then Controller. */
export default function ExamGradeChangesPage() {
  useDocumentTitle('Grade changes');
  const { data: me } = useMe();
  const list = useGradeChanges();
  const review = useExamMutation(reviewGradeChange);
  const finalise = useExamMutation(controllerApproveGradeChange);
  const [ask, promptDialog] = usePrompt();
  const [view, setView] = useState('open');
  const [creating, setCreating] = useState(false);
  const rows = (list.data ?? []).filter((row) => view === 'all' || (view === 'open' ? ['pending', 'hod_approved'].includes(row.status) : row.status === view));
  const canController = hasPermission(me, 'exams.grade-changes.controller-approve');
  const approve = async (row, controller) => {
    const values = await ask({ title: `${controller ? 'Change' : 'Approve changing'} ${row.fullName} from ${row.oldGrade} to ${row.newGrade}?`, description: controller ? 'The grade, SGPA, CGPA and academic standing are recomputed now.' : 'The Controller of Examinations decides next.', submitLabel: controller ? 'Change grade' : 'Approve', fields: [{ name: 'note', label: 'Note (optional)', type: 'textarea' }] });
    if (!values) return;
    const input = { id: row.id, version: row.version, note: values.note?.trim() || undefined };
    if (controller) finalise.mutate(input, { onSuccess: () => toast.success('Grade changed and GPA recomputed'), onError: fail });
    else review.mutate({ ...input, decision: 'approve' }, { onSuccess: () => toast.success('Approved. The Controller is next.'), onError: fail });
  };
  const reject = async (row) => {
    const values = await ask({ title: `Reject this change for ${row.fullName}?`, description: `The grade stays ${row.oldGrade}.`, submitLabel: 'Reject', fields: [{ name: 'note', label: 'Reason', type: 'textarea', required: true }] });
    if (values) review.mutate({ id: row.id, version: row.version, decision: 'reject', note: values.note.trim() }, { onSuccess: () => toast.success('Grade change rejected'), onError: fail });
  };
  return (
    <div>
      <PageHeader title="Grade changes" description="Corrections to a published grade. The HOD of the course's department approves, then the Controller; the person who asked cannot approve."
        actions={hasPermission(me, 'exams.grade-changes.create') && <Button onClick={() => setCreating(true)}><Plus className="size-4" />New request</Button>} />
      <div className="mt-4"><SegmentedControl items={VIEWS} value={view} onChange={setView} label="Show" /></div>
      <TableCard className="mt-4">
        <DataTable key={view} caption="Grade changes" rows={rows} loading={list.isLoading} error={list.error} onRetry={list.refetch} paginate
          columns={[
            { key: 'fullName', header: 'Student', priority: 1, cell: (row) => <PersonCell name={row.fullName} registrationNo={row.registrationNo} /> },
            { key: 'courseCode', header: 'Course', cell: (row) => <CourseCell code={row.courseCode} title={row.courseTitle} hint={row.termCode} /> },
            { key: 'grade', header: 'Grade', priority: 1, cell: (row) => <span className="inline-flex items-center gap-1.5"><GradeBadge letter={row.oldGrade} /><ArrowRight className="size-3.5 text-ink-400" aria-label="to" /><GradeBadge letter={row.newGrade} /></span> },
            { key: 'reason', header: 'Reason', cell: (row) => <span className="block max-w-72 text-[12.5px] text-ink-700">{row.reason}<span className="block text-ink-500">{row.requestedByName} · {formatDate(row.createdAt)}{row.publishedAt ? ` · published ${daysSince(row.publishedAt)} days ago` : ''}</span></span> },
            { key: 'status', header: 'Status', priority: 1, cell: (row) => <ChangeStatusBadge status={row.status} /> },
            { key: 'act', header: 'Decision', cell: (row) => {
              const mine = (row.status === 'pending' && row.mayApprove) || (row.status === 'hod_approved' && canController);
              if (!mine) return <span className="text-[12.5px] text-ink-500">—</span>;
              return <span className="flex gap-1.5"><Button size="sm" onClick={() => approve(row, row.status === 'hod_approved')}>{row.status === 'hod_approved' ? 'Change grade' : 'Approve'}</Button><Button size="sm" variant="ghost" onClick={() => reject(row)}>Reject</Button></span>;
            } },
          ]}
          empty={<EmptyState icon={FilePen} title={view === 'open' ? 'No open requests' : 'Nothing here yet'} description="Requests to correct a published grade appear here." />} />
      </TableCard>
      <RequestDialog open={creating} onOpenChange={setCreating} />
      {promptDialog}
    </div>
  );
}

function RequestDialog({ open, onOpenChange }) {
  const [result, setResult] = useState(null);
  const [form, setForm] = useState({ newGrade: '', reason: '' });
  const section = useSectionResultDetail(open ? result?.classSectionId : null);
  const save = useExamMutation(requestGradeChange);
  useEffect(() => { if (open) { setResult(null); setForm({ newGrade: '', reason: '' }); } }, [open]);
  const submit = () => save.mutate({ studentCourseResultId: Number(result.id), newGrade: form.newGrade, reason: form.reason.trim() }, { onSuccess: () => { toast.success('Request sent to the HOD'); onOpenChange(false); }, onError: fail });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title="Request a grade change" description="Only published results can change, and only inside the grade-change window."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit} loading={save.isPending} disabled={!result || !form.newGrade || form.reason.trim().length < 10}>Send request</Button></>}>
      <div className="space-y-4">
        <SearchPicker label="Published result" placeholder="Student name, registration number or course code" emptyText="No published result matches" value={result} onChange={(row) => { setResult(row); setForm((value) => ({ ...value, newGrade: '' })); }} useResults={useResultsLookup}
          render={(row) => <><span className="font-medium">{row.fullName}</span> <span className="font-mono text-ink-500">{row.registrationNo}</span><span className="block text-[12.5px] text-ink-600">{row.courseCode} {row.courseTitle} · {row.termCode} · grade <b>{row.letterGrade}</b> ({Number(row.totalPercent).toFixed(1)}%)</span></>} />
        {result && <Field label="New grade" required>{(field) => <Select id={field.id} value={form.newGrade} onChange={(event) => setForm({ ...form, newGrade: event.target.value })}><option value="">{section.isLoading ? 'Loading…' : 'Choose a grade'}</option>{(section.data?.bands ?? []).filter((band) => band.letter !== result.letterGrade).map((band) => <option key={band.letter} value={band.letter}>{band.letter} ({band.gradePoint.toFixed(2)})</option>)}</Select>}</Field>}
        <Field label="Reason" required helper="At least 10 characters, for example a totalling error in the final paper">{(field) => <Textarea id={field.id} rows={3} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} />}</Field>
      </div>
    </ActionDialog>
  );
}
