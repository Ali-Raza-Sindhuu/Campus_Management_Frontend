import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CalendarDays, Plus, Settings2 } from 'lucide-react';
import { useAdmissionsLookups, useCycle, useCycleMutations, useCycles } from '@/features/admissions/queries';
import { useListParams } from '@/shared/hooks/useListParams';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, EmptyState, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { DataTable, FilterSelect, SearchInput, TablePagination, TableToolbar } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { Field, Input } from '@/shared/ui/Field';
import { formatDate, formatMoney } from '@/shared/lib/format';

function CycleForm({ lookups, onSave, busy }) {
  const [form, setForm] = useState({ code:'',name:'',intakeTermId:'',opensAt:'',closesAt:'',applicationFee:'0' });
  const set = (key,value) => setForm((current)=>({...current,[key]:value}));
  const submit = async (event) => { event.preventDefault(); await onSave({ ...form, code:form.code.toUpperCase(), intakeTermId:Number(form.intakeTermId), applicationFee:Number(form.applicationFee), opensAt:new Date(form.opensAt).toISOString(), closesAt:new Date(form.closesAt).toISOString() }); };
  return <form id="cycle-form" onSubmit={submit} className="space-y-4">
    <Field label="Cycle code" required>{(props)=><Input required maxLength={20} placeholder="FA27" value={form.code} onChange={(e)=>set('code',e.target.value)} {...props} />}</Field>
    <Field label="Cycle name" required>{(props)=><Input required maxLength={150} placeholder="Fall 2027 Admissions" value={form.name} onChange={(e)=>set('name',e.target.value)} {...props} />}</Field>
    <Field label="Intake term" required>{(props)=><Select required value={form.intakeTermId} onChange={(e)=>set('intakeTermId',e.target.value)} {...props}><option value="">Choose academic term…</option>{lookups.terms.map((term)=><option key={term.id} value={term.id}>{term.code} · {term.name}</option>)}</Select>}</Field>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Opens" required>{(props)=><Input type="datetime-local" required value={form.opensAt} onChange={(e)=>set('opensAt',e.target.value)} {...props} />}</Field>
      <Field label="Closes" required>{(props)=><Input type="datetime-local" required value={form.closesAt} onChange={(e)=>set('closesAt',e.target.value)} {...props} />}</Field>
    </div>
    <Field label="Application fee (PKR)" required>{(props)=><Input type="number" min="0" step="1" required value={form.applicationFee} onChange={(e)=>set('applicationFee',e.target.value)} {...props} />}</Field>
    <Button type="submit" loading={busy} className="sr-only">Create cycle</Button>
  </form>;
}

