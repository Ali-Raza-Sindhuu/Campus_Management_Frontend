import { useState } from "react";
import { contracts } from "../mockData";
import { PageHeader, StatusPill } from "../ContractsShared";

type Review={id:string;employee:string;role:string;due:string;manager:string;outcome:"Pending"|"Confirmed"|"Extended"|"Not Confirmed";notes:string};
const initial:Review[]=[
 {id:"PRO-001",employee:"Hamza Ali",role:"Lab Engineer",due:"2026-11-25",manager:"Dr. Imran Shah",outcome:"Pending",notes:"Initial probation review due."},
 {id:"PRO-002",employee:"Nida Fatima",role:"Research Assistant",due:"2026-10-30",manager:"Prof. Sara Noor",outcome:"Confirmed",notes:"Performance met expected standards."},
 {id:"PRO-003",employee:"Omar Farooq",role:"IT Support Officer",due:"2026-12-10",manager:"Mr. Bilal Ahmed",outcome:"Pending",notes:"Collect supervisor feedback."}
];
export default function ProbationReviewsPage(){
 const [items,setItems]=useState(initial); const [filter,setFilter]=useState("All");
 const decide=(id:string,outcome:Review["outcome"])=>setItems(items.map(r=>r.id===id?{...r,outcome}:r));
 const probationContracts=contracts.filter(c=>c.contractType==="Probation");
 return <div className="p-4 sm:p-6"><PageHeader title="Probation Reviews" description="Track probation periods and record confirmation or extension decisions."/>
 <div className="mb-5 rounded-xl border bg-white p-4"><p className="text-sm font-medium">Probation contracts in contract register</p><p className="mt-1 text-2xl font-semibold">{probationContracts.length}</p><p className="text-xs text-slate-500">The review list below also includes fictional sample review records.</p></div>
 <div className="mb-4"><select value={filter} onChange={e=>setFilter(e.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm"><option>All</option>{["Pending","Confirmed","Extended","Not Confirmed"].map(x=><option key={x}>{x}</option>)}</select></div>
 <div className="space-y-3">{items.filter(r=>filter==="All"||r.outcome===filter).map(r=><article key={r.id} className="rounded-xl border bg-white p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{r.employee}</h2><p className="mt-1 text-xs text-slate-500">{r.id} · {r.role}</p></div><StatusPill status={r.outcome==="Confirmed"?"Approved":r.outcome==="Pending"?"Under Review":r.outcome==="Extended"?"On Hold":"Rejected"}/></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><div><p className="text-xs text-slate-400">Review due</p><p className="mt-1 text-sm font-medium">{r.due}</p></div><div><p className="text-xs text-slate-400">Supervisor</p><p className="mt-1 text-sm font-medium">{r.manager}</p></div></div><p className="mt-3 text-sm text-slate-600">{r.notes}</p>{r.outcome==="Pending"&&<div className="mt-4 flex flex-wrap gap-2"><button onClick={()=>decide(r.id,"Confirmed")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white">Confirm employment</button><button onClick={()=>decide(r.id,"Extended")} className="rounded-lg border px-3 py-1.5 text-xs">Extend probation</button><button onClick={()=>decide(r.id,"Not Confirmed")} className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs text-rose-700">Do not confirm</button></div>}</article>)}</div></div>;
}
