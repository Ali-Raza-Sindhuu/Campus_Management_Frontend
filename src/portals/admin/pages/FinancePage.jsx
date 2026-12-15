import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post, request } from '@/shared/api/httpClient';
import { Button, Input, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { toast } from 'sonner';
import FinanceAccountingPanel from './FinanceAccountingPanel';
import FinanceReportsPanel from './FinanceReportsPanel';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const endpoints = {
  overview: 'admin/finance/overview',
  'fee-setup': 'admin/finance/fee-structures',
  invoices: 'admin/finance/invoices',
  payments: 'admin/finance/payments',
  accounting: 'admin/finance/journals',
  scholarships: 'admin/finance/scholarship-schemes',
  refunds: 'admin/finance/refunds',
  fines: 'admin/finance/fines',
  budgets: 'admin/finance/budgets',
  vendors: 'admin/finance/vendors',
  bills: 'admin/finance/bills',
  reconciliation: 'admin/finance/reconciliation/lines',
  reports: 'admin/finance/reports/trial-balance',
};
const money = (n) => `PKR ${Number(n ?? 0).toLocaleString()}`;
export default function FinancePage({ section = 'overview' }) {
  useDocumentTitle('Finance — Admin');
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['finance', section], queryFn: ({ signal }) => get(endpoints[section], undefined, signal) });
  const [head, setHead] = useState({ code: '', name: '', refundable: false, oneTime: false });
  const [structure, setStructure] = useState({
    programId: '',
    name: '',
    basis: 'per_term',
    academicYearLabel: '2026-27',
    feeHeadId: '',
    amount: '',
  });
  const [payment, setPayment] = useState({
    payerType: 'student',
    payerId: '',
    invoiceId: '',
    amount: '',
    method: 'bank_challan',
    bankReference: '',
    paidOn: new Date().toISOString().slice(0, 10),
  });
  const [scheme, setScheme] = useState({
    code: '',
    name: '',
    type: 'merit',
    funding: '',
    valueType: 'fixed',
    value: '',
    summary: '',
    eligibility: '',
    howToApply: '',
    isPublic: true,
  });
  const [awardTerms, setAwardTerms] = useState({ from: '', to: '' });
  const [fine, setFine] = useState({ studentId: '', type: 'late_fee', amount: '', reason: '' });
  const [termInvoice, setTermInvoice] = useState({
    termId: '',
    feeStructureId: '',
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: '',
  });
  const [procurement, setProcurement] = useState({
    fiscalYearId: '',
    name: '',
    amount: '',
    code: '',
    vendorName: '',
    billNo: '',
    vendorId: '',
    billDate: new Date().toISOString().slice(0, 10),
    description: '',
    billAmount: '',
  });
  const [refund, setRefund] = useState({ payerType: 'student', payerId: '', invoiceId: '', amount: '', reason: '' });
  const [statementText, setStatementText] = useState('');
  const [account, setAccount] = useState({ code: '', name: '', accountType: 'expense' });
  const [year, setYear] = useState({ code: '', startsOn: '', endsOn: '' });
  const [period, setPeriod] = useState({ fiscalYearId: '', code: '', startsOn: '', endsOn: '' });
  const [journal, setJournal] = useState({
    entryDate: new Date().toISOString().slice(0, 10),
    fiscalPeriodId: '',
    narration: '',
    debitAccountId: '',
    creditAccountId: '',
    amount: '',
  });
  const heads = useQuery({
    queryKey: ['finance', 'fee-heads'],
    queryFn: ({ signal }) => get('admin/finance/fee-heads', undefined, signal),
    enabled: section === 'fee-setup',
  });
  const programs = useQuery({
    queryKey: ['finance', 'program-options'],
    queryFn: ({ signal }) => get('public/programs', { limit: 200 }, signal),
    enabled: section === 'fee-setup',
  });
  const headMutation = useMutation({
    mutationFn: () => post('admin/finance/fee-heads', head),
    onSuccess: () => {
      toast.success('Fee head saved');
      setHead({ code: '', name: '', refundable: false, oneTime: false });
      client.invalidateQueries({ queryKey: ['finance', 'fee-heads'] });
    },
  });
  const structureMutation = useMutation({
    mutationFn: () =>
      post('admin/finance/fee-structures', {
        programId: Number(structure.programId),
        name: structure.name,
        basis: structure.basis,
        academicYearLabel: structure.academicYearLabel,
        lines: [{ feeHeadId: Number(structure.feeHeadId), amount: Number(structure.amount) }],
      }),
    onSuccess: () => {
      toast.success('Fee structure saved as draft');
      setStructure({ ...structure, name: '', amount: '' });
      client.invalidateQueries({ queryKey: ['finance', 'fee-setup'] });
    },
  });
  const approve = useMutation({
    mutationFn: ({ id, version }) => post(`admin/finance/fee-structures/${id}/approve`, { version }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['finance', 'fee-setup'] }),
  });
  const review = useMutation({
    mutationFn: ({ id, decision }) => post(`admin/finance/payments/${id}/${decision}`, {}),
    onSuccess: () => client.invalidateQueries({ queryKey: ['finance', 'payments'] }),
  });
  const record = useMutation({
    mutationFn: () =>
      request('admin/finance/payments', {
        method: 'POST',
        body: {
          payerType: payment.payerType,
          payerId: Number(payment.payerId),
          amount: Number(payment.amount),
          method: payment.method,
          bankReference: payment.bankReference || undefined,
          paidOn: payment.paidOn,
          allocations: [{ invoiceId: Number(payment.invoiceId), amount: Number(payment.amount) }],
        },
        headers: { 'Idempotency-Key': crypto.randomUUID() },
      }),
    onSuccess: () => {
      toast.success('Payment recorded for verification');
      setPayment({ ...payment, amount: '' });
      client.invalidateQueries({ queryKey: ['finance', 'payments'] });
    },
  });
  const saveScheme = useMutation({
    mutationFn: () => post('admin/finance/scholarship-schemes', { ...scheme, value: Number(scheme.value) }),
    onSuccess: () => {
      toast.success('Scholarship scheme created');
      client.invalidateQueries({ queryKey: ['finance', 'scholarships'] });
    },
  });
  const decision = useMutation({
    mutationFn: ({ id, body }) => post(`admin/finance/scholarship-applications/${id}/review`, body),
    onSuccess: () => client.invalidateQueries({ queryKey: ['finance', 'scholarship-applications'] }),
  });
  const addFine = useMutation({
    mutationFn: () => post('admin/finance/fines', { ...fine, studentId: Number(fine.studentId), amount: Number(fine.amount) }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['finance', 'fines'] }),
  });
  const generateInvoices = useMutation({
    mutationFn: () =>
      post('admin/finance/invoices/generate-term', {
        ...termInvoice,
        termId: Number(termInvoice.termId),
        feeStructureId: Number(termInvoice.feeStructureId),
      }),
    onSuccess: (result) => {
      toast.success(`${result.created ?? 0} term invoices generated`);
      client.invalidateQueries({ queryKey: ['finance', 'invoices'] });
    },
  });
  const invoiceFineMutation = useMutation({
    mutationFn: (id) =>
      post(`admin/finance/fines/${id}/invoice`, {
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: new Date().toISOString().slice(0, 10),
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['finance', 'fines'] }),
  });
  const saveBudget = useMutation({
    mutationFn: () =>
      post('admin/finance/budgets', {
        fiscalYearId: Number(procurement.fiscalYearId),
        name: procurement.name,
        amount: Number(procurement.amount),
      }),
    onSuccess: () => {
      toast.success('Budget created');
      client.invalidateQueries({ queryKey: ['finance', 'budgets'] });
    },
  });
  const saveVendor = useMutation({
    mutationFn: () => post('admin/finance/vendors', { code: procurement.code, name: procurement.vendorName }),
    onSuccess: () => {
      toast.success('Vendor created');
      client.invalidateQueries({ queryKey: ['finance', 'vendors'] });
    },
  });
  const saveBill = useMutation({
    mutationFn: () =>
      post('admin/finance/bills', {
        vendorId: Number(procurement.vendorId),
        billNo: procurement.billNo,
        billDate: procurement.billDate,
        description: procurement.description,
        tax: 0,
        lines: [{ description: procurement.description, amount: Number(procurement.billAmount) }],
      }),
    onSuccess: () => {
      toast.success('Bill created');
      client.invalidateQueries({ queryKey: ['finance', 'bills'] });
    },
  });
  const addRefund = useMutation({
    mutationFn: () =>
      post('admin/finance/refunds', {
        ...refund,
        payerId: Number(refund.payerId),
        invoiceId: Number(refund.invoiceId),
        amount: Number(refund.amount),
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['finance', 'refunds'] }),
  });
  const transition = useMutation({
    mutationFn: ({ id, action, version }) => post(`admin/finance/refunds/${id}/${action}`, { version }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['finance', 'refunds'] }),
  });
  const waive = useMutation({
    mutationFn: ({ id }) => post(`admin/finance/fines/${id}/waive`, { reason: 'Waived after Finance review' }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['finance', 'fines'] }),
  });
  const importStatement = useMutation({
    mutationFn: async () => {
      const lines = statementText.trim().split(/\r?\n/).filter(Boolean);
      const header = lines
        .shift()
        .split(',')
        .map((x) => x.trim().toLowerCase());
      const dateIndex = header.indexOf('date'),
        refIndex = header.indexOf('reference'),
        amountIndex = header.indexOf('amount'),
        descIndex = header.indexOf('description');
      if (dateIndex < 0 || amountIndex < 0)
        throw new Error('CSV headers must include date and amount; reference and description are optional.');
      const rows = lines.map((line) => {
        const cols = line.split(',').map((x) => x.trim());
        return {
          date: cols[dateIndex],
          bankReference: refIndex >= 0 ? cols[refIndex] : undefined,
          amount: Number(cols[amountIndex]),
          description: descIndex >= 0 ? cols[descIndex] : undefined,
        };
      });
      return post('admin/finance/reconciliation/import', { fileName: 'bank-statement.csv', lines: rows });
    },
    onSuccess: () => {
      toast.success('Bank statement imported');
      setStatementText('');
      client.invalidateQueries({ queryKey: ['finance', 'reconciliation'] });
    },
  });
  const match = useMutation({
    mutationFn: ({ id, paymentId }) => post(`admin/finance/reconciliation/lines/${id}/match`, { paymentId: Number(paymentId) }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['finance', 'reconciliation'] }),
  });
  const saveAccount = useMutation({
    mutationFn: () => post('admin/finance/accounts', { ...account, isPostable: true }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['finance', 'accounts'] }),
  });
  const saveYear = useMutation({
    mutationFn: () => post('admin/finance/fiscal-years', year),
    onSuccess: () => {
      setYear({ code: '', startsOn: '', endsOn: '' });
      client.invalidateQueries({ queryKey: ['finance', 'periods'] });
    },
  });
  const savePeriod = useMutation({
    mutationFn: () => post('admin/finance/fiscal-periods', { ...period, fiscalYearId: Number(period.fiscalYearId) }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['finance', 'periods'] }),
  });
  const saveJournal = useMutation({
    mutationFn: () =>
      post('admin/finance/journals', {
        entryDate: journal.entryDate,
        fiscalPeriodId: Number(journal.fiscalPeriodId),
        narration: journal.narration,
        lines: [
          { accountId: Number(journal.debitAccountId), debit: Number(journal.amount), credit: 0 },
          { accountId: Number(journal.creditAccountId), debit: 0, credit: Number(journal.amount) },
        ],
      }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['finance', 'accounting'] });
      toast.success('Balanced journal saved as draft');
    },
  });
  const postJournalMutation = useMutation({
    mutationFn: (id) => post(`admin/finance/journals/${id}/post`, {}),
    onSuccess: () => client.invalidateQueries({ queryKey: ['finance', 'accounting'] }),
  });
  const reverseJournalMutation = useMutation({
    mutationFn: (id) => post(`admin/finance/journals/${id}/reverse`, { reason: 'Reversed after Finance review' }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['finance', 'accounting'] }),
  });
  const accounts = useQuery({
    queryKey: ['finance', 'accounts'],
    queryFn: ({ signal }) => get('admin/finance/accounts', undefined, signal),
    enabled: section === 'accounting',
  });
  const periods = useQuery({
    queryKey: ['finance', 'periods'],
    queryFn: ({ signal }) => get('admin/finance/fiscal-periods', undefined, signal),
    enabled: section === 'accounting',
  });
  const fiscalYearsQuery = useQuery({
    queryKey: ['finance', 'fiscal-years'],
    queryFn: ({ signal }) => get('admin/finance/fiscal-years', undefined, signal),
    enabled: section === 'accounting',
  });
  const financeTerms = useQuery({
    queryKey: ['finance', 'terms'],
    queryFn: ({ signal }) => get('admin/academic/terms', { limit: 200 }, signal),
    enabled: section === 'invoices',
  });
  const feeStructures = useQuery({
    queryKey: ['finance', 'approved-structures'],
    queryFn: ({ signal }) => get('admin/finance/fee-structures', undefined, signal),
    enabled: section === 'invoices',
  });
  const budgetYears = useQuery({
    queryKey: ['finance', 'budget-years'],
    queryFn: ({ signal }) => get('admin/finance/fiscal-years', undefined, signal),
    enabled: section === 'budgets',
  });
  const vendors = useQuery({
    queryKey: ['finance', 'vendors'],
    queryFn: ({ signal }) => get('admin/finance/vendors', undefined, signal),
    enabled: section === 'bills',
  });
  const fiscalYears = fiscalYearsQuery.data ?? [];
  const applications = useQuery({
    queryKey: ['finance', 'scholarship-applications'],
    queryFn: ({ signal }) => get('admin/finance/scholarship-applications', undefined, signal),
    enabled: section === 'scholarships',
  });
  const terms = useQuery({
    queryKey: ['finance', 'academic-terms'],
    queryFn: ({ signal }) => get('admin/academic/terms', { limit: 200 }, signal),
    enabled: section === 'scholarships',
  });
  const awards = useQuery({
    queryKey: ['finance', 'scholarship-awards'],
    queryFn: ({ signal }) => get('admin/finance/scholarship-awards', undefined, signal),
    enabled: section === 'scholarships',
  });
  const invoices = useQuery({
    queryKey: ['finance', 'invoice-options'],
    queryFn: ({ signal }) => get('admin/finance/invoices', undefined, signal),
    enabled: section === 'refunds',
  });
  const heading =
    {
      overview: 'Finance overview',
      'fee-setup': 'Fee setup',
      invoices: 'Invoices',
      payments: 'Payments',
      accounting: 'Accounting',
      scholarships: 'Scholarships',
      refunds: 'Refunds & fines',
      fines: 'Refunds & fines',
      budgets: 'Budgets',
      vendors: 'Vendors',
      bills: 'Vendor bills',
      reconciliation: 'Bank reconciliation',
      reports: 'Finance reports',
    }[section] ?? 'Finance';
  const cols = useMemo(
    () =>
      ({
        invoices: ['invoiceNo', 'payerName', 'issueDate', 'dueDate', 'total', 'paid', 'balance', 'status'],
        payments: ['receiptNo', 'payerType', 'payerId', 'amount', 'method', 'bankReference', 'paidOn', 'status'],
      })[section] ?? [],
    [section],
  );
  return (
    <div className="space-y-5">
      <PageHeader title={heading} description="Finance records are shared across admissions, student accounts and payroll." />
      {section === 'invoices' && (
        <section className="rounded-xl border bg-white p-5">
          <h2 className="font-semibold">Generate term-wide invoices</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              aria-label="Term"
              value={termInvoice.termId}
              onChange={(e) => setTermInvoice({ ...termInvoice, termId: e.target.value })}
            >
              <option value="">Choose term</option>
              {(financeTerms.data?.rows ?? financeTerms.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} · {t.name}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Approved fee structure"
              value={termInvoice.feeStructureId}
              onChange={(e) => setTermInvoice({ ...termInvoice, feeStructureId: e.target.value })}
            >
              <option value="">Choose fee structure</option>
              {(feeStructures.data ?? [])
                .filter((s) => s.status === 'approved')
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {s.academicYearLabel}
                  </option>
                ))}
            </Select>
            <Input
              aria-label="Issue date"
              type="date"
              value={termInvoice.issueDate}
              onChange={(e) => setTermInvoice({ ...termInvoice, issueDate: e.target.value })}
            />
            <Input
              aria-label="Due date"
              type="date"
              value={termInvoice.dueDate}
              onChange={(e) => setTermInvoice({ ...termInvoice, dueDate: e.target.value })}
            />
          </div>
          <Button
            className="mt-3"
            disabled={!termInvoice.termId || !termInvoice.feeStructureId || !termInvoice.dueDate || generateInvoices.isPending}
            onClick={() => generateInvoices.mutate()}
          >
            Generate for registered students
          </Button>
        </section>
      )}
      {section === 'overview' && (
        <>
          {query.isLoading ? (
            <p>Loading finance totals…</p>
          ) : query.isError ? (
            <p role="alert">{query.error.message}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ['Billed', money(query.data?.billed)],
                ['Collected', money(query.data?.collected)],
                ['Outstanding', money(query.data?.outstanding)],
                ['Collection rate', `${query.data?.collectionRate ?? 0}%`],
                ['Pending payment reviews', query.data?.pendingPayments ?? 0],
                ['Overdue invoices', query.data?.overdueCount ?? 0],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border bg-white p-5">
                  <p className="text-sm text-ink-500">{label}</p>
                  <p className="mt-2 text-[22px] font-semibold">{value}</p>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {section === 'fee-setup' && (
        <>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Add fee head</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Input
                aria-label="Code"
                placeholder="Code"
                value={head.code}
                onChange={(e) => setHead({ ...head, code: e.target.value.toUpperCase() })}
              />
              <Input
                aria-label="Name"
                placeholder="Name"
                value={head.name}
                onChange={(e) => setHead({ ...head, name: e.target.value })}
              />
              <label>
                <input
                  type="checkbox"
                  checked={head.refundable}
                  onChange={(e) => setHead({ ...head, refundable: e.target.checked })}
                />{' '}
                Refundable
              </label>
              <label>
                <input type="checkbox" checked={head.oneTime} onChange={(e) => setHead({ ...head, oneTime: e.target.checked })} />{' '}
                One time
              </label>
            </div>
            <Button
              className="mt-3"
              disabled={!head.code || !head.name || headMutation.isPending}
              onClick={() => headMutation.mutate()}
            >
              Save fee head
            </Button>
          </section>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Create fee structure</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Select
                aria-label="Programme"
                value={structure.programId}
                onChange={(e) => setStructure({ ...structure, programId: e.target.value })}
              >
                <option value="">Choose programme</option>
                {(programs.data?.rows ?? programs.data ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.name}
                  </option>
                ))}
              </Select>
              <Input
                aria-label="Structure name"
                placeholder="Structure name"
                value={structure.name}
                onChange={(e) => setStructure({ ...structure, name: e.target.value })}
              />
              <Select
                aria-label="Basis"
                value={structure.basis}
                onChange={(e) => setStructure({ ...structure, basis: e.target.value })}
              >
                <option value="per_term">Per term</option>
                <option value="per_credit_hour">Per credit hour</option>
                <option value="one_time">One time</option>
              </Select>
              <Input
                aria-label="Academic year"
                value={structure.academicYearLabel}
                onChange={(e) => setStructure({ ...structure, academicYearLabel: e.target.value })}
              />
              <Select
                aria-label="Fee head"
                value={structure.feeHeadId}
                onChange={(e) => setStructure({ ...structure, feeHeadId: e.target.value })}
              >
                <option value="">Choose fee head</option>
                {(heads.data ?? []).map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.code} · {h.name}
                  </option>
                ))}
              </Select>
              <Input
                aria-label="Amount"
                type="number"
                min="0.01"
                placeholder="Amount"
                value={structure.amount}
                onChange={(e) => setStructure({ ...structure, amount: e.target.value })}
              />
            </div>
            <Button
              className="mt-3"
              disabled={
                !structure.programId ||
                !structure.feeHeadId ||
                !structure.name ||
                !structure.amount ||
                structureMutation.isPending
              }
              onClick={() => structureMutation.mutate()}
            >
              Save draft
            </Button>
          </section>
          <section className="overflow-auto rounded-xl border bg-white">
            <h2 className="border-b p-4 font-semibold">Fee structures</h2>
            {query.isLoading ? (
              <p className="p-4">Loading…</p>
            ) : query.isError ? (
              <p className="p-4" role="alert">
                {query.error.message}
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    {['Programme', 'Structure', 'Basis', 'Year', 'Total', 'Status', ''].map((x) => (
                      <th className="p-3" key={x}>
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(query.data ?? []).map((x) => (
                    <tr className="border-t" key={x.id}>
                      <td className="p-3">
                        {x.programCode} · {x.programName}
                      </td>
                      <td>{x.name}</td>
                      <td>{x.basis}</td>
                      <td>{x.academicYearLabel}</td>
                      <td>{money(x.lines.reduce((sum, line) => sum + line.amount, 0))}</td>
                      <td>
                        <StatusBadge status={x.status} />
                      </td>
                      <td>
                        {x.status === 'draft' && (
                          <Button
                            size="sm"
                            disabled={approve.isPending}
                            onClick={() => approve.mutate({ id: x.id, version: x.version })}
                          >
                            Approve
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
          <section className="rounded-xl border bg-white p-4">
            <h2 className="font-semibold">Fee heads</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {(heads.data ?? []).map((x) => (
                <span className="rounded-full bg-ink-100 px-3 py-1 text-sm" key={x.id}>
                  {x.code} · {x.name}
                </span>
              ))}
            </div>
          </section>
        </>
      )}
      {section === 'payments' && (
        <section className="rounded-xl border bg-white p-5">
          <h2 className="font-semibold">Record counter or bank payment</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Select
              aria-label="Payer type"
              value={payment.payerType}
              onChange={(e) => setPayment({ ...payment, payerType: e.target.value })}
            >
              <option value="student">Student</option>
              <option value="applicant">Applicant</option>
            </Select>
            <Input
              aria-label="Payer record ID"
              type="number"
              min="1"
              placeholder="Student or application ID"
              value={payment.payerId}
              onChange={(e) => setPayment({ ...payment, payerId: e.target.value })}
            />
            <Select
              aria-label="Open invoice"
              value={payment.invoiceId}
              onChange={(e) => {
                const invoice = (query.data ?? []).find((x) => String(x.id) === e.target.value);
                setPayment({ ...payment, invoiceId: e.target.value, amount: invoice ? String(invoice.balance) : payment.amount });
              }}
            >
              <option value="">Choose invoice</option>
              {(query.data ?? [])
                .filter((x) => x.payerType === payment.payerType && x.payerId === Number(payment.payerId) && x.balance > 0)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.invoiceNo} · balance {money(x.balance)}
                  </option>
                ))}
            </Select>
            <Input
              aria-label="Amount"
              type="number"
              min="0.01"
              placeholder="Amount"
              value={payment.amount}
              onChange={(e) => setPayment({ ...payment, amount: e.target.value })}
            />
            <Select
              aria-label="Payment method"
              value={payment.method}
              onChange={(e) => setPayment({ ...payment, method: e.target.value })}
            >
              {['bank_challan', 'online_gateway', 'cash', 'cheque', 'bank_transfer'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </Select>
            <Input
              aria-label="Bank reference"
              placeholder="Bank reference"
              value={payment.bankReference}
              onChange={(e) => setPayment({ ...payment, bankReference: e.target.value })}
            />
            <Input
              aria-label="Payment date"
              type="date"
              value={payment.paidOn}
              onChange={(e) => setPayment({ ...payment, paidOn: e.target.value })}
            />
          </div>
          <Button
            className="mt-3"
            disabled={!payment.payerId || !payment.invoiceId || !payment.amount || record.isPending}
            onClick={() => record.mutate()}
          >
            Record for verification
          </Button>
        </section>
      )}
      {section === 'scholarships' && (
        <>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Create scholarship scheme</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Input
                aria-label="Scheme code"
                placeholder="Code"
                value={scheme.code}
                onChange={(e) => setScheme({ ...scheme, code: e.target.value.toUpperCase() })}
              />
              <Input
                aria-label="Scheme name"
                placeholder="Name"
                value={scheme.name}
                onChange={(e) => setScheme({ ...scheme, name: e.target.value })}
              />
              <Select
                aria-label="Scheme type"
                value={scheme.type}
                onChange={(e) => setScheme({ ...scheme, type: e.target.value })}
              >
                {['merit', 'need_based', 'sports', 'employee_ward', 'hafiz', 'external'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </Select>
              <Input
                aria-label="Funding source"
                placeholder="Funding source"
                value={scheme.funding}
                onChange={(e) => setScheme({ ...scheme, funding: e.target.value })}
              />
              <Select
                aria-label="Award type"
                value={scheme.valueType}
                onChange={(e) => setScheme({ ...scheme, valueType: e.target.value })}
              >
                <option value="fixed">Fixed PKR</option>
                <option value="percent">Percent</option>
              </Select>
              <Input
                aria-label="Value"
                type="number"
                min="0.01"
                value={scheme.value}
                onChange={(e) => setScheme({ ...scheme, value: e.target.value })}
              />
              <Input
                aria-label="Summary"
                placeholder="Summary"
                value={scheme.summary}
                onChange={(e) => setScheme({ ...scheme, summary: e.target.value })}
              />
              <Input
                aria-label="Renewal minimum CGPA"
                type="number"
                min="0"
                max="4"
                step="0.01"
                placeholder="Renewal minimum CGPA"
                value={scheme.renewalMinCgpa ?? ''}
                onChange={(e) => setScheme({ ...scheme, renewalMinCgpa: e.target.value })}
              />
            </div>
            <Button
              className="mt-3"
              disabled={!scheme.code || !scheme.name || !scheme.value || saveScheme.isPending}
              onClick={() => saveScheme.mutate()}
            >
              Save scheme
            </Button>
          </section>
          <section className="overflow-auto rounded-xl border bg-white">
            <div className="flex flex-wrap items-center gap-3 border-b p-4">
              <h2 className="font-semibold">Applications</h2>
              <Select
                aria-label="Award start term"
                value={awardTerms.from}
                onChange={(e) => setAwardTerms({ ...awardTerms, from: e.target.value })}
              >
                <option value="">Award from term</option>
                {(terms.data?.rows ?? terms.data ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.code} · {t.name}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Award end term"
                value={awardTerms.to}
                onChange={(e) => setAwardTerms({ ...awardTerms, to: e.target.value })}
              >
                <option value="">Award through term</option>
                {(terms.data?.rows ?? terms.data ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.code} · {t.name}
                  </option>
                ))}
              </Select>
            </div>
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {['Student', 'Scheme', 'Statement', 'Status', 'Review'].map((x) => (
                    <th className="p-3" key={x}>
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(applications.data ?? []).map((a) => (
                  <tr className="border-t" key={a.id}>
                    <td className="p-3">
                      {a.registrationNo} · {a.fullName}
                    </td>
                    <td>
                      {a.schemeCode} · {a.schemeName}
                    </td>
                    <td>{a.statement}</td>
                    <td>
                      <StatusBadge status={a.status} />
                    </td>
                    <td>
                      {a.status === 'submitted' && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={!awardTerms.from || !awardTerms.to}
                            onClick={() =>
                              decision.mutate({
                                id: a.id,
                                body: {
                                  decision: 'approve',
                                  version: a.version,
                                  termFromId: Number(awardTerms.from),
                                  termToId: Number(awardTerms.to),
                                },
                              })
                            }
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => decision.mutate({ id: a.id, body: { decision: 'reject', version: a.version } })}
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="rounded-xl border bg-white p-4">
            <h2 className="font-semibold">Active awards</h2>
            {(awards.data ?? []).map((a) => (
              <p className="border-b p-2 text-sm" key={a.id}>
                {a.registrationNo} · {a.schemeName} · {money(a.value)} · {a.status}
              </p>
            ))}
          </section>
        </>
      )}
      {section === 'refunds' && (
        <>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Request a refund</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Select
                aria-label="Payer type"
                value={refund.payerType}
                onChange={(e) => setRefund({ ...refund, payerType: e.target.value })}
              >
                <option value="student">Student</option>
                <option value="applicant">Applicant</option>
              </Select>
              <Input
                aria-label="Payer ID"
                type="number"
                placeholder="Payer ID"
                value={refund.payerId}
                onChange={(e) => setRefund({ ...refund, payerId: e.target.value })}
              />
              <Select
                aria-label="Invoice"
                value={refund.invoiceId}
                onChange={(e) => setRefund({ ...refund, invoiceId: e.target.value })}
              >
                <option value="">Choose invoice</option>
                {(invoices.data ?? [])
                  .filter((i) => i.payerType === refund.payerType && i.payerId === Number(refund.payerId))
                  .map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.invoiceNo} · paid {money(i.paid)}
                    </option>
                  ))}
              </Select>
              <Input
                aria-label="Refund amount"
                type="number"
                min="0.01"
                value={refund.amount}
                onChange={(e) => setRefund({ ...refund, amount: e.target.value })}
              />
              <Input
                aria-label="Reason"
                placeholder="Reason"
                value={refund.reason}
                onChange={(e) => setRefund({ ...refund, reason: e.target.value })}
              />
            </div>
            <Button
              className="mt-3"
              disabled={!refund.invoiceId || !refund.amount || refund.reason.length < 5}
              onClick={() => addRefund.mutate()}
            >
              Submit refund request
            </Button>
          </section>
          <section className="overflow-auto rounded-xl border bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {['Reference', 'Payer', 'Invoice', 'Amount', 'Reason', 'Status', 'Actions'].map((x) => (
                    <th className="p-3" key={x}>
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(query.data ?? []).map((r) => (
                  <tr className="border-t" key={r.id}>
                    <td className="p-3">{r.refundNo}</td>
                    <td>{r.payerName}</td>
                    <td>{r.invoiceNo}</td>
                    <td>{money(r.amount)}</td>
                    <td>{r.reason}</td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="space-x-1">
                      {r.status === 'requested' && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => transition.mutate({ id: r.id, action: 'approve', version: r.version })}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => transition.mutate({ id: r.id, action: 'reject', version: r.version })}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                      {r.status === 'approved' && (
                        <Button size="sm" onClick={() => transition.mutate({ id: r.id, action: 'pay', version: r.version })}>
                          Mark paid
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
      {section === 'fines' && (
        <>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Record student fine</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Input
                aria-label="Student ID"
                type="number"
                placeholder="Student ID"
                value={fine.studentId}
                onChange={(e) => setFine({ ...fine, studentId: e.target.value })}
              />
              <Select aria-label="Fine type" value={fine.type} onChange={(e) => setFine({ ...fine, type: e.target.value })}>
                {['late_fee', 'library', 'discipline', 'hostel'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </Select>
              <Input
                aria-label="Amount"
                type="number"
                min="0.01"
                value={fine.amount}
                onChange={(e) => setFine({ ...fine, amount: e.target.value })}
              />
              <Input
                aria-label="Reason"
                placeholder="Reason"
                value={fine.reason}
                onChange={(e) => setFine({ ...fine, reason: e.target.value })}
              />
            </div>
            <Button
              className="mt-3"
              disabled={!fine.studentId || !fine.amount || fine.reason.length < 4}
              onClick={() => addFine.mutate()}
            >
              Save fine
            </Button>
          </section>
          <section className="overflow-auto rounded-xl border bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {['Student', 'Type', 'Amount', 'Reason', 'Status', ''].map((x) => (
                    <th className="p-3" key={x}>
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(query.data ?? []).map((f) => (
                  <tr className="border-t" key={f.id}>
                    <td className="p-3">
                      {f.registrationNo} · {f.fullName}
                    </td>
                    <td>{f.fineType}</td>
                    <td>{money(f.amount)}</td>
                    <td>{f.reason}</td>
                    <td>
                      <StatusBadge status={f.status} />
                    </td>
                    <td>
                      {f.status === 'pending' && (
                        <Button size="sm" variant="secondary" onClick={() => waive.mutate({ id: f.id })}>
                          Waive
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
      {section === 'budgets' && (
        <>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Create operating budget</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <Select
                aria-label="Fiscal year"
                value={procurement.fiscalYearId}
                onChange={(e) => setProcurement({ ...procurement, fiscalYearId: e.target.value })}
              >
                <option value="">Choose fiscal year</option>
                {(budgetYears.data ?? []).map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.code}
                  </option>
                ))}
              </Select>
              <Input
                aria-label="Budget name"
                placeholder="Budget name"
                value={procurement.name}
                onChange={(e) => setProcurement({ ...procurement, name: e.target.value })}
              />
              <Input
                aria-label="Budget amount"
                type="number"
                min="0.01"
                placeholder="Amount"
                value={procurement.amount}
                onChange={(e) => setProcurement({ ...procurement, amount: e.target.value })}
              />
            </div>
            <Button
              className="mt-3"
              disabled={!procurement.fiscalYearId || !procurement.name || !procurement.amount}
              onClick={() => saveBudget.mutate()}
            >
              Save budget draft
            </Button>
          </section>
          <section className="overflow-auto rounded-xl border bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {['Name', 'Fiscal year', 'Budget', 'Spent', 'Status'].map((x) => (
                    <th className="p-3" key={x}>
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(query.data ?? []).map((b) => (
                  <tr className="border-t" key={b.id}>
                    <td className="p-3">{b.name}</td>
                    <td>{b.fiscalYearCode}</td>
                    <td>{money(b.amount)}</td>
                    <td>{money(b.spent)}</td>
                    <td>
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
      {section === 'vendors' && (
        <>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Add vendor</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Input
                aria-label="Vendor code"
                placeholder="Code"
                value={procurement.code}
                onChange={(e) => setProcurement({ ...procurement, code: e.target.value.toUpperCase() })}
              />
              <Input
                aria-label="Vendor name"
                placeholder="Vendor name"
                value={procurement.vendorName}
                onChange={(e) => setProcurement({ ...procurement, vendorName: e.target.value })}
              />
            </div>
            <Button className="mt-3" disabled={!procurement.code || !procurement.vendorName} onClick={() => saveVendor.mutate()}>
              Save vendor
            </Button>
          </section>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Vendors</h2>
            {(query.data ?? []).map((v) => (
              <p className="border-b p-2 text-sm" key={v.id}>
                {v.code} · {v.name} · {v.status}
              </p>
            ))}
          </section>
        </>
      )}
      {section === 'bills' && (
        <>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Record vendor bill</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Select
                aria-label="Vendor"
                value={procurement.vendorId}
                onChange={(e) => setProcurement({ ...procurement, vendorId: e.target.value })}
              >
                <option value="">Choose vendor</option>
                {(vendors.data ?? []).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.code} · {v.name}
                  </option>
                ))}
              </Select>
              <Input
                aria-label="Bill number"
                placeholder="Bill number"
                value={procurement.billNo}
                onChange={(e) => setProcurement({ ...procurement, billNo: e.target.value })}
              />
              <Input
                aria-label="Bill date"
                type="date"
                value={procurement.billDate}
                onChange={(e) => setProcurement({ ...procurement, billDate: e.target.value })}
              />
              <Input
                aria-label="Bill description"
                placeholder="Description"
                value={procurement.description}
                onChange={(e) => setProcurement({ ...procurement, description: e.target.value })}
              />
              <Input
                aria-label="Bill amount"
                type="number"
                min="0.01"
                placeholder="Amount"
                value={procurement.billAmount}
                onChange={(e) => setProcurement({ ...procurement, billAmount: e.target.value })}
              />
            </div>
            <Button
              className="mt-3"
              disabled={!procurement.vendorId || !procurement.billNo || !procurement.description || !procurement.billAmount}
              onClick={() => saveBill.mutate()}
            >
              Save bill draft
            </Button>
          </section>
          <section className="overflow-auto rounded-xl border bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {['Bill', 'Vendor', 'Date', 'Description', 'Total', 'Status'].map((x) => (
                    <th className="p-3" key={x}>
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(query.data ?? []).map((b) => (
                  <tr className="border-t" key={b.id}>
                    <td className="p-3">{b.billNo}</td>
                    <td>{b.vendorName}</td>
                    <td>{b.billDate}</td>
                    <td>{b.description}</td>
                    <td>{money(b.total)}</td>
                    <td>
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
      {section === 'reconciliation' && (
        <>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Import bank statement CSV</h2>
            <p className="mt-1 text-sm text-ink-500">Required headers: date, amount. Optional headers: reference, description.</p>
            <textarea
              className="mt-3 min-h-32 w-full rounded-lg border p-3 text-sm"
              aria-label="Statement CSV"
              placeholder={'date,reference,amount,description\n2026-12-01,TXN-001,25000,Student fee'}
              value={statementText}
              onChange={(e) => setStatementText(e.target.value)}
            />
            <Button
              className="mt-3"
              disabled={!statementText || importStatement.isPending}
              onClick={() => importStatement.mutate()}
            >
              Import and suggest matches
            </Button>
          </section>
          <section className="overflow-auto rounded-xl border bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {['Date', 'Reference', 'Description', 'Amount', 'Suggested receipt', 'Status', 'Payment ID to confirm'].map(
                    (x) => (
                      <th className="p-3" key={x}>
                        {x}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {(query.data ?? []).map((l) => (
                  <tr className="border-t" key={l.id}>
                    <td className="p-3">{l.transactionDate}</td>
                    <td>{l.bankReference}</td>
                    <td>{l.description}</td>
                    <td>{money(l.amount)}</td>
                    <td>{l.receiptNo ?? '—'}</td>
                    <td>
                      <StatusBadge status={l.matchStatus} />
                    </td>
                    <td>
                      {l.matchStatus === 'suggested' && (
                        <Button size="sm" onClick={() => match.mutate({ id: l.id, paymentId: l.paymentId })}>
                          Confirm #{l.paymentId}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
      {(section === 'invoices' || section === 'payments') && (
        <section className="overflow-auto rounded-xl border bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {cols.map((key) => (
                  <th className="p-3" key={key}>
                    {key.replace(/[A-Z]/g, (m) => ` ${m}`).replace(/^./, (m) => m.toUpperCase())}
                  </th>
                ))}
                {section === 'payments' && <th>Review</th>}
              </tr>
            </thead>
            <tbody>
              {(query.data ?? []).map((row) => (
                <tr className="border-t" key={row.id}>
                  {cols.map((key) => (
                    <td className="p-3" key={key}>
                      {key === 'status' ? (
                        <StatusBadge status={row[key]} />
                      ) : ['amount', 'total', 'paid', 'balance'].includes(key) ? (
                        money(row[key])
                      ) : (
                        (row[key] ?? '—')
                      )}
                    </td>
                  ))}
                  {section === 'payments' && (
                    <td className="space-x-2 p-3">
                      {row.status === 'pending_verification' && (
                        <>
                          <Button size="sm" onClick={() => review.mutate({ id: row.id, decision: 'verified' })}>
                            Verify
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => review.mutate({ id: row.id, decision: 'rejected' })}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {query.isLoading && <p className="p-4">Loading…</p>}
          {query.isError && (
            <p role="alert" className="p-4">
              {query.error.message}
            </p>
          )}
        </section>
      )}
      {section === 'accounting' && <FinanceAccountingPanel />}
      {section === 'reports' && <FinanceReportsPanel />}
    </div>
  );
}
