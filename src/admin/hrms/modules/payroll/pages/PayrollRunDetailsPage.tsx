import { Link, useParams } from "react-router-dom";
import { payrollRuns, payslips } from "../mockData";
import { PageHeader, StatCard, StatusPill, money } from "../PayrollShared";
import { Wallet, Users, ReceiptText, TrendingUp } from "lucide-react";

export default function PayrollRunDetailsPage(){
 const {id}=useParams(); const run=payrollRuns.find(r=>r.id===id)??payrollRuns[0]; const details=payslips.filter(p=>p.period===run.period);
 return <div className="p-4 sm:p-6"><PageHeader title="Payroll Run Details" description={`${run.id} · ${run.period}`} action={<Link to="/admin/hrms/payroll/payroll-runs" className="rounded-lg border px-4 py-2 text-sm">Back to runs</Link>}/>
 <div className="mb-5 flex flex-wrap items-center gap-3"><StatusPill status={run.status}/><span className="text-sm text-slate-500">Scheduled pay date: {run.payDate}</span></div>
 <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Employees" value={run.employees} hint="Included in this run" icon={Users}/><StatCard label="Gross payroll" value={money(run.gross)} hint="Before deductions" icon={Wallet}/><StatCard label="Deductions" value={money(run.deductions)} hint="Tax and other deductions" icon={ReceiptText}/><StatCard label="Net payroll" value={money(run.net)} hint="Planned disbursement" icon={TrendingUp}/></div>
 <section className="mt-6 overflow-hidden rounded-xl border bg-white"><div className="border-b p-4"><h2 className="font-semibold">Employee payslip sample</h2><p className="text-xs text-slate-500">Only matching demonstration payslips are shown.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Payslip","Employee","Gross","Deductions","Net","Payment"].map(x=><th className="p-3" key={x}>{x}</th>)}</tr></thead><tbody>{details.map(p=><tr key={p.id} className="border-t"><td className="p-3 font-medium">{p.id}</td><td className="p-3">{p.employeeName}</td><td className="p-3">{money(p.gross)}</td><td className="p-3">{money(p.deductions)}</td><td className="p-3 font-medium">{money(p.net)}</td><td className="p-3"><StatusPill status={p.paymentStatus}/></td></tr>)}</tbody></table>{details.length===0&&<p className="p-8 text-center text-sm text-slate-500">No individual payslips are attached to this sample run.</p>}</div></section></div>;
}
