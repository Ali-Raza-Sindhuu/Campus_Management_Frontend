import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Search, Users } from 'lucide-react';
import { listCandidates, listEmployees, recordSelectionDecision } from '../recruitmentApi';

export default function SelectionBoardPage() {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [decision, setDecision] = useState<'SELECTED' | 'RESERVED' | 'REJECTED'>('SELECTED');
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [rationale, setRationale] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const queryClient = useQueryClient();
  const candidatesQuery = useQuery({ queryKey: ['hr-recruitment-candidates'], queryFn: () => listCandidates() });
  const employeesQuery = useQuery({ queryKey: ['hr-employees'], queryFn: listEmployees });
  const rows = (candidatesQuery.data?.rows ?? []).filter((candidate) => candidate.status === 'INTERVIEWING');
  const visible = rows.filter((candidate) => `${candidate.firstName} ${candidate.lastName} ${candidate.applicationNumber}`.toLowerCase().includes(query.trim().toLowerCase()));
  const employees = employeesQuery.data ?? [];
  const selected = rows.find((candidate) => candidate.id === selectedId) ?? null;
  const decisionMutation = useMutation({
    mutationFn: recordSelectionDecision,
    onSuccess: async () => {
      setSaved(true);
      setError('');
      await queryClient.invalidateQueries({ queryKey: ['hr-recruitment-candidates'] });
    },
    onError: (reason) => setError(reason.message),
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSaved(false);
    if (!selected || memberIds.length < 3 || rationale.trim().length < 10) {
      setError('Select a candidate, at least three board members, and provide a substantive rationale.');
      return;
    }
    try {
      await decisionMutation.mutateAsync({
        candidateId: selected.id,
        decision,
        boardMemberEmployeeIds: memberIds.map(Number),
        rationale: rationale.trim(),
      });
    } catch {
      return;
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div><p className="text-sm font-medium text-blue-600">Recruitment / Selection</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Selection board</h1><p className="mt-1 text-sm text-slate-500">Record a documented board decision after all required assessment rounds are complete.</p></div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {saved && <p role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={17} /> Board decision saved.</p>}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
          <section className="overflow-hidden rounded-xl border bg-white">
            <div className="border-b p-5"><h2 className="font-semibold text-slate-900">Candidates awaiting a board decision</h2><div className="mt-4 flex items-center gap-2 rounded-lg border px-3"><Search size={16} className="text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search candidates…" className="h-10 w-full text-sm outline-none" /></div></div>
            {candidatesQuery.isPending && <p role="status" className="p-6 text-sm text-slate-500">Loading candidates…</p>}
            {candidatesQuery.isError && <p role="alert" className="p-6 text-sm text-red-700">{candidatesQuery.error.message}</p>}
            {!candidatesQuery.isPending && !visible.length && <p className="p-8 text-sm text-slate-500">No candidates are ready for a board decision.</p>}
            <div className="divide-y">{visible.map((candidate) => <button key={candidate.id} type="button" onClick={() => setSelectedId(candidate.id)} className={`w-full p-5 text-left hover:bg-slate-50 ${selected?.id === candidate.id ? 'bg-blue-50/60' : ''}`}><p className="font-semibold text-slate-800">{candidate.firstName} {candidate.lastName}</p><p className="mt-1 text-xs text-slate-500">{candidate.applicationNumber} · Requisition {candidate.requisitionId}</p><p className="mt-2 text-xs text-slate-600">{candidate.eligibilityResult?.overall ?? 'Eligibility not recorded'}</p></button>)}</div>
          </section>
          <form onSubmit={submit} className="h-fit space-y-4 rounded-xl border bg-white p-5">
            <div className="flex items-center gap-2"><Users className="text-blue-600" size={18} /><h2 className="font-semibold text-slate-900">Board resolution</h2></div>
            {selected ? <p className="text-sm text-slate-600">Selected candidate: <strong>{selected.firstName} {selected.lastName}</strong></p> : <p className="text-sm text-slate-500">Choose a candidate from the list.</p>}
            <label className="block text-sm font-medium text-slate-700">Decision<select value={decision} onChange={(event) => setDecision(event.target.value as typeof decision)} className="mt-2 h-11 w-full rounded-lg border bg-white px-3"><option value="SELECTED">Select</option><option value="RESERVED">Reserve</option><option value="REJECTED">Reject</option></select></label>
            <label className="block text-sm font-medium text-slate-700">Board members<select multiple value={memberIds} onChange={(event) => setMemberIds(Array.from(event.target.selectedOptions, (option) => option.value))} className="mt-2 min-h-32 w-full rounded-lg border bg-white p-3">
              {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.fullName} · {employee.employeeNumber}</option>)}
            </select><span className="mt-1 block text-xs font-normal text-slate-500">Select at least three members.</span></label>
            <label className="block text-sm font-medium text-slate-700">Decision rationale<textarea required minLength={10} value={rationale} onChange={(event) => setRationale(event.target.value)} rows={5} className="mt-2 w-full rounded-lg border p-3 font-normal" placeholder="Summarize assessment evidence and the board's reasoned decision." /></label>
            {employeesQuery.isError && <p role="alert" className="text-sm text-red-700">{employeesQuery.error.message}</p>}
            <button type="submit" disabled={!selected || decisionMutation.isPending} className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{decisionMutation.isPending ? 'Saving…' : 'Save board decision'}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
