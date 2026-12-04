import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiEndpoints, endpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import { getApiErrorMessage } from '@/services/apiErrors';
import { listTerms } from '@/modules/academic/calendar/api/calendarApi';

type Envelope<T> = { success: boolean; message: string; data: T; meta?: { total?: number } };
type Component = { id: number; component_type?: string; type?: string; title: string; weight_percent?: number; weightPercent?: number; max_marks?: number; maxMarks?: number };
type ResultRow = Record<string, unknown> & { id?: number; registrationId?: number; resultId?: number; status?: string };
type RosterRow = { registrationId: number; studentUserId: number; studentName?: string; studentNumber?: string; rollNumber?: string; assessmentMarks?: Array<{ componentId: number; marks: number | null }>; marks?: number | null | Array<{ componentId: number; marks: number | null }>; resultStatus?: string };
type SectionRow = { id?: number; sectionId?: number; section_code?: string; sectionCode?: string; courseCode?: string; courseTitle?: string; semesterId?: number; termId?: number };
type ImportReport = { totalRows: number; validRows: number; savedRows: number; dryRun: boolean; errors: Array<{ rowNumber: number; identifier: string; message: string }> };

const fieldClass = 'h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm';
const buttonClass = 'rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40';
const asArray = <T,>(data: T[] | { rows?: T[]; components?: T[] } | undefined): T[] => Array.isArray(data) ? data : data?.rows ?? data?.components ?? [];
const componentWeight = (component: Component) => Number(component.weight_percent ?? component.weightPercent ?? 0);
const componentMaximum = (component: Component) => Number(component.max_marks ?? component.maxMarks ?? 0);
const componentType = (component: Component) => String(component.component_type ?? component.type ?? '');

async function getData<T>(path: string, params?: Record<string, unknown>): Promise<T> {
  const response = await apiDataClient.get<Envelope<T>>(path, { params });
  return response.data.data;
}

async function postData<T>(path: string, body: unknown): Promise<T> {
  const response = await apiDataClient.post<Envelope<T>>(path, body);
  return response.data.data;
}

function ErrorMessage({ error, fallback }: { error: unknown; fallback: string }) {
  return <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{getApiErrorMessage(error, fallback)}</p>;
}

