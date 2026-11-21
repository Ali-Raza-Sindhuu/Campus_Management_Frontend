import { useMemo } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Clock3, Users, ClipboardCheck, ArrowUpRight } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { attendanceRecords, leaveApplications } from "../mockData";
import { PageHeader, StatCard, StatusPill } from "../AttendanceShared";

const chartTooltip = {
  contentStyle: { backgroundColor: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 10, color: "var(--color-ink)", fontSize: 12 },
  labelStyle: { color: "var(--color-ink)" },
};

export default function AttendanceDashboardPage() {
  const stats = useMemo(() => ({
    total: attendanceRecords.length,
    present: attendanceRecords.filter((record) => record.status === "Present").length,
    late: attendanceRecords.filter((record) => record.status === "Late").length,
    absent: attendanceRecords.filter((record) => record.status === "Absent").length,
    leave: attendanceRecords.filter((record) => record.status === "On Leave").length,
  }), []);
  const pending = leaveApplications.filter((application) => application.status === "Pending");
  const attendanceByDepartment = Object.entries(attendanceRecords.reduce<Record<string, number>>((counts, record) => {
    counts[record.department] = (counts[record.department] ?? 0) + 1;
    return counts;
  }, {})).map(([department, count]) => ({ department, count }));
  const attendanceStatus = ["Present", "Late", "Absent", "On Leave"].map((status) => ({
    status,
    count: attendanceRecords.filter((record) => record.status === status).length,
  }));
  const attendanceRate = stats.total ? Math.round(stats.present / stats.total * 100) : 0;

  return (
    <div className="p-4 sm:p-6">
      <PageHeader title="Attendance & Leave" description="Daily workforce presence, leave activity, and operational overview." action={<Link to="/admin/hrms/attendance/daily-attendance" className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover">View daily attendance</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Employees tracked" value={stats.total} hint="Current sample attendance rows" icon={Users} />
        <StatCard label="Present" value={stats.present} hint={`${attendanceRate}% of listed rows`} icon={ClipboardCheck} />
        <StatCard label="Late arrivals" value={stats.late} hint="Current sample attendance rows" icon={Clock3} />
        <StatCard label="Absent / leave" value={`${stats.absent} / ${stats.leave}`} hint="Absence and leave rows" icon={CalendarDays} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b p-4">
            <div><h2 className="font-semibold text-slate-900">Attendance records</h2><p className="text-xs text-slate-500">Latest sample attendance entries</p></div>
            <Link className="text-sm font-medium text-primary" to="/admin/hrms/attendance/attendance-records">All records <ArrowUpRight className="inline" size={14} /></Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead><tr>{["Employee", "Department", "Check in", "Hours", "Status"].map((item) => <th key={item}>{item}</th>)}</tr></thead>
              <tbody>{attendanceRecords.slice(0, 6).map((record) => (
                <tr key={record.id}>
                  <td className="font-medium">{record.employeeName}<div className="text-xs text-slate-400">{record.employeeId}</div></td>
                  <td>{record.department}</td><td>{record.checkIn}</td><td>{record.hours.toFixed(1)}h</td><td><StatusPill status={record.status} /></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="border-b p-4"><h2 className="font-semibold text-slate-900">Pending leave requests</h2><p className="text-xs text-slate-500">Applications awaiting a decision</p></div>
          <div className="divide-y">{pending.map((application) => (
            <Link to={`/admin/hrms/attendance/leave-application-details/${application.id}`} key={application.id} className="block p-4 hover:bg-slate-50">
              <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-slate-800">{application.employeeName}</p><p className="mt-1 text-xs text-slate-500">{application.type} · {application.days} day(s)</p><p className="mt-1 text-xs text-slate-400">{application.startDate} to {application.endDate}</p></div><StatusPill status={application.status} /></div>
            </Link>
          ))}</div>
          {pending.length === 0 && <p className="p-5 text-sm text-slate-500">No pending requests.</p>}
        </section>
      </div>

      <section className="mt-6 grid gap-6 xl:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-slate-900">Attendance status distribution</h2>
          <p className="mt-1 text-xs text-slate-500">Counts from the current sample attendance rows</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceStatus} margin={{ top: 6, right: 12, bottom: 0, left: -12 }}>
                <CartesianGrid vertical={false} stroke="var(--color-line)" />
                <XAxis dataKey="status" tick={{ fill: "var(--color-ink-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--color-ink-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...chartTooltip} />
                <Bar dataKey="count" name="Employees" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-slate-900">Attendance rows by department</h2>
          <p className="mt-1 text-xs text-slate-500">Department totals from the current sample data</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceByDepartment} layout="vertical" margin={{ top: 2, right: 12, bottom: 0, left: 18 }}>
                <CartesianGrid horizontal={false} stroke="var(--color-line)" />
                <XAxis type="number" allowDecimals={false} tick={{ fill: "var(--color-ink-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="department" width={126} tick={{ fill: "var(--color-ink-muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip {...chartTooltip} />
                <Bar dataKey="count" name="Attendance rows" fill="var(--color-primary)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>
      <p className="mt-5 text-xs text-slate-500">Attendance and leave figures use sample HRMS data and are not connected to the backend.</p>
    </div>
  );
}
