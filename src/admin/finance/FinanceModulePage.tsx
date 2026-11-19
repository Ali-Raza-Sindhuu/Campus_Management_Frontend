import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, CircleX, Search, ShieldCheck, Plus, X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import { addFinancePayment, approveExpense, markExpensePaid, rejectExpense, rejectPayment, verifyPayment } from "@/apps/finance/store/financeWorkspaceSlice";
import { payVoucher } from "@/apps/campus-erp/store/admissionsSlice";
import { updateApplication } from "@/apps/campus-erp/store/admissionManagementSlice";
import { canPerformAdminAction, getActiveAdminRole } from "@/admin/access/adminAccess";

const money = (amount: number) => new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(amount);

const definitions: Record<string, { title: string; description: string; section: string }> = {
  fees: { title: "Fee Management", description: "Manage university fee categories, program fee structures, semester charges, installments and late-fee policies.", section: "Revenue Management" },
  billing: { title: "Billing & Vouchers", description: "Generate, issue and monitor admission and semester fee vouchers.", section: "Revenue Management" },
  payments: { title: "Payments & Receipts", description: "Review payment claims, manually verify deposits and maintain receipt records.", section: "Revenue Management" },
  "student-accounts": { title: "Student Accounts", description: "Review student financial profiles, account balances and transaction history.", section: "Revenue Management" },
  scholarships: { title: "Scholarships & Concessions", description: "Manage merit, need-based, kinship and other approved financial awards.", section: "Revenue Management" },
  receivables: { title: "Receivables", description: "Monitor outstanding balances, overdue vouchers and collection follow-ups.", section: "Revenue Management" },
  expenses: { title: "Expenses & Procurement", description: "Process department requests through the university's hierarchical approval workflow.", section: "Expenditure Management" },
  vendors: { title: "Vendor Management", description: "Maintain approved suppliers, service providers and vendor contact records.", section: "Expenditure Management" },
  payroll: { title: "Payroll Disbursement", description: "Review approved payroll batches received from HRMS and manage salary disbursement status.", section: "Expenditure Management" },
  "chart-of-accounts": { title: "Chart of Accounts", description: "Manage account codes and classifications used by the university ledger.", section: "Accounting" },
  "general-ledger": { title: "General Ledger", description: "Review financial transactions and balances by account and academic financial period.", section: "Accounting" },
  "journal-entries": { title: "Journal Entries", description: "Review automatically generated accounting entries and authorized adjustments.", section: "Accounting" },
  "bank-accounts": { title: "Bank & Cash Accounts", description: "Manage university bank and cash account references.", section: "Accounting" },
  "financial-periods": { title: "Financial Periods", description: "Manage academic financial years, accounting periods and period closing.", section: "Accounting" },
  reports: { title: "Financial Reports", description: "Review revenue, expenditure, receivables and accounting reports.", section: "Reports & Control" },
  "audit-trail": { title: "Audit Trail", description: "Review financial actions, approvals and transaction history.", section: "Reports & Control" },
  settings: { title: "Finance Settings", description: "Configure academic financial years, voucher numbering, approval policies and finance permissions.", section: "Reports & Control" },
};

