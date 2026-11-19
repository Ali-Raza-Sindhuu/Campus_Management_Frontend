import { useMemo, useState } from "react";
import { feedback } from "../mockData";
import { PageHeader, StatusPill } from "../PerformanceShared";

export default function Feedback360Page(){
 const [person,setPerson]=useState("All");const [relationship,setRelationship]=useState("All");
 const people=Array.from(new Set(feedback.map(f=>f.to)));
 const rows=useMemo(()=>feedback.filter(f=>(person==="All"||f.to===person)&&(relationship==="All"||f.relationship===relationship)),[person,relationship]);
 return <div className="p-4 sm:p-6"><PageHeader title="360-Degree Feedback" description="Review multi-source feedback from managers, peers, direct reports, and self-assessments."/>
 <div className="mb-4 flex flex-col gap-3 sm:flex-row"><select value={person} onChange={e=>setPerson(e.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm"><option>All</option>{people.map(p=><option key={p}>{p}</option>)}</select><select value={relationship} onChange={e=>setRelationship(e.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm"><option>All</option>{["Manager","Peer","Direct Report","Self"].map(r=><option key={r}>{r}</option>)}</select></div>
 <div className="grid gap-4 lg:grid-cols-2">{rows.map(f=><article key={f.id} className="rounded-xl border bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-semibold">{f.to}</h2><p className="mt-1 text-xs text-slate-500">From {f.from} · {f.relationship} · {f.date}</p></div><StatusPill status={f.visibility}/></div><div className="mt-4"><h3 className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Strengths</h3><p className="mt-1 text-sm leading-6 text-slate-600">{f.strengths}</p></div><div className="mt-4"><h3 className="text-xs font-semibold uppercase tracking-wide text-amber-700">Development feedback</h3><p className="mt-1 text-sm leading-6 text-slate-600">{f.improvement}</p></div></article>)}</div>{rows.length===0&&<p className="rounded-xl border bg-white p-8 text-center text-sm text-slate-500">No feedback records match these filters.</p>}<p className="mt-4 text-xs text-slate-400">Confidential feedback should only be visible to authorized reviewers. This demo displays fictional sample comments.</p></div>;
}
