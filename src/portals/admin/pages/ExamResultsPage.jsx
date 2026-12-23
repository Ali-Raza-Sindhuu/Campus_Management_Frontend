import { useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, CheckCheck, FileCheck2, Send, Undo2, UserCheck } from 'lucide-react';
import { lockScheme, publishMarks, saveMarks, saveScheme, submitResult, transitionResult } from '@/features/exams/api';
import { useExamMutation, useExamTerms, useSectionResultDetail, useSectionResults } from '@/features/exams/queries';
import { CourseCell, DistributionBars, ExamTermSelect, ResultStatusBadge, useDefaultExamTerm } from '@/features/exams/components/ExamUi';
import { Gradebook, SchemeEditor } from '@/features/exams/components/Gradebook';
import { Stepper } from '@/features/hr/components/HrUi';
import { Section, Tile } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, Drawer, EmptyState, ErrorState, FilterSelect, PageHeader, Skeleton, usePrompt } from '@/shared/ui';
import { DataTable, SearchInput, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';

const FILTERS = [{ value: 'draft', label: 'Draft' }, { value: 'submitted', label: 'Awaiting HOD' }, { value: 'hod_approved', label: 'Awaiting Controller' }, { value: 'controller_approved', label: 'Ready to publish' }, { value: 'published', label: 'Published' }];
const STEPS = ['Submitted', 'HOD approved', 'Controller approved', 'Published'];
const REACHED = { draft: 0, submitted: 1, hod_approved: 2, controller_approved: 3, published: 4, locked: 4 };
const fail = (error) => toast.error(error.errors?.[0]?.message ?? error.message);

/** A-503 Results — docs/13 §9.0 EX5–EX10: marks, submission and the approval chain teacher → HOD → Controller → published. */
export default function ExamResultsPage() {
  useDocumentTitle('Results');
  const terms = useExamTerms();
  const [termId, setTermId] = useDefaultExamTerm(terms.data ?? []);
  const list = useSectionResults(termId);
  const [filters, setFilters] = useState({ search: '', status: '' });
  const [openId, setOpenId] = useState(null);
  const all = (list.data ?? []).filter((row) => Number(row.enrollmentCount) > 0);
  const count = (...statuses) => all.filter((row) => statuses.includes(row.status)).length;
  const text = filters.search.trim().toLowerCase();
  const rows = all.filter((row) => (!filters.status || row.status === filters.status || (filters.status === 'published' && row.status === 'locked'))
    && (!text || `${row.courseCode} ${row.courseTitle} ${row.instructorName ?? ''} ${row.batchCode ?? ''}`.toLowerCase().includes(text)));
  const chips = filters.status ? [{ key: 'status', label: `Status: ${FILTERS.find((row) => row.value === filters.status).label}`, onRemove: () => setFilters({ ...filters, status: '' }) }] : [];
  const clear = () => setFilters({ search: '', status: '' });
  return (
    <div>
      <PageHeader title="Results" description="Section results move from the teacher to the HOD, then the Controller, then the students. Nobody approves a result they submitted."
        actions={<ExamTermSelect terms={terms.data ?? []} value={termId} onChange={setTermId} />} />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="With the teacher" value={count('draft')} foot="Marks not submitted yet" icon={FileCheck2} />
        <Tile label="Awaiting approval" value={count('submitted', 'hod_approved')} foot={`${count('submitted')} HOD · ${count('hod_approved')} Controller`} icon={UserCheck} tone={count('submitted', 'hod_approved') ? 'warn' : 'default'} />
        <Tile label="Ready to publish" value={count('controller_approved')} foot="Approved, not visible yet" icon={Send} tone={count('controller_approved') ? 'warn' : 'default'} />
        <Tile label="Published" value={`${count('published', 'locked')} of ${all.length}`} foot="Visible to students" icon={CheckCheck} />
      </div>
      <TableCard className="mt-6">
        <TableToolbar chips={chips} onClearAll={clear} actions={<FilterSelect label="Status" value={filters.status} onChange={(status) => setFilters({ ...filters, status })} options={FILTERS} />}>
          <SearchInput value={filters.search} onChange={(search) => setFilters({ ...filters, search })} placeholder="Course, teacher or batch…" />
        </TableToolbar>
        <DataTable key={`${termId}-${filters.status}-${text}`} caption="Section results" rowKey="classSectionId" rows={rows} loading={list.isLoading} error={list.error} onRetry={list.refetch} paginate defaultPageSize={25} filtered={chips.length > 0 || Boolean(text)} onClearFilters={clear} onRowClick={(row) => setOpenId(row.classSectionId)}
          columns={[
            { key: 'courseCode', header: 'Course', priority: 1, cell: (row) => <CourseCell code={row.courseCode} title={row.courseTitle} section={row.sectionCode} hint={row.batchCode} /> },
            { key: 'instructorName', header: 'Teacher', cell: (row) => row.instructorName ?? <span className="text-ink-500">Not assigned</span> },
            { key: 'enrollmentCount', header: 'Students', align: 'right', cell: (row) => <span className="tabular-nums">{row.enrollmentCount}</span> },
            { key: 'components', header: 'Marks', cell: (row) => (Number(row.componentCount) ? <span className="text-[12.5px] tabular-nums text-ink-600">{row.publishedComponents} of {row.componentCount} components published</span> : <span className="text-[12.5px] text-ink-500">No scheme yet</span>) },
            { key: 'status', header: 'Status', priority: 1, cell: (row) => <span><ResultStatusBadge status={row.status} />{row.returnNote && <span className="mt-0.5 block max-w-56 truncate text-[12px] text-warning-700" title={row.returnNote}>Returned: {row.returnNote}</span>}{row.status !== 'draft' && row.submittedByName && <span className="mt-0.5 block text-[12px] text-ink-500">By {row.submittedByName}{row.publishedAt ? ` · ${formatDate(row.publishedAt)}` : ''}</span>}</span> },
          ]}
          empty={<EmptyState icon={FileCheck2} title="No sections with students" description="Sections appear once students are registered in this term." />} />
      </TableCard>
      <ResultDrawer sectionId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

function ResultDrawer({ sectionId, onClose }) {
  const { data: me } = useMe();
  const detail = useSectionResultDetail(sectionId);
  const move = useExamMutation(transitionResult);
  const submit = useExamMutation(submitResult);
  const scheme = useExamMutation(saveScheme);
  const lock = useExamMutation(lockScheme);
  const save = useExamMutation(saveMarks);
  const publish = useExamMutation(publishMarks);
  const [ask, promptDialog] = usePrompt();
  const d = detail.data;
  const may = (action) => hasPermission(me, `exams.section-results.${action}`);
  const act = (action, message, note) => move.mutate({ sectionId, action, note }, { onSuccess: () => toast.success(message), onError: fail });
  const giveBack = async () => {
    const values = await ask({ title: 'Return this result to the teacher?', description: 'All components are unpublished so the marks can be corrected and submitted again.', submitLabel: 'Return result', fields: [{ name: 'note', label: 'What needs correcting', type: 'textarea', required: true, helper: 'At least 5 characters; the teacher sees this note.' }] });
    if (values?.note?.trim()) act('return', 'Result returned to the teacher', values.note.trim());
  };
  const allPublished = Boolean(d?.components.length) && d.components.every((row) => row.isPublished);
  const complete = Boolean(d?.components.length) && d.students.every((row) => !row.missing);
  const footer = d && (
    <>
      {['submitted', 'hod_approved', 'controller_approved'].includes(d.status) && (d.mayReturn || may('controller-approve')) && <Button variant="secondary" onClick={giveBack}><Undo2 className="size-4" />Return</Button>}
      {d.status === 'draft' && may('update') && <Button disabled={!allPublished} title={allPublished ? undefined : 'Publish every component first'} loading={submit.isPending} onClick={() => submit.mutate(sectionId, { onSuccess: () => toast.success('Result submitted to the HOD'), onError: fail })}><Send className="size-4" />Submit result</Button>}
      {d.status === 'submitted' && d.mayApprove && <Button loading={move.isPending} onClick={() => act('approve', 'Approved. The Controller is next.')}><UserCheck className="size-4" />Approve for the department</Button>}
      {d.status === 'hod_approved' && may('controller-approve') && <Button loading={move.isPending} onClick={() => act('controller-approve', 'Approved. Ready to publish.')}><UserCheck className="size-4" />Approve as Controller</Button>}
      {d.status === 'controller_approved' && may('publish') && <Button loading={move.isPending} onClick={() => act('publish', 'Published. Students can see their grades.')}><CheckCheck className="size-4" />Publish to students</Button>}
      {['published', 'locked'].includes(d.status) && <Button variant="secondary" onClick={onClose}>Close</Button>}
    </>
  );
  return (
    <Drawer open={Boolean(sectionId)} onOpenChange={(open) => !open && onClose()} size="wide" title={d ? `${d.courseCode} ${d.courseTitle} · Sec ${d.sectionCode}` : 'Result'} description={d ? `${d.termCode} · ${d.instructorName ?? 'No teacher assigned'} · ${d.credits} credits` : undefined}
      formTitle="Result sheet" formHint={d?.submittedByName && d.status !== 'draft' ? `Submitted by ${d.submittedByName}` : undefined} footer={footer}>
      {detail.error && <ErrorState error={detail.error} onRetry={detail.refetch} />}
      {!d && !detail.error && <Skeleton className="h-80" />}
      {d && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><Stepper steps={STEPS} current={REACHED[d.status]} label="Result approval" /><ResultStatusBadge status={d.status} /></div>
          {d.returnNote && d.status === 'draft' && <p className="rounded-lg bg-warning-50 px-4 py-3 text-[13px] text-warning-700"><b>Returned:</b> {d.returnNote}</p>}
          {d.anomalies.length > 0 && <ul className="space-y-1 rounded-lg bg-warning-50 px-4 py-3 text-[13px] text-warning-700">{d.anomalies.map((line) => <li key={line} className="flex items-center gap-2"><AlertTriangle className="size-4 shrink-0" />{line}</li>)}</ul>}
          {d.status === 'draft' && may('update') && d.schemeStatus !== 'locked' && <SchemeEditor components={d.components} onSave={(components) => scheme.mutateAsync({ sectionId, components })} onLock={() => lock.mutateAsync(sectionId)} />}
          {d.components.length > 0 && <Gradebook key={d.id} detail={d} readOnly={d.status !== 'draft' || !may('update') || d.schemeStatus !== 'locked'} onSave={save.mutateAsync} onPublish={publish.mutateAsync} />}
          {complete && <Section title="Grade distribution" description={`${d.students.filter((row) => row.passed).length} of ${d.students.length} students pass`}><DistributionBars distribution={d.distribution} /></Section>}
        </div>
      )}
      {promptDialog}
    </Drawer>
  );
}
