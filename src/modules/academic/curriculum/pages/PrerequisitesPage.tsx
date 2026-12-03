import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { ApiError } from '@/shared/api/errors';
import {
  createPrerequisiteRelationship,
  deletePrerequisiteRelationship,
  getAcademicCourseOptions,
  getCourseDependents,
  getCoursePrerequisiteChain,
  getCoursePrerequisites,
  listPrerequisiteRelationships,
  type PrerequisiteInput,
  type PrerequisiteType,
} from '../../structure/api/structureApi';

type ChainNode = { courseId: number; code: string | null; title: string | null; prerequisites: ChainNode[] };
type ChainResult = { tree: ChainNode; flatList: Array<{ courseId: number; depth: number }> };

function isChainResult(value: unknown): value is ChainResult {
  return typeof value === 'object' && value !== null
    && 'tree' in value && typeof value.tree === 'object' && value.tree !== null
    && 'flatList' in value && Array.isArray(value.flatList);
}

function errorText(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) return 'You do not have permission to manage prerequisite relationships.';
  return error instanceof Error ? error.message : 'The request could not be completed.';
}

const emptyRelationship = (): PrerequisiteInput => ({
  courseId: 0,
  requiredCourseId: 0,
  type: 'prerequisite',
  minGrade: null,
  isActive: true,
});

