import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Building2, ChevronDown, Download, Globe2, ListFilter, Plus, Search } from 'lucide-react';
import { useAdmissionsLookups, useApplications, useCycles } from '@/features/admissions/queries';
import { useListParams } from '@/shared/hooks/useListParams';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, EmptyState, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { DataTable, SearchInput, TablePagination, TableToolbar } from '@/shared/ui/DataTable';
import { formatDate } from '@/shared/lib/format';
import { DateRangePicker } from '../components/DateRangePicker';

const statusOptions=['draft','submitted','under_scrutiny','correction_requested','eligible','ineligible','offered','enrolled','withdrawn'];
const mask=(value)=>value?`${value.slice(0,5)}${'•'.repeat(Math.max(0,value.length-9))}${value.slice(-4)}`:'—';

/** A-304 Application register. */
export default function AdmissionsApplicationsPage() {
  useDocumentTitle('Admissions applications');
  const [params,update]=useListParams({page:1,pageSize:10,search:'',sort:'-submitted','filter[cycleId]':'','filter[program]':'','filter[status]':'','filter[quotaId]':'','filter[feeStatus]':'','filter[international]':'','filter[channel]':'','filter[from]':'','filter[to]':''});
  const [filtersOpen,setFiltersOpen]=useState(false);
  const apps=useApplications(params);
  const cycles=useCycles({page:1,pageSize:100,sort:'-opens'});
  const lookups=useAdmissionsLookups();
  const rows=apps.data?.items??[];
  const download=()=>{
    const csv=[['Application','Applicant','CNIC','Programme','Quota','Submitted','Fee','Status'],...rows.map((r)=>[r.applicationNo,r.applicantName,mask(r.cnic),r.firstProgramCode,r.quotaName,r.submittedAt??'',r.feeStatus,r.status])].map((line)=>line.map((v)=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='admissions-applications.csv';a.click();URL.revokeObjectURL(url);
  };
  const columns=[
    {key:'applicationNo',header:'Application no.',sortKey:'application',className:'font-mono text-[13px] text-ink-900'},
    {key:'applicantName',header:'Applicant',sortKey:'applicant',priority:1,className:'font-medium text-ink-900'},
    {key:'cnic',header:'CNIC',cell:(row)=>mask(row.cnic)},
    {key:'firstProgramCode',header:'First preference',sortKey:'program',cell:(row)=>row.firstProgramCode?`${row.firstProgramCode} · ${row.firstProgramName}`:'Not selected'},
    {key:'quotaName',header:'Quota'},
    {key:'channel',header:'Channel',cell:(row)=>row.channel==='walk_in'?<span className="inline-flex items-center gap-1.5 text-ink-700"><Building2 className="size-3.5 text-brand-600" aria-hidden="true"/>Walk-in</span>:<span className="inline-flex items-center gap-1.5 text-ink-700"><Globe2 className="size-3.5 text-ink-400" aria-hidden="true"/>Online</span>},
    {key:'submittedAt',header:'Submitted',sortKey:'submitted',cell:(row)=>row.submittedAt?formatDate(row.submittedAt):'Draft'},
    {key:'feeStatus',header:'Fee',cell:(row)=><StatusBadge status={row.feeStatus}/>},
    {key:'documents',header:'Docs',align:'right',cell:(row)=>`${row.verifiedDocuments}/${row.totalDocuments}`},
    {key:'status',header:'Status',cell:(row)=><StatusBadge status={row.status}/>},
    {key:'open',header:'',cell:(row)=><Link className="font-medium text-brand-700 hover:underline" to={`/admin/admissions/applications/${row.id}`}>Open</Link>},
  ];
  const filterChips=Object.keys(params).filter((key)=>key.startsWith('filter[')&&params[key]).map((key)=>({key,label:`${key.replace('filter[','').replace(']','')}: ${params[key]}`,onRemove:()=>update({[key]:''})}));
  const activeFilterCount=['filter[cycleId]','filter[program]','filter[status]','filter[feeStatus]','filter[international]','filter[channel]'].filter((key)=>Boolean(params[key])).length;
  const clearSelectFilters=()=>update({'filter[cycleId]':'','filter[program]':'','filter[status]':'','filter[feeStatus]':'','filter[international]':'','filter[channel]':''});

  return <div><PageHeader title="Applications" description="Review applicant records, fee status, documents and decisions." actions={<><Button variant="secondary" onClick={download}><Download className="size-4"/>Export CSV</Button><Button asChild><Link to="/admin/admissions/applications/walk-in"><Plus/>Walk-in application</Link></Button></>}/>
    <div className="mt-6 overflow-hidden rounded-xl border border-ink-200 bg-white">
      <TableToolbar
        chips={filterChips}
        onClearAll={()=>update(Object.fromEntries(Object.keys(params).filter((key)=>key.startsWith('filter[')).map((key)=>[key,''])))}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DateRangePicker from={params['filter[from]']} to={params['filter[to]']} onApply={({from,to})=>update({'filter[from]':from,'filter[to]':to})}/>
            <button
              type="button"
              aria-expanded={filtersOpen}
              onClick={()=>setFiltersOpen((open)=>!open)}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-ink-300 bg-white px-3 text-sm font-medium text-ink-700 shadow-xs transition hover:border-ink-400 hover:bg-ink-25"
            >
              <ListFilter className="size-4 text-ink-500" aria-hidden="true"/>
              <span>Filters</span>
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand-50 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-brand-700">
                {activeFilterCount}
              </span>
              <ChevronDown className={`size-4 text-ink-400 transition-transform duration-200 ${filtersOpen?'rotate-180':''}`} aria-hidden="true"/>
            </button>
          </div>
        }
      >
        <SearchInput value={params.search} onChange={(search)=>update({search})} placeholder="Application no. or applicant…" className="lg:order-none lg:ml-0"/>
      </TableToolbar>

      <AnimatePresence initial={false}>
        {filtersOpen && (
          <motion.div
            initial={{height:0,opacity:0}}
            animate={{height:'auto',opacity:1}}
            exit={{height:0,opacity:0}}
            transition={{duration:0.22,ease:[0.22,1,0.36,1]}}
            className="overflow-hidden border-b border-ink-200 bg-ink-25/60"
          >
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-600">
                  Filter applications · {activeFilterCount} active
                </p>
                {activeFilterCount>0&&(
                  <button type="button" onClick={clearSelectFilters} className="text-xs font-semibold text-brand-700 hover:underline">
                    Clear filters
                  </button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6 text-sm">
                <label className="block"><span className="mb-1.5 block text-[13px] font-medium text-ink-700">Cycle</span><Select value={params['filter[cycleId]']} onChange={(e)=>update({'filter[cycleId]':e.target.value})}><option value="">All cycles</option>{(cycles.data?.items??[]).map((c)=><option key={c.id} value={c.id}>{c.code}</option>)}</Select></label>
                <label className="block"><span className="mb-1.5 block text-[13px] font-medium text-ink-700">Programme</span><Select value={params['filter[program]']} onChange={(e)=>update({'filter[program]':e.target.value})}><option value="">All programmes</option>{(lookups.data?.programs??[]).map((p)=><option key={p.code} value={p.code}>{p.code}</option>)}</Select></label>
                <label className="block"><span className="mb-1.5 block text-[13px] font-medium text-ink-700">Status</span><Select value={params['filter[status]']} onChange={(e)=>update({'filter[status]':e.target.value})}><option value="">All statuses</option>{statusOptions.map((value)=><option key={value} value={value}>{value.replaceAll('_',' ')}</option>)}</Select></label>
                <label className="block"><span className="mb-1.5 block text-[13px] font-medium text-ink-700">Fee</span><Select value={params['filter[feeStatus]']} onChange={(e)=>update({'filter[feeStatus]':e.target.value})}><option value="">All fee statuses</option>{['unpaid','pending','paid','waived'].map((value)=><option key={value} value={value}>{value}</option>)}</Select></label>
                <label className="block"><span className="mb-1.5 block text-[13px] font-medium text-ink-700">International</span><Select value={params['filter[international]']} onChange={(e)=>update({'filter[international]':e.target.value})}><option value="">All applicants</option><option value="true">Yes</option><option value="false">No</option></Select></label>
                <label className="block"><span className="mb-1.5 block text-[13px] font-medium text-ink-700">Channel</span><Select value={params['filter[channel]']} onChange={(e)=>update({'filter[channel]':e.target.value})}><option value="">All channels</option><option value="online">Online</option><option value="walk_in">Walk-in</option></Select></label>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <DataTable caption="Admissions applications" columns={columns} rows={rows} loading={apps.isLoading} error={apps.error} onRetry={apps.refetch} sort={params.sort} onSort={(sort)=>update({sort})} filtered={filterChips.length>0} meta={apps.data?.meta} empty={<EmptyState icon={Search} title="No applications found" description="Applications submitted by applicants will appear here."/>}/>
      <TablePagination meta={apps.data?.meta} onPageChange={(page)=>update({page})} onPageSizeChange={(pageSize)=>update({pageSize,page:1})}/>
    </div></div>;
}
