import type { ReactNode } from "react";
import { GraduationCap } from "lucide-react";
import type { FacultyStatus } from "./types";

export function FacultyPageHeader({ eyebrow = "Faculty Management", title, description, actions }: { eyebrow?: string; title: string; description: string; actions?: ReactNode }) {
  return <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-500"><GraduationCap size={16} /> {eyebrow}</div><h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1><p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p></div>{actions && <div className="flex flex-wrap gap-2">{actions}</div>}</div>;
}

export function FacultyStatusBadge({ status }: { status: FacultyStatus }) {
  const styles: Record<FacultyStatus, string> = { Active: "bg-emerald-50 text-emerald-700", "On Leave": "bg-sky-50 text-sky-700", Visiting: "bg-violet-50 text-violet-700", Inactive: "bg-slate-100 text-slate-600" };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}>{status}</span>;
}

export function FacultyStat({ label, value, helper }: { label: string; value: string | number; helper: string }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{helper}</p></div>;
}

export function FacultyPageContainer({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 lg:p-8"><div className="mx-auto max-w-7xl space-y-6">{children}</div></div>;
}

export function FacultyEmptyState({ message = "No records found." }: { message?: string }) {
  return <div className="px-5 py-12 text-center text-sm text-slate-500">{message}</div>;
}

export function formatFacultyDate(value: string) {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}
