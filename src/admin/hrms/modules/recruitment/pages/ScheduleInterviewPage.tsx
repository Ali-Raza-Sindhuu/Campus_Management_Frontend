import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, MapPin, Video } from 'lucide-react';
import { listCandidates, listEmployees, scheduleInterview, type InterviewRoundRecord } from '../recruitmentApi';

export default function ScheduleInterviewPage() {
  const [candidateId, setCandidateId] = useState('');
  const [roundType, setRoundType] = useState<InterviewRoundRecord['roundType']>('INTERVIEW');
  const [scheduledAt, setScheduledAt] = useState('');
  const [mode, setMode] = useState<'IN_PERSON' | 'ONLINE'>('IN_PERSON');
  const [location, setLocation] = useState('');
  const [panelistIds, setPanelistIds] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const queryClient = useQueryClient();
  const candidatesQuery = useQuery({ queryKey: ['hr-recruitment-candidates'], queryFn: () => listCandidates() });
  const employeesQuery = useQuery({ queryKey: ['hr-employees'], queryFn: listEmployees });
  const candidates = (candidatesQuery.data?.rows ?? []).filter((candidate) => ['SHORTLISTED', 'INTERVIEWING'].includes(candidate.status));
  const employees = employeesQuery.data ?? [];
  const scheduleMutation = useMutation({
    mutationFn: scheduleInterview,
    onSuccess: async () => {
      setSaved(true);
      setError('');
      await queryClient.invalidateQueries({ queryKey: ['hr-recruitment-interview-rounds'] });
      await queryClient.invalidateQueries({ queryKey: ['hr-recruitment-candidates'] });
    },
    onError: (reason) => setError(reason.message),
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSaved(false);
    if (!candidateId || !scheduledAt || !panelistIds.length) {
      setError('Choose a candidate, date and at least one panelist.');
      return;
    }
    const date = new Date(scheduledAt);
    if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) {
      setError('The assessment must be scheduled for a future date and time.');
      return;
    }
    try {
      await scheduleMutation.mutateAsync({
        candidateId: Number(candidateId),
        roundType,
        scheduledAt: date.toISOString(),
        mode,
        ...(mode === 'ONLINE' ? { meetingUrl: location } : { location }),
        panelistEmployeeIds: panelistIds.map(Number),
      });
    } catch {
      return;
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-5">
        <div>
          <p className="text-sm font-medium text-blue-600">Recruitment / Interviews</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Schedule assessment</h1>
          <p className="mt-1 text-sm text-slate-500">Schedule an interview, research seminar, or teaching demonstration for a shortlisted candidate.</p>
        </div>
        {saved && <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800"><CheckCircle2 size={17} /> Schedule saved.</div>}
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <form onSubmit={submit} className="rounded-xl border bg-white p-5 sm:p-6">
            <h2 className="font-semibold text-slate-900">Assessment information</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">Candidate
                <select required value={candidateId} onChange={(event) => setCandidateId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal">
                  <option value="">Select candidate</option>
                  {candidates.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.applicationNumber} · {candidate.firstName} {candidate.lastName}</option>)}
                </select>
                {candidatesQuery.isError && <span className="mt-1 block text-xs text-red-600">{candidatesQuery.error.message}</span>}
              </label>
              <label className="text-sm font-medium text-slate-700">Assessment round
                <select value={roundType} onChange={(event) => setRoundType(event.target.value as InterviewRoundRecord['roundType'])} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal">
                  <option value="INTERVIEW">Interview</option><option value="RESEARCH_SEMINAR">Research seminar</option><option value="TEACHING_DEMONSTRATION">Teaching demonstration</option>
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">Mode
                <select value={mode} onChange={(event) => setMode(event.target.value as 'IN_PERSON' | 'ONLINE')} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal">
                  <option value="IN_PERSON">In person</option><option value="ONLINE">Online</option>
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">Date and time<input required type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal" /></label>
              <label className="text-sm font-medium text-slate-700">{mode === 'ONLINE' ? 'Meeting URL' : 'Venue'}
                <input required value={location} onChange={(event) => setLocation(event.target.value)} type={mode === 'ONLINE' ? 'url' : 'text'} placeholder={mode === 'ONLINE' ? 'https://…' : 'Building and room'} className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 font-normal" />
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">Panelists
                <select multiple value={panelistIds} onChange={(event) => setPanelistIds(Array.from(event.target.selectedOptions, (option) => option.value))} className="mt-2 min-h-32 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal">
                  {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.fullName} · {employee.employeeNumber}</option>)}
                </select>
                <span className="mt-1 block text-xs font-normal text-slate-500">Use Ctrl or Command to select multiple active employees.</span>
                {employeesQuery.isError && <span className="mt-1 block text-xs text-red-600">{employeesQuery.error.message}</span>}
              </label>
            </div>
            <div className="mt-6 flex justify-end"><button type="submit" disabled={scheduleMutation.isPending || !candidates.length || !employees.length} className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{scheduleMutation.isPending ? 'Saving…' : 'Save schedule'}</button></div>
          </form>
          <aside className="h-fit rounded-xl border bg-white p-5">
            <h2 className="font-semibold text-slate-900">Schedule rules</h2>
            <div className="mt-4 space-y-4 text-sm text-slate-600">
              <p className="flex gap-2"><CalendarDays size={18} className="shrink-0 text-slate-400" /> Only shortlisted candidates can be scheduled.</p>
              <p className="flex gap-2">{mode === 'ONLINE' ? <Video size={18} className="shrink-0 text-slate-400" /> : <MapPin size={18} className="shrink-0 text-slate-400" />} Assessments and panelists are checked by the backend.</p>
            </div>
            {!candidatesQuery.isPending && !candidates.length && <p className="mt-5 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">No eligible shortlisted candidates are currently available.</p>}
          </aside>
        </div>
      </div>
    </div>
  );
}
