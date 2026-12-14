import { useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Play } from 'lucide-react';
import { useAdmissionsLookups, useAdmissionsOperations, useCycle, useCycles, useMeritRun, useMeritRuns } from '@/features/admissions/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, EmptyState, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { formatDate } from '@/shared/lib/format';

/** A-309 Merit wizard and published ranking review. */
export default function AdmissionsMeritPage() {
  useDocumentTitle('Merit lists');
  const [cycleId,setCycleId]=useState('');
  const [cycleProgramId,setCycleProgramId]=useState('');
  const [quotaTypeId,setQuotaTypeId]=useState('');
  const [runId,setRunId]=useState(null);
  const cycles=useCycles({page:1,pageSize:100,sort:'-opens'});
  const cycle=useCycle(cycleId);
  const lookups=useAdmissionsLookups();
  const runs=useMeritRuns(cycleId?{cycleId:Number(cycleId)}:{});
  const selectedRun=useMeritRun(runId);
  const operations=useAdmissionsOperations();
  const formula=cycle.data?.programs.find((item)=>String(item.id)===cycleProgramId);
  const run=async()=>{try{const result=await operations.runMerit.mutateAsync({cycleProgramId:Number(cycleProgramId),quotaTypeId:Number(quotaTypeId)});setRunId(result.data.id);toast.success('Merit calculations saved as a draft');}catch(error){toast.error(error.message);}};
  const publish=async(id)=>{try{await operations.publishMerit.mutateAsync(id);toast.success('Merit list published to applicants');}catch(error){toast.error(error.message);}};
  const rows=runs.data??[];
  return <div><PageHeader title="Merit lists" description="Calculate ranked merit per programme and quota, review the breakdown, then publish the applicant-visible list."/>
    <section className="mt-6 rounded-xl border border-ink-200 bg-white p-5"><h2 className="font-display text-lg font-bold">Run merit</h2><p className="mt-1 text-sm text-ink-500">Select an intake, programme, and quota. Eligible applicants are scored using the formula assigned in cycle setup.</p><div className="mt-4 grid gap-3 md:grid-cols-4">
      <Select aria-label="Admission cycle" value={cycleId} onChange={(e)=>{setCycleId(e.target.value);setCycleProgramId('');}}><option value="">Cycle…</option>{(cycles.data?.items??[]).map((item)=><option key={item.id} value={item.id}>{item.code}</option>)}</Select>
      <Select aria-label="Programme" value={cycleProgramId} onChange={(e)=>setCycleProgramId(e.target.value)}><option value="">Programme…</option>{(cycle.data?.programs??[]).map((item)=><option key={item.id} value={item.id}>{item.programCode} · {item.programName}</option>)}</Select>
      <Select aria-label="Quota type" value={quotaTypeId} onChange={(e)=>setQuotaTypeId(e.target.value)}><option value="">Quota…</option>{(lookups.data?.quotas??[]).map((item)=><option key={item.id} value={item.id}>{item.name}</option>)}</Select>
      <Button onClick={run} loading={operations.runMerit.isPending} disabled={!cycleProgramId||!quotaTypeId}><Play className="size-4"/>Calculate & save draft</Button>
    </div>{formula&&<div className="mt-4 rounded-lg bg-ink-50 p-3 text-sm"><strong>{formula.meritFormulaName??'No formula assigned'}</strong><p className="mt-1 text-ink-500">{lookups.data?.formulas.find((item)=>item.id===formula.meritFormulaId)?.weights&&Object.entries(lookups.data.formulas.find((item)=>item.id===formula.meritFormulaId).weights).map(([key,value])=>`${key}: ${value}%`).join(' · ')}</p></div>}</section>
    <section className="mt-6 overflow-hidden rounded-xl border border-ink-200 bg-white"><div className="border-b border-ink-200 p-4"><h2 className="font-display text-lg font-bold">Merit runs</h2></div>{rows.length?<div className="divide-y divide-ink-100">{rows.map((item)=><div key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-semibold">{item.cycleCode} · {item.programCode} · {item.quotaName} <span className="text-ink-400">Run {item.runNo}</span></p><p className="text-sm text-ink-500">{item.entryCount} applicants · {item.publishedAt?`Published ${formatDate(item.publishedAt)}`:'Draft'}</p></div><div className="flex gap-2"><StatusBadge status={item.status}/><Button size="sm" variant="secondary" onClick={()=>setRunId(item.id)}>Review</Button>{item.status==='draft'&&<Button size="sm" onClick={()=>publish(item.id)} loading={operations.publishMerit.isPending}><CheckCircle2 className="size-4"/>Publish</Button>}</div></div>)}</div>:<div className="p-6"><EmptyState title="No merit runs" description="A merit run will appear here after calculations are saved."/></div>}</section>
    {runId&&<section className="mt-6 overflow-hidden rounded-xl border border-ink-200 bg-white"><div className="flex items-center justify-between border-b border-ink-200 p-4"><div><h2 className="font-display text-lg font-bold">{selectedRun.data?`${selectedRun.data.programCode} · ${selectedRun.data.quotaName}`:'Merit detail'}</h2><p className="text-sm text-ink-500">Formula breakdown by qualification, test, and interview component.</p></div><Button variant="ghost" onClick={()=>setRunId(null)}>Close</Button></div>{selectedRun.error?<p className="p-4 text-danger-700">{selectedRun.error.message}</p>:selectedRun.data&&<div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-ink-50 text-left"><tr>{['Position','Application','Applicant','Aggregate','Components','Decision'].map((label)=><th key={label} className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-ink-100">{selectedRun.data.entries.map((entry)=><tr key={entry.id}><td className="px-4 py-3 font-bold">{entry.position}</td><td className="px-4 py-3 font-mono">{entry.applicationNo}</td><td className="px-4 py-3">{entry.applicantName}</td><td className="px-4 py-3 font-semibold">{Number(entry.aggregate).toFixed(3)}</td><td className="px-4 py-3">{Object.entries(entry.components).map(([key,value])=>`${key}: ${value}`).join(' · ')}</td><td className="px-4 py-3"><StatusBadge status={entry.decision}/></td></tr>)}</tbody></table></div>}</section>}
  </div>;
}
