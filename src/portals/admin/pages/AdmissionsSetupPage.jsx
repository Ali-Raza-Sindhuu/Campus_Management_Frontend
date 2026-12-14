import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { FileCheck2, ListChecks, Scale, ShieldCheck } from 'lucide-react';
import { useAdmissionsSetup, useAdmissionsSetupMutations } from '@/features/admissions/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, EmptyState, PageHeader, Tabs } from '@/shared/ui';
import { Field, Input, Textarea } from '@/shared/ui/Field';

const resources = [
  {value:'quota-types',label:'Quota types',icon:ShieldCheck},
  {value:'eligibility-rule-sets',label:'Eligibility rules',icon:ListChecks},
  {value:'merit-formulas',label:'Merit formulas',icon:Scale},
  {value:'document-types',label:'Document types',icon:FileCheck2},
];
const emptyForm = (resource) => resource==='quota-types' ? {code:'',name:'',status:'active'} : resource==='eligibility-rule-sets' ? {name:'',summary:'',rules:[{qualificationLevel:'intermediate',minPercent:50,requiredSubjects:[],minTestScore:null,note:''}]} : resource==='merit-formulas' ? {name:'',weights:{matric:10,intermediate:40,test:50,interview:0},tieBreakers:['intermediate','test']} : {code:'',name:'',isMandatory:true,acceptedMime:['application/pdf','image/jpeg','image/png'],status:'active'};

