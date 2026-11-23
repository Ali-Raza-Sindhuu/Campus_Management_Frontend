import { useEffect, useMemo, useState } from "react";
import { apiDataClient } from "@/services/apiClient";
import { endpoints } from "@/services/endpoints";
import { PageHeader } from "../ReportsSettingsShared";
import {
  listApprovalChains,
  listDepartments,
  listDropdown,
  saveApprovalChain,
  type ApprovalChainStage,
  type ApprovalScopeType,
  type ApiEnvelope,
  type OptionRecord,
} from "../../recruitment/requisitionApi";

type Workflow={id:string;name:string;description:string;enabled:boolean;steps:string[]};
const initial:Workflow[]=[
 {id:"WF-01",name:"Leave approval",description:"Route employee leave requests to the reporting manager and HR when required.",enabled:true,steps:["Employee submits request","Manager review","HR verification","Employee notified"]},
 {id:"WF-02",name:"Recruitment requisition",description:"Review and approve new hiring requests before vacancy publication.",enabled:true,steps:["Department submits requisition","HR review","Budget approval","Authorized publication"]},
 {id:"WF-03",name:"Contract renewal",description:"Review upcoming contract expiries and extension requests.",enabled:true,steps:["Expiry reminder","Department recommendation","HR review","Authorized approval"]},
 {id:"WF-04",name:"Payroll approval",description:"Review payroll exceptions and authorize a payroll run.",enabled:false,steps:["Payroll preparation","Finance review","Final authorization","Payment processing"]},
 {id:"WF-05",name:"Performance review",description:"Coordinate self-assessment, manager review, and final sign-off.",enabled:true,steps:["Self assessment","Manager review","Calibration","Final acknowledgement"]}
];

