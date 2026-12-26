import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Download, Printer, ShieldAlert } from 'lucide-react';
import { useDefaulters, useFinanceMutation, useFinanceReport, usePolicies } from '@/features/finance/queries';
import { placeHolds } from '@/features/finance/api';
import { PayerCell, Section, methodLabel, rupees } from '@/features/finance/components/FinanceUi';
import { Badge, Button, Checkbox, ConfirmDialog, EmptyState, Input, PageHeader, QueryState, Skeleton } from '@/shared/ui';
import { DataTable, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, humanize, plural } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

const REPORTS = [
  { value: 'trial-balance', label: 'Trial balance', hint: 'Debit and credit per account — must balance.' },
  { value: 'income-statement', label: 'Income statement', hint: 'Fee revenue less scholarships, refunds, salaries and expenses.' },
  { value: 'balance-sheet', label: 'Balance sheet', hint: 'Cash, bank, receivables against deposits and payables.' },
  { value: 'aging', label: 'Receivables ageing', hint: 'Open student balances by days past due.' },
  { value: 'defaulters', label: 'Defaulters & holds', hint: 'Students past due — place a Finance hold on registration and results.' },
  { value: 'collections', label: 'Collections', hint: 'Daily receipts by method, with late fees.' },
  { value: 'scholarships', label: 'Scholarships', hint: 'Concession given per scheme.' },
  { value: 'programmes', label: 'By programme', hint: 'Billed, collected and outstanding per programme.' },
];

const toCsv = (rows) => { if (!rows?.length) return ''; const keys = Object.keys(rows[0]); return [keys.join(','), ...rows.map((row) => keys.map((key) => JSON.stringify(row[key] ?? '')).join(','))].join('\n'); };

/** A-612 Finance reports — docs/13 §10.0: statements, ageing, defaulters (→ Finance holds, F16), collections, scholarships. */
export default function FinanceReportsPage() {
  useDocumentTitle('Finance reports');
  const [params, setParams] = useSearchParams();
  const report = params.get('report') ?? 'trial-balance';
  const [range, setRange] = useState({ fromDate: '', toDate: '' });
  const meta = REPORTS.find((row) => row.value === report) ?? REPORTS[0];
  return (
    <div className="space-y-5">
      <PageHeader title="Finance reports" description="Live from the ledger and the fee records. Print or download any report." />
      <div className="grid gap-5 lg:grid-cols-[15rem_1fr]">
        <nav aria-label="Reports" className="print:hidden">
          <ul className="space-y-1">{REPORTS.map((row) => <li key={row.value}><button type="button" onClick={() => setParams({ report: row.value })} aria-current={row.value === report ? 'page' : undefined}
            className={cn('w-full rounded-lg px-3 py-2 text-left text-[13.5px] transition focus-visible:shadow-focus focus-visible:outline-none', row.value === report ? 'bg-brand-50 font-semibold text-brand-700' : 'text-ink-700 hover:bg-ink-100')}>{row.label}</button></li>)}</ul>
        </nav>
        <div className="min-w-0">
          {report === 'defaulters' ? <Defaulters /> : <Report name={report} meta={meta} range={range} setRange={setRange} />}
        </div>
      </div>
    </div>
  );
}

