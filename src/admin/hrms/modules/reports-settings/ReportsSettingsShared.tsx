import type { ReactNode } from "react";
export function PageHeader({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1><p className="mt-1 text-sm text-slate-500">{description}</p></div>{action}</div>;
}
export function StatusPill({ status }: { status: string }) {
 const styles:Record<string,string>={Ready:"bg-emerald-50 text-emerald-700",Success:"bg-emerald-50 text-emerald-700",Enabled:"bg-emerald-50 text-emerald-700",Failed:"bg-rose-50 text-rose-700",Disabled:"bg-slate-100 text-slate-600",Generating:"bg-amber-50 text-amber-700"};
 return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]??"bg-slate-100 text-slate-600"}`}>{status}</span>;
}
export function downloadCsv(filename:string,rows:(string|number)[][]){
 const csv=rows.map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(",")).join("\n");
 const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);
}