export function AssessmentResultsWorkspace({ mode = 'marks' }: { mode?: 'marks' | 'approval' | 'transcripts' | 'teacher' }) {
  const [termId, setTermId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [componentForm, setComponentForm] = useState({ type: 'QUIZ', title: '', maxMarks: '100', weightPercent: '' });
  const [componentEdits, setComponentEdits] = useState<Record<number, { type: string; title: string; maxMarks: string; weightPercent: string }>>({});
  const [markDrafts, setMarkDrafts] = useState<Record<string, string>>({});
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importReport, setImportReport] = useState<ImportReport | null>(null);
  const [importComponentId, setImportComponentId] = useState('');
  const [selectedResult, setSelectedResult] = useState<ResultRow | null>(null);
  const [amendmentReason, setAmendmentReason] = useState('');
  const [proposedMarks, setProposedMarks] = useState('');
  const [decisionNote, setDecisionNote] = useState('');
  const [notice, setNotice] = useState('');
  const client = useQueryClient();
  const terms = useQuery({ queryKey: ['assessment-results', 'terms'], queryFn: listTerms });
  const sections = useQuery({
    queryKey: ['assessment-results', 'sections', termId, mode],
    queryFn: () => getData<SectionRow[]>(mode === 'teacher' ? apiEndpoints.academic.assessment.teacherSections : apiEndpoints.academic.teaching.academicSections, { semesterId: termId || undefined, page: 1, pageSize: 100 }),
    enabled: mode !== 'transcripts' && mode !== 'approval',
  });
  const section = sections.data?.find((row) => String(row.id ?? row.sectionId) === sectionId);
  const sectionTerm = terms.data?.items.find((term) => term.id === Number(termId));
  const gradingOpen = String(sectionTerm?.status ?? '').toUpperCase() === 'GRADING';
  const componentsQuery = useQuery({
    queryKey: ['assessment-components', mode, sectionId],
    queryFn: () => getData<Component[] | { components: Component[] }>(mode === 'teacher' ? apiEndpoints.academic.assessment.teacherScheme(Number(sectionId)) : apiEndpoints.academic.assessment.components(Number(sectionId))),
    enabled: Boolean(sectionId),
  });
  const components = asArray(componentsQuery.data);
  const totalWeight = useMemo(() => components.reduce((total, component) => total + Number(componentEdits[component.id]?.weightPercent ?? componentWeight(component)), 0), [components, componentEdits]);
  const visibleWeight = totalWeight + (mode === 'marks' && componentForm.weightPercent ? Number(componentForm.weightPercent) : 0);
  const rosterQuery = useQuery({
    queryKey: ['assessment-roster', mode, sectionId],
    queryFn: () => getData<RosterRow[]>(mode === 'teacher' ? apiEndpoints.academic.assessment.teacherRoster(Number(sectionId)) : `${apiEndpoints.academic.teaching.academicSections}/${sectionId}/roster`),
    enabled: Boolean(sectionId) && (mode === 'teacher' || mode === 'marks'),
  });
  const compile = useMutation({
    mutationFn: () => postData<ResultRow[]>(apiEndpoints.academic.assessment.compileResults(Number(sectionId)), {}),
    onSuccess: async (result) => {
      setNotice(`Draft compilation complete: ${asArray(result).length} result row(s) returned.`);
      await client.invalidateQueries({ queryKey: ['assessment-results', 'section', sectionId] });
    },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Results could not be compiled.')),
  });
  const saveComponent = useMutation({
    mutationFn: () => postData<Component>(apiEndpoints.academic.assessment.components(Number(sectionId)), {
      type: componentForm.type, title: componentForm.title.trim(), maxMarks: Number(componentForm.maxMarks), weightPercent: Number(componentForm.weightPercent),
    }),
    onSuccess: async () => {
      setComponentForm({ type: 'QUIZ', title: '', maxMarks: '100', weightPercent: '' });
      setNotice('Assessment component saved.');
      await client.invalidateQueries({ queryKey: ['assessment-components', mode, sectionId] });
    },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Assessment component could not be saved.')),
  });
  const updateComponent = useMutation({
    mutationFn: ({ id, values }: { id: number; values: { type: string; title: string; maxMarks: string; weightPercent: string } }) => apiDataClient.patch<Envelope<Component>>(apiEndpoints.academic.assessment.component(id), {
      type: values.type, title: values.title.trim(), maxMarks: Number(values.maxMarks), weightPercent: Number(values.weightPercent),
    }),
    onSuccess: async () => {
      setNotice('Assessment component updated.');
      await client.invalidateQueries({ queryKey: ['assessment-components', mode, sectionId] });
    },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Assessment component could not be updated.')),
  });
  const saveMark = useMutation({
    mutationFn: async ({ componentId, row, marks }: { componentId: number; row: RosterRow; marks: number | null }) => {
      if (mode === 'teacher') {
        return apiDataClient.post<Envelope<unknown>>(apiEndpoints.academic.assessment.teacherMarks(componentId), { registrationId: row.registrationId, marks });
      }
      return apiDataClient.post<Envelope<unknown>>(apiEndpoints.academic.assessment.marks(componentId), { registrationId: row.registrationId, marks });
    },
    onSuccess: () => setNotice('Marks saved.'),
    onError: (error) => setNotice(getApiErrorMessage(error, 'Marks could not be saved.')),
  });
  const importMarks = useMutation({
    mutationFn: async (dryRun: boolean) => {
      if (!importFile || !importComponentId) throw new Error('Choose a component and CSV file first.');
      const form = new FormData();
      form.append('file', importFile);
      const response = await apiDataClient.post<Envelope<ImportReport>>(
        apiEndpoints.academic.assessment.marksImport(Number(importComponentId)),
        form,
        { params: { dryRun, partial: false } },
      );
      return response.data.data;
    },
    onSuccess: (report) => {
      setImportReport(report);
      setNotice(report.dryRun ? 'CSV dry run completed. No marks were saved.' : `${report.savedRows} marks imported.`);
    },
    onError: (error) => setNotice(getApiErrorMessage(error, 'CSV marks import failed.')),
  });

  const resultsQuery = useQuery({
    queryKey: ['assessment-results', 'section', sectionId],
    queryFn: () => getData<ResultRow[]>(apiEndpoints.academic.assessment.sectionResults(Number(sectionId))),
    enabled: (mode === 'approval' || mode === 'marks') && Boolean(sectionId),
  });
  const amendmentsQuery = useQuery({
    queryKey: ['assessment-amendments'],
    queryFn: () => getData<ResultRow[]>('/admin/academic/result-amendments'),
    enabled: mode === 'approval',
  });
  const transition = useMutation({
    mutationFn: ({ resultId, status }: { resultId: number; status: 'SUBMITTED' | 'APPROVED' | 'PUBLISHED' }) => postData<ResultRow>(apiEndpoints.academic.assessment.resultTransition(resultId), { status }),
    onSuccess: (result) => {
      setSelectedResult(result);
      const gpaMessage = result.termGpa != null || result.cgpa != null
        ? ` GPA: ${String(result.termGpa ?? '—')} · CGPA: ${String(result.cgpa ?? '—')}.`
        : '';
      setNotice(`Result ${String(result.status ?? 'updated')}.${gpaMessage}`);
      void client.invalidateQueries({ queryKey: ['assessment-results'] });
    },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Result status could not be changed.')),
  });
  const createAmendment = useMutation({
    mutationFn: () => postData<ResultRow>(apiEndpoints.academic.assessment.resultAmendment(Number(selectedResult?.id)), { proposedTotalMarks: Number(proposedMarks), reason: amendmentReason }),
    onSuccess: () => { setNotice('Amendment request submitted.'); setAmendmentReason(''); },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Amendment request could not be submitted.')),
  });
  const decideAmendment = useMutation({
    mutationFn: ({ id, approve }: { id: number; approve: boolean }) => postData<ResultRow>(apiEndpoints.academic.assessment.amendmentDecision(id), { approve, note: decisionNote }),
    onSuccess: () => { setNotice('Amendment decision saved.'); void amendmentsQuery.refetch(); },
    onError: (error) => setNotice(getApiErrorMessage(error, 'Amendment decision failed.')),
  });
  const transcript = useQuery({
    queryKey: ['assessment-transcript', studentId],
    queryFn: () => getData<Record<string, unknown>>(apiEndpoints.academic.assessment.transcript(Number(studentId))),
    enabled: mode === 'transcripts' && Number(studentId) > 0,
  });
  const audit = useQuery({
    queryKey: ['assessment-degree-audit', studentId],
    queryFn: () => getData<Record<string, unknown>>(apiEndpoints.academic.assessment.degreeAudit(Number(studentId))),
    enabled: mode === 'transcripts' && Number(studentId) > 0,
  });
  const resultFor = (row: RosterRow) => asArray(resultsQuery.data)
    .find((item) => Number(item.registrationId) === row.registrationId);
  const resultStatusFor = (row: RosterRow) => String(resultFor(row)?.status ?? row.resultStatus ?? 'DRAFT').toUpperCase();
  const isLocked = (row: RosterRow) => ['SUBMITTED', 'APPROVED', 'PUBLISHED', 'LOCKED'].includes(resultStatusFor(row));
  const resultLockUnavailable = mode === 'teacher'
    ? rosterQuery.isPending || rosterQuery.isError
    : resultsQuery.isPending || resultsQuery.isError;
  const resultLockError = mode === 'teacher' ? rosterQuery.isError : resultsQuery.isError;
  const downloadPdf = async () => {
    try {
      const path = studentId ? apiEndpoints.academic.assessment.adminTranscriptPdf(Number(studentId)) : apiEndpoints.academic.assessment.studentTranscriptPdf;
      const response = await apiDataClient.get<Blob>(path, { responseType: 'blob' });
      const objectUrl = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `transcript-${studentId || 'unofficial'}.pdf`;
      link.click();
      URL.revokeObjectURL(objectUrl);
      setNotice('Transcript PDF downloaded.');
    } catch (error) {
      setNotice(getApiErrorMessage(error, 'Transcript PDF could not be downloaded.'));
    }
  };

  if (mode === 'transcripts') return <div className="space-y-4">
    <header><h2 className="text-xl font-bold">Transcript, degree audit &amp; graduation eligibility</h2><p className="text-sm text-slate-600">Load published academic records and the backend degree audit for a student.</p></header>
    <div className="flex flex-wrap gap-2"><label className="text-sm">Student ID<input className={`ml-2 ${fieldClass}`} aria-label="Transcript student ID" type="number" min="1" value={studentId} onChange={(event) => setStudentId(event.target.value)} /></label><button type="button" className={buttonClass} disabled={!Number(studentId)} onClick={() => void downloadPdf()}>Download PDF</button></div>
    {notice && <p role="status">{notice}</p>}
    {transcript.isError && <ErrorMessage error={transcript.error} fallback="Transcript could not be loaded." />}
    {audit.isError && <ErrorMessage error={audit.error} fallback="Degree audit could not be loaded." />}
    {audit.data && <section className="rounded-xl border bg-white p-4"><h3 className="font-semibold">Degree audit</h3><p className="mt-2">Eligibility: <strong>{audit.data.isEligibleForGraduation || audit.data.eligible ? 'Eligible' : 'Not eligible'}</strong></p><p>Academic standing: {String(audit.data.academicStanding ?? 'Not available')}</p><p>CGPA: {String(audit.data.currentCgpa ?? '—')} / minimum {String(audit.data.minGraduationCgpa ?? '—')}</p><p>Credits earned: {String(audit.data.totalCreditsEarned ?? '—')} / {String(audit.data.requiredCredits ?? '—')}</p><h4 className="mt-3 font-semibold">Missing core courses</h4><ul>{asArray(audit.data.missingCoreCourses as Array<Record<string, unknown>> | undefined).map((course, index) => <li key={`${course.courseId}-${index}`}>{String(course.code ?? course.courseCode)} — {String(course.name ?? course.courseName)}</li>)}</ul><h4 className="mt-3 font-semibold">Unmet prerequisites</h4><ul>{asArray(audit.data.unmetPrerequisites as Array<Record<string, unknown>> | undefined).map((item, index) => <li key={`${item.courseId}-${index}`}>{String(item.courseCode)} requires {String(item.prerequisiteCourseCode)}: {String(item.reason)}</li>)}</ul>{!asArray(audit.data.missingCoreCourses as Array<unknown> | undefined).length && !asArray(audit.data.unmetPrerequisites as Array<unknown> | undefined).length && <p className="text-sm text-slate-600">No missing core courses or unmet prerequisites.</p>}</section>}
    {transcript.data && <section className="rounded-xl border bg-white p-4"><h3 className="font-semibold">Published transcript</h3><TranscriptRows transcript={transcript.data} /></section>}
  </div>;

  if (mode === 'approval') return <div className="space-y-4">
    <header><h2 className="text-xl font-bold">Result approval &amp; amendments</h2><p className="text-sm text-slate-600">Review API statuses, compiler and submitter attribution, and backend approval decisions.</p></header>
    <label className="text-sm">Section ID<input aria-label="Approval section ID" className={`ml-2 ${fieldClass}`} type="number" value={sectionId} onChange={(event) => setSectionId(event.target.value)} /></label>
    {notice && <p role="status" className="rounded-lg border p-3 text-sm">{notice}</p>}
    {resultsQuery.isError && <ErrorMessage error={resultsQuery.error} fallback="Result list could not be loaded." />}
    <section className="overflow-x-auto rounded-xl border bg-white p-4"><h3 className="font-semibold">Result queue</h3><table className="mt-3 w-full text-left text-sm"><thead><tr><th>Result</th><th>Status</th><th>Compiled by</th><th>Submitted by</th><th>Actions</th></tr></thead><tbody>{asArray(resultsQuery.data).map((row, index) => <tr key={String(row.id ?? index)} className="border-t"><td>{String(row.id ?? row.resultId ?? row.registrationId ?? '—')}</td><td>{String(row.status ?? 'DRAFT')}</td><td>{String(row.compiledBy ?? row.compiled_by ?? '—')}</td><td>{String(row.submittedBy ?? row.submitted_by ?? '—')}</td><td className="space-x-2">{row.id != null && <>{row.status === 'DRAFT' && <button className={buttonClass} onClick={() => transition.mutate({ resultId: Number(row.id), status: 'SUBMITTED' })}>Submit</button>}{row.status === 'SUBMITTED' && <button className={buttonClass} onClick={() => transition.mutate({ resultId: Number(row.id), status: 'APPROVED' })}>Approve</button>}{row.status === 'APPROVED' && <button className={buttonClass} onClick={() => transition.mutate({ resultId: Number(row.id), status: 'PUBLISHED' })}>Publish</button>}{row.status === 'PUBLISHED' && <button className={buttonClass} onClick={() => { setSelectedResult(row); setProposedMarks(String(row.totalMarks ?? row.total_marks ?? '')); }}>Request amendment</button>}</>}</td></tr>)}</tbody></table>{!resultsQuery.isPending && !asArray(resultsQuery.data).length && <p className="mt-2 text-sm text-slate-600">No result records returned for this section.</p>}</section>
    <section className="rounded-xl border bg-white p-4"><h3 className="font-semibold">Amendment approver queue</h3>{amendmentsQuery.isError && <ErrorMessage error={amendmentsQuery.error} fallback="Amendment queue could not be loaded." />}{asArray(amendmentsQuery.data).map((row, index) => <div key={String(row.id ?? index)} className="mt-2 flex flex-wrap items-center gap-2 border-t pt-2 text-sm"><span>Result {String(row.resultId ?? row.result_id)} · {String(row.originalTotalMarks ?? row.original_total_marks)} ({String(row.originalGrade ?? row.original_grade ?? '—')}) → {String(row.proposedTotalMarks ?? row.proposed_total_marks)} · {String(row.reason ?? '')}</span><input aria-label={`Amendment note ${String(row.id)}`} className={fieldClass} value={decisionNote} onChange={(event) => setDecisionNote(event.target.value)} placeholder="Decision note" /><button className={buttonClass} disabled={!decisionNote.trim()} onClick={() => decideAmendment.mutate({ id: Number(row.id), approve: true })}>Approve</button><button className={buttonClass} disabled={!decisionNote.trim()} onClick={() => decideAmendment.mutate({ id: Number(row.id), approve: false })}>Reject</button></div>)}</section>
    <section className="rounded-xl border bg-white p-4"><h3 className="font-semibold">Request result amendment</h3><p className="mt-1 text-sm text-slate-600">Choose a published result to review its before/after values and submit an amendment.</p>{selectedResult && <div className="mt-3 grid gap-2 sm:grid-cols-4"><p className="text-sm">Current total: {String(selectedResult.totalMarks ?? selectedResult.total_marks ?? '—')}</p><input aria-label="Proposed total marks" className={fieldClass} type="number" min="0" max="100" value={proposedMarks} onChange={(event) => setProposedMarks(event.target.value)} /><input aria-label="Amendment reason" className={fieldClass} value={amendmentReason} onChange={(event) => setAmendmentReason(event.target.value)} placeholder="Reason" /><button className={buttonClass} disabled={!amendmentReason.trim() || !proposedMarks} onClick={() => createAmendment.mutate()}>Submit amendment</button></div>}</section>
  </div>;

  return <div className="space-y-4">
    <header><h2 className="text-xl font-bold">{mode === 'teacher' ? 'Marks entry' : 'Assessment components & marks'}</h2><p className="text-sm text-slate-600">Assessment weights must total exactly 100%. Marks are available only during GRADING and lock after submission.</p></header>
    <div className="grid gap-2 sm:grid-cols-2"><label className="text-sm">Term<select aria-label="Assessment term" className={`${fieldClass} ml-2`} value={termId} onChange={(event) => setTermId(event.target.value)}><option value="">Select term</option>{terms.data?.items.map((term) => <option key={term.id} value={term.id}>{term.name} · {term.status}</option>)}</select></label><label className="text-sm">Section<select aria-label="Assessment section" className={`${fieldClass} ml-2`} value={sectionId} onChange={(event) => setSectionId(event.target.value)}><option value="">Select section</option>{sections.data?.map((row) => <option key={row.id ?? row.sectionId} value={row.id ?? row.sectionId}>{row.courseCode ?? row.courseTitle ?? 'Section'} · {row.sectionCode ?? row.section_code ?? row.sectionId}</option>)}</select></label></div>
    {terms.isError && <ErrorMessage error={terms.error} fallback="Terms could not be loaded." />}
    {sections.isError && <ErrorMessage error={sections.error} fallback="Sections could not be loaded." />}
    {sectionId && !gradingOpen && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">Marks editing and compilation are disabled: the selected term is not in GRADING status.</p>}
    {notice && <p role="status" className="rounded-lg border p-3 text-sm">{notice}</p>}
    {componentsQuery.isError && <ErrorMessage error={componentsQuery.error} fallback="Assessment components could not be loaded." />}
    {mode === 'marks' && resultsQuery.isError && <ErrorMessage error={resultsQuery.error} fallback="Result lock status could not be loaded; marks are disabled." />}
    {mode === 'marks' && <section className="rounded-xl border bg-white p-4"><h3 className="font-semibold">Add assessment component</h3><div className="mt-3 grid gap-2 sm:grid-cols-5"><select aria-label="Component type" className={fieldClass} value={componentForm.type} onChange={(event) => setComponentForm({ ...componentForm, type: event.target.value })}>{['QUIZ', 'ASSIGNMENT', 'MIDTERM', 'FINAL', 'LAB', 'OTHER'].map((type) => <option key={type}>{type}</option>)}</select><input aria-label="Component title" className={fieldClass} placeholder="Title" value={componentForm.title} onChange={(event) => setComponentForm({ ...componentForm, title: event.target.value })} /><input aria-label="Maximum marks" className={fieldClass} type="number" min="0.01" value={componentForm.maxMarks} onChange={(event) => setComponentForm({ ...componentForm, maxMarks: event.target.value })} /><input aria-label="Component weight" className={fieldClass} type="number" min="0.01" max="100" value={componentForm.weightPercent} onChange={(event) => setComponentForm({ ...componentForm, weightPercent: event.target.value })} /><button className={buttonClass} disabled={!sectionId || !componentForm.title.trim() || !gradingOpen || saveComponent.isPending} onClick={() => saveComponent.mutate()}>Add component</button></div></section>}
    {mode === 'marks' && components.length > 0 && <section className="overflow-x-auto rounded-xl border bg-white p-4"><h3 className="font-semibold">Edit component weights and marks</h3><table className="mt-2 w-full text-left text-sm"><thead><tr><th>Type</th><th>Title</th><th>Maximum marks</th><th>Weight (%)</th><th /></tr></thead><tbody>{components.map((component) => { const values = componentEdits[component.id] ?? { type: componentType(component), title: component.title, maxMarks: String(componentMaximum(component)), weightPercent: String(componentWeight(component)) }; return <tr key={component.id} className="border-t"><td><select aria-label={`${component.title} type`} className={fieldClass} value={values.type} onChange={(event) => setComponentEdits({ ...componentEdits, [component.id]: { ...values, type: event.target.value } })}>{['QUIZ', 'ASSIGNMENT', 'MIDTERM', 'FINAL', 'LAB', 'OTHER'].map((type) => <option key={type}>{type}</option>)}</select></td><td><input aria-label={`${component.title} title`} className={fieldClass} value={values.title} onChange={(event) => setComponentEdits({ ...componentEdits, [component.id]: { ...values, title: event.target.value } })} /></td><td><input aria-label={`${component.title} maximum marks`} className={`${fieldClass} w-24`} type="number" min="0.01" value={values.maxMarks} onChange={(event) => setComponentEdits({ ...componentEdits, [component.id]: { ...values, maxMarks: event.target.value } })} /></td><td><input aria-label={`${component.title} weight`} className={`${fieldClass} w-24`} type="number" min="0.01" max="100" value={values.weightPercent} onChange={(event) => setComponentEdits({ ...componentEdits, [component.id]: { ...values, weightPercent: event.target.value } })} /></td><td><button className={buttonClass} disabled={!gradingOpen || updateComponent.isPending} onClick={() => updateComponent.mutate({ id: component.id, values })}>Save</button></td></tr>; })}</tbody></table></section>}
    {mode === 'marks' && <section className="rounded-xl border bg-white p-4"><h3 className="font-semibold">Import marks from CSV</h3><div className="mt-3 flex flex-wrap gap-2"><select aria-label="Import component" className={fieldClass} value={importComponentId} onChange={(event) => { setImportComponentId(event.target.value); setImportReport(null); }}><option value="">Select component</option>{components.map((component) => <option key={component.id} value={component.id}>{component.title}</option>)}</select><input aria-label="Marks CSV file" className={fieldClass} type="file" accept=".csv,text/csv" onChange={(event) => { setImportFile(event.target.files?.[0] ?? null); setImportReport(null); }} /><button className={buttonClass} disabled={!importFile || !importComponentId || !gradingOpen || importMarks.isPending} onClick={() => importMarks.mutate(true)}>Dry run</button><button className={buttonClass} disabled={!importReport?.dryRun || importReport.errors.length > 0 || !gradingOpen || importMarks.isPending} onClick={() => importMarks.mutate(false)}>Confirm import</button></div>{importReport && <div role="status" className="mt-3 text-sm"><p>Rows: {importReport.totalRows} · valid: {importReport.validRows} · saved: {importReport.savedRows}</p>{importReport.errors.length > 0 && <table className="mt-2 w-full text-left"><thead><tr><th>Row</th><th>Identifier</th><th>Error</th></tr></thead><tbody>{importReport.errors.map((error, index) => <tr key={`${error.rowNumber}-${index}`}><td>{error.rowNumber}</td><td>{error.identifier}</td><td>{error.message}</td></tr>)}</tbody></table>}</div>}</section>}
    <section className="overflow-x-auto rounded-xl border bg-white p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Marks grid · weights <span aria-label="Running weight total">{visibleWeight}%</span></h3><span role="status" className={visibleWeight === 100 ? 'text-sm font-semibold text-emerald-700' : 'text-sm font-semibold text-rose-700'}>{visibleWeight === 100 ? 'Weights total 100%' : 'Weights must total 100%'}</span></div>{resultLockUnavailable && !resultLockError && sectionId && <p role="status" className="mt-2 text-sm text-slate-600">Checking result lock status; marks remain disabled.</p>}<table className="mt-3 w-full text-left text-sm"><thead><tr><th>Student</th><th>Registration ID</th><th>Result lock</th>{components.map((component) => <th key={component.id}>{component.title} ({componentWeight(component)}%)</th>)}</tr></thead><tbody>{(rosterQuery.data ?? []).map((row) => { const status = resultStatusFor(row); const locked = isLocked(row); return <tr key={row.registrationId} className="border-t"><td>{row.studentName ?? row.studentNumber ?? row.studentUserId}</td><td>{row.registrationId}</td><td>{locked ? `Locked · ${status}` : status === 'DRAFT' ? 'Editable · DRAFT' : status}</td>{components.map((component) => { const key = `${row.registrationId}-${component.id}`; const savedMark = row.assessmentMarks?.find((item) => item.componentId === component.id)?.marks ?? (Array.isArray(row.marks) ? row.marks.find((item) => item.componentId === component.id)?.marks : row.marks); const value = markDrafts[key] ?? (savedMark == null ? '' : String(savedMark)); return <td key={component.id}><input aria-label={`${row.studentName ?? row.studentUserId} ${component.title} marks`} className={`${fieldClass} w-24`} type="number" min="0" max={componentMaximum(component)} step="any" value={value} disabled={locked || !gradingOpen || resultLockUnavailable} onChange={(event) => setMarkDrafts({ ...markDrafts, [key]: event.target.value })} onBlur={() => { if (!value) return; const marks = Number(value); if (marks < 0 || marks > componentMaximum(component)) { setNotice(`Marks must be between 0 and ${componentMaximum(component)}.`); return; } saveMark.mutate({ componentId: component.id, row, marks }); }} /></td>; })}</tr>; })}</tbody></table>{rosterQuery.isError && <ErrorMessage error={rosterQuery.error} fallback="Section roster could not be loaded." />}{sectionId && !rosterQuery.isPending && !rosterQuery.isError && !(rosterQuery.data ?? []).length && <p className="mt-3 text-sm text-slate-600">No roster rows returned for this section.</p>}</section>
    {mode === 'marks' && <section className="flex flex-wrap items-center gap-3"><button className={buttonClass} disabled={!sectionId || !gradingOpen || totalWeight !== 100 || compile.isPending} onClick={() => compile.mutate()}>Compile draft results</button><p className="text-sm text-slate-600">Compilation remains blocked until component weights equal 100%.</p></section>}
    {compile.data && <section className="rounded-xl border bg-white p-4"><h3 className="font-semibold">Draft compilation preview</h3><table className="mt-2 w-full text-left text-sm"><thead><tr><th>Registration</th><th>Total</th><th>Grade</th><th>Points</th></tr></thead><tbody>{asArray(compile.data).map((row, index) => <tr key={String(row.id ?? row.registrationId ?? index)} className="border-t"><td>{String(row.registrationId ?? '—')}</td><td>{String(row.totalMarks ?? '—')}</td><td>{String(row.grade ?? '—')}</td><td>{String(row.gradePoints ?? '—')}</td></tr>)}</tbody></table></section>}
  </div>;
}

export function TeacherMarksEntry() {
  return <AssessmentResultsWorkspace mode="teacher" />;
}

function TranscriptRows({ transcript }: { transcript: Record<string, unknown> }) {
  const terms = asArray(transcript.terms as Array<Record<string, unknown>> | undefined);
  if (!terms.length) return <p className="mt-2 text-sm text-slate-600">No published transcript records are available.</p>;
  return <table className="mt-2 w-full text-left text-sm"><thead><tr><th>Term</th><th>Course</th><th>Credits</th><th>Marks</th><th>Grade</th><th>GPA / CGPA</th></tr></thead><tbody>{terms.map((row, index) => <tr key={`${row.semester_id}-${row.course_code}-${index}`} className="border-t"><td>{String(row.name ?? row.code ?? row.semester_id)}</td><td>{String(row.course_code)} · {String(row.course_name)}</td><td>{String(row.credits)}</td><td>{String(row.total_marks)}</td><td>{String(row.letter_grade)}</td><td>{String(row.term_gpa ?? '—')} / {String(row.cgpa ?? '—')}</td></tr>)}</tbody></table>;
}
