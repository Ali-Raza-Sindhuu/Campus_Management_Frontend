import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { ApiError } from '@/shared/api/errors';
import {
  archiveProgramLearningOutcome,
  createCourseOutcome,
  createProgramLearningOutcome,
  deleteCourseOutcome,
  getAcademicCourseOptions,
  getAcademicProgramOptions,
  getProgramCoverage,
  listCourseMappings,
  listCourseOutcomes,
  listProgramLearningOutcomes,
  replaceCourseMappings,
  updateCourseOutcome,
  updateProgramLearningOutcome,
  type CourseLearningOutcome,
  type ProgramLearningOutcome,
} from '../api/structureApi';

type CloForm = { code: string; description: string; position: string };
type PloForm = { code: string; title: string; description: string };
const emptyClo: CloForm = { code: '', description: '', position: '' };
const emptyPlo: PloForm = { code: '', title: '', description: '' };
const cellKey = (cloId: number, ploId: number) => `${cloId}:${ploId}`;

function requestError(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) return 'You do not have permission to manage learning outcomes and mappings.';
  return error instanceof Error ? error.message : 'The request could not be completed.';
}

export function OutcomesPage() {
  const queryClient = useQueryClient();
  const [programId, setProgramId] = useState(0);
  const [courseId, setCourseId] = useState(0);
  const [cloForm, setCloForm] = useState<CloForm | null>(null);
  const [editingClo, setEditingClo] = useState<CourseLearningOutcome | null>(null);
  const [ploForm, setPloForm] = useState<PloForm | null>(null);
  const [editingPlo, setEditingPlo] = useState<ProgramLearningOutcome | null>(null);
  const [matrix, setMatrix] = useState<Record<string, number>>({});
  const [forceArchivePlo, setForceArchivePlo] = useState<ProgramLearningOutcome | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const programsQuery = useQuery({ queryKey: ['academic-outcome-programs'], queryFn: getAcademicProgramOptions });
  const coursesQuery = useQuery({ queryKey: ['academic-outcome-courses'], queryFn: getAcademicCourseOptions });
  const closQuery = useQuery({
    queryKey: ['academic-course-outcomes', courseId],
    queryFn: () => listCourseOutcomes(courseId),
    enabled: courseId > 0,
  });
  const plosQuery = useQuery({
    queryKey: ['academic-program-plos', programId],
    queryFn: () => listProgramLearningOutcomes(programId),
    enabled: programId > 0,
  });
  const mappingsQuery = useQuery({
    queryKey: ['academic-course-mappings', courseId],
    queryFn: () => listCourseMappings(courseId),
    enabled: courseId > 0,
  });
  const coverageQuery = useQuery({
    queryKey: ['academic-program-outcome-coverage', programId],
    queryFn: () => getProgramCoverage(programId),
    enabled: programId > 0,
  });
  const clos = closQuery.data ?? [];
  const plos = (plosQuery.data ?? []).filter((plo) => plo.status === 'ACTIVE');
  const activeCourse = (coursesQuery.data ?? []).find((course) => course.id === courseId);
  const activeProgram = (programsQuery.data ?? []).find((program) => program.id === programId);
  const mappings = mappingsQuery.data ?? [];
  const selectedProgramMappings = mappings.filter((mapping) => mapping.programId === programId);
  const courseMutationKey = ['academic-course-outcomes', courseId];
  const refreshOutcomes = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: courseMutationKey }),
      queryClient.invalidateQueries({ queryKey: ['academic-program-outcome-coverage', programId] }),
      queryClient.invalidateQueries({ queryKey: ['academic-course-mappings', courseId] }),
    ]);
  };
  const addCloMutation = useMutation({
    mutationFn: (input: CloForm) => createCourseOutcome(courseId, {
      code: input.code.trim(),
      description: input.description.trim(),
      ...(input.position ? { position: Number(input.position) } : {}),
    }),
    onSuccess: async () => { setCloForm(null); setError(''); setNotice('Course learning outcome created.'); await refreshOutcomes(); },
    onError: (cause: unknown) => setError(requestError(cause)),
  });
  const editCloMutation = useMutation({
    mutationFn: (input: { id: number; values: CloForm }) => updateCourseOutcome(courseId, input.id, {
      code: input.values.code.trim(),
      description: input.values.description.trim(),
      ...(input.values.position ? { position: Number(input.values.position) } : {}),
    }),
    onSuccess: async () => { setEditingClo(null); setCloForm(null); setError(''); setNotice('Course learning outcome updated.'); await refreshOutcomes(); },
    onError: (cause: unknown) => setError(requestError(cause)),
  });
  const removeCloMutation = useMutation({
    mutationFn: (id: number) => deleteCourseOutcome(courseId, id),
    onSuccess: async () => { setError(''); setNotice('Course learning outcome deleted.'); await refreshOutcomes(); },
    onError: (cause: unknown) => setError(requestError(cause)),
  });
  const addPloMutation = useMutation({
    mutationFn: (input: PloForm) => createProgramLearningOutcome(programId, {
      code: input.code.trim(),
      title: input.title.trim(),
      description: input.description.trim() || null,
    }),
    onSuccess: async () => { setPloForm(null); setError(''); setNotice('Program learning outcome created.'); await queryClient.invalidateQueries({ queryKey: ['academic-program-plos', programId] }); await queryClient.invalidateQueries({ queryKey: ['academic-program-outcome-coverage', programId] }); },
    onError: (cause: unknown) => setError(requestError(cause)),
  });
  const editPloMutation = useMutation({
    mutationFn: (input: { row: ProgramLearningOutcome; values: PloForm }) => updateProgramLearningOutcome(
      programId,
      input.row.id,
      { code: input.values.code.trim(), title: input.values.title.trim(), description: input.values.description.trim() || null, expectedVersion: input.row.version },
    ),
    onSuccess: async () => { setPloForm(null); setEditingPlo(null); setError(''); setNotice('Program learning outcome updated.'); await queryClient.invalidateQueries({ queryKey: ['academic-program-plos', programId] }); await queryClient.invalidateQueries({ queryKey: ['academic-program-outcome-coverage', programId] }); },
    onError: async (cause: unknown) => {
      setError(cause instanceof ApiError && cause.status === 409 ? 'This PLO changed in another session. The latest data has been reloaded; review and retry.' : requestError(cause));
      await queryClient.invalidateQueries({ queryKey: ['academic-program-plos', programId] });
    },
  });
  const archivePloMutation = useMutation({
    mutationFn: (input: { plo: ProgramLearningOutcome; force: boolean }) => archiveProgramLearningOutcome(
      programId,
      input.plo.id,
      { expectedVersion: input.plo.version, force: input.force },
    ),
    onSuccess: async () => { setForceArchivePlo(null); setError(''); setNotice('Program learning outcome archived.'); await queryClient.invalidateQueries({ queryKey: ['academic-program-plos', programId] }); await queryClient.invalidateQueries({ queryKey: ['academic-program-outcome-coverage', programId] }); },
    onError: async (cause: unknown) => {
      if (cause instanceof ApiError && cause.status === 409 && /PLO has \d+ CLO mapping/.test(cause.message)) {
        setForceArchivePlo(archivePloMutation.variables?.plo ?? null);
        setError(`${cause.message} Confirm below to remove the mappings and archive this PLO.`);
      } else {
        setError(requestError(cause));
      }
      await queryClient.invalidateQueries({ queryKey: ['academic-program-plos', programId] });
    },
  });

  useEffect(() => {
    if (!mappingsQuery.data) {
      setMatrix({});
      return;
    }
    setMatrix(Object.fromEntries(
      mappingsQuery.data
        .filter((mapping) => mapping.programId === programId)
        .map((mapping) => [cellKey(mapping.cloId, mapping.ploId), mapping.level]),
    ));
  }, [mappingsQuery.data, programId]);

  const initialMatrix = useMemo(
    () => Object.fromEntries(selectedProgramMappings.map((mapping) => [cellKey(mapping.cloId, mapping.ploId), mapping.level])),
    [selectedProgramMappings],
  );
  const outcomeBusy = addCloMutation.isPending || editCloMutation.isPending || removeCloMutation.isPending;
  const ploBusy = addPloMutation.isPending || editPloMutation.isPending || archivePloMutation.isPending;

  async function saveMappings() {
    const save = [
      ...mappings.filter((mapping) => mapping.programId !== programId).map(({ cloId, ploId, level }) => ({ cloId, ploId, level })),
      ...Object.entries(matrix).flatMap(([key, level]) => {
      if (!level) return [];
      const [cloIdValue, ploIdValue] = key.split(':');
      return [{ cloId: Number(cloIdValue), ploId: Number(ploIdValue), level }];
      }),
    ];
    setError('');
    setNotice('');
    try {
      await replaceCourseMappings(courseId, save);
      setNotice('CLO/PLO mappings saved.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['academic-course-mappings', courseId] }),
        queryClient.invalidateQueries({ queryKey: ['academic-program-outcome-coverage', programId] }),
      ]);
    } catch (cause) {
      setMatrix(initialMatrix);
      setError(requestError(cause));
      if (cause instanceof ApiError && cause.status === 409) {
        await queryClient.invalidateQueries({ queryKey: ['academic-course-mappings', courseId] });
      }
    }
  }

  function submitClo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cloForm) return;
    setError('');
    if (editingClo) editCloMutation.mutate({ id: editingClo.id, values: cloForm });
    else addCloMutation.mutate(cloForm);
  }

  function submitPlo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ploForm) return;
    setError('');
    if (editingPlo) editPloMutation.mutate({ row: editingPlo, values: ploForm });
    else addPloMutation.mutate(ploForm);
  }

  function beginEditClo(clo: CourseLearningOutcome) {
    setEditingClo(clo);
    setCloForm({ code: clo.code, description: clo.description, position: String(clo.position) });
  }

  function beginEditPlo(plo: ProgramLearningOutcome) {
    setEditingPlo(plo);
    setPloForm({ code: plo.code, title: plo.title, description: plo.description ?? '' });
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Course Outcomes & PLO Mapping" subtitle="Manage course learning outcomes, program outcomes, CLO/PLO coverage, and the course mapping matrix." />
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}{forceArchivePlo && <Button className="ml-3" size="sm" variant="outline" disabled={archivePloMutation.isPending} onClick={() => archivePloMutation.mutate({ plo: forceArchivePlo, force: true })}>Remove mappings and archive</Button>}</div>}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {(programsQuery.isPending || coursesQuery.isPending) && <p role="status">Loading programs and courses…</p>}
      {(programsQuery.isError || coursesQuery.isError) && <p role="alert" className="text-sm text-rose-700">{requestError(programsQuery.error ?? coursesQuery.error)}</p>}
      <div className="grid gap-3 rounded-xl border bg-white p-4 md:grid-cols-2">
        <label className="text-sm">Program
          <select className="mt-1 h-10 w-full rounded-md border px-3" value={programId || ''} onChange={(event) => { setProgramId(Number(event.target.value)); setPloForm(null); setEditingPlo(null); }}>
            <option value="">Select program</option>{(programsQuery.data ?? []).map((program) => <option key={program.id} value={program.id}>{program.code} · {program.name}</option>)}
          </select>
        </label>
        <label className="text-sm">Course
          <select className="mt-1 h-10 w-full rounded-md border px-3" value={courseId || ''} onChange={(event) => { setCourseId(Number(event.target.value)); setCloForm(null); setEditingClo(null); }}>
            <option value="">Select course</option>{(coursesQuery.data ?? []).map((course) => <option key={course.id} value={course.id}>{course.label}</option>)}
          </select>
        </label>
      </div>
      <section className="rounded-xl border bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-3"><div><h2 className="font-semibold">Course learning outcomes</h2><p className="text-sm text-slate-500">{activeCourse?.label ?? 'Select a course to manage CLOs.'}</p></div><Button disabled={!courseId} onClick={() => { setEditingClo(null); setCloForm({ ...emptyClo }); }}>Add CLO</Button></div>
        {closQuery.isPending && courseId > 0 && <p role="status">Loading CLOs…</p>}
        {closQuery.isError && <p role="alert" className="text-sm text-rose-700">{requestError(closQuery.error)}</p>}
        {cloForm && courseId > 0 && <form onSubmit={submitClo} className="mb-4 grid gap-2 rounded-lg bg-slate-50 p-3 md:grid-cols-[120px_1fr_120px_auto_auto]">
          <label className="text-sm">Code<Input required maxLength={30} value={cloForm.code} onChange={(event) => setCloForm({ ...cloForm, code: event.target.value })} /></label>
          <label className="text-sm">Outcome<input required maxLength={5000} className="mt-1 h-10 w-full rounded-md border px-3" value={cloForm.description} onChange={(event) => setCloForm({ ...cloForm, description: event.target.value })} /></label>
          <label className="text-sm">Position<Input type="number" min={1} max={1000} value={cloForm.position} onChange={(event) => setCloForm({ ...cloForm, position: event.target.value })} /></label>
          <Button type="submit" className="self-end" disabled={outcomeBusy}>{editingClo ? 'Save CLO' : 'Create CLO'}</Button>
          <Button type="button" className="self-end" variant="outline" onClick={() => { setCloForm(null); setEditingClo(null); }}>Cancel</Button>
        </form>}
        {courseId > 0 && !closQuery.isPending && !closQuery.isError && <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b text-xs uppercase text-slate-500"><th className="p-2">Code</th><th className="p-2">Outcome</th><th className="p-2">Position</th><th /></tr></thead><tbody>
          {clos.map((clo) => <tr key={clo.id} className="border-b last:border-0"><td className="p-2 font-mono">{clo.code}</td><td className="p-2">{clo.description}</td><td className="p-2">{clo.position}</td><td className="p-2 text-right"><Button variant="outline" size="sm" onClick={() => beginEditClo(clo)}>Edit</Button><Button variant="outline" size="sm" className="ml-2" disabled={outcomeBusy} onClick={() => { if (window.confirm(`Delete ${clo.code}?`)) removeCloMutation.mutate(clo.id); }}>Delete</Button></td></tr>)}
          {clos.length === 0 && <tr><td className="p-6 text-center text-slate-500" colSpan={4}>No learning outcomes for this course.</td></tr>}
        </tbody></table></div>}
      </section>
      <section className="rounded-xl border bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-3"><div><h2 className="font-semibold">Program learning outcomes</h2><p className="text-sm text-slate-500">{activeProgram?.code ?? 'Select a program to manage PLOs.'}</p></div><Button disabled={!programId} onClick={() => { setEditingPlo(null); setPloForm({ ...emptyPlo }); }}>Add PLO</Button></div>
        {plosQuery.isPending && programId > 0 && <p role="status">Loading PLOs…</p>}
        {plosQuery.isError && <p role="alert" className="text-sm text-rose-700">{requestError(plosQuery.error)}</p>}
        {ploForm && programId > 0 && <form onSubmit={submitPlo} className="mb-4 grid gap-2 rounded-lg bg-slate-50 p-3 md:grid-cols-[120px_1fr_1fr_auto_auto]">
          <label className="text-sm">Code<Input required minLength={2} maxLength={40} value={ploForm.code} onChange={(event) => setPloForm({ ...ploForm, code: event.target.value })} /></label>
          <label className="text-sm">Title<Input required minLength={2} maxLength={180} value={ploForm.title} onChange={(event) => setPloForm({ ...ploForm, title: event.target.value })} /></label>
          <label className="text-sm">Description<Input maxLength={5000} value={ploForm.description} onChange={(event) => setPloForm({ ...ploForm, description: event.target.value })} /></label>
          <Button type="submit" className="self-end" disabled={ploBusy}>{editingPlo ? 'Save PLO' : 'Create PLO'}</Button>
          <Button type="button" className="self-end" variant="outline" onClick={() => { setPloForm(null); setEditingPlo(null); }}>Cancel</Button>
        </form>}
        {programId > 0 && !plosQuery.isPending && !plosQuery.isError && <ul className="divide-y">
          {plos.map((plo) => <li key={plo.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><span><b className="mr-2 font-mono">{plo.code}</b>{plo.title}</span><span className="flex gap-2"><Button variant="outline" size="sm" onClick={() => beginEditPlo(plo)}>Edit</Button><Button variant="outline" size="sm" disabled={ploBusy} onClick={() => { if (window.confirm(`Archive ${plo.code}?`)) archivePloMutation.mutate({ plo, force: false }); }}>Archive</Button></span></li>)}
          {plos.length === 0 && <li className="py-6 text-center text-slate-500">No active PLOs for this program.</li>}
        </ul>}
      </section>
      <section className="rounded-xl border bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">CLO × PLO mapping matrix</h2><p className="text-sm text-slate-500">Click a cell to cycle through unmapped and levels 1–3.</p></div><Button disabled={!courseId || !programId || mappingsQuery.isPending || !clos.length || !plos.length} onClick={() => void saveMappings()}>Save mappings</Button></div>
        {mappingsQuery.isPending && courseId > 0 && <p role="status">Loading mappings…</p>}
        {mappingsQuery.isError && <p role="alert" className="text-sm text-rose-700">{requestError(mappingsQuery.error)}</p>}
        {courseId > 0 && programId > 0 && !mappingsQuery.isPending && !mappingsQuery.isError && <div className="overflow-x-auto"><table className="w-full border-collapse text-sm"><thead><tr><th className="border p-2 text-left">CLO</th>{plos.map((plo) => <th key={plo.id} className="border p-2">{plo.code}</th>)}</tr></thead><tbody>
          {clos.map((clo) => <tr key={clo.id}><th className="border p-2 text-left"><span className="font-mono">{clo.code}</span><small className="block max-w-64 truncate font-normal text-slate-500">{clo.description}</small></th>{plos.map((plo) => {
            const key = cellKey(clo.id, plo.id);
            const level = matrix[key] ?? 0;
            return <td key={plo.id} className="border p-1 text-center"><button type="button" aria-label={`${clo.code} to ${plo.code}, level ${level || 'unmapped'}`} className="h-9 w-12 rounded border hover:bg-slate-50" onClick={() => setMatrix((current) => ({ ...current, [key]: (current[key] ?? 0) >= 3 ? 0 : (current[key] ?? 0) + 1 }))}>{level || '—'}</button></td>;
          })}</tr>)}
        </tbody></table></div>}
        {courseId > 0 && programId > 0 && !clos.length && !closQuery.isPending && <p className="py-4 text-sm text-slate-500">Add CLOs before mapping this course.</p>}
        {Object.keys(initialMatrix).length > 0 && <p className="mt-2 text-xs text-slate-500">Existing mappings are restored if bulk save fails.</p>}
      </section>
      <section className="rounded-xl border bg-white p-4">
        <h2 className="font-semibold">Coverage report</h2>
        {coverageQuery.isPending && programId > 0 && <p role="status" className="mt-2">Loading coverage…</p>}
        {coverageQuery.isError && <p role="alert" className="mt-2 text-sm text-rose-700">{requestError(coverageQuery.error)}</p>}
        {programId > 0 && !coverageQuery.isPending && !coverageQuery.isError && <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div><h3 className="text-sm font-semibold">Unmapped PLOs</h3><ul className="mt-1 list-disc pl-5 text-sm">{coverageQuery.data.unmappedPlos.map((plo) => <li key={plo.id}>{plo.code} · {plo.title}</li>)}{coverageQuery.data.unmappedPlos.length === 0 && <li className="list-none text-slate-500">All PLOs have mappings.</li>}</ul></div>
          <div><h3 className="text-sm font-semibold">Courses with unmapped CLOs</h3><ul className="mt-1 list-disc pl-5 text-sm">{coverageQuery.data.unmappedCourses.map((course) => <li key={course.courseId}>{course.courseCode} · {course.unmappedCloCount} unmapped</li>)}{coverageQuery.data.unmappedCourses.length === 0 && <li className="list-none text-slate-500">All courses are covered.</li>}</ul></div>
        </div>}
      </section>
    </div>
  );
}
