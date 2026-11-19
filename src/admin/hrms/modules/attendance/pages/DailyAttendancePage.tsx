import { useMemo, useState } from "react";
import { attendanceRecords } from "../mockData";
import { PageHeader, StatusPill, downloadCsv } from "../AttendanceShared";

export default function DailyAttendancePage() {
  const [date,setDate]=useState("2026-11-14");
  const [department,setDepartment]=useState("All");
  const rows=useMemo(()=>attendanceRecords.filter(r=>r.date===date&&(department==="All"||r.department===department)),[date,department]);
  return <div className="p-4 sm:p-6"><PageHeader title="Daily Attendance" description="Review the attendance status and working hours for a selected day." action={<button onClick={()=>downloadCsv("daily-attendance.csv",[["Employee ID","Employee","Department","Date","Check in","Check out","Hours","Status"],...rows.map(r=>[r.employeeId,r.employeeName,r.department,r.date,r.checkIn,r.checkOut,r.hours,r.status])])} className="rounded-lg border px-4 py-2 text-sm font-medium">Export CSV</button>}/>
    <div className="mb-4 flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row"><label className="text-sm text-slate-600">Date<input type="date" value={date} onChange={e=>setDate(e.target.value)} className="mt-1 block rounded-lg border px-3 py-2"/></label><label className="text-sm text-slate-600">Department<select value={department} onChange={e=>setDepartment(e.target.value)} className="mt-1 block rounded-lg border px-3 py-2"><option>All</option>{Array.from(new Set(attendanceRecords.map(r=>r.department))).map(d=><option key={d}>{d}</option>)}</select></label></div>
    <div className="overflow-x-auto rounded-xl border bg-white"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Employee","Department","Check in","Check out","Hours","Status"].map(x=><th className="p-3" key={x}>{x}</th>)}</tr></thead><tbody>{rows.map(r=><tr className="border-t" key={r.id}><td className="p-3 font-medium">{r.employeeName}<div className="text-xs text-slate-400">{r.employeeId}</div></td><td className="p-3">{r.department}</td><td className="p-3">{r.checkIn}</td><td className="p-3">{r.checkOut}</td><td className="p-3">{r.hours.toFixed(1)}</td><td className="p-3"><StatusPill status={r.status}/></td></tr>)}</tbody></table>{rows.length===0&&<p className="p-8 text-center text-sm text-slate-500">No attendance records match these filters.</p>}</div>
  </div>;
}
