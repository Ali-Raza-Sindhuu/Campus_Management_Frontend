import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, LayoutGrid, List, Search } from 'lucide-react';
import { useAdmissionsLookups, useApplications, useCycles } from '@/features/admissions/queries';
import { useListParams } from '@/shared/hooks/useListParams';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, EmptyState, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { DataTable, FilterSelect, SearchInput, TablePagination, TableToolbar } from '@/shared/ui/DataTable';
import { formatDate } from '@/shared/lib/format';

const statusOptions=['draft','submitted','under_scrutiny','correction_requested','eligible','ineligible','offered','enrolled','withdrawn'];
const mask=(value)=>value?`${value.slice(0,5)}${'•'.repeat(Math.max(0,value.length-9))}${value.slice(-4)}`:'—';

/** A-304 Application register with list and status board. */
export default function AdmissionsApplicationsPage() {
  useDocumentTitle('Admissions applications');
  const [params,update]=useListParams({page:1,pageSize:25,search:'',sort:'-submitted','filter[cycleId]':'','filter[program]':'','filter[status]':'','filter[quotaId]':'','filter[feeStatus]':'','filter[international]':'','filter[from]':'','filter[to]':''});
  const [view,setView]=useState('list');
  const apps=useApplications({...params,pageSize:view==='board'?100:params.pageSize});
  const cycles=useCycles({page:1,pageSize:100,sort:'-opens'});
  const lookups=useAdmissionsLookups();
  const rows=apps.data?.items??[];
  const groups=useMemo(()=>Object.fromEntries(statusOptions.map((status)=>[status,rows.filter((row)=>row.status===status)])),[rows]);
  const download=()=>{
    const csv=[['Application','Applicant','CNIC','Programme','Quota','Submitted','Fee','Status'],...rows.map((r)=>[r.applicationNo,r.applicantName,mask(r.cnic),r.firstProgramCode,r.quotaName,r.submittedAt??'',r.feeStatus,r.status])].map((line)=>line.map((v)=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='admissions-applications.csv';a.click();URL.revokeObjectURL(url);
  };
  const columns=[
    {key:'applicationNo',header:'Application no.',sortKey:'application',className:'font-mono font-semibold'},
    {key:'applicantName',header:'Applicant',sortKey:'applicant',priority:1,className:'font-semibold'},
    {key:'cnic',header:'CNIC',cell:(row)=>mask(row.cnic)},
    {key:'firstProgramCode',header:'First preference',sortKey:'program',cell:(row)=>row.firstProgramCode?`${row.firstProgramCode} · ${row.firstProgramName}`:'Not selected'},
    {key:'quotaName',header:'Quota'},
    {key:'submittedAt',header:'Submitted',sortKey:'submitted',cell:(row)=>row.submittedAt?formatDate(row.submittedAt):'Draft'},
    {key:'feeStatus',header:'Fee',cell:(row)=><StatusBadge status={row.feeStatus}/>},
    {key:'documents',header:'Docs',align:'right',cell:(row)=>`${row.verifiedDocuments}/${row.totalDocuments}`},
    {key:'status',header:'Status',cell:(row)=><StatusBadge status={row.status}/>},
    {key:'open',header:'',cell:(row)=><Link className="font-semibold text-brand-700 hover:underline" to={`/admin/admissions/applications/${row.id}`}>Open</Link>},
  ];
  const filterChips=Object.keys(params).filter((key)=>key.startsWith('filter[')&&params[key]).map((key)=>({key,label:`${key.replace('filter[','').replace(']','')}: ${params[key]}`,onRemove:()=>update({[key]:''})}));
  return <div><PageHeader title="Applications" description="Review applicant records, fee status, documents and decisions." actions={<Button variant="secondary" onClick={download}><Download className="size-4"/>Export CSV</Button>}/>
    <div className="mt-6 overflow-hidden rounded-xl border border-ink-200 bg-white"><TableToolbar chips={filterChips} onClearAll={()=>update(Object.fromEntries(Object.keys(params).filter((key)=>key.startsWith('filter[')).map((key)=>[key,''])))} actions={<div className="flex gap-1"><Button size="sm" variant={view==='list'?'secondary':'ghost'} onClick={()=>setView('list')}><List className="size-4"/>List</Button><Button size="sm" variant={view==='board'?'secondary':'ghost'} onClick={()=>setView('board')}><LayoutGrid className="size-4"/>Board</Button></div>}>
      <SearchInput value={params.search} onChange={(search)=>update({search})} placeholder="Application no. or applicant…"/>
      <FilterSelect label="Cycle" value={params['filter[cycleId]']} onChange={(value)=>update({'filter[cycleId]':value})} options={(cycles.data?.items??[]).map((c)=>({value:c.id,label:c.code}))}/>
      <FilterSelect label="Programme" value={params['filter[program]']} onChange={(value)=>update({'filter[program]':value})} options={(lookups.data?.programs??[]).map((p)=>({value:p.code,label:p.code}))}/>
      <FilterSelect label="Status" value={params['filter[status]']} onChange={(value)=>update({'filter[status]':value})} options={statusOptions.map((value)=>({value,label:value.replaceAll('_',' ')}))}/>
      <FilterSelect label="Fee" value={params['filter[feeStatus]']} onChange={(value)=>update({'filter[feeStatus]':value})} options={['unpaid','pending','paid','waived'].map((value)=>({value,label:value}))}/>
      <FilterSelect label="International" value={params['filter[international]']} onChange={(value)=>update({'filter[international]':value})} options={[{value:'true',label:'Yes'},{value:'false',label:'No'}]}/>
      <div className="flex items-center gap-1"><label className="sr-only" htmlFor="apps-from">Submitted from</label><input id="apps-from" type="date" value={params['filter[from]']} onChange={(e)=>update({'filter[from]':e.target.value})} className="h-10 rounded-md border border-ink-300 px-2 text-sm"/><span className="text-ink-400">–</span><input aria-label="Submitted to" type="date" value={params['filter[to]']} onChange={(e)=>update({'filter[to]':e.target.value})} className="h-10 rounded-md border border-ink-300 px-2 text-sm"/></div>
    </TableToolbar>
    {view==='list'?<><DataTable caption="Admissions applications" columns={columns} rows={rows} loading={apps.isLoading} error={apps.error} onRetry={apps.refetch} sort={params.sort} onSort={(sort)=>update({sort})} filtered={filterChips.length>0} empty={<EmptyState icon={Search} title="No applications found" description="Applications submitted by applicants will appear here."/>}/><TablePagination meta={apps.data?.meta} onPageChange={(page)=>update({page})}/></>:apps.error?<div className="p-6 text-danger-700">{apps.error.message}</div>:<div className="grid gap-4 overflow-x-auto p-4 sm:grid-cols-2 xl:grid-cols-4">{statusOptions.filter((status)=>!['draft','withdrawn'].includes(status)).map((status)=><section key={status} className="min-w-56 rounded-lg bg-ink-50 p-3"><h2 className="mb-3 flex items-center justify-between text-sm font-bold capitalize">{status.replaceAll('_',' ')}<span className="rounded-full bg-white px-2 py-0.5 text-xs">{groups[status]?.length??0}</span></h2><div className="space-y-2">{groups[status]?.map((row)=><Link key={row.id} to={`/admin/admissions/applications/${row.id}`} className="block rounded-lg border border-ink-200 bg-white p-3 hover:border-brand-300"><p className="font-mono text-xs text-ink-500">{row.applicationNo}</p><p className="mt-1 font-semibold">{row.applicantName}</p><p className="mt-1 text-xs text-ink-500">{row.firstProgramCode??'No preference'} · {row.feeStatus}</p></Link>)}</div></section>)}</div>}
    </div></div>;
}
