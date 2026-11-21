import { Link } from "react-router-dom";
import { Wallet, Users, ReceiptText, TrendingUp, ArrowUpRight } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { payrollRuns, payslips } from "../mockData";
import { PageHeader, StatCard, StatusPill, money } from "../PayrollShared";

const chartAxis = { tick: { fill: "var(--color-ink-muted)", fontSize: 11 }, axisLine: false, tickLine: false } as const;
const chartTooltip = {
  contentStyle: { backgroundColor: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 10, color: "var(--color-ink)", fontSize: 12 },
  labelStyle: { color: "var(--color-ink)" },
};

export default function PayrollDashboardPage() {
  const current = payrollRuns.find((run) => run.period === "November 2026") ?? payrollRuns[0];
  const paid = payslips.filter((payslip) => payslip.paymentStatus === "Paid").length;
  const paymentStatusData = Object.entries(payslips.reduce<Record<string, number>>((counts, payslip) => {
    counts[payslip.paymentStatus] = (counts[payslip.paymentStatus] ?? 0) + 1;
    return counts;
  }, {})).map(([status, count]) => ({ status, count }));

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Payroll & Compensation"
        description="Monitor payroll cycles, employee compensation, deductions, and payment activity."
        action={<Link to="/admin/hrms/payroll/create-payroll-run" className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover">Create payroll run</Link>}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Current gross payroll" value={money(current.gross)} hint="November 2026 demo cycle" icon={Wallet} />
        <StatCard label="Employees in cycle" value={current.employees} hint="Employees included in current run" icon={Users} />
        <StatCard label="Net payroll" value={money(current.net)} hint="After listed deductions" icon={TrendingUp} />
        <StatCard label="Paid payslips" value={`${paid}/${payslips.length}`} hint="Sample employee payment records" icon={ReceiptText} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
        <section className="overflow-hidden rounded-xl border bg-white">
          <div className="flex items-center justify-between border-b p-4">
            <div><h2 className="font-semibold">Recent payroll runs</h2><p className="text-xs text-slate-500">Payroll cycle overview</p></div>
            <Link to="/admin/hrms/payroll/payroll-runs" className="text-sm font-medium text-primary">View all <ArrowUpRight className="inline" size={14} /></Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead><tr>{["Run ID", "Period", "Employees", "Net payroll", "Status"].map((item) => <th key={item}>{item}</th>)}</tr></thead>
              <tbody>{payrollRuns.map((run) => <tr key={run.id}><td className="font-medium">{run.id}</td><td>{run.period}</td><td>{run.employees}</td><td>{money(run.net)}</td><td><StatusPill status={run.status} /></td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border bg-white p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-slate-900">Payroll by cycle</h2>
          <p className="mt-1 text-xs text-slate-500">Gross and net totals from the listed payroll runs</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={payrollRuns} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--color-line)" />
                <XAxis dataKey="period" {...chartAxis} />
                <YAxis tick={{ fill: "var(--color-ink-muted)", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value: number) => new Intl.NumberFormat("en", { notation: "compact" }).format(value)} />
                <Tooltip {...chartTooltip} formatter={(value) => money(Number(value))} />
                <Legend />
                <Bar dataKey="gross" name="Gross" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="net" name="Net" fill="var(--color-ink-subtle)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-xl border bg-white p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-slate-900">Payslip payment status</h2>
        <p className="mt-1 text-xs text-slate-500">Distribution of the current sample payslip records</p>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={paymentStatusData} margin={{ top: 6, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--color-line)" />
              <XAxis dataKey="status" {...chartAxis} />
              <YAxis allowDecimals={false} {...chartAxis} />
              <Tooltip {...chartTooltip} />
              <Bar dataKey="count" name="Payslips" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-3 text-xs text-slate-500">Figures are based on HRMS sample data and are not connected to the backend.</p>
      </section>
    </div>
  );
}
