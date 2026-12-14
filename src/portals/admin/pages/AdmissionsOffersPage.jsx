import { useState } from 'react';
import { toast } from 'sonner';
import { Check, Clock3, Send, X } from 'lucide-react';
import { useAdmissionsOperations, useCycle, useCycles, useMeritRuns, useOffers, useSeatLedger } from '@/features/admissions/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, EmptyState, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { Input } from '@/shared/ui/Field';
import { formatDate } from '@/shared/lib/format';

/** A-310 Offer issue and response tracking, with the Academic intake seat ledger. */
export default function AdmissionsOffersPage() {
  useDocumentTitle('Admission offers');
  const [cycleId,setCycleId]=useState(''); const [runId,setRunId]=useState(''); const [expiry,setExpiry]=useState(''); const [ledgerId,setLedgerId]=useState('');
  const cycles=useCycles({page:1,pageSize:100,sort:'-opens'}); const selectedCycle=useCycle(cycleId); const runs=useMeritRuns(cycleId?{cycleId:Number(cycleId)}:{}); const offers=useOffers(cycleId?{cycleId:Number(cycleId)}:{}); const ledger=useSeatLedger(ledgerId); const ops=useAdmissionsOperations();
  const act=async(id,action,body={})=>{try{await ops.offerAction.mutateAsync({id,action,body});toast.success(action==='confirm-enrollment'?'Enrollment confirmed and sent to Academic':'Offer updated');}catch(e){toast.error(e.message);}};
  const issue=async()=>{try{await ops.issue.mutateAsync({meritRunId:Number(runId),expiresAt:new Date(expiry).toISOString()});toast.success('Offers issued');}catch(e){toast.error(e.message);}};
  const rows=offers.data??[];
  return <div><PageHeader title="Offers & enrollment" description="Issue offers from published merit lists, track applicant responses, and hand confirmed seats to Academic."/>
    <section className="mt-5 rounded-xl border border-ink-200 bg-white p-4"><h2 className="font-display text-lg font-bold">Issue offers</h2><div className="mt-3 grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto]">
      <Select aria-label="Admission cycle" value={cycleId} onChange={e=>{setCycleId(e.target.value);setRunId('');}}><option value="">Choose cycle…</option>{(cycles.data?.items??[]).map(c=><option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}</Select>
      <Select aria-label="Published merit run" value={runId} onChange={e=>setRunId(e.target.value)}><option value="">Published merit list…</option>{(runs.data??[]).filter(r=>r.status==='published').map(r=><option key={r.id} value={r.id}>{r.programCode} · {r.quotaName} · run {r.runNo}</option>)}</Select>
      <Input aria-label="Offer expiry" type="datetime-local" value={expiry} onChange={e=>setExpiry(e.target.value)}/><Button onClick={issue} disabled={!runId||!expiry} loading={ops.issue.isPending}><Send className="size-4"/>Issue offers</Button>
    </div></section>
    <section className="mt-5 overflow-hidden rounded-xl border border-ink-200 bg-white"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 p-4"><h2 className="font-display text-lg font-bold">Offer register</h2><Select aria-label="Seat ledger programme cycle" className="max-w-sm" value={ledgerId} onChange={e=>setLedgerId(e.target.value)}><option value="">View seat ledger by programme…</option>{(selectedCycle.data?.programs??[]).map(p=><option key={p.id} value={p.id}>{selectedCycle.data.code} · {p.programCode}</option>)}</Select></div>
      {rows.length?<div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-ink-50 text-left"><tr>{['Offer','Applicant','Programme / quota','Expiry','Fee','Required documents','Status','Actions'].map(x=><th key={x} className="px-3 py-3 font-semibold">{x}</th>)}</tr></thead><tbody className="divide-y divide-ink-100">{rows.map(o=><tr key={o.id}><td className="px-3 py-3 font-mono">{o.offerNo}<div className="text-xs text-ink-500">{o.applicationNo}</div></td><td className="px-3 py-3">{o.applicantName}</td><td className="px-3 py-3">{o.programCode} · {o.quotaName}</td><td className="px-3 py-3">{formatDate(o.expiresAt)}</td><td className="px-3 py-3"><StatusBadge status={o.feeStatus}/></td><td className="px-3 py-3">{o.verifiedRequiredDocuments} verified</td><td className="px-3 py-3"><StatusBadge status={o.status}/></td><td className="px-3 py-3"><div className="flex gap-1">{['issued','accepted','fee_paid'].includes(o.status)&&<><Button size="sm" variant="secondary" title="Extend expiry" onClick={()=>{const next=window.prompt('New expiry (ISO date/time)',new Date(Date.now()+7*86400000).toISOString());if(next)act(o.id,'extend',{expiresAt:new Date(next).toISOString()});}}><Clock3 className="size-4"/></Button><Button size="sm" variant="secondary" title="Confirm enrollment" disabled={o.feeStatus!=='paid'} onClick={()=>act(o.id,'confirm-enrollment')}><Check className="size-4"/></Button><Button size="sm" variant="ghost" title="Revoke offer" onClick={()=>act(o.id,'revoke',{reason:'Revoked by admissions'})}><X className="size-4"/></Button></>}</div></td></tr>)}</tbody></table></div>:<div className="p-6"><EmptyState title="No offers" description="Select a published merit run to issue offers."/></div>}
    </section>
    {ledgerId&&<section className="mt-5 rounded-xl border border-ink-200 bg-white p-4"><h2 className="font-display text-lg font-bold">Seat ledger</h2>{ledger.error?<p className="mt-2 text-danger-700">{ledger.error.message}</p>:<div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{(ledger.data??[]).map(row=><article key={row.quotaTypeId} className="rounded-lg bg-ink-50 p-3"><p className="font-semibold">{row.quotaName}</p><p className="mt-1 text-sm text-ink-500">{row.confirmed} enrolled · {row.held} held</p><p className="text-sm">{row.available} of {row.seats} seats available</p></article>)}</div>}</section>}
  </div>;
}
