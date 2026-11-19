import { useMemo } from "react";
import { CalendarDays, Clock3, Users, ClipboardCheck, ArrowUpRight } from "lucide-react";
import { attendanceRecords, leaveApplications } from "../mockData";
import { PageHeader, StatCard, StatusPill } from "../AttendanceShared";
import { Link } from "react-router-dom";

export default function AttendanceDashboardPage() {
  const stats = useMemo(() => ({
    total: attendanceRecords.length,
    present: attendanceRecords.filter(r => r.status === "Present").length,
    late: attendanceRecords.filter(r => r.status === "Late").length,
    absent: attendanceRecords.filter(r => r.status === "Absent").length,
    leave: attendanceRecords.filter(r => r.status === "On Leave").length
  }), []);
  const pending = leaveApplications.filter(a => a.status === "Pending");
  return <div className="p-4 sm:p-6"><PageHeader title="Attendance & Leave" description="Daily workforce presence, leave activity, and operational overview." action={<Link to="/admin/hrms/attendance/daily-attendance" className="rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-sky-800">View daily attendance</Link>}/>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Employees tracked" value={stats.total} hint="Sample records for today" icon={Users}/><StatCard label="Present" value={stats.present} hint={`${Math.round(stats.present / stats.total * 100)}% of listed records`} icon={ClipboardCheck}/><StatCard label="Late arrivals" value={stats.late} hint="Review punctuality" icon={Clock3}/><StatCard label="Absent / leave" value={`${stats.absent} / ${stats.leave}`} hint="Absence and approved leave" icon={CalendarDays}/></div>
    <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]"><section className="rounded-xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b p-4"><div><h2 className="font-semibold text-slate-900">Today's attendance</h2><p className="text-xs text-slate-500">Latest sample attendance entries</p></div><Link className="text-sm font-medium text-emerald-700" to="/admin/hrms/attendance/attendance-records">All records <ArrowUpRight className="inline" size={14}/></Link></div><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Employee</th><th className="p-3">Department</th><th className="p-3">Check in</th><th className="p-3">Hours</th><th className="p-3">Status</th></tr></thead><tbody>{attendanceRecords.slice(0,6).map(r=><tr key={r.id} className="border-t"><td className="p-3 font-medium text-slate-800">{r.employeeName}<div className="text-xs text-slate-400">{r.employeeId}</div></td><td className="p-3 text-slate-600">{r.department}</td><td className="p-3">{r.checkIn}</td><td className="p-3">{r.hours.toFixed(1)}h</td><td className="p-3"><StatusPill status={r.status}/></td></tr>)}</tbody></table></div></section>
    <section className="rounded-xl border border-slate-200 bg-white"><div className="border-b p-4"><h2 className="font-semibold text-slate-900">Pending leave requests</h2><p className="text-xs text-slate-500">Applications awaiting a decision</p></div><div className="divide-y">{pending.map(a=><Link to={`/admin/hrms/attendance/leave-application-details/${a.id}`} key={a.id} className="block p-4 hover:bg-slate-50"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-slate-800">{a.employeeName}</p><p className="mt-1 text-xs text-slate-500">{a.type} · {a.days} day(s)</p><p className="mt-1 text-xs text-slate-400">{a.startDate} to {a.endDate}</p></div><StatusPill status={a.status}/></div></Link>)}</div>{pending.length===0&&<p className="p-5 text-sm text-slate-500">No pending requests.</p>}</section></div>
  </div>;
}
