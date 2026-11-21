import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { canAccessAdminPath, getActiveAdminRole } from "@/admin/access/adminAccess";
import { getAdminDashboard } from "@/admin/admissions/services/adminAdmissionService";
import type { DashboardData } from "@/admin/types/admin";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowUpRight, FileCheck2, GraduationCap, ShieldCheck, Users } from "lucide-react";

const chartAxis = { tick: { fill: "var(--color-ink-muted)", fontSize: 11 }, axisLine: false, tickLine: false } as const;
const chartTooltip = {
  contentStyle: { backgroundColor: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 10, color: "var(--color-ink)", fontSize: 12 },
  labelStyle: { color: "var(--color-ink)" },
};

function useLiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function AdminDashboardPage() {
  const role = getActiveAdminRole();
  const now = useLiveClock();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dashboardError, setDashboardError] = useState("");

  useEffect(() => {
    let active = true;
    getAdminDashboard()
      .then((result) => { if (active) setDashboard(result); })
      .catch((error: unknown) => {
        if (active) setDashboardError(error instanceof Error ? error.message : "Unable to load dashboard data.");
      });
    return () => { active = false; };
  }, []);

  const applicationStatuses = useMemo(() => {
    if (!dashboard) return [];
    const metrics = dashboard.metrics;
    return [
      { status: "Under review", count: metrics.underReview },
      { status: "Eligible", count: metrics.eligibleApplicants },
      { status: "Selected", count: metrics.selectedApplicants },
      { status: "Enrolled", count: metrics.enrolledStudents },
      { status: "Rejected", count: metrics.rejectedApplicants },
    ];
  }, [dashboard]);
  const applicationsByProgram = dashboard?.byProgram ?? [];
  const recentApplications = dashboard?.recentApplications ?? [];
  const time = new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit", hour12: true }).format(now);
  const date = new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", weekday: "long", day: "numeric", month: "short", year: "numeric" }).format(now);
  const canViewReports = canAccessAdminPath("/admin/reports", "view", role);
  const canViewSIS = canAccessAdminPath("/admin/sis", "view", role);

  const stats = [
    { label: "Enrolled students", value: dashboard?.metrics.enrolledStudents ?? "—", note: "Backend admissions data", icon: Users },
    { label: "Admission applications", value: dashboard?.metrics.totalApplications ?? "—", note: `${dashboard?.metrics.underReview ?? 0} awaiting review`, icon: FileCheck2 },
    { label: "Programmes with applications", value: dashboard?.byProgram.length ?? "—", note: "Backend admissions data", icon: GraduationCap },
    { label: "Payments to verify", value: dashboard?.metrics.pendingPayments ?? "—", note: "Backend admissions dashboard", icon: ShieldCheck },
  ];

  return (
    <div className="min-w-0 space-y-6 pb-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">NorthBridge University</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Executive Home Workspace</h1>
          <p className="mt-1 text-sm text-slate-500">A live summary of the records currently available in your workspace.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canViewReports && <Link to="/admin/reports" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Institutional reports <ArrowUpRight size={14} /></Link>}
          {canViewSIS && <Link to="/admin/sis/student-records" className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-primary-hover">Student records <ArrowUpRight size={14} /></Link>}
        </div>
      </header>

      <section className="relative overflow-hidden rounded-2xl bg-primary p-6 text-white shadow-sm dark:bg-slate-900 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-20 size-64 rounded-full border-[36px] border-white/10" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/75">Administrator workspace</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Welcome back</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/80 dark:text-slate-300">Review admissions, student records, configured programmes, and current finance actions from one place.</p>
          </div>
          <div className="shrink-0 sm:text-right">
            <p className="font-mono text-3xl font-semibold tabular-nums">{time}</p>
            <p className="mt-1 text-xs text-white/75 dark:text-slate-400">{date} · Pakistan Standard Time</p>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, note, icon: Icon }) => (
          <article key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <span className="grid size-9 place-items-center rounded-lg bg-primary-soft text-primary"><Icon size={17} /></span>
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">{value}</p>
            <p className="mt-1 text-[11px] text-slate-400">{note}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-sm font-bold text-slate-900">Admissions pipeline</h2>
          <p className="mt-1 text-xs text-slate-500">Application counts from the backend dashboard</p>
          {dashboardError && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{dashboardError}</p>}
          {dashboard ? <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={applicationStatuses} margin={{ top: 6, right: 12, bottom: 0, left: -12 }}>
                <CartesianGrid vertical={false} stroke="var(--color-line)" />
                <XAxis dataKey="status" tick={{ fill: "var(--color-ink-muted)", fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={56} />
                <YAxis allowDecimals={false} {...chartAxis} />
                <Tooltip {...chartTooltip} />
                <Bar dataKey="count" name="Applications" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div> : !dashboardError && <p className="py-16 text-center text-sm text-slate-500">Loading admission data…</p>}
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-sm font-bold text-slate-900">Applications by programme</h2>
          <p className="mt-1 text-xs text-slate-500">Backend application totals by programme</p>
          {applicationsByProgram.length ? <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={applicationsByProgram} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 18 }}>
                <CartesianGrid horizontal={false} stroke="var(--color-line)" />
                <XAxis type="number" allowDecimals={false} {...chartAxis} />
                <YAxis type="category" dataKey="name" width={140} {...chartAxis} />
                <Tooltip {...chartTooltip} />
                <Bar dataKey="count" name="Applications" fill="var(--color-primary)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div> : <p className="py-16 text-center text-sm text-slate-500">No backend programme application data available.</p>}
        </article>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div><h2 className="text-sm font-bold text-slate-900">Recent applications</h2><p className="mt-1 text-xs text-slate-500">Latest records from the backend</p></div>
          <Link to="/admin/admission/applications" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover">Open queue <ArrowUpRight size={14} /></Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[700px] text-left">
            <thead><tr><th>Applicant</th><th>Programme</th><th>Application status</th><th>Fee status</th><th>Submitted</th></tr></thead>
            <tbody>
              {recentApplications.map((application) => (
                <tr key={application.id}>
                  <td className="font-semibold">{application.student?.name || [application.applicantProfile?.firstName, application.applicantProfile?.lastName].filter(Boolean).join(" ") || "—"}</td>
                  <td>{application.programAdmissionSession?.program?.name ?? "—"}</td>
                  <td><span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">{application.applicationStatus}</span></td>
                  <td>{application.paymentStatus ?? "—"}</td>
                  <td>{application.createdAt || application.submittedAt ? new Date(application.createdAt ?? application.submittedAt ?? "").toLocaleDateString() : "—"}</td>
                </tr>
              ))}
              {recentApplications.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-slate-500">{dashboardError || "No backend admission applications available."}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
        Dashboard figures are read from the backend admissions dashboard.
      </p>
    </div>
  );
}
