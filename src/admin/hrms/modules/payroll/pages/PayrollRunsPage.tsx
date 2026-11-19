import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { payrollRuns } from "../mockData";
import { PageHeader, StatusPill, money } from "../PayrollShared";

export default function PayrollRunsPage(){
 const [status,setStatus]=useState("All"); const [search,setSearch]=useState("");
 const rows=useMemo(()=>payrollRuns.filter(r=>(status==="All"||r.status===status)&&(r.id.toLowerCase().includes(search.toLowerCase())||r.period.toLowerCase().includes(search.toLowerCase()))),[status,search]);
 return <div className="p-4 sm:p-6"><PageHeader title="Payroll Runs" description="Create, monitor, and review monthly payroll processing cycles." action={<Link to="/admin/hrms/payroll/create-payroll-run" className="rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-medium text-white">New payroll run</Link>}/>
 <div className="mb-4 flex flex-col gap-3 sm:flex-row"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search run ID or period..." className="w-full rounded-lg border bg-white px-3 py-2 text-sm sm:max-w-sm"/><select value={status} onChange={e=>setStatus(e.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm"><option>All</option>{["Draft","Processing","Completed","On Hold"].map(s=><option key={s}>{s}</option>)}</select></div>
 <div className="overflow-x-auto rounded-xl border bg-white"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Run ID","Period","Pay date","Employees","Gross","Deductions","Net","Status",""].map(x=><th key={x} className="p-3">{x}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id} className="border-t"><td className="p-3 font-medium">{r.id}</td><td className="p-3">{r.period}</td><td className="p-3">{r.payDate}</td><td className="p-3">{r.employees}</td><td className="p-3">{money(r.gross)}</td><td className="p-3">{money(r.deductions)}</td><td className="p-3 font-medium">{money(r.net)}</td><td className="p-3"><StatusPill status={r.status}/></td><td className="p-3"><Link to={`/admin/hrms/payroll/payroll-run-details/${r.id}`} className="font-medium text-sky-700">Details</Link></td></tr>)}</tbody></table>{rows.length===0&&<p className="p-8 text-center text-sm text-slate-500">No payroll runs found.</p>}</div></div>;
}
