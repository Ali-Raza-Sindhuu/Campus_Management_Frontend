import { Link } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight, BadgeCheck, Banknote, BookOpen, BriefcaseBusiness, BarChart3, CircleAlert, ClipboardList, CreditCard, FileText, Landmark, Receipt, Wallet } from "lucide-react";
import { useAppSelector } from "@/apps/campus-erp/store";
import { canAccessAdminPath } from "@/admin/access/adminAccess";

const money = (amount: number) => new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(amount);

const areas = [
  { title: "Fee Management", description: "Fee categories, program structures and installment policies.", path: "fees", icon: Receipt, group: "Revenue" },
  { title: "Billing & Vouchers", description: "Generate student bills and manage voucher lifecycles.", path: "billing", icon: FileText, group: "Revenue" },
  { title: "Payments & Receipts", description: "Manually verify payments and issue receipts.", path: "payments", icon: CreditCard, group: "Revenue" },
  { title: "Student Accounts", description: "Student ledgers, balances and account history.", path: "student-accounts", icon: Wallet, group: "Revenue" },
  { title: "Scholarships & Concessions", description: "Manage financial aid, waivers and approved awards.", path: "scholarships", icon: BadgeCheck, group: "Revenue" },
  { title: "Receivables", description: "Outstanding balances, overdue accounts and follow-ups.", path: "receivables", icon: Banknote, group: "Revenue" },
  { title: "Expenses & Procurement", description: "Department requests, vendor invoices and approvals.", path: "expenses", icon: ClipboardList, group: "Expenditure" },
  { title: "Vendor Management", description: "Maintain university supplier records.", path: "vendors", icon: BriefcaseBusiness, group: "Expenditure" },
  { title: "Payroll Disbursement", description: "Review approved HRMS batches and record salary payments.", path: "payroll", icon: Banknote, group: "Expenditure" },
  { title: "Chart of Accounts", description: "Manage account codes and financial classifications.", path: "chart-of-accounts", icon: BookOpen, group: "Accounting" },
  { title: "General Ledger", description: "Review posted financial activity by account.", path: "general-ledger", icon: Landmark, group: "Accounting" },
  { title: "Journal Entries", description: "Review automatically generated and adjustment entries.", path: "journal-entries", icon: FileText, group: "Accounting" },
  { title: "Bank & Cash Accounts", description: "Manage university bank and cash accounts.", path: "bank-accounts", icon: Landmark, group: "Accounting" },
  { title: "Financial Periods", description: "Manage academic financial years and period closing.", path: "financial-periods", icon: BarChart3, group: "Accounting" },
  { title: "Financial Reports", description: "Revenue, expenses, trial balance and financial statements.", path: "reports", icon: BarChart3, group: "Reports & Control" },
  { title: "Audit Trail", description: "Review who changed what and when.", path: "audit-trail", icon: ClipboardList, group: "Reports & Control" },
  { title: "Finance Settings", description: "Configure voucher rules, approvals and account defaults.", path: "settings", icon: Wallet, group: "Reports & Control" },
];

function Metric({ label, value, note, icon: Icon, tone = "rose" }: { label: string; value: string; note: string; icon: typeof Wallet; tone?: "rose" | "amber" | "blue" | "slate" }) {
  const tones = {
    rose: "bg-rose-50 text-primary border border-rose-100",
    amber: "bg-amber-50 text-amber-800 border border-amber-100",
    blue: "bg-blue-50 text-blue-700 border border-blue-100",
    slate: "bg-slate-100 text-slate-800 border border-slate-200",
  };
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <span className={`grid size-10 place-items-center rounded-xl ${tones[tone]}`}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 text-xl font-black tracking-tight text-slate-900 sm:text-2xl">{value}</p>
      <p className="mt-1 text-[11px] text-slate-400">{note}</p>
    </div>
  );
}

