import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock3, ClipboardCheck, Search, UserRound } from 'lucide-react';
import { completeCandidateOnboardingTask, hireCandidate, listCandidateOnboardingTasks, listCandidates, type CandidateOnboardingTask } from '../recruitmentApi';

export default function EmployeeOnboardingPage() {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [waiveTask, setWaiveTask] = useState<CandidateOnboardingTask | null>(null);
  const [waiveReason, setWaiveReason] = useState('');
  const [confirmHire, setConfirmHire] = useState(false);
  const [createAccount, setCreateAccount] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const queryClient = useQueryClient();
  const candidatesQuery = useQuery({ queryKey: ['hr-recruitment-candidates'], queryFn: () => listCandidates() });
  const candidates = (candidatesQuery.data?.rows ?? []).filter((candidate) => candidate.status === 'ONBOARDING');
  const selected = candidates.find((candidate) => candidate.id === selectedId) ?? candidates[0];
  const tasksQuery = useQuery({
    queryKey: ['hr-candidate-onboarding-tasks', selected?.id],
    queryFn: () => listCandidateOnboardingTasks(selected!.id),
    enabled: Boolean(selected?.id),
  });
  const hireMutation = useMutation({
    mutationFn: () => {
      if (!selected) throw new Error('Select an onboarding candidate.');
      return hireCandidate(selected.id, createAccount);
    },
    onSuccess: async () => {
      setConfirmHire(false);
      setNotice('Employee record created from the completed recruitment onboarding workflow.');
      setError('');
      await queryClient.invalidateQueries({ queryKey: ['hr-recruitment-candidates'] });
      await queryClient.invalidateQueries({ queryKey: ['hr-candidate-onboarding-tasks', selected?.id] });
      await queryClient.invalidateQueries({ queryKey: ['hr-employees'] });
    },
    onError: (reason) => setError(reason.message),
  });
  const tasks = tasksQuery.data ?? [];
  const visible = useMemo(() => candidates.filter((candidate) => `${candidate.firstName} ${candidate.lastName} ${candidate.applicationNumber}`.toLowerCase().includes(query.trim().toLowerCase())), [candidatesQuery.data, query]);
  const updateMutation = useMutation({
    mutationFn: ({ taskId, status, reason }: { taskId: number; status: 'DONE' | 'WAIVED'; reason?: string }) => completeCandidateOnboardingTask(taskId, status, reason),
    onSuccess: async () => {
      setError('');
      setWaiveTask(null);
      setWaiveReason('');
      await queryClient.invalidateQueries({ queryKey: ['hr-candidate-onboarding-tasks', selected?.id] });
      await queryClient.invalidateQueries({ queryKey: ['hr-recruitment-candidates'] });
    },
    onError: (reason) => setError(reason.message),
  });
  const completeCount = tasks.filter((task) => task.status !== 'PENDING').length;
  const progress = tasks.length ? Math.round((completeCount / tasks.length) * 100) : 0;
  const onboardingComplete = tasks.length > 0 && tasks.every((task) => task.status !== 'PENDING');
  const inProgressCount = candidates.filter((candidate) => candidate.status === 'ONBOARDING').length;

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div><p className="text-sm font-medium text-blue-600">Recruitment / Candidate onboarding</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Candidate onboarding</h1><p className="mt-1 text-sm text-slate-500">Complete persisted onboarding tasks generated from the accepted offer template.</p></div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        <div className="grid gap-4 sm:grid-cols-3">{([
          ['Candidates onboarding', inProgressCount, UserRound],
          ['Tasks complete', tasks.filter((task) => task.status === 'DONE').length, CheckCircle2],
          ['Tasks pending', tasks.filter((task) => task.status === 'PENDING').length, Clock3],
        ] as const).map(([label, count, Icon]) => <div key={label} className="rounded-xl border bg-white p-5"><div className="flex justify-between text-sm text-slate-500"><span>{label}</span><Icon size={18} /></div><p className="mt-2 text-3xl font-bold text-slate-900">{count}</p></div>)}</div>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px]">
          <section className="overflow-hidden rounded-xl border bg-white">
            <div className="border-b p-5"><h2 className="font-semibold text-slate-900">Candidates</h2><p className="mt-1 text-sm text-slate-500">Candidates with accepted offers and an active onboarding workflow.</p><div className="mt-4 flex items-center gap-2 rounded-lg border px-3"><Search size={16} className="text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search candidates…" className="h-10 w-full text-sm outline-none" /></div></div>
            {candidatesQuery.isPending && <p role="status" className="p-6 text-sm text-slate-500">Loading candidates…</p>}
            {candidatesQuery.isError && <p role="alert" className="p-6 text-sm text-red-700">{candidatesQuery.error.message}</p>}
            {!candidatesQuery.isPending && !candidatesQuery.isError && !visible.length && <p className="p-8 text-center text-sm text-slate-500">No candidates are currently onboarding.</p>}
            <div className="divide-y">{visible.map((candidate) => <button key={candidate.id} type="button" onClick={() => setSelectedId(candidate.id)} className={`w-full p-5 text-left hover:bg-slate-50 ${selected?.id === candidate.id ? 'bg-blue-50/60' : ''}`}><div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-slate-800">{candidate.firstName} {candidate.lastName}</p><p className="mt-1 text-xs text-slate-500">{candidate.applicationNumber}</p></div><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">Onboarding</span></div></button>)}</div>
          </section>
          <section className="rounded-xl border bg-white p-5">
            <div className="flex items-center gap-2"><ClipboardCheck className="text-blue-600" size={19} /><h2 className="font-semibold text-slate-900">Onboarding checklist</h2></div>
            {selected ? <><p className="mt-3 font-semibold text-slate-800">{selected.firstName} {selected.lastName}</p><p className="text-xs text-slate-500">{selected.applicationNumber}</p>
              {tasksQuery.isPending && <p role="status" className="mt-5 text-sm text-slate-500">Loading tasks…</p>}
              {tasksQuery.isError && <p role="alert" className="mt-5 text-sm text-red-700">{tasksQuery.error.message}</p>}
              {!tasksQuery.isPending && !tasksQuery.isError && !tasks.length && <p className="mt-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">No onboarding tasks were generated for this candidate.</p>}
              {!!tasks.length && <><div className="mt-5 flex items-center justify-between text-xs text-slate-500"><span>Completion</span><strong className="text-slate-800">{progress}%</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} /></div><div className="mt-5 space-y-4">{tasks.map((task) => <div key={task.id} className="rounded-lg border p-3"><div className="flex items-start justify-between gap-3"><div><p className={`text-sm font-medium ${task.status !== 'PENDING' ? 'text-slate-400 line-through' : 'text-slate-800'}`}>{task.task}</p><p className="mt-1 text-xs text-slate-500">Owner: {task.ownerRole}{task.dueDate ? ` · Due ${task.dueDate}` : ''}{task.isRequired ? ' · Required' : ''}</p>{task.status === 'WAIVED' && task.completionRemarks && <p className="mt-1 text-xs text-amber-700">Waived: {task.completionRemarks}</p>}</div><span className="text-xs font-semibold text-slate-500">{task.status}</span></div>{task.status === 'PENDING' && <div className="mt-3 flex justify-end gap-2"><button type="button" disabled={updateMutation.isPending} onClick={() => updateMutation.mutate({ taskId: task.id, status: 'DONE' })} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Complete</button><button type="button" disabled={updateMutation.isPending} onClick={() => { setWaiveTask(task); setWaiveReason(''); setError(''); }} className="rounded-lg border px-3 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-50">Waive</button></div>}</div>)}</div></>}
              {onboardingComplete && <button type="button" onClick={() => { setConfirmHire(true); setError(''); }} className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Create employee record</button>}
            </> : <p className="mt-5 text-sm text-slate-500">Select a candidate to review their tasks.</p>}
          </section>
        </div>
      </div>
      {waiveTask && <div role="dialog" aria-modal="true" aria-labelledby="waive-task-heading" className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"><h2 id="waive-task-heading" className="text-lg font-semibold">Waive onboarding task</h2><p className="mt-2 text-sm text-slate-600">{waiveTask.task}</p><label className="mt-4 block text-sm font-medium">Reason<textarea value={waiveReason} onChange={(event) => setWaiveReason(event.target.value)} rows={4} className="mt-2 w-full rounded-lg border p-3" /></label>{error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setWaiveTask(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button type="button" disabled={updateMutation.isPending || waiveReason.trim().length < 5} onClick={() => updateMutation.mutate({ taskId: waiveTask.id, status: 'WAIVED', reason: waiveReason.trim() })} className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Confirm waive</button></div></div></div>}
      {confirmHire && selected && <div role="dialog" aria-modal="true" aria-labelledby="create-employee-heading" className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"><h2 id="create-employee-heading" className="text-lg font-semibold">Create employee record</h2><p className="mt-2 text-sm text-slate-600">Convert {selected.firstName} {selected.lastName} to an employee after completed onboarding. Staffing capacity and server permissions will be checked.</p><label className="mt-4 flex items-start gap-2 text-sm text-slate-700"><input type="checkbox" checked={createAccount} onChange={(event) => setCreateAccount(event.target.checked)} className="mt-1" /><span>Also provision a CMS login account (optional)</span></label>{error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}<div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setConfirmHire(false)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button type="button" disabled={hireMutation.isPending} onClick={() => hireMutation.mutate()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{hireMutation.isPending ? 'Creating…' : 'Create employee'}</button></div></div></div>}
    </div>
  );
}