function Status({ value }: { value: string }) {
  const positive = ["Paid", "Verified", "Approved", "Disbursed", "Posted", "Active", "Completed"].includes(value);
  const negative = ["Rejected", "Overdue", "Cancelled", "Inactive"].includes(value);
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-medium ${positive ? "bg-emerald-50 text-emerald-700" : negative ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>{value}</span>;
}

export function FinanceModulePage() {
  const { module = "" } = useParams();
  const dispatch = useAppDispatch();
  const finance = useAppSelector((state) => state.financeWorkspace);
  const admissionApplicants = useAppSelector((state) => state.admissions.list);
  const admissionApplications = useAppSelector((state) => state.admissionManagement.applications);
  const libraryDues = useAppSelector((state) => state.dues?.list ?? []);
  const [search, setSearch] = useState("");
  const [paymentFormOpen, setPaymentFormOpen] = useState(false);
  const [paymentVoucher, setPaymentVoucher] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"Bank Deposit" | "Bank Transfer" | "Cash" | "Cheque">("Bank Deposit");
  const config = definitions[module] ?? { title: "Finance Module", description: "Finance operations and records.", section: "Finance" };
  const canCreate = canPerformAdminAction(`/admin/finance/${module}`, "create");
  const canEdit = canPerformAdminAction(`/admin/finance/${module}`, "edit");
  const activeRole = getActiveAdminRole();
  const canPayExpense = canEdit && !["DEPARTMENT_HEAD", "PROCUREMENT_OFFICER", "ACCOUNTS_OFFICER"].includes(activeRole);
  const canApproveExpenseStage = (stage: string) => canEdit && (
    ["SUPER_ADMIN", "ADMIN"].includes(activeRole)
    || (activeRole === "DEPARTMENT_HEAD" && stage === "Department Head")
    || (activeRole === "FINANCE_MANAGER" && stage === "Finance Manager")
    || (activeRole === "TREASURER" && stage === "Treasurer")
  );

  const rows = useMemo(() => {
    if (module === "fees") return Object.entries(finance.plans).map(([code, plan]) => ({ id: code, primary: code, secondary: "Program fee plan", detail: `${plan.inst.count} installments · ${plan.inst.splits.join(" / ")}%`, amount: plan.tuitionPerCrHr, status: "Active", date: finance.academicYear, raw: plan }));
    if (module === "scholarships") return finance.slabs.map((item) => ({ id: item.id, primary: item.name, secondary: item.type, detail: item.criteria, amount: item.percent, status: "Active", date: finance.academicYear, raw: item }));
    if (module === "payments") return finance.payments.map((item) => ({ id: item.id, primary: item.studentName, secondary: item.reference, detail: `${item.voucherNumber} · ${item.method}${item.proofFileName ? ` · ${item.proofFileName}` : ""}`, amount: item.amount, status: item.status, date: item.submittedAt, raw: item }));
    if (module === "expenses") return finance.expenses.map((item) => ({ id: item.id, primary: item.title, secondary: item.requestNumber, detail: `${item.department} · ${item.stage}`, amount: item.amount, status: item.status, date: item.submittedAt, raw: item }));
    if (module === "billing" || module === "receivables" || module === "student-accounts") {
      const vouchers = finance.vouchers.filter((item) => module !== "receivables" || item.amount > item.paidAmount).map((item) => ({ id: item.id, primary: item.studentName, secondary: item.voucherNumber, detail: `${item.program} · ${item.semester}`, amount: item.amount - item.paidAmount, status: item.status, date: item.dueDate, raw: item }));
      const fines = module === "receivables" ? libraryDues.filter((item) => !item.paid).map((item) => ({ id: item.id, primary: item.roll, secondary: `LIB-${item.id}`, detail: item.desc, amount: item.amount, status: "Pending", date: item.date, raw: item })) : [];
      return [...vouchers, ...fines];
    }
    if (module === "vendors") return finance.vendors.map((item) => ({ id: item.id, primary: item.name, secondary: item.category, detail: item.contact, amount: 0, status: item.status, date: "—", raw: item }));
    if (module === "payroll") return finance.payrollBatches.map((item) => ({ id: item.id, primary: item.batchNumber, secondary: item.period, detail: `${item.employees} employees`, amount: item.total, status: item.status, date: "—", raw: item }));
    if (module === "chart-of-accounts") return finance.accounts.map((item) => ({ id: item.id, primary: item.name, secondary: item.code, detail: item.type, amount: item.balance, status: "Active", date: "—", raw: item }));
    if (module === "bank-accounts") return finance.accounts.filter((item) => item.code === "1000").map((item) => ({ id: item.id, primary: item.name, secondary: item.code, detail: item.type, amount: item.balance, status: "Active", date: "—", raw: item }));
    if (module === "journal-entries") return finance.journalEntries.map((item) => ({ id: item.id, primary: item.description, secondary: item.reference, detail: `${item.sourceType} · ${item.lines.length} lines · Dr ${money(item.lines.reduce((sum, line) => sum + line.debit, 0))} / Cr ${money(item.lines.reduce((sum, line) => sum + line.credit, 0))}`, amount: item.lines.reduce((sum, line) => sum + line.debit, 0), status: item.status, date: item.date, raw: item }));
    if (module === "general-ledger") return finance.transactions.map((item) => ({ id: item.id, primary: item.description, secondary: item.reference, detail: item.category, amount: item.amount, status: item.status, date: item.date, raw: item }));
    if (module === "financial-periods") return [{ id: finance.academicYear, primary: `Academic Financial Year ${finance.academicYear}`, secondary: finance.academicYear, detail: "September to August · Demo period", amount: 0, status: "Active", date: "2026-09-01", raw: finance.academicYear }];
    return finance.transactions.map((item) => ({ id: item.id, primary: item.description, secondary: item.reference, detail: item.category, amount: item.amount, status: item.status, date: item.date, raw: item }));
  }, [finance, libraryDues, module]);

  const filtered = rows.filter((row) => `${row.primary} ${row.secondary} ${row.detail} ${row.status}`.toLowerCase().includes(search.toLowerCase()));
  const pending = module === "payments" ? finance.payments.filter((item) => item.status === "Pending Verification").length : module === "expenses" ? finance.expenses.filter((item) => item.status === "Pending").length : 0;

  const verify = (id: string) => {
    const payment = finance.payments.find((item) => item.id === id);
    if (!payment || payment.status !== "Pending Verification") return;
    const voucher = finance.vouchers.find((item) => item.voucherNumber === payment.voucherNumber);
    const fullySettled = !!voucher && voucher.paidAmount + payment.amount >= voucher.amount;
    dispatch(verifyPayment({ id, verifiedAt: new Date().toISOString().slice(0, 10) }));
    const walkInApplicant = admissionApplicants.find((item) => item.id === payment.studentId);
    if (fullySettled && walkInApplicant?.status === "Voucher Issued") dispatch(payVoucher(walkInApplicant.id));
    const application = admissionApplications.find((item) => item.id === payment.studentId);
    if (fullySettled && application?.feeStatus === "Unpaid") dispatch(updateApplication({ id: application.id, feeStatus: "Paid" }));
  };
  const reject = (id: string) => dispatch(rejectPayment({ id }));
  const approve = (id: string) => dispatch(approveExpense({ id }));
  const rejectRequest = (id: string) => dispatch(rejectExpense({ id }));
  const payExpense = (id: string) => dispatch(markExpensePaid({ id, date: new Date().toISOString().slice(0, 10) }));
  const savePayment = () => {
    const voucher = finance.vouchers.find((item) => item.voucherNumber === paymentVoucher);
    const amount = Number(paymentAmount);
    if (!voucher || !paymentReference.trim() || !Number.isFinite(amount) || amount <= 0 || amount > voucher.amount - voucher.paidAmount) return;
    dispatch(addFinancePayment({ id: `pay-${Date.now()}`, reference: paymentReference.trim(), studentId: voucher.studentId, studentName: voucher.studentName, voucherNumber: voucher.voucherNumber, amount, method: paymentMethod, submittedAt: new Date().toISOString().slice(0, 10), status: "Pending Verification" }));
    setPaymentFormOpen(false); setPaymentReference(""); setPaymentAmount(""); setPaymentVoucher("");
  };

  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Finance · {config.section}</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{config.title}</h1><p className="mt-1 max-w-3xl text-sm text-slate-500">{config.description}</p></div>
      <Link to="/admin/finance" className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><ArrowLeft className="size-3.5"/> Finance dashboard</Link>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Records shown</p><p className="mt-2 text-2xl font-bold text-slate-900">{rows.length}</p></div>
      <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Awaiting action</p><p className="mt-2 text-2xl font-bold text-amber-700">{pending}</p></div>
      <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Academic financial year</p><p className="mt-2 text-2xl font-bold text-slate-900">{finance.academicYear}</p></div>
    </div>
    {(module === "payments" || module === "expenses") && <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4"><div className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-700"/><div><p className="text-xs font-semibold text-emerald-900">{module === "payments" ? "Manual payment verification" : "Hierarchical expense approvals"}</p><p className="mt-1 text-xs leading-5 text-emerald-800">{module === "payments" ? "Only verified payment claims update voucher balances and create posted income transactions." : "Expense requests move through Department Head, Finance Manager and Treasurer approval stages before payment."}</p></div></div></div>}
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-sm font-bold text-slate-900">{config.title} register</h2><p className="mt-1 text-xs text-slate-400">Central Finance demo records · local browser state</p></div><div className="flex flex-col gap-2 sm:flex-row"><div className="relative w-full sm:w-64"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records..." className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"/></div>{module === "payments" && canCreate && <button type="button" onClick={() => setPaymentFormOpen(true)} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800"><Plus className="size-3.5"/> Record payment</button>}</div></div>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[680px] text-left"><thead><tr className="border-b border-slate-100 text-[10px] uppercase tracking-wide text-slate-400"><th className="py-3 pr-3">Record</th><th className="py-3 pr-3">Reference</th><th className="py-3 pr-3">Details</th><th className="py-3 pr-3">Date</th><th className="py-3 pr-3 text-right">Amount / Balance</th><th className="py-3 pr-3">Status</th><th className="py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">
        {filtered.map((row) => <tr key={row.id}><td className="py-3 pr-3 text-xs font-semibold text-slate-800">{row.primary}</td><td className="py-3 pr-3 font-mono text-[10px] text-slate-500">{row.secondary}</td><td className="py-3 pr-3 text-xs text-slate-500">{row.detail}</td><td className="py-3 pr-3 text-xs text-slate-500">{row.date}</td><td className="py-3 pr-3 text-right text-xs font-semibold text-slate-800">{module === "scholarships" ? `${row.amount}%` : row.amount ? money(row.amount) : "—"}</td><td className="py-3 pr-3"><Status value={row.status}/></td><td className="py-3 text-right"><div className="inline-flex gap-1">
          {module === "payments" && canEdit && row.status === "Pending Verification" && <><button type="button" onClick={() => verify(row.id)} title="Verify payment" className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50"><Check className="size-4"/></button><button type="button" onClick={() => reject(row.id)} title="Reject payment" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><CircleX className="size-4"/></button></>}
          {module === "expenses" && row.status === "Pending" && canApproveExpenseStage(finance.expenses.find((item) => item.id === row.id)?.stage ?? "") && <><button type="button" onClick={() => approve(row.id)} title="Approve current stage" className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50"><Check className="size-4"/></button><button type="button" onClick={() => rejectRequest(row.id)} title="Reject request" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><CircleX className="size-4"/></button></>}
          {module === "expenses" && canPayExpense && row.status === "Approved" && <button type="button" onClick={() => payExpense(row.id)} className="rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[10px] font-semibold text-white hover:bg-emerald-800">Record payment</button>}
          {module !== "payments" && module !== "expenses" && <span className="px-2 py-1 text-[10px] text-slate-400">View only in Phase 1</span>}
        </div></td></tr>)}
        {filtered.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-xs text-slate-400">No matching records found.</td></tr>}
      </tbody></table></div>
    </div>
    <p className="text-[11px] text-slate-400">Demo mode only. Financial records are illustrative and stored in the existing frontend Redux persistence. No real payments, bank transactions or accounting exports are performed.</p>
    {paymentFormOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-labelledby="finance-payment-title"><div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"><div className="flex items-center justify-between"><div><h2 id="finance-payment-title" className="text-base font-semibold text-slate-900">Record payment claim</h2><p className="mt-1 text-xs text-slate-500">The payment will remain pending until manually verified.</p></div><button type="button" onClick={() => setPaymentFormOpen(false)} aria-label="Close" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="size-4"/></button></div><div className="mt-5 space-y-3"><label className="block"><span className="text-xs font-medium text-slate-700">Voucher</span><select value={paymentVoucher} onChange={(event) => setPaymentVoucher(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value="">Select voucher</option>{finance.vouchers.filter((voucher) => voucher.amount > voucher.paidAmount).map((voucher) => <option key={voucher.id} value={voucher.voucherNumber}>{voucher.voucherNumber} · {voucher.studentName} · Balance {money(voucher.amount-voucher.paidAmount)}</option>)}</select></label><label className="block"><span className="text-xs font-medium text-slate-700">Bank / receipt reference</span><input value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} placeholder="e.g. HBL-123456" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"/></label><label className="block"><span className="text-xs font-medium text-slate-700">Amount (PKR)</span><input type="number" min="1" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} placeholder="Enter amount" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"/></label><label className="block"><span className="text-xs font-medium text-slate-700">Payment method</span><select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as typeof paymentMethod)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"><option>Bank Deposit</option><option>Bank Transfer</option><option>Cash</option><option>Cheque</option></select></label><div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setPaymentFormOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600">Cancel</button><button type="button" disabled={!paymentVoucher || !paymentReference.trim() || Number(paymentAmount) <= 0} onClick={savePayment} className="rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-40">Submit for verification</button></div></div></div></div>}
  </div>;
}