function SeatEditor({ cycle, lookups, onSave, busy }) {
  const [rows,setRows] = useState([]);
  useEffect(()=>setRows((cycle?.programs ?? []).map((item)=>({ programId:String(item.programId),totalSeats:item.totalSeats,requiresTest:Boolean(item.requiresTest),requiresInterview:Boolean(item.requiresInterview),eligibilityRuleSetId:item.eligibilityRuleSetId ? String(item.eligibilityRuleSetId) : '',meritFormulaId:item.meritFormulaId ? String(item.meritFormulaId) : '',quotas:Object.fromEntries(lookups.quotas.map((q)=>[q.id,item.quotas.find((x)=>x.quotaTypeId===q.id)?.seats ?? 0])) }))),[cycle?.id,lookups.quotas]);
  const edit=(index,key,value)=>setRows((items)=>items.map((item,i)=>i===index?{...item,[key]:value}:item));
  const submit=()=>onSave(rows.map((row)=>({ programId:Number(row.programId),totalSeats:Number(row.totalSeats),requiresTest:row.requiresTest,requiresInterview:row.requiresInterview,eligibilityRuleSetId:row.eligibilityRuleSetId?Number(row.eligibilityRuleSetId):null,meritFormulaId:row.meritFormulaId?Number(row.meritFormulaId):null,quotas:Object.entries(row.quotas).filter(([,seats])=>Number(seats)>0).map(([quotaTypeId,seats])=>({quotaTypeId:Number(quotaTypeId),seats:Number(seats)})) })));
  return <section className="mt-6 rounded-xl border border-ink-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-lg font-bold">Programmes & seats</h2><p className="text-sm text-ink-500">Choose programmes, quota allocations, eligibility and merit settings before opening the cycle.</p></div><Button size="sm" variant="secondary" onClick={()=>setRows((items)=>[...items,{programId:'',totalSeats:30,requiresTest:true,requiresInterview:false,eligibilityRuleSetId:'',meritFormulaId:'',quotas:{}}])}><Plus className="size-4" />Add programme</Button></div>
    {!rows.length ? <p className="py-8 text-center text-sm text-ink-500">Add a programme to configure this intake.</p> : <div className="mt-4 space-y-4">{rows.map((row,index)=><div key={`${row.programId}-${index}`} className="rounded-lg border border-ink-200 p-4"><div className="grid gap-3 md:grid-cols-[2fr_100px_140px_140px_auto]">
      <Select aria-label="Programme" value={row.programId} onChange={(e)=>edit(index,'programId',e.target.value)}><option value="">Choose programme…</option>{lookups.programs.map((program)=><option key={program.id} value={program.id}>{program.code} · {program.name}</option>)}</Select>
      <Input aria-label="Total seats" type="number" min="1" value={row.totalSeats} onChange={(e)=>edit(index,'totalSeats',e.target.value)} />
      <Select aria-label="Eligibility rules" value={row.eligibilityRuleSetId} onChange={(e)=>edit(index,'eligibilityRuleSetId',e.target.value)}><option value="">Eligibility rules…</option>{lookups.ruleSets.map((set)=><option key={set.id} value={set.id}>{set.name}</option>)}</Select>
      <Select aria-label="Merit formula" value={row.meritFormulaId} onChange={(e)=>edit(index,'meritFormulaId',e.target.value)}><option value="">Merit formula…</option>{lookups.formulas.map((formula)=><option key={formula.id} value={formula.id}>{formula.name}</option>)}</Select>
      <Button variant="ghost" size="sm" onClick={()=>setRows((items)=>items.filter((_,i)=>i!==index))}>Remove</Button>
      </div><div className="mt-3 flex flex-wrap gap-4 text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={row.requiresTest} onChange={(e)=>edit(index,'requiresTest',e.target.checked)} />Admission test required</label><label className="flex items-center gap-2"><input type="checkbox" checked={row.requiresInterview} onChange={(e)=>edit(index,'requiresInterview',e.target.checked)} />Interview required</label></div>
      {lookups.quotas.length>0&&<div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{lookups.quotas.map((quota)=><label key={quota.id} className="text-xs font-semibold text-ink-600">{quota.name} seats<Input className="mt-1" type="number" min="0" value={row.quotas[quota.id] ?? 0} onChange={(e)=>edit(index,'quotas',{...row.quotas,[quota.id]:e.target.value})} /></label>)}</div>}</div>)}</div>}
    <div className="mt-4 flex justify-end"><Button onClick={submit} loading={busy} disabled={rows.some((r)=>!r.programId)}>Save programme seats</Button></div>
  </section>;
}

