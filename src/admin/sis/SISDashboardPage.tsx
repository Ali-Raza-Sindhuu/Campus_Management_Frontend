import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, FileCheck2, GraduationCap, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAppSelector } from "@/apps/campus-erp/store";

const chartAxis = { tick: { fill: "var(--color-ink-muted)", fontSize: 11 }, axisLine: false, tickLine: false } as const;
const chartTooltip = {
  contentStyle: { backgroundColor: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 10, color: "var(--color-ink)", fontSize: 12 },
  labelStyle: { color: "var(--color-ink)" },
};

export function SISDashboardPage() {
  const records = useAppSelector((state) => state.sisRecords.records);
  const registrations = useAppSelector((state) => state.sisEnrollment.registrations);
  const pendingDocumentReviews = useAppSelector((state) => state.sisOperations.documents.filter((document) => document.status === "Pending").length);
  const openConductCases = useAppSelector((state) => state.sisOperations.disciplineCases.filter((item) => ["Open", "Under Review"].includes(item.status)).length);
  const statusData = useMemo(() => ["Active", "On Leave", "Suspended", "Withdrawn", "Graduated"].map((status) => ({
    status,
    count: records.filter((record) => record.status === status).length,
  })), [records]);
  const programData = useMemo(() => Object.entries(records.reduce<Record<string, number>>((counts, record) => {
    const program = record.programCode.trim() || "Unassigned";
    counts[program] = (counts[program] ?? 0) + 1;
    return counts;
  }, {})).map(([program, count]) => ({ program, count })).sort((a, b) => b.count - a.count).slice(0, 8), [records]);
  const recentRecords = useMemo(() => [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6), [records]);

  const stats = [
    { label: "Student records", value: records.length, note: "Current saved records", icon: Users },
    { label: "Currently enrolled", value: records.filter((record) => record.status === "Active").length, note: "Active student status", icon: GraduationCap },
    { label: "Course registrations", value: registrations.filter((registration) => registration.status === "Registered").length, note: "Current SIS course registrations", icon: ArrowUpRight },
    { label: "Items requiring review", value: pendingDocumentReviews + openConductCases, note: `${pendingDocumentReviews} documents · ${openConductCases} conduct cases`, icon: FileCheck2 },
  ];

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Student Information System</p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">SIS Executive Workspace</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">A current view of student records, enrollment status, and review queues.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/admission/enrollments" className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-slate-50">
            Admissions handover <ArrowUpRight size={16} />
          </Link>
          <Link to="/admin/sis/student-records" className="inline-flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover">
            Student Records <ArrowUpRight size={16} />
          </Link>
        </div>
      </header>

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
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900">Student status distribution</h2>
            <p className="mt-1 text-xs text-slate-500">Based on current student records</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} margin={{ top: 6, right: 12, bottom: 0, left: -18 }}>
                <CartesianGrid vertical={false} stroke="var(--color-line)" />
                <XAxis dataKey="status" {...chartAxis} />
                <YAxis allowDecimals={false} {...chartAxis} />
                <Tooltip {...chartTooltip} />
                <Bar dataKey="count" name="Students" fill="var(--color-primary)" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900">Records by programme</h2>
            <p className="mt-1 text-xs text-slate-500">Top programme codes by current record count</p>
          </div>
          {programData.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={programData} layout="vertical" margin={{ top: 2, right: 12, bottom: 0, left: 18 }}>
                  <CartesianGrid horizontal={false} stroke="var(--color-line)" />
                  <XAxis type="number" allowDecimals={false} {...chartAxis} />
                  <YAxis type="category" dataKey="program" width={90} {...chartAxis} />
                  <Tooltip {...chartTooltip} />
                  <Bar dataKey="count" name="Students" fill="var(--color-primary)" radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-16 text-center text-sm text-slate-500">Student records will appear here when available.</p>}
        </article>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Recently added students</h2>
            <p className="mt-1 text-xs text-slate-500">Latest records in the current workspace</p>
          </div>
          <Link to="/admin/sis/student-records" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover">
            View records <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[700px] text-left">
            <thead><tr><th>Student</th><th>Student ID</th><th>Programme</th><th>Status</th><th>Created</th></tr></thead>
            <tbody>
              {recentRecords.map((record) => (
                <tr key={record.id}>
                  <td className="font-semibold">{record.fullName}</td>
                  <td className="font-mono text-xs">{record.studentNumber}</td>
                  <td>{record.programCode}</td>
                  <td><span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">{record.status}</span></td>
                  <td>{record.createdAt ? new Date(record.createdAt).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
              {recentRecords.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-slate-500">No student records available yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
        Applicant review and enrollment approval are managed in Admissions. SIS is for established student identities and academic records; SIS workspace changes are synchronized with the backend.
      </p>
    </div>
  );
}
