import { Link } from "react-router-dom";
import { Target, ClipboardCheck, Users, TrendingUp, ArrowUpRight } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cycles, reviews, goals } from "../mockData";
import { PageHeader, StatusPill } from "../PerformanceShared";

function Metric({ label, value, hint, icon: Icon }: { label: string; value: string | number; hint: string; icon: typeof Users }) {
  return <div className="rounded-xl border bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">{label}</p><span className="rounded-lg bg-primary-soft p-2 text-primary"><Icon size={18} /></span></div><p className="mt-3 text-2xl font-semibold text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{hint}</p></div>;
}

export default function PerformanceDashboardPage() {
  const active = cycles.find((cycle) => cycle.status === "Active") ?? cycles[0];
  const complete = reviews.filter((review) => review.status === "Completed").length;
  const open = reviews.filter((review) => review.status !== "Completed").length;
  const atRisk = goals.filter((goal) => goal.status === "At Risk").length;
  const reviewStatusData = Object.entries(reviews.reduce<Record<string, number>>((counts, review) => {
    counts[review.status] = (counts[review.status] ?? 0) + 1;
    return counts;
  }, {})).map(([status, count]) => ({ status, count }));
  const completionRate = active.participants ? Math.round(active.completed / active.participants * 100) : 0;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader title="Performance Management" description="Track review cycles, employee goals, feedback, and development progress." action={<Link to="/admin/hrms/performance/create-performance-cycle" className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover">Create review cycle</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Active review cycle" value={active.name.replace("2026 ", "")} hint={`${active.participants} participants`} icon={Target} />
        <Metric label="Completed reviews" value={complete} hint="Current sample review records" icon={ClipboardCheck} />
        <Metric label="Reviews in progress" value={open} hint="Awaiting next review stage" icon={Users} />
        <Metric label="Goals at risk" value={atRisk} hint="Require manager attention" icon={TrendingUp} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
        <section className="overflow-hidden rounded-xl border bg-white">
          <div className="flex items-center justify-between border-b p-4"><div><h2 className="font-semibold">Review progress</h2><p className="text-xs text-slate-500">{active.name} · sample data</p></div><Link to="/admin/hrms/performance/performance-reviews" className="text-sm font-medium text-primary">All reviews <ArrowUpRight className="inline" size={14} /></Link></div>
          <div className="p-5">
            <div className="flex items-end justify-between"><p className="text-3xl font-semibold">{completionRate}%</p><p className="text-xs text-slate-500">{active.completed} of {active.participants} complete</p></div>
            <div className="mt-3 h-3 rounded-full bg-slate-100"><div className="h-3 rounded-full bg-primary" style={{ width: `${completionRate}%` }} /></div>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm"><div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Cycle due date</p><p className="mt-1 font-medium">{active.dueDate}</p></div><div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Open reviews</p><p className="mt-1 font-medium">{active.participants - active.completed}</p></div></div>
          </div>
        </section>
        <section className="rounded-xl border bg-white">
          <div className="border-b p-4"><h2 className="font-semibold">Goals needing attention</h2><p className="text-xs text-slate-500">Employees with at-risk goals</p></div>
          <div className="divide-y">{goals.filter((goal) => goal.status === "At Risk").map((goal) => <div key={goal.id} className="p-4"><div className="flex justify-between gap-2"><p className="text-sm font-medium">{goal.employeeName}</p><StatusPill status={goal.status} /></div><p className="mt-1 text-sm text-slate-600">{goal.title}</p><div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${goal.progress}%` }} /></div><p className="mt-1 text-xs text-slate-400">{goal.progress}% complete · Due {goal.dueDate}</p></div>)}</div>
        </section>
      </div>
      <section className="mt-6 rounded-xl border bg-white p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-slate-900">Review status distribution</h2>
        <p className="mt-1 text-xs text-slate-500">Counts from the current sample review records</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reviewStatusData} margin={{ top: 6, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--color-line)" />
              <XAxis dataKey="status" tick={{ fill: "var(--color-ink-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: "var(--color-ink-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 10, color: "var(--color-ink)", fontSize: 12 }} />
              <Bar dataKey="count" name="Reviews" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-3 text-xs text-slate-500">Figures are based on HRMS sample data and are not connected to the backend.</p>
      </section>
    </div>
  );
}
