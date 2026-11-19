import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { leaveApplications } from "../mockData";
import { PageHeader, StatusPill } from "../AttendanceShared";

export default function LeaveApplicationsPage(){
 const [status,setStatus]=useState("All"); const [search,setSearch]=useState("");
 const rows=useMemo(()=>leaveApplications.filter(a=>(status==="All"||a.status===status)&&(a.employeeName.toLowerCase().includes(search.toLowerCase())||a.id.toLowerCase().includes(search.toLowerCase()))),[status,search]);
 return <div className="p-4 sm:p-6"><PageHeader title="Leave Applications" description="Review employee leave requests and track approval progress."/>
 <div className="mb-4 flex flex-col gap-3 sm:flex-row"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search employee or application ID..." className="w-full rounded-lg border bg-white px-3 py-2 text-sm sm:max-w-sm"/><select value={status} onChange={e=>setStatus(e.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm"><option>All</option>{["Pending","Approved","Rejected","Cancelled"].map(s=><option key={s}>{s}</option>)}</select></div>
 <div className="overflow-x-auto rounded-xl border bg-white"><table className="w-full min-w-[780px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Application","Employee","Leave type","Dates","Days","Approver","Status",""].map(h=><th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{rows.map(a=><tr key={a.id} className="border-t"><td className="p-3 font-medium">{a.id}<div className="text-xs text-slate-400">Applied {a.appliedOn}</div></td><td className="p-3">{a.employeeName}<div className="text-xs text-slate-400">{a.department}</div></td><td className="p-3">{a.type}</td><td className="p-3">{a.startDate}<div className="text-xs text-slate-400">to {a.endDate}</div></td><td className="p-3">{a.days}</td><td className="p-3">{a.approver}</td><td className="p-3"><StatusPill status={a.status}/></td><td className="p-3"><Link to={`/admin/hrms/attendance/leave-application-details/${a.id}`} className="font-medium text-sky-700">View</Link></td></tr>)}</tbody></table>{rows.length===0&&<p className="p-8 text-center text-sm text-slate-500">No applications found.</p>}</div></div>;
}
