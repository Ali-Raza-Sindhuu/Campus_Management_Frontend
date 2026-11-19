import { useMemo, useState } from "react";
import { attendanceRecords, leaveApplications } from "../mockData";
import { PageHeader, StatCard, StatusPill, downloadCsv } from "../AttendanceShared";
import { CalendarDays, Clock3, Users, ClipboardCheck } from "lucide-react";

export default function AttendanceLeaveReportsPage(){
 const [department,setDepartment]=useState("All");
 const departments=Array.from(new Set(attendanceRecords.map(r=>r.department)));
 const attendance=useMemo(()=>attendanceRecords.filter(r=>department==="All"||r.department===department),[department]);
 const leaves=leaveApplications.filter(a=>department==="All"||a.department===department);
 const present=attendance.filter(r=>r.status==="Present").length; const late=attendance.filter(r=>r.status==="Late").length; const absent=attendance.filter(r=>r.status==="Absent").length;
 const exportAll=()=>downloadCsv("attendance-leave-report.csv",[["Section","Employee","Department","Date / Period","Status","Value"],...attendance.map(r=>["Attendance",r.employeeName,r.department,r.date,r.status,r.hours]),...leaves.map(l=>["Leave",l.employeeName,l.department,`${l.startDate} to ${l.endDate}`,l.status,l.days])]);
 return <div className="p-4 sm:p-6"><PageHeader title="Attendance & Leave Reports" description="Summarize attendance patterns and leave activity with exportable sample data." action={<button onClick={exportAll} className="rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-medium text-white">Export report</button>}/>
 <div className="mb-5 flex items-center gap-3 rounded-xl border bg-white p-4"><label className="text-sm text-slate-600">Department</label><select value={department} onChange={e=>setDepartment(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option>All</option>{departments.map(d=><option key={d}>{d}</option>)}</select></div>
 <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Records" value={attendance.length} hint="Filtered attendance entries" icon={Users}/><StatCard label="Present" value={present} hint="Marked present" icon={ClipboardCheck}/><StatCard label="Late arrivals" value={late} hint="Requires punctuality review" icon={Clock3}/><StatCard label="Absent" value={absent} hint="Marked absent" icon={CalendarDays}/></div>
 <div className="mt-6 grid gap-6 xl:grid-cols-2"><section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Attendance status breakdown</h2><div className="mt-5 space-y-4">{["Present","Late","Absent","Half Day","On Leave","Holiday"].map(s=>{const count=attendance.filter(r=>r.status===s).length;const pct=attendance.length?count/attendance.length*100:0;return <div key={s}><div className="mb-1 flex justify-between text-sm"><span>{s}</span><span className="font-medium">{count}</span></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-sky-600" style={{width:`${pct}%`}}/></div></div>})}</div></section>
 <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Leave request summary</h2><div className="mt-4 space-y-3">{["Pending","Approved","Rejected","Cancelled"].map(s=><div key={s} className="flex items-center justify-between rounded-lg bg-slate-50 p-3"><StatusPill status={s}/><span className="font-semibold">{leaves.filter(l=>l.status===s).length}</span></div>)}</div><p className="mt-4 text-xs text-slate-400">Figures are based on the included demonstration records, not live institutional data.</p></section></div></div>;
}
