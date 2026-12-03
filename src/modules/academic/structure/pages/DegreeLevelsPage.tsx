import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { canAccessAdminPath } from '@/admin/access/adminAccess';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { ApiError } from '@/shared/api/errors';
import {
  archiveDegreeLevel,
  createDegreeLevel,
  listDegreeLevels,
  updateDegreeLevel,
  type DegreeLevel,
  type DegreeLevelInput,
} from '../api/structureApi';

const pageSize = 20;
const emptyLevel: DegreeLevelInput = {
  code: '',
  name: '',
  rank: 1,
  defaultDurationSemesters: null,
  maxDurationSemesters: null,
  minCreditHours: null,
  maxCreditHours: null,
  minGraduationCgpa: null,
  description: null,
  status: 'active',
};

function numberOrNull(value: string): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function DegreeLevelsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<DegreeLevelInput | null>(null);
  const [editing, setEditing] = useState<DegreeLevel | null>(null);
  const [error, setError] = useState('');
  const canView = canAccessAdminPath('/admin/academic/degree-levels', 'view');
  const canCreate = canAccessAdminPath('/admin/academic/degree-levels', 'create');
  const canEdit = canAccessAdminPath('/admin/academic/degree-levels', 'edit');
  const levelsQuery = useQuery({
    queryKey: ['academic-degree-levels', page, search],
    queryFn: () => listDegreeLevels({ page, pageSize, q: search.trim() || undefined }),
    enabled: canView,
  });
  const saveMutation = useMutation({
    mutationFn: (input: DegreeLevelInput) => editing
      ? updateDegreeLevel(editing.id, input)
      : createDegreeLevel(input),
    onSuccess: async () => {
      setForm(null);
      setEditing(null);
      setError('');
      await queryClient.invalidateQueries({ queryKey: ['academic-degree-levels'] });
    },
    onError: (cause: unknown) => setError(cause instanceof Error ? cause.message : 'Unable to save the degree level.'),
  });
  const archiveMutation = useMutation({
    mutationFn: archiveDegreeLevel,
    onSuccess: async () => {
      setError('');
      await queryClient.invalidateQueries({ queryKey: ['academic-degree-levels'] });
    },
    onError: (cause: unknown) => setError(cause instanceof Error ? cause.message : 'Unable to archive the degree level.'),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setError('');
    if (form.defaultDurationSemesters && form.maxDurationSemesters
      && form.defaultDurationSemesters > form.maxDurationSemesters) {
      setError('Maximum duration must be at least the default duration.');
      return;
    }
    if (form.minCreditHours !== null && form.maxCreditHours !== null
      && form.minCreditHours > form.maxCreditHours) {
      setError('Maximum credit hours must be at least the minimum credit hours.');
      return;
    }
    if (form.minGraduationCgpa !== null && (form.minGraduationCgpa < 0 || form.minGraduationCgpa > 4)) {
      setError('Minimum graduation CGPA must be between 0 and 4.');
      return;
    }
    saveMutation.mutate(form);
  }

  function edit(level: DegreeLevel) {
    setEditing(level);
    setForm({
      code: level.code,
      name: level.name,
      rank: level.rank,
      defaultDurationSemesters: level.defaultDurationSemesters,
      maxDurationSemesters: level.maxDurationSemesters,
      minCreditHours: level.minCreditHours,
      maxCreditHours: level.maxCreditHours,
      minGraduationCgpa: level.minGraduationCgpa,
      description: level.description,
      status: level.status === 'archived' ? 'inactive' : level.status,
    });
  }

  if (!canView) {
    return <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">You do not have permission to view degree levels.</p>;
  }

  const levels = levelsQuery.data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((levelsQuery.data?.total ?? 0) / pageSize));

  return (
    <div className="space-y-5">
      <PageHeader title="Degree Levels & Rules" subtitle="Configure duration, credit-hour and minimum CGPA rules for each degree level." />
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {form && (
        <form onSubmit={submit} className="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
          <h2 className="sm:col-span-2 lg:col-span-4 text-lg font-semibold">{editing ? `Edit ${editing.name}` : 'Create degree level'}</h2>
          <label className="text-sm">Code<Input required minLength={2} maxLength={10} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} /></label>
          <label className="text-sm">Name<Input required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label className="text-sm">Rank<Input required type="number" min={1} step={1} value={form.rank} onChange={(event) => setForm({ ...form, rank: Number(event.target.value) })} /></label>
          <label className="text-sm">Default duration (semesters)<Input type="number" min={1} value={form.defaultDurationSemesters ?? ''} onChange={(event) => setForm({ ...form, defaultDurationSemesters: numberOrNull(event.target.value) })} /></label>
          <label className="text-sm">Maximum duration (semesters)<Input type="number" min={1} value={form.maxDurationSemesters ?? ''} onChange={(event) => setForm({ ...form, maxDurationSemesters: numberOrNull(event.target.value) })} /></label>
          <label className="text-sm">Minimum credit hours<Input type="number" min={1} value={form.minCreditHours ?? ''} onChange={(event) => setForm({ ...form, minCreditHours: numberOrNull(event.target.value) })} /></label>
          <label className="text-sm">Maximum credit hours<Input type="number" min={1} value={form.maxCreditHours ?? ''} onChange={(event) => setForm({ ...form, maxCreditHours: numberOrNull(event.target.value) })} /></label>
          <label className="text-sm">Minimum graduation CGPA
            <Input type="number" min={0} max={4} step={0.01} value={form.minGraduationCgpa ?? ''} onChange={(event) => setForm({ ...form, minGraduationCgpa: numberOrNull(event.target.value) })} />
          </label>
          <label className="text-sm">Status
            <select className="mt-1 h-10 w-full rounded-md border px-3" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as DegreeLevelInput['status'] })}>
              <option value="active">Active</option><option value="inactive">Inactive</option>
            </select>
          </label>
          <label className="text-sm sm:col-span-2 lg:col-span-4">Description
            <textarea className="mt-1 min-h-20 w-full rounded-md border p-3" maxLength={5000} value={form.description ?? ''} onChange={(event) => setForm({ ...form, description: event.target.value || null })} />
          </label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
            <Button type="submit" disabled={saveMutation.isPending || (editing ? !canEdit : !canCreate)}>{saveMutation.isPending ? 'Saving…' : 'Save degree level'}</Button>
            <Button type="button" variant="outline" onClick={() => { setForm(null); setEditing(null); }}>Cancel</Button>
          </div>
        </form>
      )}
      <section className="rounded-xl border bg-white p-4">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <label className="min-w-52 flex-1 text-sm">Search degree levels
            <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Name or code" />
          </label>
          <Button disabled={!canCreate} onClick={() => { setEditing(null); setForm({ ...emptyLevel }); }}>Add degree level</Button>
        </div>
        {levelsQuery.isPending && <p role="status" className="py-8 text-center text-sm text-slate-500">Loading degree levels…</p>}
        {levelsQuery.isError && <p role="alert" className="py-8 text-center text-sm text-rose-700">{levelsQuery.error instanceof ApiError && levelsQuery.error.status === 403 ? 'You do not have permission to view degree levels.' : levelsQuery.error.message}</p>}
        {!levelsQuery.isPending && !levelsQuery.isError && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr className="border-b text-xs uppercase text-slate-500"><th className="p-2">Rank</th><th className="p-2">Code</th><th className="p-2">Degree level</th><th className="p-2">Duration</th><th className="p-2">Credits</th><th className="p-2">Min CGPA</th><th className="p-2">Programs</th><th className="p-2">Status</th><th className="p-2">Actions</th></tr></thead>
                <tbody>
                  {levels.map((level) => <tr key={level.id} className="border-b last:border-0">
                    <td className="p-2">{level.rank}</td><td className="p-2 font-mono">{level.code}</td><td className="p-2">{level.name}</td>
                    <td className="p-2">{level.defaultDurationSemesters ?? '—'} / {level.maxDurationSemesters ?? '—'}</td>
                    <td className="p-2">{level.minCreditHours ?? '—'} / {level.maxCreditHours ?? '—'}</td>
                    <td className="p-2">{level.minGraduationCgpa?.toFixed(2) ?? '—'}</td><td className="p-2">{level.programCount ?? 0}</td><td className="p-2">{level.status}</td>
                    <td className="p-2"><div className="flex gap-2"><Button size="sm" variant="outline" disabled={!canEdit} onClick={() => edit(level)}>Edit</Button>{level.status !== 'archived' && <Button size="sm" variant="outline" disabled={!canEdit || archiveMutation.isPending} onClick={() => { if (window.confirm(`Archive ${level.name}? Active programs prevent archiving.`)) archiveMutation.mutate(level.id); }}>Archive</Button>}</div></td>
                  </tr>)}
                  {levels.length === 0 && <tr><td className="p-8 text-center text-slate-500" colSpan={9}>No degree levels found.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex items-center justify-between text-sm"><span>{levelsQuery.data?.total ?? 0} records</span><div className="flex gap-2"><Button variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><span className="py-2">Page {page} of {totalPages}</span><Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button></div></div>
          </>
        )}
      </section>
    </div>
  );
}