function Report({ name, meta, range, setRange }) {
  const dated = ['trial-balance', 'income-statement', 'collections'].includes(name);
  const query = useFinanceReport(name, dated ? { fromDate: range.fromDate || undefined, toDate: range.toDate || undefined } : {});
  const download = () => { const blob = new Blob([toCsv(query.data)], { type: 'text/csv' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `${name}.csv`; link.click(); URL.revokeObjectURL(url); };
  return (
    <Section title={meta.label} description={meta.hint}
      action={<div className="flex flex-wrap items-center gap-2 print:hidden">
        {dated && <><Input aria-label="From date" type="date" className="h-8 w-40" value={range.fromDate} onChange={(event) => setRange({ ...range, fromDate: event.target.value })} /><Input aria-label="To date" type="date" className="h-8 w-40" value={range.toDate} onChange={(event) => setRange({ ...range, toDate: event.target.value })} /></>}
        <Button size="sm" variant="secondary" onClick={download} disabled={!query.data?.length}><Download />CSV</Button>
        <Button size="sm" variant="secondary" onClick={() => window.print()}><Printer />Print</Button>
      </div>}>
      <QueryState query={query} loading={<Skeleton className="h-72" />}>{(rows) => (rows.length === 0 ? <EmptyState title="Nothing to show" description="No postings in this range." /> : <ReportTable name={name} rows={rows} />)}</QueryState>
    </Section>
  );
}

function ReportTable({ name, rows }) {
  const sum = (key, list = rows) => list.reduce((total, row) => total + Number(row[key] ?? 0), 0);
  const Th = ({ children, right }) => <th className={cn('py-2 font-medium', right && 'text-right')}>{children}</th>;
  const Td = ({ children, right, strong, className }) => <td className={cn('py-2', right && 'text-right tabular-nums', strong && 'font-semibold', className)}>{children}</td>;
  const table = (head, body, foot) => <table className="w-full text-[13px]"><thead className="border-b border-ink-200 text-left text-ink-500"><tr>{head}</tr></thead><tbody className="divide-y divide-ink-100">{body}</tbody>{foot && <tfoot className="border-t-2 border-ink-300 font-semibold">{foot}</tfoot>}</table>;
  if (name === 'trial-balance') {
    const debit = sum('debit'); const credit = sum('credit');
    return table(<><Th>Account</Th><Th right>Debit</Th><Th right>Credit</Th></>, rows.map((row) => <tr key={row.code}><Td><span className="font-mono">{row.code}</span> {row.name}</Td><Td right>{Number(row.debit) ? rupees(row.debit) : ''}</Td><Td right>{Number(row.credit) ? rupees(row.credit) : ''}</Td></tr>),
      <tr><Td>Total {Math.abs(debit - credit) < 0.01 ? <Badge intent="success">Balanced</Badge> : <Badge intent="danger">Out by {rupees(Math.abs(debit - credit))}</Badge>}</Td><Td right>{rupees(debit)}</Td><Td right>{rupees(credit)}</Td></tr>);
  }
  if (name === 'income-statement' || name === 'balance-sheet') {
    const groups = name === 'income-statement' ? [['revenue', 'Revenue'], ['expense', 'Expenses']] : [['asset', 'Assets'], ['liability', 'Liabilities'], ['equity', 'Equity']];
    const totals = Object.fromEntries(groups.map(([type]) => [type, sum('amount', rows.filter((row) => row.accountType === type))]));
    const result = name === 'income-statement' ? totals.revenue - totals.expense : totals.asset - totals.liability - (totals.equity ?? 0);
    return (
      <div className="space-y-5">
        {groups.map(([type, label]) => (
          <div key={type}>
            <h4 className="mb-1 text-[13px] font-semibold uppercase tracking-wide text-ink-500">{label}</h4>
            {table(null, [...rows.filter((row) => row.accountType === type).map((row) => <tr key={row.code}><Td><span className="font-mono">{row.code}</span> {row.name}</Td><Td right>{rupees(row.amount)}</Td></tr>), <tr key="t"><Td strong>Total {label.toLowerCase()}</Td><Td right strong>{rupees(totals[type])}</Td></tr>])}
          </div>
        ))}
        <p className="flex justify-between rounded-lg bg-brand-50 px-4 py-3 text-[14px] font-semibold text-brand-800"><span>{name === 'income-statement' ? (result >= 0 ? 'Surplus' : 'Deficit') : 'Accumulated surplus (assets − liabilities − equity)'}</span><span className="tabular-nums">{rupees(result)}</span></p>
      </div>
    );
  }
  if (name === 'aging') return table(<><Th>Days past due</Th><Th right>Invoices</Th><Th right>Amount</Th></>, rows.map((row) => <tr key={row.bucket}><Td>{row.bucket === 'Not due' ? 'Not yet due' : `${row.bucket} days`}</Td><Td right>{row.invoices}</Td><Td right>{rupees(row.amount)}</Td></tr>), <tr><Td>Total</Td><Td right>{sum('invoices')}</Td><Td right>{rupees(sum('amount'))}</Td></tr>);
  if (name === 'collections') return table(<><Th>Date</Th><Th>Method</Th><Th right>Receipts</Th><Th right>Late fee</Th><Th right>Amount</Th></>, rows.map((row, index) => <tr key={index}><Td>{formatDate(row.paidOn)}</Td><Td>{methodLabel(row.method)}</Td><Td right>{row.payments}</Td><Td right>{Number(row.lateFee) ? rupees(row.lateFee) : ''}</Td><Td right>{rupees(row.amount)}</Td></tr>), <tr><Td>Total</Td><Td /><Td right>{sum('payments')}</Td><Td right>{rupees(sum('lateFee'))}</Td><Td right>{rupees(sum('amount'))}</Td></tr>);
  if (name === 'scholarships') return table(<><Th>Scheme</Th><Th>Type</Th><Th right>Awards</Th><Th right>Concession given</Th></>, rows.map((row) => <tr key={row.code}><Td>{row.name}</Td><Td>{humanize(row.schemeType)}</Td><Td right>{row.awards}</Td><Td right>{rupees(row.amount)}</Td></tr>), <tr><Td>Total</Td><Td /><Td right>{sum('awards')}</Td><Td right>{rupees(sum('amount'))}</Td></tr>);
  return table(<><Th>Programme</Th><Th right>Invoices</Th><Th right>Billed</Th><Th right>Collected</Th><Th right>Outstanding</Th></>, rows.map((row) => <tr key={row.code}><Td><span className="font-semibold">{row.code}</span> {row.name}</Td><Td right>{row.invoices}</Td><Td right>{rupees(row.billed)}</Td><Td right>{rupees(row.collected)}</Td><Td right>{rupees(row.outstanding)}</Td></tr>), <tr><Td>Total</Td><Td right>{sum('invoices')}</Td><Td right>{rupees(sum('billed'))}</Td><Td right>{rupees(sum('collected'))}</Td><Td right>{rupees(sum('outstanding'))}</Td></tr>);
}

function Defaulters() {
  const defaulters = useDefaulters();
  const policies = usePolicies();
  const grace = Number(policies.data?.holdGraceDays ?? 15);
  const [picked, setPicked] = useState([]);
  const [confirming, setConfirming] = useState(false);
  const hold = useFinanceMutation(placeHolds);
  const rows = defaulters.data ?? [];
  const eligible = rows.filter((row) => !row.hasHold && row.daysOverdue >= grace);
  const columns = [
    { key: 'pick', header: <span className="sr-only">Select</span>, cell: (row) => !row.hasHold && <Checkbox aria-label={`Select ${row.fullName}`} label="" checked={picked.includes(row.studentId)} onChange={(event) => setPicked(event.target.checked ? [...picked, row.studentId] : picked.filter((id) => id !== row.studentId))} /> },
    { key: 'fullName', header: 'Student', cell: (row) => <PayerCell payerType="student" payerId={row.studentId} name={row.fullName} reference={row.registrationNo} hint={`${row.programCode} · ${row.batchCode}`} /> },
    { key: 'overdue', header: 'Past due', align: 'right', cell: (row) => <span className="font-semibold tabular-nums text-danger-700">{rupees(row.overdue)}</span> },
    { key: 'oldestDue', header: 'Oldest due', cell: (row) => formatDate(row.oldestDue) },
    { key: 'daysOverdue', header: 'Days', align: 'right', cell: (row) => <span className={cn('tabular-nums', row.daysOverdue >= grace && 'font-semibold text-danger-700')}>{row.daysOverdue}</span> },
    { key: 'hasHold', header: 'Hold', cell: (row) => (row.hasHold ? <Badge intent="danger"><ShieldAlert className="size-3" />On hold</Badge> : row.daysOverdue >= grace ? <Badge intent="warning">Hold suggested</Badge> : <span className="text-ink-400">In grace</span>) },
  ];
  return (
    <TableCard>
      <TableToolbar actions={<><Button variant="secondary" size="sm" disabled={!eligible.length} onClick={() => setPicked(eligible.map((row) => row.studentId))}>Select {eligible.length} past {grace} days</Button><Button size="sm" disabled={!picked.length} onClick={() => setConfirming(true)}><ShieldAlert />Place hold on {picked.length}</Button></>}>
        <p className="text-[13px] text-ink-500">A Finance hold blocks course registration, result cards and transcripts. It lifts automatically when the overdue balance is paid.</p>
      </TableToolbar>
      <DataTable caption="Defaulters" columns={columns} rows={rows} rowKey="studentId" loading={defaulters.isLoading} error={defaulters.error} onRetry={defaulters.refetch} empty={<EmptyState title="No defaulters" description="No student has a past-due balance." />} />
      <ConfirmDialog open={confirming} onOpenChange={setConfirming} intent="primary" title={`Place a Finance hold on ${plural(picked.length, 'student')}?`} description="They are blocked from registration, results and transcripts until the overdue balance is cleared. Students see the hold and the amount in their portal."
        confirmLabel="Place holds" loading={hold.isPending} onConfirm={() => hold.mutate(picked, { onSuccess: (result) => { toast.success(`${plural(result?.placed ?? picked.length, 'hold')} placed`); setPicked([]); setConfirming(false); }, onError: (error) => { toast.error(error.message); setConfirming(false); } })} />
    </TableCard>
  );
}