/** A-302 Cycles & seats. Cycle dates and programme availability are sourced from Academic. */
export default function AdmissionCyclesPage() {
  useDocumentTitle('Cycles & seats');
  const [params,update] = useListParams({ page:1,pageSize:25,search:'',sort:'-opens','filter[status]':'' });
  const cycles = useCycles(params);
  const lookups = useAdmissionsLookups();
  const mutations = useCycleMutations();
  const [createOpen,setCreateOpen] = useState(false);
  const [selectedId,setSelectedId] = useState(null);
  const cycle = useCycle(selectedId);
  const save = async (body) => { try { await mutations.create.mutateAsync(body); toast.success('Admission cycle created'); setCreateOpen(false); } catch(error) { toast.error(error.message); } };
  const setStatus = async (row,action) => { try { await mutations.transition.mutateAsync({id:row.id,action}); toast.success(`Cycle ${action}d`); } catch(error) { toast.error(error.message); } };
  const savePrograms = async (programs) => { try { await mutations.savePrograms.mutateAsync({id:selectedId,programs}); toast.success('Programme seats saved'); } catch(error) { toast.error(error.message); } };
  const columns = [
    {key:'code',header:'Code',sortKey:'code',className:'font-mono font-semibold'},
    {key:'name',header:'Cycle',sortKey:'name',className:'font-medium'},
    {key:'intakeTermCode',header:'Intake term'},
    {key:'dates',header:'Application dates',cell:(row)=><span>{formatDate(row.opensAt)} – {formatDate(row.closesAt)}</span>},
    {key:'applicationFee',header:'Fee',align:'right',cell:(row)=>formatMoney(row.applicationFee)},
    {key:'programCount',header:'Programmes',align:'right'},
    {key:'totalSeats',header:'Seats',align:'right'},
    {key:'status',header:'Status',cell:(row)=><StatusBadge status={row.status} />},
    {key:'actions',header:'',cell:(row)=><div className="flex gap-1"><Button size="sm" variant="secondary" onClick={()=>setSelectedId(row.id)}><Settings2 className="size-4"/>Seats</Button>{row.status==='draft'&&<Button size="sm" onClick={()=>setStatus(row,'open')}>Open</Button>}{row.status==='open'&&<Button size="sm" variant="secondary" onClick={()=>setStatus(row,'close')}>Close</Button>}{row.status==='closed'&&<Button size="sm" variant="ghost" onClick={()=>setStatus(row,'archive')}>Archive</Button>}</div>},
  ];
  return <div><PageHeader title="Cycles & seats" description="Plan admission windows and the programmes, seats and eligibility rules available for each intake." actions={<Button onClick={()=>setCreateOpen(true)}><Plus className="size-4"/>Create cycle</Button>} />
    <div className="mt-6 overflow-hidden rounded-xl border border-ink-200 bg-white"><TableToolbar><SearchInput value={params.search} onChange={(search)=>update({search})} placeholder="Search cycle code or name…"/><FilterSelect label="Status" value={params['filter[status]']} onChange={(value)=>update({'filter[status]':value})} options={['draft','open','closed','archived'].map((value)=>({value,label:value}))}/></TableToolbar><DataTable caption="Admission cycles" columns={columns} rows={cycles.data?.items} loading={cycles.isLoading} error={cycles.error} onRetry={cycles.refetch} sort={params.sort} onSort={(sort)=>update({sort})} empty={<EmptyState icon={CalendarDays} title="No admission cycles" description="Create an intake cycle to begin admissions." action={<Button onClick={()=>setCreateOpen(true)}><Plus className="size-4"/>Create cycle</Button>}/>} /><TablePagination meta={cycles.data?.meta} onPageChange={(page)=>update({page})}/></div>
    <Drawer open={createOpen} onOpenChange={setCreateOpen} title="Create admission cycle" footer={({requestClose})=><div className="flex justify-end gap-2"><Button variant="secondary" onClick={requestClose}>Cancel</Button><Button type="submit" form="cycle-form" loading={mutations.create.isPending}>Create cycle</Button></div>}>{lookups.data&&<CycleForm lookups={lookups.data} onSave={save} busy={mutations.create.isPending}/>}</Drawer>
    <Drawer open={Boolean(selectedId)} onOpenChange={(open)=>!open&&setSelectedId(null)} title={cycle.data?`${cycle.data.code} · Programme seats`:'Programme seats'} width="wide" footer={({requestClose})=><div className="flex justify-end"><Button variant="secondary" onClick={requestClose}>Close</Button></div>}>{cycle.isError?<div className="p-4 text-danger-700">{cycle.error.message}</div>:cycle.data&&lookups.data&&<SeatEditor cycle={cycle.data} lookups={lookups.data} onSave={savePrograms} busy={mutations.savePrograms.isPending}/>}</Drawer>
  </div>;
}
