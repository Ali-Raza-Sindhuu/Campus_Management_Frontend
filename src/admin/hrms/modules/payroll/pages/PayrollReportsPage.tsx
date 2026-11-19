import { useMemo, useState } from "react";
import { payrollRuns, payslips } from "../mockData";
import { PageHeader, StatCard, StatusPill, money, downloadCsv } from "../PayrollShared";
import { Wallet, Users, ReceiptText, TrendingUp } from "lucide-react";

export default function PayrollReportsPage(){
 const [period,setPeriod]=useState("November 2026");
 const run=payrollRuns.find(r=>r.period===period)??payrollRuns[0];
 const rows=useMemo(()=>payslips.filter(p=>p.period===period),[period]);
 const exportReport=()=>downloadCsv("payroll-summary.csv",[["Payslip ID","Employee","Department","Period","Gross","Deductions","Net","Payment status"],...rows.map(p=>[p.id,p.employeeName,p.department,p.period,p.gross,p.deductions,p.net,p.paymentStatus])]);
 return <div className="p-4 sm:p-6"><PageHeader title="Payroll Reports" description="Review payroll totals and payment outcomes for a selected pay period." action={<button onClick={exportReport} className="rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-medium text-white">Export report</button>}/>
 <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border bg-white p-4"><label className="text-sm text-slate-600">Pay period</label><select value={period} onChange={e=>setPeriod(e.target.value)} className="rounded-lg border px-3 py-2 text-sm">{payrollRuns.map(r=><option key={r.id}>{r.period}</option>)}</select><StatusPill status={run.status}/></div>
 <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Gross payroll" value={money(run.gross)} hint="Before deductions" icon={Wallet}/><StatCard label="Employees" value={run.employees} hint="Included in payroll run" icon={Users}/><StatCard label="Deductions" value={money(run.deductions)} hint="Total recorded deductions" icon={ReceiptText}/><StatCard label="Net payroll" value={money(run.net)} hint="After deductions" icon={TrendingUp}/></div>
 <section className="mt-6 overflow-hidden rounded-xl border bg-white"><div className="border-b p-4"><h2 className="font-semibold">Payment status by employee</h2></div><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Employee","Department","Gross","Deductions","Net","Payment"].map(x=><th key={x} className="p-3">{x}</th>)}</tr></thead><tbody>{rows.map(p=><tr key={p.id} className="border-t"><td className="p-3 font-medium">{p.employeeName}</td><td className="p-3">{p.department}</td><td className="p-3">{money(p.gross)}</td><td className="p-3">{money(p.deductions)}</td><td className="p-3 font-semibold">{money(p.net)}</td><td className="p-3"><StatusPill status={p.paymentStatus}/></td></tr>)}</tbody></table>{rows.length===0&&<p className="p-8 text-center text-sm text-slate-500">No individual payslip details for this period.</p>}</div></section></div>;
}
