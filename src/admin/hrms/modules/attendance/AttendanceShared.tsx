import type { ReactNode } from "react";
import { CalendarDays, Clock3, Users, ClipboardCheck } from "lucide-react";

export function PageHeader({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1><p className="mt-1 text-sm text-slate-500">{description}</p></div>{action}</div>;
}
export function StatCard({ label, value, hint, icon: Icon }: { label: string; value: string | number; hint: string; icon: typeof Users }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">{label}</p><span className="rounded-lg bg-sky-50 p-2 text-sky-700"><Icon size={18}/></span></div><p className="mt-3 text-2xl font-semibold text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{hint}</p></div>;
}
export function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = { Present: "bg-emerald-50 text-emerald-700", Approved: "bg-emerald-50 text-emerald-700", Late: "bg-amber-50 text-amber-700", Pending: "bg-amber-50 text-amber-700", "Half Day": "bg-violet-50 text-violet-700", Absent: "bg-rose-50 text-rose-700", Rejected: "bg-rose-50 text-rose-700", "On Leave": "bg-sky-50 text-sky-700", Holiday: "bg-slate-100 text-slate-600", Cancelled: "bg-slate-100 text-slate-600" };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[status] ?? "bg-slate-100 text-slate-600"}`}>{status}</span>;
}
export function EmptyState({ children }: { children: ReactNode }) { return <div className="py-10 text-center text-sm text-slate-500">{children}</div>; }
export function AttendanceIconSet() { return { CalendarDays, Clock3, Users, ClipboardCheck }; }
export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = filename; anchor.click();
  URL.revokeObjectURL(url);
}
