import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Users, Clock3, Video, MapPin, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { listCandidates, listInterviewRounds } from '../recruitmentApi';

export default function InterviewDashboardPage() {
  const roundsQuery = useQuery({ queryKey: ['hr-recruitment-interview-rounds'], queryFn: () => listInterviewRounds() });
  const candidatesQuery = useQuery({ queryKey: ['hr-recruitment-candidates'], queryFn: () => listCandidates() });
  const rounds = roundsQuery.data ?? [];
  const candidates = candidatesQuery.data?.rows ?? [];
  const candidateMap = new Map(candidates.map((candidate) => [candidate.id, candidate]));
  const upcoming = rounds.filter((round) => round.status === 'SCHEDULED').sort((left, right) => left.scheduledAt.localeCompare(right.scheduledAt));
  const awaitingCompletion = upcoming.length;
  const onCampus = upcoming.filter((round) => round.mode === 'IN_PERSON').length;
  const videoCalls = upcoming.filter((round) => round.mode === 'ONLINE').length;
  const stageData = useMemo(() => Object.entries(rounds.reduce<Record<string, number>>((counts, round) => {
    const type = round.roundType.replaceAll('_', ' ').toLowerCase();
    counts[type] = (counts[type] ?? 0) + 1;
    return counts;
  }, {})).map(([stage, count]) => ({ stage, count })), [rounds]);
  const stats = [
    { label: 'Assessment rounds', value: rounds.length, icon: CalendarDays },
    { label: 'Awaiting completion', value: awaitingCompletion, icon: Clock3 },
    { label: 'In-person sessions', value: onCampus, icon: Users },
    { label: 'Online sessions', value: videoCalls, icon: Video },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-sm font-medium text-primary">Recruitment / Interviews</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Interview dashboard</h1><p className="mt-1 text-sm text-slate-500">Track candidate interviews, research seminars, and teaching demonstrations.</p></div>
          <div className="flex flex-wrap gap-2"><Link to="/admin/hrms/recruitment/schedule-interview" className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover">Schedule assessment</Link><Link to="/admin/hrms/recruitment/interview-evaluation" className="rounded-lg border bg-white px-3 py-2.5 text-sm font-semibold text-slate-700">Interview scoring</Link><Link to="/admin/hrms/recruitment/research-seminar-evaluation" className="rounded-lg border bg-white px-3 py-2.5 text-sm font-semibold text-slate-700">Research scoring</Link><Link to="/admin/hrms/recruitment/teaching-demonstration-evaluation" className="rounded-lg border bg-white px-3 py-2.5 text-sm font-semibold text-slate-700">Teaching scoring</Link></div>
        </div>
        {(roundsQuery.isError || candidatesQuery.isError) && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{roundsQuery.error?.message ?? candidatesQuery.error?.message}</p>}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, value, icon: Icon }) => <div key={label} className="rounded-xl border bg-white p-5"><div className="flex justify-between text-sm text-slate-500"><span>{label}</span><Icon size={18} className="text-primary" /></div><p className="mt-2 text-3xl font-bold text-slate-900">{value}</p></div>)}
        </div>
        <div className="grid gap-5 lg:grid-cols-[1.4fr_.8fr]">
          <section className="rounded-xl border bg-white">
            <div className="flex items-center justify-between border-b p-5"><div><h2 className="font-semibold text-slate-900">Scheduled assessments</h2><p className="mt-1 text-sm text-slate-500">Sessions requiring panel scoring or completion.</p></div><Link to="/admin/hrms/recruitment/schedule-interview" className="text-sm font-semibold text-primary">Schedule</Link></div>
            {roundsQuery.isPending && <p role="status" className="p-6 text-sm text-slate-500">Loading assessments…</p>}
            {!roundsQuery.isPending && !upcoming.length && <p className="p-6 text-sm text-slate-500">No assessments are currently scheduled.</p>}
            <div className="divide-y">{upcoming.map((round) => {
              const candidate = candidateMap.get(round.candidateId);
              return <div key={round.id} className="flex flex-wrap items-center justify-between gap-3 p-5"><div className="min-w-0"><p className="font-semibold text-slate-800">{candidate ? `${candidate.firstName} ${candidate.lastName}` : `Candidate ${round.candidateId}`}</p><p className="mt-1 text-sm text-slate-500">{candidate?.applicationNumber ?? 'Candidate record'}</p><p className="mt-2 text-xs text-primary">{round.roundType.replaceAll('_', ' ')}</p></div><div className="sm:text-right"><p className="text-sm font-semibold text-slate-800">{new Date(round.scheduledAt).toLocaleString()}</p><p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">{round.mode === 'ONLINE' ? <Video size={13} /> : <MapPin size={13} />} {round.mode.replaceAll('_', ' ')}</p></div></div>;
            })}</div>
          </section>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold text-slate-900">Assessments by type</h2><p className="mt-1 text-xs text-slate-500">Counts from recruitment records.</p>
            <div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={stageData} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 18 }}><CartesianGrid horizontal={false} stroke="var(--color-line)" /><XAxis type="number" allowDecimals={false} tick={{ fill: 'var(--color-ink-muted)', fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis type="category" dataKey="stage" width={132} tick={{ fill: 'var(--color-ink-muted)', fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="count" name="Assessments" fill="var(--color-primary)" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div>
            <div className="mt-4 rounded-lg border bg-slate-50 p-4"><p className="font-semibold text-slate-900">Scoring</p><p className="mt-2 text-sm leading-6 text-slate-500">{awaitingCompletion} scheduled assessment{awaitingCompletion === 1 ? '' : 's'} await completion.</p><Link to="/admin/hrms/recruitment/interview-evaluation" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">Open evaluation <ArrowUpRight size={15} /></Link></div>
          </section>
        </div>
      </div>
    </div>
  );
}
