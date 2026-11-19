import { useMemo, useState } from "react";
import { attendanceRecords } from "../mockData";
import { PageHeader, StatusPill, downloadCsv } from "../AttendanceShared";

export default function AttendanceRecordsPage() {
  const [search,setSearch]=useState(""); const [status,setStatus]=useState("All");
  const rows=useMemo(()=>attendanceRecords.filter(r=>(r.employeeName.toLowerCase().includes(search.toLowerCase())||r.employeeId.toLowerCase().includes(search.toLowerCase()))&&(status==="All"||r.status===status)),[search,status]);
  return <div className="p-4 sm:p-6"><PageHeader title="Attendance Records" description="Search and review employee attendance history." action={<button onClick={()=>downloadCsv("attendance-records.csv",[["ID","Employee","Department","Date","In","Out","Hours","Status"],...rows.map(r=>[r.id,r.employeeName,r.department,r.date,r.checkIn,r.checkOut,r.hours,r.status])])} className="rounded-lg border px-4 py-2 text-sm">Export CSV</button>}/>
    <div className="mb-4 flex flex-col gap-3 sm:flex-row"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search employee or ID..." className="w-full rounded-lg border bg-white px-3 py-2 text-sm sm:max-w-sm"/><select value={status} onChange={e=>setStatus(e.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm"><option>All</option>{["Present","Absent","Late","Half Day","On Leave","Holiday"].map(s=><option key={s}>{s}</option>)}</select></div>
    <div className="overflow-x-auto rounded-xl border bg-white"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Employee</th><th className="p-3">Date</th><th className="p-3">Department</th><th className="p-3">Check in/out</th><th className="p-3">Hours</th><th className="p-3">Status</th></tr></thead><tbody>{rows.map(r=><tr className="border-t" key={r.id}><td className="p-3 font-medium">{r.employeeName}<div className="text-xs text-slate-400">{r.employeeId}</div></td><td className="p-3">{r.date}</td><td className="p-3">{r.department}</td><td className="p-3">{r.checkIn} / {r.checkOut}</td><td className="p-3">{r.hours.toFixed(1)}</td><td className="p-3"><StatusPill status={r.status}/></td></tr>)}</tbody></table>{rows.length===0&&<p className="p-8 text-center text-sm text-slate-500">No matching records.</p>}</div>
  </div>;
}