export function PrerequisitesPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<PrerequisiteInput>(emptyRelationship);
  const [selectedCourseId, setSelectedCourseId] = useState(0);
  const [error, setError] = useState('');
  const coursesQuery = useQuery({ queryKey: ['academic-course-options'], queryFn: getAcademicCourseOptions });
  const relationshipsQuery = useQuery({
    queryKey: ['academic-prerequisite-relationships', selectedCourseId],
    queryFn: () => listPrerequisiteRelationships({
      page: 1,
      pageSize: 100,
      courseId: selectedCourseId || undefined,
    }),
  });
  const prerequisitesQuery = useQuery({
    queryKey: ['academic-course-prerequisites', selectedCourseId],
    queryFn: () => getCoursePrerequisites(selectedCourseId),
    enabled: selectedCourseId > 0,
  });
  const dependentsQuery = useQuery({
    queryKey: ['academic-course-dependents', selectedCourseId],
    queryFn: () => getCourseDependents(selectedCourseId),
    enabled: selectedCourseId > 0,
  });
  const chainQuery = useQuery({
    queryKey: ['academic-prerequisite-chain', selectedCourseId],
    queryFn: () => getCoursePrerequisiteChain(selectedCourseId),
    enabled: selectedCourseId > 0,
  });
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['academic-prerequisite-relationships'] }),
      queryClient.invalidateQueries({ queryKey: ['academic-course-prerequisites'] }),
      queryClient.invalidateQueries({ queryKey: ['academic-course-dependents'] }),
      queryClient.invalidateQueries({ queryKey: ['academic-prerequisite-chain'] }),
    ]);
  };
  const createMutation = useMutation({
    mutationFn: createPrerequisiteRelationship,
    onSuccess: async () => {
      setError('');
      setForm(emptyRelationship());
      await refresh();
    },
    onError: (cause: unknown) => setError(errorText(cause)),
  });
  const deleteMutation = useMutation({
    mutationFn: deletePrerequisiteRelationship,
    onSuccess: refresh,
    onError: (cause: unknown) => setError(errorText(cause)),
  });
  const courses = coursesQuery.data ?? [];
  const relationships = relationshipsQuery.data?.items ?? [];
  const chain = isChainResult(chainQuery.data) ? chainQuery.data : null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!form.courseId || !form.requiredCourseId) return setError('Select both courses.');
    if (form.courseId === form.requiredCourseId) return setError('A course cannot be related to itself.');
    createMutation.mutate({
      ...form,
      minGrade: form.type === 'prerequisite' ? form.minGrade?.trim() || null : null,
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Prerequisite Relationships" subtitle="Manage prerequisite, corequisite, and antirequisite rules using the academic API." />
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      <form onSubmit={submit} className="grid gap-3 rounded-xl border bg-white p-4 md:grid-cols-5">
        <label className="text-sm">Course
          <select required className="mt-1 h-10 w-full rounded-md border px-3" value={form.courseId || ''} onChange={(event) => setForm({ ...form, courseId: Number(event.target.value) })}>
            <option value="">Select course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.label}</option>)}
          </select>
        </label>
        <label className="text-sm">Related course
          <select required className="mt-1 h-10 w-full rounded-md border px-3" value={form.requiredCourseId || ''} onChange={(event) => setForm({ ...form, requiredCourseId: Number(event.target.value) })}>
            <option value="">Select related course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.label}</option>)}
          </select>
        </label>
        <label className="text-sm">Relationship
          <select className="mt-1 h-10 w-full rounded-md border px-3" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as PrerequisiteType })}>
            <option value="prerequisite">Prerequisite</option><option value="corequisite">Corequisite</option><option value="antirequisite">Antirequisite</option>
          </select>
        </label>
        <label className="text-sm">Minimum grade (prerequisite only)
          <Input disabled={form.type !== 'prerequisite'} value={form.minGrade ?? ''} onChange={(event) => setForm({ ...form, minGrade: event.target.value || null })} />
        </label>
        <div className="flex items-end"><Button type="submit" disabled={createMutation.isPending || coursesQuery.isError || courses.length === 0}>{createMutation.isPending ? 'Saving…' : 'Add relationship'}</Button></div>
      </form>
      {coursesQuery.isPending && <p role="status">Loading course references…</p>}
      {coursesQuery.isError && <p role="alert" className="text-sm text-rose-700">{errorText(coursesQuery.error)}</p>}
      <section className="rounded-xl border bg-white p-4">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="font-semibold">Relationships</h2><p className="text-sm text-slate-500">A cycle rejection from the backend includes the course-code chain.</p></div>
          <label className="text-sm">Filter by course
            <select className="mt-1 h-10 min-w-64 rounded-md border px-3" value={selectedCourseId || ''} onChange={(event) => setSelectedCourseId(Number(event.target.value))}>
              <option value="">All courses</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.label}</option>)}
            </select>
          </label>
        </div>
        {relationshipsQuery.isPending && <p role="status" className="py-6 text-center">Loading relationships…</p>}
        {relationshipsQuery.isError && <p role="alert" className="py-6 text-center text-rose-700">{errorText(relationshipsQuery.error)}</p>}
        {!relationshipsQuery.isPending && !relationshipsQuery.isError && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b text-xs uppercase text-slate-500"><th className="p-2">Course</th><th className="p-2">Related course</th><th className="p-2">Type</th><th className="p-2">Minimum grade</th><th className="p-2">Curriculum warnings</th><th /></tr></thead>
              <tbody>{relationships.map((relation) => <tr key={relation.id} className="border-b last:border-0">
                <td className="p-2">{relation.courseCode} · {relation.courseTitle}</td><td className="p-2">{relation.requiredCourseCode} · {relation.requiredCourseTitle}</td><td className="p-2 capitalize">{relation.type}</td><td className="p-2">{relation.minGrade ?? '—'}</td>
                <td className="p-2">{relation.inconsistentCurricula.length ? relation.inconsistentCurricula.map((warning) => warning.message).join('; ') : '—'}</td>
                <td className="p-2 text-right"><Button variant="outline" size="sm" disabled={deleteMutation.isPending} onClick={() => { if (window.confirm(`Remove ${relation.courseCode} → ${relation.requiredCourseCode}?`)) deleteMutation.mutate(relation.id); }}>Remove</Button></td>
              </tr>)}
              {relationships.length === 0 && <tr><td className="p-8 text-center text-slate-500" colSpan={6}>No relationships found.</td></tr>}</tbody>
            </table>
          </div>
        )}
      </section>
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border bg-white p-4">
          <label className="block text-sm font-medium">Dependency preview course
            <select className="mt-1 h-10 w-full rounded-md border px-3" value={selectedCourseId || ''} onChange={(event) => setSelectedCourseId(Number(event.target.value))}>
              <option value="">Select course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.label}</option>)}
            </select>
          </label>
          <h2 className="mt-4 font-semibold">Prerequisites for selected course</h2>
          {prerequisitesQuery.isPending && selectedCourseId > 0 && <p role="status" className="text-sm">Loading…</p>}
          {prerequisitesQuery.isError && <p role="alert" className="text-sm text-rose-700">{errorText(prerequisitesQuery.error)}</p>}
          {selectedCourseId > 0 && !prerequisitesQuery.isPending && !prerequisitesQuery.isError && (
            <ul className="mt-2 list-disc pl-5 text-sm">{(prerequisitesQuery.data ?? []).map((item) => <li key={item.id}>{item.requiredCourseCode} — {item.requiredCourseTitle}</li>)}</ul>
          )}
        </div>
        <div className="rounded-xl border bg-white p-4">
          <h2 className="font-semibold">Courses that depend on it</h2>
          {dependentsQuery.isPending && selectedCourseId > 0 && <p role="status" className="text-sm">Loading…</p>}
          {dependentsQuery.isError && <p role="alert" className="text-sm text-rose-700">{errorText(dependentsQuery.error)}</p>}
          {selectedCourseId > 0 && !dependentsQuery.isPending && !dependentsQuery.isError && (
            <ul className="mt-2 list-disc pl-5 text-sm">{(dependentsQuery.data ?? []).map((item) => <li key={item.id}>{item.courseCode} — {item.courseTitle}</li>)}</ul>
          )}
          {selectedCourseId > 0 && !dependentsQuery.isPending && !dependentsQuery.isError && (dependentsQuery.data ?? []).length === 0 && <p className="mt-2 text-sm text-slate-500">No courses depend on this course.</p>}
        </div>
        <div className="rounded-xl border bg-white p-4">
          <h2 className="font-semibold">Live prerequisite chain</h2>
          {chainQuery.isPending && selectedCourseId > 0 && <p role="status" className="text-sm">Loading…</p>}
          {chainQuery.isError && <p role="alert" className="text-sm text-rose-700">{errorText(chainQuery.error)}</p>}
          {selectedCourseId > 0 && !chainQuery.isPending && !chainQuery.isError && chain && chain.tree.prerequisites.length > 0
            ? <ChainTree node={chain.tree} />
            : selectedCourseId > 0 && !chainQuery.isPending && !chainQuery.isError
              ? <p className="mt-2 text-sm text-slate-500">No prerequisite chain for this course.</p>
              : null}
        </div>
      </section>
    </div>
  );
}

function ChainTree({ node }: { node: ChainNode }) {
  return (
    <ul className="mt-2 space-y-1 text-sm">
      <li><span className="font-medium">{node.code ?? `Course ${node.courseId}`}</span>{node.title ? ` · ${node.title}` : ''}
        {node.prerequisites.length > 0 && <ul className="ml-4 mt-1 border-l pl-3">{node.prerequisites.map((child) => <li key={child.courseId}><ChainTree node={child} /></li>)}</ul>}
      </li>
    </ul>
  );
}
