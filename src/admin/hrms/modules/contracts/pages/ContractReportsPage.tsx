import { useMemo, useState } from "react";
import { contracts, renewalRequests, contractDocuments } from "../mockData";
import { PageHeader, StatusPill, downloadCsv } from "../ContractsShared";

export default function ContractReportsPage(){
 const [department,setDepartment]=useState("All");
 const departments=Array.from(new Set(contracts.map(c=>c.department)));
 const rows=useMemo(()=>contracts.filter(c=>department==="All"||c.department===department),[department]);
 const exportReport=()=>downloadCsv("contracts-service-report.csv",[["Contract ID","Employee","Department","Type","Start","End","Monthly salary","Status"],...rows.map(c=>[c.id,c.employeeName,c.department,c.contractType,c.startDate,c.endDate??"Open-ended",c.salary,c.status])]);
 const counts=["Active","Expiring Soon","Expired","Terminated","On Hold"].map(s=>({status:s,count:rows.filter(c=>c.status===s).length}));
 return <div className="p-4 sm:p-6"><PageHeader title="Contracts & Service Reports" description="Summarize contract status, renewal activity, and document review workload." action={<button onClick={exportReport} className="rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-medium text-white">Export contracts CSV</button>}/>
 <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border bg-white p-4"><label className="text-sm text-slate-600">Department</label><select value={department} onChange={e=>setDepartment(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option>All</option>{departments.map(d=><option key={d}>{d}</option>)}</select></div>
 <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{counts.map(x=><div key={x.status} className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">{x.status}</p><p className="mt-2 text-2xl font-semibold">{x.count}</p></div>)}</div>
 <div className="mt-6 grid gap-6 xl:grid-cols-2"><section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Renewal pipeline</h2><div className="mt-4 space-y-3">{renewalRequests.map(r=><div key={r.id} className="flex items-center justify-between gap-3 border-b pb-3 last:border-0"><div><p className="text-sm font-medium">{r.employeeName}</p><p className="text-xs text-slate-500">{r.currentEndDate} → {r.proposedEndDate}</p></div><StatusPill status={r.status}/></div>)}</div></section>
 <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Document review status</h2><div className="mt-4 space-y-3">{["Verified","Pending Review","Rejected"].map(s=><div key={s} className="flex items-center justify-between rounded-lg bg-slate-50 p-3"><StatusPill status={s}/><span className="font-semibold">{contractDocuments.filter(d=>d.status===s).length}</span></div>)}</div><p className="mt-4 text-xs text-slate-400">All report values are calculated from included fictional sample records.</p></section></div></div>;
}
