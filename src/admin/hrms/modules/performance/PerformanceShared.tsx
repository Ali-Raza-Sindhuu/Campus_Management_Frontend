import type { ReactNode } from "react";
export function PageHeader({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1><p className="mt-1 text-sm text-slate-500">{description}</p></div>{action}</div>;
}
export function StatusPill({ status }: { status: string }) {
 const styles:Record<string,string>={Completed:"bg-emerald-50 text-emerald-700","In Progress":"bg-sky-50 text-sky-700","Manager Review":"bg-violet-50 text-violet-700","Self Assessment":"bg-amber-50 text-amber-700",Calibration:"bg-indigo-50 text-indigo-700",Active:"bg-emerald-50 text-emerald-700",Closed:"bg-slate-100 text-slate-600",Planning:"bg-slate-100 text-slate-600",Overdue:"bg-rose-50 text-rose-700",Draft:"bg-slate-100 text-slate-600","At Risk":"bg-rose-50 text-rose-700","Not Started":"bg-slate-100 text-slate-600",Planned:"bg-slate-100 text-slate-600",Confidential:"bg-violet-50 text-violet-700",Shared:"bg-sky-50 text-sky-700"};
 return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]??"bg-slate-100 text-slate-600"}`}>{status}</span>;
}
export function RatingStars({ value }: { value:number|null }) { return <span className="font-medium text-amber-600">{value===null?"Not rated":`${"★".repeat(value)}${"☆".repeat(5-value)} (${value}/5)`}</span>; }
export function downloadCsv(filename:string,rows:(string|number)[][]){
 const csv=rows.map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(",")).join("\n");
 const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);
}
