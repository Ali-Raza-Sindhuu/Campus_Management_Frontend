import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BriefcaseBusiness, FileCheck2, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getEmployeeDocuments, getEmployeeRecords } from "./modules/employees/employeeStore";
import { isHrmsApiEnabled } from "@/lib/dataMode";
import { listHrEmployees } from "./modules/employees/hrmsEmployeeApi";
import type { EmployeeRecord } from "./modules/employees/employeeStore";

const chartAxis = { tick: { fill: "var(--color-ink-muted)", fontSize: 11 }, axisLine: false, tickLine: false } as const;
const chartTooltip = {
  contentStyle: { backgroundColor: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 10, color: "var(--color-ink)", fontSize: 12 },
  labelStyle: { color: "var(--color-ink)" },
};

function DemoHRMSDashboardPage() {
  const employees = useMemo(() => getEmployeeRecords(), []);
  const documents = useMemo(() => getEmployeeDocuments(), []);
  const statusData = ["Active", "On Leave", "Inactive", "Resigned"].map((status) => ({
    status,
    count: employees.filter((employee) => employee.status === status).length,
  }));
  const departmentData = Object.entries(employees.reduce<Record<string, number>>((counts, employee) => {
    const department = employee.department.trim() || "Unassigned";
    counts[department] = (counts[department] ?? 0) + 1;
    return counts;
  }, {})).map(([department, count]) => ({ department, count })).sort((a, b) => b.count - a.count);
  const activeCount = employees.filter((employee) => employee.status === "Active").length;
  const onLeaveCount = employees.filter((employee) => employee.status === "On Leave").length;
  const pendingDocuments = documents.filter((document) => document.status === "Pending Review").length;

  const stats = [
    { label: "Employee records", value: employees.length, note: "Current browser-backed records", icon: Users },
    { label: "Active employees", value: activeCount, note: "Status in current records", icon: BriefcaseBusiness },
    { label: "On leave", value: onLeaveCount, note: "Status in current records", icon: Users },
    { label: "Documents to review", value: pendingDocuments, note: "Pending review in local records", icon: FileCheck2 },
  ];

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Human Resource Management</p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">HRMS Workspace</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">A current view of employee status, organizational distribution, and document review.</p>
        </div>
        <Link to="/admin/hrms/employees/employee-directory" className="inline-flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover">
          Employee Management <ArrowUpRight size={16} />
        </Link>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, note, icon: Icon }) => (
          <article key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <span className="grid size-9 place-items-center rounded-lg bg-primary-soft text-primary"><Icon size={17} /></span>
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">{value}</p>
            <p className="mt-1 text-[11px] text-slate-400">{note}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900">Workforce by status</h2>
            <p className="mt-1 text-xs text-slate-500">Distribution of the current employee records</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} margin={{ top: 6, right: 12, bottom: 0, left: -18 }}>
                <CartesianGrid vertical={false} stroke="var(--color-line)" />
                <XAxis dataKey="status" {...chartAxis} />
                <YAxis allowDecimals={false} {...chartAxis} />
                <Tooltip {...chartTooltip} />
                <Bar dataKey="count" name="Employees" fill="var(--color-primary)" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-slate-900">Employees by department</h2>
            <p className="mt-1 text-xs text-slate-500">Department totals from employee records</p>
          </div>
          {departmentData.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentData} layout="vertical" margin={{ top: 2, right: 12, bottom: 0, left: 18 }}>
                  <CartesianGrid horizontal={false} stroke="var(--color-line)" />
                  <XAxis type="number" allowDecimals={false} {...chartAxis} />
                  <YAxis type="category" dataKey="department" width={126} {...chartAxis} />
                  <Tooltip {...chartTooltip} />
                  <Bar dataKey="count" name="Employees" fill="var(--color-primary)" radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-16 text-center text-sm text-slate-500">No department records yet.</p>}
        </article>
      </section>

      <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
        Dashboard figures use the employee and document records saved in this browser. Backend synchronization is not connected yet.
      </p>
    </div>
  );
}

function ApiHRMSDashboardPage() {
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    listHrEmployees().then((rows) => { if (active) setEmployees(rows); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load HRMS dashboard data."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const statuses = ["Candidate", "Onboarding", "Active", "On Leave", "Suspended", "Notice", "Separated", "Retired", "Archived"];
  const statusData = statuses.map((status) => ({ status, count: employees.filter((employee) => employee.status === status).length }));
  const departmentData = Object.entries(employees.reduce<Record<string, number>>((counts, employee) => {
    const department = employee.department || "Not assigned";
    counts[department] = (counts[department] ?? 0) + 1;
    return counts;
  }, {})).map(([department, count]) => ({ department, count })).sort((a, b) => b.count - a.count);
  const stats = [
    { label: "Employee records", value: loading ? "…" : employees.length, icon: Users },
    { label: "Active employees", value: employees.filter((employee) => employee.status === "Active").length, icon: BriefcaseBusiness },
    { label: "Onboarding", value: employees.filter((employee) => employee.status === "Onboarding").length, icon: Users },
    { label: "On leave", value: employees.filter((employee) => employee.status === "On Leave").length, icon: FileCheck2 },
  ];
  return <div className="space-y-6 pb-8">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Human Resource Management</p><h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">HRMS Workspace</h1><p className="mt-1 max-w-2xl text-sm text-slate-500">Live workforce metrics from the HRMS employee API.</p></div><Link to="/admin/hrms/employees/employee-directory" className="inline-flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover">Employee Management <ArrowUpRight size={16}/></Link></header>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map(({label,value,icon:Icon})=><article key={label} className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-slate-500">{label}</p><span className="grid size-9 place-items-center rounded-lg bg-primary-soft text-primary"><Icon size={17}/></span></div><p className="mt-3 text-2xl font-bold tabular-nums text-slate-900">{value}</p></article>)}</section>
    <section className="grid gap-5 xl:grid-cols-2">
      <article className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"><h2 className="text-sm font-bold text-slate-900">Workforce by lifecycle status</h2><p className="mt-1 text-xs text-slate-500">Current backend employee records</p><div className="mt-4 h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={statusData} margin={{top:6,right:12,bottom:0,left:-18}}><CartesianGrid vertical={false} stroke="var(--color-line)"/><XAxis dataKey="status" {...chartAxis}/><YAxis allowDecimals={false} {...chartAxis}/><Tooltip {...chartTooltip}/><Bar dataKey="count" name="Employees" fill="var(--color-primary)" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></article>
      <article className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"><h2 className="text-sm font-bold text-slate-900">Employees by department</h2><p className="mt-1 text-xs text-slate-500">Backend department assignments</p>{departmentData.length?<div className="mt-4 h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={departmentData} layout="vertical" margin={{top:2,right:12,bottom:0,left:18}}><CartesianGrid horizontal={false} stroke="var(--color-line)"/><XAxis type="number" allowDecimals={false} {...chartAxis}/><YAxis type="category" dataKey="department" width={126} {...chartAxis}/><Tooltip {...chartTooltip}/><Bar dataKey="count" name="Employees" fill="var(--color-primary)" radius={[0,5,5,0]}/></BarChart></ResponsiveContainer></div>:<p className="py-16 text-center text-sm text-slate-500">No department assignments found.</p>}</article>
    </section>
    <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">Document review totals are not provided by the employee-list API and are intentionally not shown as demo figures.</p>
  </div>;
}

export function HRMSDashboardPage() {
  return isHrmsApiEnabled ? <ApiHRMSDashboardPage/> : <DemoHRMSDashboardPage/>;
}
