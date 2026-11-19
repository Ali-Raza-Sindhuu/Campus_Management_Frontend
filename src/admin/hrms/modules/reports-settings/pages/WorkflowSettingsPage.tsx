import { useState } from "react";
import { PageHeader } from "../ReportsSettingsShared";

type Workflow={id:string;name:string;description:string;enabled:boolean;steps:string[]};
const initial:Workflow[]=[
 {id:"WF-01",name:"Leave approval",description:"Route employee leave requests to the reporting manager and HR when required.",enabled:true,steps:["Employee submits request","Manager review","HR verification","Employee notified"]},
 {id:"WF-02",name:"Recruitment requisition",description:"Review and approve new hiring requests before vacancy publication.",enabled:true,steps:["Department submits requisition","HR review","Budget approval","Authorized publication"]},
 {id:"WF-03",name:"Contract renewal",description:"Review upcoming contract expiries and extension requests.",enabled:true,steps:["Expiry reminder","Department recommendation","HR review","Authorized approval"]},
 {id:"WF-04",name:"Payroll approval",description:"Review payroll exceptions and authorize a payroll run.",enabled:false,steps:["Payroll preparation","Finance review","Final authorization","Payment processing"]},
 {id:"WF-05",name:"Performance review",description:"Coordinate self-assessment, manager review, and final sign-off.",enabled:true,steps:["Self assessment","Manager review","Calibration","Final acknowledgement"]}
];
export default function WorkflowSettingsPage(){
 const [items,setItems]=useState(initial);const [expanded,setExpanded]=useState("WF-01");
 const toggle=(id:string)=>setItems(items.map(w=>w.id===id?{...w,enabled:!w.enabled}:w));
 return <div className="p-4 sm:p-6"><PageHeader title="Workflow Settings" description="Review the approval stages used by key HR processes."/>
 <div className="space-y-3">{items.map(w=><article key={w.id} className="overflow-hidden rounded-xl border bg-white"><div className="flex flex-wrap items-center justify-between gap-3 p-4"><button onClick={()=>setExpanded(expanded===w.id?"":w.id)} className="min-w-0 flex-1 text-left"><h2 className="font-semibold">{w.name}</h2><p className="mt-1 text-sm text-slate-500">{w.description}</p></button><div className="flex items-center gap-3"><span className={`text-xs font-medium ${w.enabled?"text-emerald-700":"text-slate-500"}`}>{w.enabled?"Enabled":"Disabled"}</span><input type="checkbox" aria-label={`Enable ${w.name}`} checked={w.enabled} onChange={()=>toggle(w.id)} className="h-4 w-4 accent-sky-700"/></div></div>{expanded===w.id&&<div className="border-t bg-slate-50 p-4"><p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Approval sequence</p><ol className="grid gap-2 sm:grid-cols-2">{w.steps.map((step,i)=><li key={step} className="flex items-center gap-3 rounded-lg bg-white p-3 text-sm"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-sky-100 text-xs font-semibold text-sky-700">{i+1}</span>{step}</li>)}</ol><p className="mt-3 text-xs text-slate-400">Stages are illustrative and cannot be reordered in this demo.</p></div>}</article>)}</div><p className="mt-4 text-xs text-slate-400">Workflow toggles affect local demo state only. Production workflows must be enforced by backend services and permission checks.</p></div>;
}
