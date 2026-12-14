import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, BadgeCheck, Banknote, ClipboardList, GraduationCap, Users } from 'lucide-react';
import { useAdmissionsDashboard, useCycles } from '@/features/admissions/queries';
import { Button, ErrorState, PageHeader, Select, Skeleton, StatCard } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';

/** A-301 Admissions dashboard. */
export default function AdmissionsDashboardPage() {
  useDocumentTitle('Admissions overview');
  const [cycleId, setCycleId] = useState('');
  const cycles = useCycles({ page: 1, pageSize: 100, sort: '-opens' });
  const dashboard = useAdmissionsDashboard(cycleId || undefined);
  if (dashboard.isError) return <div className="p-6"><ErrorState error={dashboard.error} onRetry={dashboard.refetch} /></div>;
  const data = dashboard.data;
  return <div>
    <PageHeader title="Admissions overview" description="Track each intake from application through enrollment." actions={<Link to="/admin/admissions/cycles"><Button>Manage cycles<ArrowRight className="size-4" /></Button></Link>} />
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <label className="text-sm font-semibold text-ink-700" htmlFor="admission-cycle">Admission cycle</label>
      <Select id="admission-cycle" value={cycleId} onChange={(event) => setCycleId(event.target.value)} className="w-64"><option value="">Latest cycle</option>{(cycles.data?.items ?? []).map((cycle) => <option key={cycle.id} value={cycle.id}>{cycle.code} · {cycle.name}</option>)}</Select>
      {data?.cycle && <span className="text-sm text-ink-500">{formatDate(data.cycle.opensAt)} – {formatDate(data.cycle.closesAt)}</span>}
    </div>
    {dashboard.isPending ? <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({length:6},(_,i)=><Skeleton key={i} className="h-28 rounded-xl" />)}</div> : !data?.cycle ? <div className="mt-6 rounded-xl border border-dashed border-ink-300 p-10 text-center text-ink-600">Create an admission cycle to start tracking applications.</div> : <>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Applications" value={data.kpis.applications} icon={Users} tone="brand" />
        <StatCard label="Submitted" value={data.kpis.submitted} icon={ClipboardList} tone="indigo" />
        <StatCard label="Fee paid" value={data.kpis.feePaid} icon={Banknote} tone="teal" />
        <StatCard label="Eligible" value={data.kpis.eligible} icon={BadgeCheck} tone="gold" />
        <StatCard label="Offers" value={data.kpis.offers} icon={GraduationCap} tone="sky" />
        <StatCard label="Enrolled" value={data.kpis.enrolled} icon={Users} tone="teal" hint={`${data.kpis.seatsFilledPercent}% seats filled`} />
      </div>
      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <section className="rounded-xl border border-ink-200 bg-white p-5"><h2 className="font-display text-lg font-bold">Application funnel</h2><div className="mt-4 h-64">{data.funnel.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={data.funnel}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="status" tickFormatter={(value)=>value.replaceAll('_',' ')} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="total" fill="var(--color-brand-600)" radius={[5,5,0,0]} /></BarChart></ResponsiveContainer> : <p className="pt-20 text-center text-sm text-ink-500">No applications in this cycle yet.</p>}</div></section>
        <section className="rounded-xl border border-ink-200 bg-white p-5"><h2 className="font-display text-lg font-bold">Submissions by programme</h2><div className="mt-4 h-64">{data.byProgram.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={data.byProgram} layout="vertical" margin={{left:16}}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="code" width={70} /><Tooltip /><Bar dataKey="applications" fill="var(--color-indigo-600)" radius={[0,5,5,0]} /></BarChart></ResponsiveContainer> : <p className="pt-20 text-center text-sm text-ink-500">No programme seats configured.</p>}</div></section>
        <section className="rounded-xl border border-ink-200 bg-white p-5 xl:col-span-2"><h2 className="font-display text-lg font-bold">Daily submissions</h2><div className="mt-4 h-56">{data.dailySubmissions.length ? <ResponsiveContainer width="100%" height="100%"><LineChart data={data.dailySubmissions}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis allowDecimals={false} /><Tooltip /><Line type="monotone" dataKey="submissions" stroke="var(--color-teal-600)" strokeWidth={2} /></LineChart></ResponsiveContainer> : <p className="pt-16 text-center text-sm text-ink-500">Submission activity will appear here.</p>}</div></section>
      </div>
      <section className="mt-6 rounded-xl border border-ink-200 bg-white"><div className="flex items-center justify-between border-b border-ink-200 p-4"><div><h2 className="font-display text-lg font-bold">Pending scrutiny</h2><p className="text-sm text-ink-500">Applications that need an initial review.</p></div><Link className="text-sm font-semibold text-brand-700" to="/admin/admissions/scrutiny">Open queue</Link></div>{data.scrutinyQueue.length ? <ul className="divide-y divide-ink-100">{data.scrutinyQueue.map((app)=><li key={app.id} className="flex items-center justify-between gap-4 p-4"><div><p className="font-semibold">{app.applicantName || 'Applicant'} · <span className="font-mono">{app.applicationNo}</span></p><p className="text-sm text-ink-500">{app.status.replaceAll('_',' ')}{app.submittedAt ? ` · ${formatDate(app.submittedAt)}` : ''}</p></div><Link to={`/admin/admissions/applications/${app.id}`}><Button size="sm" variant="secondary">Review</Button></Link></li>)}</ul> : <p className="p-6 text-sm text-ink-500">No applications are waiting for review.</p>}</section>
    </>}
  </div>;
}