function ResourcePanel({resource}) {
  const query=useAdmissionsSetup(resource);
  const mutations=useAdmissionsSetupMutations(resource);
  const [form,setForm]=useState(emptyForm(resource));
  const [mimeText,setMimeText]=useState('application/pdf, image/jpeg, image/png');
  const [ruleText,setRuleText]=useState(JSON.stringify(emptyForm('eligibility-rule-sets').rules,null,2));
  useEffect(()=>{setForm(emptyForm(resource));},[resource]);
  const set=(key,value)=>setForm((current)=>({...current,[key]:value}));
  const edit=(row)=>{
    if(resource==='quota-types')setForm({id:row.id,version:row.version,code:row.code,name:row.name,status:row.status});
    if(resource==='eligibility-rule-sets'){setForm({id:row.id,name:row.name,summary:row.summary??'',rules:row.rules});setRuleText(JSON.stringify(row.rules,null,2));}
    if(resource==='merit-formulas')setForm({id:row.id,version:row.version,name:row.name,weights:row.weights,tieBreakers:row.tieBreakers,status:row.status});
    if(resource==='document-types'){setForm({id:row.id,version:row.version,code:row.code,name:row.name,isMandatory:row.isMandatory,status:row.status,acceptedMime:row.acceptedMime});setMimeText(row.acceptedMime.join(', '));}
  };
  const reset=()=>{setForm(emptyForm(resource));setMimeText('application/pdf, image/jpeg, image/png');setRuleText(JSON.stringify(emptyForm('eligibility-rule-sets').rules,null,2));};
  const save=async(event)=>{
    event.preventDefault();
    try {
      const body={...form,resource};
      if(resource==='quota-types')body.code=body.code.toUpperCase();
      if(resource==='document-types'){body.code=body.code.toUpperCase();body.acceptedMime=mimeText.split(',').map((item)=>item.trim()).filter(Boolean);}
      if(resource==='eligibility-rule-sets')body.rules=JSON.parse(ruleText);
      if(resource==='merit-formulas')body.tieBreakers=typeof body.tieBreakers==='string'?body.tieBreakers.split(',').map((item)=>item.trim()).filter(Boolean):body.tieBreakers;
      await mutations.save.mutateAsync(body);toast.success(form.id?'Setup updated':'Setup created');reset();
    } catch(error) { toast.error(error instanceof SyntaxError?'Rules must be valid JSON.':error.message); }
  };
  const remove=async(id)=>{try{await mutations.remove.mutateAsync({id});toast.success('Quota type deleted');}catch(error){toast.error(error.message);}};
  const items=query.data??[];
  return <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
    <section className="rounded-xl border border-ink-200 bg-white p-5"><h2 className="font-display text-lg font-bold">{resources.find((item)=>item.value===resource)?.label}</h2><div className="mt-4 divide-y divide-ink-100">{items.map((row)=><div key={row.id} className="flex items-start justify-between gap-4 py-3"><div><p className="font-semibold text-ink-900">{row.code ? <span className="mr-2 font-mono text-ink-500">{row.code}</span>:null}{row.name}</p><p className="mt-1 text-sm text-ink-500">{resource==='quota-types'?row.status:resource==='eligibility-rule-sets'?`${row.rules.length} qualification rules`:resource==='merit-formulas'?`Weights: ${Object.entries(row.weights).map(([k,v])=>`${k} ${v}%`).join(' · ')}`:`${row.isMandatory?'Required':'Optional'} · ${row.acceptedMime.join(', ')}`}</p></div><div className="flex shrink-0 gap-2"><Button size="sm" variant="secondary" onClick={()=>edit(row)}>Edit</Button>{resource==='quota-types'&&<Button size="sm" variant="ghost" onClick={()=>remove(row.id)}>Delete</Button>}</div></div>)}{!query.isLoading&&!items.length&&<EmptyState title="No setup records" description="Add the first record using the form."/>}{query.error&&<p className="py-3 text-sm text-danger-700">{query.error.message}</p>}</div></section>
    <form onSubmit={save} className="h-fit space-y-4 rounded-xl border border-ink-200 bg-white p-5"><div><h2 className="font-display text-lg font-bold">{form.id?'Edit':'Add'} {resources.find((item)=>item.value===resource)?.label.toLowerCase().replace(/s$/,'')}</h2><p className="text-sm text-ink-500">Changes are used by cycle setup and application review.</p></div>
      {resource==='quota-types'&&<><Field label="Code" required>{(props)=><Input required maxLength={30} value={form.code} onChange={(e)=>set('code',e.target.value)} {...props}/>}</Field><Field label="Name" required>{(props)=><Input required maxLength={120} value={form.name} onChange={(e)=>set('name',e.target.value)} {...props}/>}</Field><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.status==='active'} onChange={(e)=>set('status',e.target.checked?'active':'inactive')}/>Active</label></>}
      {resource==='eligibility-rule-sets'&&<><Field label="Rule set name" required>{(props)=><Input required maxLength={150} value={form.name} onChange={(e)=>set('name',e.target.value)} {...props}/>}</Field><Field label="Summary">{(props)=><Input maxLength={400} value={form.summary} onChange={(e)=>set('summary',e.target.value)} {...props}/>}</Field><Field label="Rules (JSON)" helper="Qualification level, minimum percent, required subjects, optional minimum test score." required>{(props)=><Textarea rows={12} value={ruleText} onChange={(e)=>setRuleText(e.target.value)} {...props}/>}</Field></>}
      {resource==='merit-formulas'&&<><Field label="Formula name" required>{(props)=><Input required maxLength={150} value={form.name} onChange={(e)=>set('name',e.target.value)} {...props}/>}</Field><Field label="Weights (JSON; total 100)" required>{(props)=><Textarea rows={6} value={JSON.stringify(form.weights,null,2)} onChange={(e)=>{try{set('weights',JSON.parse(e.target.value));}catch{}}} {...props}/>}</Field><Field label="Tie breakers (comma separated)">{(props)=><Input value={form.tieBreakers.join(', ')} onChange={(e)=>set('tieBreakers',e.target.value.split(',').map((x)=>x.trim()))} {...props}/>}</Field><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.status==='active'} onChange={(e)=>set('status',e.target.checked?'active':'inactive')}/>Active</label></>}
      {resource==='document-types'&&<><Field label="Code" required>{(props)=><Input required maxLength={30} value={form.code} onChange={(e)=>set('code',e.target.value)} {...props}/>}</Field><Field label="Name" required>{(props)=><Input required maxLength={120} value={form.name} onChange={(e)=>set('name',e.target.value)} {...props}/>}</Field><Field label="Accepted MIME types" helper="Comma separated values">{(props)=><Input value={mimeText} onChange={(e)=>setMimeText(e.target.value)} {...props}/>}</Field><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isMandatory} onChange={(e)=>set('isMandatory',e.target.checked)}/>Mandatory for submission</label></>}
      <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={reset}>Clear</Button><Button type="submit" loading={mutations.save.isPending}>Save</Button></div>
    </form>
  </div>;
}

/** A-303 Quotas, eligibility rule sets, merit formulas and required document types. */
export default function AdmissionsSetupPage() {
  useDocumentTitle('Admissions setup');
  const [tab,setTab]=useState('quota-types');
  const tabs=resources.map(({value,label,icon:Icon})=>({value,label,content:<ResourcePanel key={value} resource={value}/> }));
  return <div><PageHeader title="Admissions setup" description="Configure quota types, qualification rules, merit scoring and required documents."/><div className="mt-6"><Tabs value={tab} onValueChange={setTab} tabs={tabs} label="Admissions setup"/></div></div>;
}
