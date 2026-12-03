import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { ApiError } from '@/shared/api/errors';
import {
  cloneCurriculumVersion,
  createCurriculum,
  createCurriculumVersion,
  getCurriculumVersion,
  listCurriculaForProgram,
  listCurriculumVersions,
  curriculumClassifications,
  updateCurriculumCourseAllocation,
  updateCurriculumElectiveGroup,
  updateCurriculumVersion,
  validateCurriculumVersion,
  type CurriculumClassification,
  type CurriculumValidation,
  type CurriculumVersion,
} from '../api/curriculumApi';
import { getAcademicProgramOptions } from '../../structure/api/structureApi';

function requestError(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) return 'You do not have permission to manage curricula.';
  if (error instanceof ApiError && error.status === 409) return `${error.apiMessage} Reloaded data is required before retrying.`;
  return error instanceof Error ? error.message : 'The request could not be completed.';
}

function isCurriculumClassification(value: string): value is CurriculumClassification {
  return curriculumClassifications.some((classification) => classification === value);
}

function ValidationResults({ result }: { result: CurriculumValidation }) {
  const groupedErrors = useMemo(() => groupIssues(result.errors), [result.errors]);
  const groupedWarnings = useMemo(() => groupIssues(result.warnings), [result.warnings]);
  return (
    <div className="space-y-3">
      <p className={result.valid ? 'font-medium text-emerald-700' : 'font-medium text-rose-700'}>{result.valid ? 'Curriculum validation passed.' : 'Curriculum validation found errors.'}</p>
      <p className="text-sm">Total credits: {result.totalCredits}</p>
      {result.hec && <p className="text-sm">HEC rule: {result.hec.ruleCode ?? '—'} · {result.hec.enforcementMode ?? 'advisory'} · {result.hec.compliant ? 'Compliant' : 'Not compliant'}</p>}
      <IssueGroups title="Errors" groups={groupedErrors} />
      <IssueGroups title="Warnings" groups={groupedWarnings} />
    </div>
  );
}

function groupIssues(issues: CurriculumValidation['errors']): Array<[string, CurriculumValidation['errors']]> {
  const grouped = new Map<string, CurriculumValidation['errors']>();
  for (const issue of issues) grouped.set(issue.code, [...(grouped.get(issue.code) ?? []), issue]);
  return [...grouped.entries()];
}

function IssueGroups({ title, groups }: { title: string; groups: Array<[string, CurriculumValidation['errors']]> }) {
  return <section><h3 className="text-sm font-semibold">{title}</h3>{groups.length === 0 ? <p className="text-sm text-slate-500">None.</p> : groups.map(([code, issues]) => <div key={code} className="mt-2 rounded border p-2"><h4 className="text-xs font-semibold">{code}</h4><ul className="mt-1 list-disc pl-5 text-sm">{issues.map((issue, index) => <li key={`${code}-${index}`}>{issue.message}{issue.semesterNumber ? ` (semester ${issue.semesterNumber})` : ''}</li>)}</ul></div>)}</section>;
}

