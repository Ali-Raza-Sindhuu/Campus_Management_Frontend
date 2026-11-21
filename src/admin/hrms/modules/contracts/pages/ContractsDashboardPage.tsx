import { FileText, Users, CalendarClock, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { contracts, renewalRequests, contractDocuments } from "../mockData";
import { PageHeader, StatusPill } from "../ContractsShared";

function Metric({ label, value, hint, icon: Icon }: { label: string; value: string | number; hint: string; icon: typeof Users }) {
  return <div className="rounded-xl border bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">{label}</p><span className="rounded-lg bg-primary-soft p-2 text-primary"><Icon size={18} /></span></div><p className="mt-3 text-2xl font-semibold text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{hint}</p></div>;
}

export default function ContractsDashboardPage() {
  const active = contracts.filter((contract) => contract.status === "Active").length;
  const expiring = contracts.filter((contract) => contract.status === "Expiring Soon").length;
  const pending = renewalRequests.filter((request) => ["Not Started", "Under Review"].includes(request.status)).length;
  const statusData = Object.entries(contracts.reduce<Record<string, number>>((counts, contract) => {
    counts[contract.status] = (counts[contract.status] ?? 0) + 1;
    return counts;
  }, {})).map(([status, count]) => ({ status, count }));

  return (
    <div className="p-4 sm:p-6">
      <PageHeader title="Contracts & Service" description="Manage employment agreements, renewals, service history, and contract documentation." action={<Link to="/admin/hrms/contracts/create-contract" className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover">Create contract</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Total contracts" value={contracts.length} hint="Current sample records" icon={FileText} />
        <Metric label="Active contracts" value={active} hint="Currently active agreements" icon={ShieldCheck} />
        <Metric label="Expiring soon" value={expiring} hint="Requires HR follow-up" icon={CalendarClock} />
        <Metric label="Renewals to review" value={pending} hint="Open renewal requests" icon={Users} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
        <section className="overflow-hidden rounded-xl border bg-white">
          <div className="flex items-center justify-between border-b p-4"><div><h2 className="font-semibold">Contracts requiring attention</h2><p className="text-xs text-slate-500">Expiring and on-hold agreements</p></div><Link to="/admin/hrms/contracts/contracts-list" className="text-sm font-medium text-primary">View all</Link></div>
          <div className="divide-y">{contracts.filter((contract) => ["Expiring Soon", "On Hold", "Expired"].includes(contract.status)).map((contract) => (
            <Link to={`/admin/hrms/contracts/contract-details/${contract.id}`} key={contract.id} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-slate-50">
              <div><p className="text-sm font-medium">{contract.employeeName}</p><p className="mt-1 text-xs text-slate-500">{contract.id} · {contract.contractType} · {contract.endDate ?? "No end date"}</p></div>
              <StatusPill status={contract.status} />
            </Link>
          ))}</div>
        </section>
        <section className="rounded-xl border bg-white">
          <div className="border-b p-4"><h2 className="font-semibold">Renewal pipeline</h2><p className="text-xs text-slate-500">Latest contract extension requests</p></div>
          <div className="divide-y">{renewalRequests.map((request) => <div key={request.id} className="p-4"><div className="flex items-center justify-between gap-2"><p className="text-sm font-medium">{request.employeeName}</p><StatusPill status={request.status} /></div><p className="mt-1 text-xs text-slate-500">{request.currentEndDate} → {request.proposedEndDate}</p></div>)}</div>
          <div className="border-t p-4"><p className="text-xs text-slate-500">{contractDocuments.filter((document) => document.status === "Pending Review").length} contract documents awaiting review</p></div>
        </section>
      </div>
      <section className="mt-6 rounded-xl border bg-white p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-slate-900">Contract status distribution</h2>
        <p className="mt-1 text-xs text-slate-500">Counts from the current sample contract records</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statusData} margin={{ top: 6, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--color-line)" />
              <XAxis dataKey="status" tick={{ fill: "var(--color-ink-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: "var(--color-ink-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 10, color: "var(--color-ink)", fontSize: 12 }} />
              <Bar dataKey="count" name="Contracts" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-3 text-xs text-slate-500">Figures are based on HRMS sample data and are not connected to the backend.</p>
      </section>
    </div>
  );
}
