import { useMemo, useState } from "react";
import { reviews, goals, cycles } from "../mockData";
import { PageHeader, StatusPill, downloadCsv } from "../PerformanceShared";

export default function PerformanceReportsPage(){
 const [department,setDepartment]=useState("All");
 const departments=Array.from(new Set(reviews.map(r=>r.department)));
 const filtered=useMemo(()=>reviews.filter(r=>department==="All"||r.department===department),[department]);
 const completed=filtered.filter(r=>r.status==="Completed").length;const rated=filtered.filter(r=>r.managerRating!==null);
 const avg=rated.length? rated.reduce((s,r)=>s+(r.managerRating??0),0)/rated.length:0;
 const report=()=>downloadCsv("performance-report.csv",[["Review ID","Employee","Department","Manager","Status","Self rating","Manager rating"],...filtered.map(r=>[r.id,r.employeeName,r.department,r.manager,r.status,r.selfRating??"",r.managerRating??""])]);
 return <div className="p-4 sm:p-6"><PageHeader title="Performance Reports" description="Analyze review completion, ratings, and employee goal progress." action={<button onClick={report} className="rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-medium text-white">Export review report</button>}/>
 <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border bg-white p-4"><label className="text-sm text-slate-600">Department</label><select value={department} onChange={e=>setDepartment(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option>All</option>{departments.map(d=><option key={d}>{d}</option>)}</select></div>
 <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[{label:"Reviews in scope",value:filtered.length},{label:"Completed reviews",value:completed},{label:"Completion rate",value:`${filtered.length?Math.round(completed/filtered.length*100):0}%`},{label:"Average manager rating",value:avg?`${avg.toFixed(1)}/5`:"N/A"}].map(x=><div key={x.label} className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">{x.label}</p><p className="mt-2 text-2xl font-semibold">{x.value}</p></div>)}</div>
 <div className="mt-6 grid gap-6 xl:grid-cols-2"><section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Review status distribution</h2><div className="mt-4 space-y-3">{["Draft","Self Assessment","Manager Review","Calibration","Completed","Overdue"].map(s=>{const count=filtered.filter(r=>r.status===s).length;return <div key={s}><div className="mb-1 flex justify-between text-sm"><span>{s}</span><span className="font-medium">{count}</span></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-sky-600" style={{width:`${filtered.length?count/filtered.length*100:0}%`}}/></div></div>})}</div></section>
 <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Goal status overview</h2><div className="mt-4 space-y-3">{["Not Started","In Progress","At Risk","Completed"].map(s=><div key={s} className="flex items-center justify-between rounded-lg bg-slate-50 p-3"><StatusPill status={s}/><span className="font-semibold">{goals.filter(g=>s==="Not Started"?g.progress===0:g.status===s).length}</span></div>)}</div><p className="mt-4 text-xs text-slate-400">Cycle records available: {cycles.length}. Report values use fictional sample data.</p></section></div></div>;
}