export function CurriculumWorkspacePage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const programId = Number(searchParams.get('programId')) || 0;
  const curriculumId = Number(searchParams.get('curriculumId')) || 0;
  const versionId = Number(searchParams.get('versionId')) || 0;
  const [curriculumForm, setCurriculumForm] = useState<{ code: string; name: string } | null>(null);
  const [versionForm, setVersionForm] = useState<{ versionNumber: string; name: string; effectiveFrom: string } | null>(null);
  const [cloneForm, setCloneForm] = useState<{ versionNumber: string; name: string } | null>(null);
  const [editForm, setEditForm] = useState<{ name: string; effectiveFrom: string; effectiveUntil: string } | null>(null);
  const [groupCreditDrafts, setGroupCreditDrafts] = useState<Record<number, string>>({});
  const [validation, setValidation] = useState<CurriculumValidation | null>(null);
  const [error, setError] = useState('');
  const programsQuery = useQuery({ queryKey: ['academic-outcome-programs'], queryFn: getAcademicProgramOptions });
  const curriculaQuery = useQuery({
    queryKey: ['academic-program-curricula', programId],
    queryFn: () => listCurriculaForProgram(programId),
    enabled: programId > 0,
  });
  const versionsQuery = useQuery({
    queryKey: ['academic-curriculum-versions', curriculumId],
    queryFn: () => listCurriculumVersions(curriculumId),
    enabled: curriculumId > 0,
  });
  const versionQuery = useQuery({
    queryKey: ['academic-curriculum-version', versionId],
    queryFn: () => getCurriculumVersion(versionId),
    enabled: versionId > 0,
  });
  const currentVersion = versionQuery.data;
  const selectedProgram = (programsQuery.data ?? []).find((program) => program.id === programId);
  const selectedCurriculum = (curriculaQuery.data ?? []).find((curriculum) => curriculum.id === curriculumId);
  const editable = currentVersion ? ['DRAFT', 'REJECTED'].includes(currentVersion.status) : false;
  const refreshCurriculum = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['academic-program-curricula', programId] }),
      queryClient.invalidateQueries({ queryKey: ['academic-curriculum-versions', curriculumId] }),
      queryClient.invalidateQueries({ queryKey: ['academic-curriculum-version', versionId] }),
    ]);
  };
  const updateClassificationMutation = useMutation({
    mutationFn: (input: { allocationId: number; classification: CurriculumClassification }) =>
      updateCurriculumCourseAllocation(input.allocationId, { classification: input.classification }),
    onSuccess: async () => {
      setError('');
      setValidation(null);
      await refreshCurriculum();
    },
    onError: async (cause: unknown) => {
      setError(requestError(cause));
      if (cause instanceof ApiError && cause.status === 409) await refreshCurriculum();
    },
  });
  const updateGroupCreditsMutation = useMutation({
    mutationFn: (input: { groupId: number; requiredCredits: number }) =>
      updateCurriculumElectiveGroup(input.groupId, { requiredCredits: input.requiredCredits }),
    onSuccess: async (_result, input) => {
      setError('');
      setValidation(null);
      setGroupCreditDrafts((drafts) => {
        const next = { ...drafts };
        delete next[input.groupId];
        return next;
      });
      await refreshCurriculum();
    },
    onError: async (cause: unknown, input) => {
      setError(requestError(cause));
      if (cause instanceof ApiError && cause.status === 409) {
        setGroupCreditDrafts((drafts) => {
          const next = { ...drafts };
          delete next[input.groupId];
          return next;
        });
        await refreshCurriculum();
      }
    },
  });
  const createCurriculumMutation = useMutation({
    mutationFn: (input: { code: string; name: string }) => createCurriculum(programId, input),
    onSuccess: async (created) => {
      setCurriculumForm(null);
      setError('');
      setSearchParams({ programId: String(programId), curriculumId: String(created.id) });
      await queryClient.invalidateQueries({ queryKey: ['academic-program-curricula', programId] });
    },
    onError: (cause: unknown) => setError(requestError(cause)),
  });
  const createVersionMutation = useMutation({
    mutationFn: (input: { versionNumber: number; name: string; effectiveFrom: string }) => createCurriculumVersion(curriculumId, input),
    onSuccess: async (created) => {
      setVersionForm(null);
      setError('');
      setSearchParams({ programId: String(programId), curriculumId: String(curriculumId), versionId: String(created.id) });
      await queryClient.invalidateQueries({ queryKey: ['academic-curriculum-versions', curriculumId] });
    },
    onError: (cause: unknown) => setError(requestError(cause)),
  });
  const updateVersionMutation = useMutation({
    mutationFn: (input: { version: CurriculumVersion; values: { name: string; effectiveFrom: string; effectiveUntil: string } }) =>
      updateCurriculumVersion(input.version.id, {
        name: input.values.name,
        effectiveFrom: input.values.effectiveFrom,
        effectiveUntil: input.values.effectiveUntil || null,
        expectedVersion: input.version.version,
      }),
    onSuccess: async () => {
      setError('');
      setValidation(null);
      await refreshCurriculum();
    },
    onError: async (cause: unknown) => {
      setError(requestError(cause));
      if (cause instanceof ApiError && cause.status === 409) await refreshCurriculum();
    },
  });
  const cloneMutation = useMutation({
    mutationFn: (input: { versionNumber: number; name: string }) => cloneCurriculumVersion(versionId, {
      versionNumber: input.versionNumber,
      name: input.name.trim() || undefined,
      changeSummary: `Cloned from version ${currentVersion?.versionNumber ?? ''}`,
    }),
    onSuccess: async (created) => {
      setError('');
      setCloneForm(null);
      setSearchParams({ programId: String(programId), curriculumId: String(curriculumId), versionId: String(created.id) });
      await queryClient.invalidateQueries({ queryKey: ['academic-curriculum-versions', curriculumId] });
    },
    onError: (cause: unknown) => setError(requestError(cause)),
  });
  const validateMutation = useMutation({
    mutationFn: validateCurriculumVersion,
    onSuccess: (result) => { setValidation(result); setError(''); },
    onError: (cause: unknown) => setError(requestError(cause)),
  });

  useEffect(() => {
    if (versionsQuery.data?.length && !versionId) {
      const newest = versionsQuery.data[0];
      setSearchParams({ programId: String(programId), curriculumId: String(curriculumId), versionId: String(newest.id) });
    }
  }, [curriculumId, programId, setSearchParams, versionId, versionsQuery.data]);

  useEffect(() => {
    if (!currentVersion) return;
    setGroupCreditDrafts({});
    setEditForm({
      name: currentVersion.name,
      effectiveFrom: currentVersion.effectiveFrom,
      effectiveUntil: currentVersion.effectiveUntil ?? '',
    });
  }, [currentVersion]);

  function chooseProgram(value: string) {
    const nextProgramId = Number(value);
    setValidation(null);
    setError('');
    setSearchParams(nextProgramId ? { programId: String(nextProgramId) } : {});
  }

  function chooseCurriculum(value: string) {
    const nextCurriculumId = Number(value);
    setValidation(null);
    setError('');
    setSearchParams(nextCurriculumId ? { programId: String(programId), curriculumId: String(nextCurriculumId) } : { programId: String(programId) });
  }

  function submitCurriculum(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!curriculumForm || !programId) return;
    createCurriculumMutation.mutate({ code: curriculumForm.code.trim(), name: curriculumForm.name.trim() });
  }

  function submitVersion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!versionForm || !curriculumId) return;
    const versionNumber = Number(versionForm.versionNumber);
    if (!Number.isInteger(versionNumber) || versionNumber < 1 || !versionForm.name.trim() || !versionForm.effectiveFrom) {
      setError('Version number, name, and effective start date are required.');
      return;
    }
    createVersionMutation.mutate({ versionNumber, name: versionForm.name.trim(), effectiveFrom: versionForm.effectiveFrom });
  }

  function submitClone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cloneForm || !versionId) return;
    const versionNumber = Number(cloneForm.versionNumber);
    if (!Number.isInteger(versionNumber) || versionNumber < 1) {
      setError('Enter a positive version number for the new draft.');
      return;
    }
    cloneMutation.mutate({ versionNumber, name: cloneForm.name });
  }

  function saveVersion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentVersion || !editForm || !editable) return;
    if (!editForm.name.trim() || !editForm.effectiveFrom) {
      setError('Version name and effective start date are required.');
      return;
    }
    updateVersionMutation.mutate({ version: currentVersion, values: editForm });
  }

  function saveGroupCredits(groupId: number, currentCredits: number) {
    const rawValue = groupCreditDrafts[groupId];
    if (rawValue === undefined) return;
    const requiredCredits = Number(rawValue);
    if (!Number.isInteger(requiredCredits) || requiredCredits < 0 || requiredCredits > 300) {
      setError('Required credits must be a whole number between 0 and 300.');
      return;
    }
    if (requiredCredits === currentCredits) {
      setGroupCreditDrafts((drafts) => {
        const next = { ...drafts };
        delete next[groupId];
        return next;
      });
      return;
    }
    updateGroupCreditsMutation.mutate({ groupId, requiredCredits });
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Curriculum Workspace" subtitle="Manage curriculum versions, validate rules, and clone revisions using the live curriculum API." />
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {(programsQuery.isPending) && <p role="status">Loading programs…</p>}
      {programsQuery.isError && <p role="alert" className="text-sm text-rose-700">{requestError(programsQuery.error)}</p>}
      <section className="grid gap-3 rounded-xl border bg-white p-4 md:grid-cols-[1fr_1fr_auto]">
        <label className="text-sm">Program
          <select className="mt-1 h-10 w-full rounded-md border px-3" value={programId || ''} onChange={(event) => chooseProgram(event.target.value)}>
            <option value="">Select program</option>{(programsQuery.data ?? []).map((program) => <option key={program.id} value={program.id}>{program.code} · {program.name}</option>)}
          </select>
        </label>
        <label className="text-sm">Curriculum
          <select className="mt-1 h-10 w-full rounded-md border px-3" value={curriculumId || ''} disabled={!programId} onChange={(event) => chooseCurriculum(event.target.value)}>
            <option value="">Select curriculum</option>{(curriculaQuery.data ?? []).map((curriculum) => <option key={curriculum.id} value={curriculum.id}>{curriculum.code} · {curriculum.name}</option>)}
          </select>
        </label>
        <Button className="self-end" disabled={!programId} onClick={() => setCurriculumForm({ code: '', name: '' })}>New curriculum</Button>
      </section>
      {curriculumForm && <form onSubmit={submitCurriculum} className="grid gap-3 rounded-xl border bg-white p-4 md:grid-cols-[1fr_2fr_auto_auto]">
        <label className="text-sm">Code<Input required maxLength={50} value={curriculumForm.code} onChange={(event) => setCurriculumForm({ ...curriculumForm, code: event.target.value })} /></label>
        <label className="text-sm">Name<Input required maxLength={180} value={curriculumForm.name} onChange={(event) => setCurriculumForm({ ...curriculumForm, name: event.target.value })} /></label>
        <Button type="submit" className="self-end" disabled={createCurriculumMutation.isPending}>Create</Button><Button type="button" className="self-end" variant="outline" onClick={() => setCurriculumForm(null)}>Cancel</Button>
      </form>}
      {programId > 0 && curriculaQuery.isPending && <p role="status">Loading curricula…</p>}
      {curriculaQuery.isError && <p role="alert" className="text-sm text-rose-700">{requestError(curriculaQuery.error)}</p>}
      {programId > 0 && !curriculaQuery.isPending && !curriculaQuery.isError && (curriculaQuery.data ?? []).length === 0 && <p className="rounded-xl border bg-white p-6 text-center text-slate-500">No curricula for {selectedProgram?.name ?? 'this program'} yet.</p>}
      {curriculumId > 0 && (
        <section className="space-y-4 rounded-xl border bg-white p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-xs text-slate-500">{selectedProgram?.name ?? 'Program'} / {selectedCurriculum?.name ?? 'Curriculum'}</p><h2 className="text-lg font-semibold">Versions</h2></div>
            <Button disabled={!curriculumId} onClick={() => setVersionForm({ versionNumber: '', name: '', effectiveFrom: '' })}>New version</Button>
          </div>
          {versionsQuery.isPending && <p role="status">Loading versions…</p>}
          {versionsQuery.isError && <p role="alert" className="text-sm text-rose-700">{requestError(versionsQuery.error)}</p>}
          <div className="flex flex-wrap gap-2">{(versionsQuery.data ?? []).map((version) => <Button key={version.id} variant={version.id === versionId ? 'default' : 'outline'} onClick={() => setSearchParams({ programId: String(programId), curriculumId: String(curriculumId), versionId: String(version.id) })}>v{version.versionNumber} · {version.status}</Button>)}</div>
          {versionForm && <form onSubmit={submitVersion} className="grid gap-3 rounded-lg bg-slate-50 p-3 md:grid-cols-[120px_1fr_1fr_auto_auto]">
            <label className="text-sm">Version<Input type="number" min={1} required value={versionForm.versionNumber} onChange={(event) => setVersionForm({ ...versionForm, versionNumber: event.target.value })} /></label>
            <label className="text-sm">Name<Input required maxLength={180} value={versionForm.name} onChange={(event) => setVersionForm({ ...versionForm, name: event.target.value })} /></label>
            <label className="text-sm">Effective from<Input type="date" required value={versionForm.effectiveFrom} onChange={(event) => setVersionForm({ ...versionForm, effectiveFrom: event.target.value })} /></label>
            <Button type="submit" className="self-end" disabled={createVersionMutation.isPending}>Create version</Button><Button type="button" className="self-end" variant="outline" onClick={() => setVersionForm(null)}>Cancel</Button>
          </form>}
        </section>
      )}
      {versionId > 0 && (
        <section className="space-y-4 rounded-xl border bg-white p-4">
          {versionQuery.isPending && <p role="status">Loading curriculum version…</p>}
          {versionQuery.isError && <p role="alert" className="text-sm text-rose-700">{requestError(versionQuery.error)}</p>}
          {currentVersion && <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-lg font-semibold">{currentVersion.name}</h2><p className="text-sm text-slate-500">Version {currentVersion.versionNumber} · {currentVersion.status} · data version {currentVersion.version}</p></div>
              <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={validateMutation.isPending} onClick={() => validateMutation.mutate(currentVersion.id)}>{validateMutation.isPending ? 'Validating…' : 'Validate'}</Button><Button variant="outline" disabled={cloneMutation.isPending} onClick={() => setCloneForm({ versionNumber: String(currentVersion.versionNumber + 1), name: `${currentVersion.name} (copy)` })}>Clone to new version</Button></div>
            </div>
            {cloneForm && <form onSubmit={submitClone} className="grid gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3 md:grid-cols-[140px_1fr_auto_auto]">
              <p className="md:col-span-4 text-sm font-medium">Confirm cloning this curriculum into a new draft.</p>
              <label className="text-sm">New version number<Input required type="number" min={1} value={cloneForm.versionNumber} onChange={(event) => setCloneForm({ ...cloneForm, versionNumber: event.target.value })} /></label>
              <label className="text-sm">Draft name<Input maxLength={180} value={cloneForm.name} onChange={(event) => setCloneForm({ ...cloneForm, name: event.target.value })} /></label>
              <Button type="submit" className="self-end" disabled={cloneMutation.isPending}>Create draft and open it</Button><Button type="button" className="self-end" variant="outline" onClick={() => setCloneForm(null)}>Cancel</Button>
            </form>}
            <form onSubmit={saveVersion} className="grid gap-3 rounded-lg bg-slate-50 p-3 md:grid-cols-[1fr_1fr_1fr_auto]">
              <label className="text-sm">Version name<Input required disabled={!editable} value={editForm?.name ?? ''} onChange={(event) => setEditForm((current) => current ? { ...current, name: event.target.value } : current)} /></label>
              <label className="text-sm">Effective from<Input required type="date" disabled={!editable} value={editForm?.effectiveFrom ?? ''} onChange={(event) => setEditForm((current) => current ? { ...current, effectiveFrom: event.target.value } : current)} /></label>
              <label className="text-sm">Effective until<Input type="date" disabled={!editable} value={editForm?.effectiveUntil ?? ''} onChange={(event) => setEditForm((current) => current ? { ...current, effectiveUntil: event.target.value } : current)} /></label>
              <Button type="submit" className="self-end" disabled={!editable || updateVersionMutation.isPending}>Save version (expectedVersion)</Button>
              {!editable && <p className="md:col-span-4 text-sm text-slate-600">Approved, published, or otherwise reviewed versions are frozen. Clone to a draft to make changes.</p>}
            </form>
            {validation && <div className="rounded-lg border p-3"><h3 className="mb-2 font-semibold">Validation by rule</h3><ValidationResults result={validation} /></div>}
            <div className="space-y-3">
              {(currentVersion.semesters ?? []).map((semester) => <article key={semester.id} className="rounded-lg border p-3">
                <h3 className="font-semibold">Semester {semester.semesterNumber}: {semester.name}</h3>
                <p className="text-sm text-slate-500">Credits {semester.minimumCredits}–{semester.maximumCredits}{semester.recommendedCredits == null ? '' : ` · recommended ${semester.recommendedCredits}`}</p>
                <div className="mt-3 grid gap-3 lg:grid-cols-2">
                  <div><h4 className="text-sm font-semibold">Course plan</h4>{semester.courses.map((course) => <div key={course.id} className="mt-2 grid gap-2 rounded bg-slate-50 p-2 text-sm sm:grid-cols-[1fr_1fr_100px]"><span>{course.course?.code ?? `Course ${course.courseId}`} · {course.course?.name ?? '—'}</span><select aria-label={`Classification for ${course.course?.code ?? course.courseId}`} className="h-9 rounded border px-2" disabled={!editable || updateClassificationMutation.isPending} value={course.classification} onChange={(event) => {
                    if (isCurriculumClassification(event.target.value)) {
                      updateClassificationMutation.mutate({ allocationId: course.id, classification: event.target.value });
                    }
                  }}><option value={course.classification}>{course.classification}</option>{curriculumClassifications.filter((classification) => classification !== course.classification).map((classification) => <option key={classification} value={classification}>{classification}</option>)}</select><span>{course.creditsOverride ?? course.course?.creditHours ?? '—'} credits</span></div>)}
                    {semester.courses.length === 0 && <p className="mt-2 text-sm text-slate-500">No course allocations.</p>}</div>
                  <div><h4 className="text-sm font-semibold">Elective groups</h4>{semester.electiveGroups.map((group) => <div key={group.id} className="mt-2 grid gap-2 rounded bg-slate-50 p-2 text-sm sm:grid-cols-[1fr_130px_120px_auto]"><span>{group.code} · {group.name}</span><label>Required credits<Input aria-label={`${group.name} required credits`} disabled={!editable} type="number" min={0} max={300} step={1} value={groupCreditDrafts[group.id] ?? group.requiredCredits} onChange={(event) => setGroupCreditDrafts((drafts) => ({ ...drafts, [group.id]: event.target.value }))} /></label><span>{group.minimumCourses}–{group.maximumCourses} courses</span><Button type="button" variant="outline" aria-label={`Save ${group.name} required credits`} disabled={!editable || updateGroupCreditsMutation.isPending || groupCreditDrafts[group.id] === undefined} onClick={() => saveGroupCredits(group.id, group.requiredCredits)}>Save credits</Button></div>)}
                    {semester.electiveGroups.length === 0 && <p className="mt-2 text-sm text-slate-500">No elective groups.</p>}</div>
                </div>
              </article>)}
              {currentVersion.semesters.length === 0 && <p className="rounded border p-6 text-center text-sm text-slate-500">No semesters in this version.</p>}
            </div>
          </>}
        </section>
      )}
    </div>
  );
}
