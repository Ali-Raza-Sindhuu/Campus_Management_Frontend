import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAppSelector } from "@/apps/campus-erp/store";
import { canAccessAdminPath, getActiveAdminRole } from "@/admin/access/adminAccess";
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
  const applications = useAppSelector((state) => state.admissionManagement.applications);
  const students = useAppSelector((state) => state.sisRecords.records);
  const programs = useAppSelector((state) => state.programMaster.list);
  const pendingPayments = useAppSelector((state) => state.financeWorkspace.payments.filter((payment) => payment.status === "Pending Verification").length);

  const applicationStatuses = useMemo(() => ["Draft", "Submitted", "Under review", "Offer issued", "Enrolled", "Rejected"].map((status) => ({
    status,
    count: applications.filter((application) => application.applicationStatus === status).length,
  })), [applications]);
  const studentsByProgram = useMemo(() => Object.entries(students.reduce<Record<string, number>>((counts, student) => {
    const program = student.programCode.trim() || "Unassigned";
    counts[program] = (counts[program] ?? 0) + 1;
    return counts;
  }, {})).map(([program, count]) => ({ program, count })).sort((a, b) => b.count - a.count).slice(0, 8), [students]);
  const recentApplications = useMemo(() => [...applications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6), [applications]);
  const pendingApplications = applications.filter((application) => ["Submitted", "Under review"].includes(application.applicationStatus)).length;
  const time = new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit", hour12: true }).format(now);
  const date = new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", weekday: "long", day: "numeric", month: "short", year: "numeric" }).format(now);
  const canViewReports = canAccessAdminPath("/admin/reports", "view", role);
  const canViewSIS = canAccessAdminPath("/admin/sis", "view", role);

  const stats = [
    { label: "Student records", value: students.length, note: "Current workspace data", icon: Users },
    { label: "Admission applications", value: applications.length, note: `${pendingApplications} awaiting review`, icon: FileCheck2 },
    { label: "Degree programmes", value: programs.length, note: "Configured in this workspace", icon: GraduationCap },
    { label: "Payments to verify", value: pendingPayments, note: "Current finance queue", icon: ShieldCheck },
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
          <p className="mt-1 text-xs text-slate-500">Application counts by current workflow status</p>
          {applications.length ? <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={applicationStatuses} margin={{ top: 6, right: 12, bottom: 0, left: -12 }}>
                <CartesianGrid vertical={false} stroke="var(--color-line)" />
                <XAxis dataKey="status" tick={{ fill: "var(--color-ink-muted)", fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={56} />
                <YAxis allowDecimals={false} {...chartAxis} />
                <Tooltip {...chartTooltip} />
                <Bar dataKey="count" name="Applications" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div> : <p className="py-16 text-center text-sm text-slate-500">Applications will appear here when available.</p>}
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-sm font-bold text-slate-900">Student records by programme</h2>
          <p className="mt-1 text-xs text-slate-500">Current student count by programme code</p>
          {studentsByProgram.length ? <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={studentsByProgram} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 18 }}>
                <CartesianGrid horizontal={false} stroke="var(--color-line)" />
                <XAxis type="number" allowDecimals={false} {...chartAxis} />
                <YAxis type="category" dataKey="program" width={90} {...chartAxis} />
                <Tooltip {...chartTooltip} />
                <Bar dataKey="count" name="Students" fill="var(--color-primary)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div> : <p className="py-16 text-center text-sm text-slate-500">Student records will appear here when available.</p>}
        </article>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div><h2 className="text-sm font-bold text-slate-900">Recent applications</h2><p className="mt-1 text-xs text-slate-500">Latest records in the current workspace</p></div>
          <Link to="/admin/admission/applications" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover">Open queue <ArrowUpRight size={14} /></Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[700px] text-left">
            <thead><tr><th>Applicant</th><th>Programme</th><th>Application status</th><th>Fee status</th><th>Submitted</th></tr></thead>
            <tbody>
              {recentApplications.map((application) => (
                <tr key={application.id}>
                  <td className="font-semibold">{application.applicantName}</td>
                  <td>{application.programCode}</td>
                  <td><span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">{application.applicationStatus}</span></td>
                  <td>{application.feeStatus}</td>
                  <td>{application.createdAt ? new Date(application.createdAt).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
              {recentApplications.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-slate-500">No admission applications available yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
        Dashboard figures reflect records saved in the current frontend workspace. Backend synchronization is not connected yet.
      </p>
    </div>
  );
}
