import { Link } from "react-router-dom";
import { FileBarChart, CalendarClock, ShieldCheck, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { reports, scheduledReports, auditEvents, roles } from "../mockData";
import { PageHeader, StatusPill } from "../ReportsSettingsShared";

function Metric({ label, value, hint, icon: Icon }: { label: string; value: string | number; hint: string; icon: typeof Users }) {
  return <div className="rounded-xl border bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">{label}</p><span className="rounded-lg bg-primary-soft p-2 text-primary"><Icon size={18} /></span></div><p className="mt-3 text-2xl font-semibold">{value}</p><p className="mt-1 text-xs text-slate-500">{hint}</p></div>;
}

export default function ReportsDashboardPage() {
  const auditByModule = Object.entries(auditEvents.reduce<Record<string, number>>((counts, event) => {
    counts[event.module] = (counts[event.module] ?? 0) + 1;
    return counts;
  }, {})).map(([module, count]) => ({ module, count }));

  return (
    <div className="p-4 sm:p-6">
      <PageHeader title="Reports & Settings" description="Explore HR reports, manage scheduled delivery, and configure HRMS administration." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Available reports" value={reports.length} hint="Configured report definitions" icon={FileBarChart} />
        <Metric label="Scheduled reports" value={scheduledReports.filter((item) => item.enabled).length} hint="Currently enabled schedules" icon={CalendarClock} />
        <Metric label="Audit events" value={auditEvents.length} hint="Fictional sample records" icon={ShieldCheck} />
        <Metric label="System roles" value={roles.length} hint="Configured role templates" icon={Users} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
        <section className="rounded-xl border bg-white p-4 sm:p-5">
          <h2 className="font-semibold">Sample audit activity by area</h2>
          <p className="mt-1 text-xs text-slate-500">A roll-up of the sample audit events listed in this workspace</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={auditByModule} margin={{ top: 6, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--color-line)" />
                <XAxis dataKey="module" tick={{ fill: "var(--color-ink-muted)", fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={56} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--color-ink-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 10, color: "var(--color-ink)", fontSize: 12 }} />
                <Bar dataKey="count" name="Events" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="rounded-xl border bg-white">
          <div className="border-b p-4"><h2 className="font-semibold">Recent audit activity</h2><p className="text-xs text-slate-500">Sample events · not a live audit log</p></div>
          <div className="divide-y">{auditEvents.slice(0, 5).map((event) => <div key={event.id} className="p-4"><div className="flex items-center justify-between gap-2"><p className="text-sm font-medium">{event.action}</p><StatusPill status={event.result} /></div><p className="mt-1 text-xs text-slate-500">{event.actor} · {event.module} · {event.timestamp}</p></div>)}</div>
          <div className="border-t p-4"><Link to="/admin/hrms/reports-settings/audit-logs" className="text-sm font-medium text-primary">View all sample audit events</Link></div>
        </section>
      </div>
      <p className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">The chart and audit feed use sample HRMS data; they are not connected to a live audit service.</p>
    </div>
  );
}