function RequisitionApprovalChainEditor() {
 const [scopeType,setScopeType]=useState<ApprovalScopeType>("UNIVERSITY");
 const [scopeId,setScopeId]=useState("");
 const [stages,setStages]=useState<ApprovalChainStage[]>([]);
 const [departments,setDepartments]=useState<OptionRecord[]>([]);
 const [academicUnits,setAcademicUnits]=useState<OptionRecord[]>([]);
 const [designations,setDesignations]=useState<OptionRecord[]>([]);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const options=useMemo(() => scopeType==="DEPARTMENT" ? departments : scopeType==="ACADEMIC_UNIT" ? academicUnits : designations,[scopeType,departments,academicUnits,designations]);

 useEffect(() => {
  let active=true;
  Promise.all([
   listDepartments(),
   listDropdown(endpoints.admin.hrDesignations),
   apiDataClient.get<ApiEnvelope<{academicUnits:Array<{id:number;name:string}>}>>(endpoints.admin.hrOrgTree),
  ]).then(([departmentRows,designationRows,orgResponse])=>{
   if(!active)return;
   setDepartments(departmentRows);
   setDesignations(designationRows);
   setAcademicUnits(orgResponse.data.data.academicUnits ?? []);
  }).catch((reason:unknown)=>{
   if(active)setError(reason instanceof Error?reason.message:"Unable to load approval scope options.");
  });
  return ()=>{active=false;};
 },[]);

 useEffect(() => {
  let active=true;
  setLoading(true);
  setError("");
  listApprovalChains({
   scopeType,
   ...(scopeType!=="UNIVERSITY"&&scopeId?{scopeId:Number(scopeId)}:{}),
  }).then(rows=>{
   if(!active)return;
   const matching=scopeType==="UNIVERSITY"
    ? rows.filter(row=>row.scopeType==="UNIVERSITY")
    : rows.filter(row=>row.scopeType===scopeType&&row.scopeId===Number(scopeId));
   setStages(matching.map(({stageNo,roleName})=>({stageNo,roleName})));
  }).catch((reason:unknown)=>{
   if(active)setError(reason instanceof Error?reason.message:"Unable to load the requisition approval chain.");
  }).finally(()=>{if(active)setLoading(false);});
  return ()=>{active=false;};
 },[scopeType,scopeId]);

 async function save() {
  if(scopeType!=="UNIVERSITY"&&!scopeId){setError("Select an organization record for this approval chain.");return;}
  if(stages.some(stage=>!stage.roleName.trim())){setError("Every approval stage requires a role name.");return;}
  setSaving(true);setError("");setNotice("");
  try{
   const saved=await saveApprovalChain({
    scopeType,
    scopeId:scopeType==="UNIVERSITY"?null:Number(scopeId),
    stages:stages.map((stage,index)=>({stageNo:index+1,roleName:stage.roleName.trim()})),
   });
   setStages(saved.stages);
   setNotice("Requisition approval chain saved.");
  }catch(reason){
   setError(reason instanceof Error?reason.message:"Unable to save the requisition approval chain.");
  }finally{setSaving(false);}
 }

 return <section className="mb-5 rounded-xl border bg-white p-4 sm:p-5">
  <div><h2 className="font-semibold">Requisition approval chain</h2><p className="mt-1 text-sm text-slate-500">Configure the stage roles used for new submissions. In-flight requisitions retain their submitted chain.</p></div>
  {error&&<p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
  {notice&&<p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
  <div className="mt-4 grid gap-3 sm:grid-cols-2">
   <label className="text-sm font-medium">Applies to
    <select value={scopeType} onChange={event=>{setScopeType(event.target.value as ApprovalScopeType);setScopeId("");}} className="mt-1 h-10 w-full rounded-lg border px-3">
     <option value="UNIVERSITY">University-wide</option><option value="DEPARTMENT">Department</option><option value="ACADEMIC_UNIT">Academic unit</option><option value="DESIGNATION">Designation</option>
    </select>
   </label>
   {scopeType!=="UNIVERSITY"&&<label className="text-sm font-medium">Organization record
    <select value={scopeId} onChange={event=>setScopeId(event.target.value)} className="mt-1 h-10 w-full rounded-lg border px-3">
     <option value="">Select record</option>{options.map(option=><option key={option.id} value={option.id}>{option.name??option.title??option.code??option.id}</option>)}
    </select>
   </label>}
  </div>
  <div className="mt-4 space-y-2">
   {loading?<p className="text-sm text-slate-500">Loading approval stages…</p>:stages.map((stage,index)=><div key={index} className="flex items-center gap-2">
    <span className="w-16 shrink-0 text-sm font-medium text-slate-500">Stage {index+1}</span>
    <input aria-label={`Stage ${index+1} approver role`} value={stage.roleName} onChange={event=>setStages(current=>current.map((item,itemIndex)=>itemIndex===index?{...item,roleName:event.target.value}:item))} className="h-10 min-w-0 flex-1 rounded-lg border px-3 text-sm" placeholder="Existing CMS role name"/>
    <button type="button" onClick={()=>setStages(current=>current.filter((_,itemIndex)=>itemIndex!==index))} disabled={stages.length===1} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">Remove</button>
   </div>)}
   {!loading&&stages.length===0&&<p className="text-sm text-slate-500">No chain configured for this scope. Add at least one stage.</p>}
  </div>
  <div className="mt-4 flex flex-wrap justify-end gap-2">
   <button type="button" onClick={()=>setStages(current=>[...current,{stageNo:current.length+1,roleName:""}])} className="rounded-lg border px-3 py-2 text-sm font-medium">Add stage</button>
   <button type="button" onClick={()=>void save()} disabled={saving||loading||stages.length===0} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving?"Saving…":"Save chain"}</button>
  </div>
 </section>;
}

export default function WorkflowSettingsPage(){
 const [items,setItems]=useState(initial);const [expanded,setExpanded]=useState("WF-01");
 const toggle=(id:string)=>setItems(items.map(w=>w.id===id?{...w,enabled:!w.enabled}:w));
 return <div className="p-4 sm:p-6"><PageHeader title="Workflow Settings" description="Review the approval stages used by key HR processes."/><RequisitionApprovalChainEditor/>
 <div className="space-y-3">{items.map(w=><article key={w.id} className="overflow-hidden rounded-xl border bg-white"><div className="flex flex-wrap items-center justify-between gap-3 p-4"><button onClick={()=>setExpanded(expanded===w.id?"":w.id)} className="min-w-0 flex-1 text-left"><h2 className="font-semibold">{w.name}</h2><p className="mt-1 text-sm text-slate-500">{w.description}</p></button><div className="flex items-center gap-3"><span className={`text-xs font-medium ${w.enabled?"text-emerald-700":"text-slate-500"}`}>{w.enabled?"Enabled":"Disabled"}</span><input type="checkbox" aria-label={`Enable ${w.name}`} checked={w.enabled} onChange={()=>toggle(w.id)} className="h-4 w-4 accent-sky-700"/></div></div>{expanded===w.id&&<div className="border-t bg-slate-50 p-4"><p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Approval sequence</p><ol className="grid gap-2 sm:grid-cols-2">{w.steps.map((step,i)=><li key={step} className="flex items-center gap-3 rounded-lg bg-white p-3 text-sm"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-sky-100 text-xs font-semibold text-sky-700">{i+1}</span>{step}</li>)}</ol><p className="mt-3 text-xs text-slate-400">Stages are illustrative and cannot be reordered in this demo.</p></div>}</article>)}</div><p className="mt-4 text-xs text-slate-400">Workflow toggles affect local demo state only. Production workflows must be enforced by backend services and permission checks.</p></div>;
}