export function FinanceDashboardPage() {
  const finance = useAppSelector((state) => state.financeWorkspace);
  const collected = finance.payments.filter((payment) => payment.status === "Verified").reduce((sum, payment) => sum + payment.amount, 0);
  const outstanding = finance.vouchers.reduce((sum, voucher) => sum + Math.max(0, voucher.amount - voucher.paidAmount), 0);
  const expensesPaid = finance.expenses.filter((expense) => expense.status === "Paid").reduce((sum, expense) => sum + expense.amount, 0);
  const pendingPayments = finance.payments.filter((payment) => payment.status === "Pending Verification").length;
  const pendingExpenses = finance.expenses.filter((expense) => expense.status === "Pending").length;
  const visibleAreas = areas.filter((area) => canAccessAdminPath(`/admin/finance/${area.path}`));
  const groups = ["Revenue", "Expenditure", "Accounting", "Reports & Control"];

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-primary" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              NorthBridge University · Finance
            </p>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Finance & Treasury Dashboard
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Institutional revenue management, fee collection ledgers, expenditure vouchers, and general ledger operations.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-300/60 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-900 shadow-xs">
          Academic Year {finance.academicYear} · Live Ledgers
        </span>
      </div>

      <section className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Verified Collections" value={money(collected)} note="Posted student payments" icon={ArrowDownRight} tone="rose" />
        <Metric label="Outstanding Student Fees" value={money(outstanding)} note="Open voucher balances" icon={CircleAlert} tone="amber" />
        <Metric label="University Expenses Paid" value={money(expensesPaid)} note="Recorded expenditure" icon={ArrowUpRight} tone="blue" />
        <Metric label="Pending Payment Verification" value={String(pendingPayments)} note={`${pendingExpenses} expense requests awaiting approval`} icon={CreditCard} tone="slate" />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.3fr_.7fr]">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Recent Financial Transactions</h2>
              <p className="mt-0.5 text-xs text-slate-400">Latest financial movements across campus accounts</p>
            </div>
            <Link to="/admin/finance/general-ledger" className="text-xs font-bold text-primary hover:text-primary-hover">
              View Ledger →
            </Link>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] uppercase font-bold tracking-wider text-slate-400">
                  <th className="py-3 pr-3">Transaction</th>
                  <th className="py-3 pr-3">Reference</th>
                  <th className="py-3 pr-3">Date</th>
                  <th className="py-3 pr-3 text-right">Amount</th>
                  <th className="py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {finance.transactions.slice(0, 6).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 pr-3">
                      <p className="text-xs font-bold text-slate-900">{item.description}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">{item.category}</p>
                    </td>
                    <td className="py-3 pr-3 font-mono text-[11px] text-slate-500">{item.reference}</td>
                    <td className="py-3 pr-3 text-xs text-slate-500">{item.date}</td>
                    <td className={`py-3 pr-3 text-right text-xs font-bold ${item.direction === "Income" ? "text-primary" : "text-slate-800"}`}>
                      {item.direction === "Income" ? "+" : "−"}{money(item.amount)}
                    </td>
                    <td className="py-3 text-right">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${item.status === "Posted" ? "bg-rose-50 text-primary border border-rose-100" : "bg-amber-50 text-amber-800 border border-amber-100"}`}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Requires Attention</h2>
          <p className="mt-0.5 text-xs text-slate-400">Queue items awaiting finance action</p>
          <div className="mt-4 space-y-3">
            <Link to="/admin/finance/payments" className="flex items-center justify-between rounded-xl border border-amber-200/60 bg-amber-50/60 p-3.5 hover:bg-amber-50 transition">
              <div>
                <p className="text-xs font-bold text-slate-900">Payment Verification</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Review student payment deposit claims</p>
              </div>
              <span className="rounded-full bg-amber-200/80 px-2.5 py-1 text-xs font-bold text-amber-900">{pendingPayments}</span>
            </Link>
            <Link to="/admin/finance/expenses" className="flex items-center justify-between rounded-xl border border-rose-200/60 bg-rose-50/50 p-3.5 hover:bg-rose-50 transition">
              <div>
                <p className="text-xs font-bold text-slate-900">Expense Approvals</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Continue departmental approvals</p>
              </div>
              <span className="rounded-full bg-rose-200/80 px-2.5 py-1 text-xs font-bold text-primary">{pendingExpenses}</span>
            </Link>
            <Link to="/admin/finance/payroll" className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 hover:bg-slate-100/70 transition">
              <div>
                <p className="text-xs font-bold text-slate-900">Payroll Batches</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Approved batches from HRMS</p>
              </div>
              <span className="rounded-full bg-white border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700">{finance.payrollBatches.filter((batch) => batch.status !== "Disbursed").length}</span>
            </Link>
          </div>
        </div>
      </section>

      {groups.filter((group) => visibleAreas.some((area) => area.group === group)).map((group) => (
        <section key={group} className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">{group}</h2>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {visibleAreas.filter((area) => area.group === group).length} modules
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibleAreas.filter((area) => area.group === group).map((area) => {
              const Icon = area.icon;
              return (
                <Link
                  key={area.path}
                  to={`/admin/finance/${area.path}`}
                  className="group rounded-2xl border border-slate-200/80 bg-white p-4 transition hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-rose-50 text-primary border border-rose-100">
                      <Icon className="size-5" />
                    </span>
                    <ArrowUpRight className="size-4 text-slate-300 group-hover:text-primary transition-colors" />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">{area.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{area.description}</p>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
