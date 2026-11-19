import type { ReactNode } from "react";
export function PageHeader({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1><p className="mt-1 text-sm text-slate-500">{description}</p></div>{action}</div>;
}
export function StatusPill({ status }: { status: string }) {
  const styles: Record<string,string> = {
    Active:"bg-emerald-50 text-emerald-700", Published:"bg-emerald-50 text-emerald-700", Verified:"bg-emerald-50 text-emerald-700", Approved:"bg-emerald-50 text-emerald-700", Renewed:"bg-emerald-50 text-emerald-700",
    "Expiring Soon":"bg-amber-50 text-amber-700", "Under Review":"bg-amber-50 text-amber-700", "Not Started":"bg-slate-100 text-slate-600", Draft:"bg-slate-100 text-slate-600", Archived:"bg-slate-100 text-slate-600", "On Hold":"bg-orange-50 text-orange-700", "Pending Review":"bg-amber-50 text-amber-700",
    Expired:"bg-rose-50 text-rose-700", Terminated:"bg-rose-50 text-rose-700", Rejected:"bg-rose-50 text-rose-700"
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]??"bg-slate-100 text-slate-600"}`}>{status}</span>;
}
export function money(value:number){return new Intl.NumberFormat("en-PK",{style:"currency",currency:"PKR",maximumFractionDigits:0}).format(value);}
export function downloadCsv(filename:string,rows:(string|number)[][]){
 const csv=rows.map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(",")).join("\n");
 const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download=filename; a.click(); URL.revokeObjectURL(url);
}
