import { useState } from 'react';
import { toast } from 'sonner';
import { FileUp, Link2, Scale } from 'lucide-react';
import { useFinanceLookups, useFinanceMutation, useOpenVouchers, usePayments, useStatementLines } from '@/features/finance/queries';
import { importStatement, matchStatementLine } from '@/features/finance/api';
import { ActionDialog, Money, Tile, rupees } from '@/features/finance/components/FinanceUi';
import { Button, EmptyState, Field, FileInput, Input, PageHeader, SegmentedControl, Select, StatusBadge, Textarea } from '@/shared/ui';
import { DataTable, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, plural } from '@/shared/lib/format';

const SAMPLE = 'date,reference,amount,description\n2026-12-20,100126000031,114000,KUICKPAY FEE COLLECTION';

/** Parses a settlement CSV: header row with date, reference/consumer, amount (+ optional description). Dates as YYYY-MM-DD or DD/MM/YYYY. */
export function parseStatement(text) {
  // Split on commas or tabs outside double quotes — banks quote amounts such as "78,600".
  const split = (line) => {
    const cells = [''];
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const char = line[i];
      if (char === '"' && quoted && line[i + 1] === '"') { cells[cells.length - 1] += '"'; i += 1; } else if (char === '"') quoted = !quoted;
      else if ((char === ',' || char === '\t') && !quoted) cells.push('');
      else cells[cells.length - 1] += char;
    }
    return cells.map((cell) => cell.trim());
  };
  const rows = text.trim().split(/\r?\n/).map(split);
  if (rows.length < 2) return { lines: [], errors: ['Paste a header row and at least one line.'] };
  const header = rows[0].map((cell) => cell.toLowerCase());
  const col = (...names) => header.findIndex((cell) => names.some((name) => cell.includes(name)));
  const [d, r, a, desc] = [col('date'), col('consumer', 'reference', 'ref', 'challan'), col('amount', 'credit'), col('desc', 'narration', 'particular')];
  if (d < 0 || a < 0) return { lines: [], errors: ['The header needs at least “date” and “amount” columns.'] };
  const errors = [];
  const lines = rows.slice(1).filter((row) => row.some(Boolean)).map((row, index) => {
    const raw = row[d] ?? '';
    const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : /^(\d{2})[/-](\d{2})[/-](\d{4})$/.test(raw) ? raw.replace(/^(\d{2})[/-](\d{2})[/-](\d{4})$/, '$3-$2-$1') : null;
    const amount = Number(String(row[a] ?? '').replace(/[^\d.]/g, ''));
    if (!date || !(amount > 0)) errors.push(`Line ${index + 2}: ${!date ? 'unreadable date' : 'amount missing'}`);
    return { date, reference: r >= 0 ? row[r] || undefined : undefined, amount, description: desc >= 0 ? row[desc] || undefined : undefined };
  }).filter((line) => line.date && line.amount > 0);
  return { lines, errors };
}

/** A-605 Reconciliation — docs/13 §10.0 F15: import the bank / 1Bill / Kuickpay settlement file, auto-match, match the rest by hand. */
export default function FinanceReconciliationPage() {
  useDocumentTitle('Reconciliation');
  const [status, setStatus] = useState('');
  const lines = useStatementLines({ status: status || undefined });
  const all = useStatementLines({});
  const [importing, setImporting] = useState(false);
  const [matching, setMatching] = useState(null);
  const count = (value) => (all.data ?? []).filter((row) => row.matchStatus === value).length;
  const columns = [
    { key: 'transactionDate', header: 'Date', cell: (row) => formatDate(row.transactionDate) },
    { key: 'bankReference', header: 'Reference', cell: (row) => <span><span className="block font-mono text-[12.5px] text-ink-900">{row.bankReference ?? '—'}</span><span className="block max-w-64 truncate text-[11.5px] text-ink-500">{row.description}</span></span> },
    { key: 'amount', header: 'Amount', align: 'right', cell: (row) => <Money value={row.amount} /> },
    { key: 'matchStatus', header: 'Result', cell: (row) => <span><StatusBadge status={{ matched: 'verified', suggested: 'pending', unmatched: 'rejected', duplicate: 'void' }[row.matchStatus]} label={row.matchStatus[0].toUpperCase() + row.matchStatus.slice(1)} />{row.receiptNo && <span className="mt-0.5 block font-mono text-[11.5px] text-ink-500">{row.receiptNo}</span>}</span> },
    { key: 'fileName', header: 'File', cell: (row) => <span className="text-[12.5px] text-ink-600">{row.fileName}<span className="block text-ink-500">{row.importedByName}</span></span> },
    { key: 'act', header: <span className="sr-only">Match</span>, cell: (row) => ['unmatched', 'suggested'].includes(row.matchStatus) && <Button size="sm" variant="secondary" onClick={(event) => { event.stopPropagation(); setMatching(row); }}><Link2 />Match</Button> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Reconciliation" description="Import the daily settlement file from the collection bank or the 1Bill / Kuickpay aggregator. Lines with a known consumer number and the right amount are paid automatically."
        actions={<Button onClick={() => setImporting(true)}><FileUp className="size-4" />Import settlement file</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Matched" value={count('matched')} foot="Paid and posted" />
        <Tile label="Suggested" value={count('suggested')} foot="Recorded by you — someone else confirms" tone={count('suggested') ? 'warn' : 'default'} />
        <Tile label="Unmatched" value={count('unmatched')} foot="Needs a manual match" tone={count('unmatched') ? 'warn' : 'default'} />
        <Tile label="Duplicates" value={count('duplicate')} foot="Already in an earlier file" />
      </div>
      <TableCard>
        <TableToolbar actions={<SegmentedControl label="Result" size="sm" value={status} onChange={setStatus} items={[{ value: '', label: 'All' }, { value: 'unmatched', label: 'Unmatched' }, { value: 'suggested', label: 'Suggested' }, { value: 'matched', label: 'Matched' }, { value: 'duplicate', label: 'Duplicates' }]} />}><span /></TableToolbar>
        <DataTable caption="Statement lines" columns={columns} rows={lines.data ?? []} loading={lines.isLoading} error={lines.error} onRetry={lines.refetch} paginate defaultPageSize={20}
          empty={<EmptyState icon={Scale} title="No statement lines" description="Import a settlement file to reconcile collections." />} />
      </TableCard>
      <ImportDialog open={importing} onOpenChange={setImporting} />
      <MatchDialog line={matching} onClose={() => setMatching(null)} />
    </div>
  );
}

function ImportDialog({ open, onOpenChange }) {
  const lookups = useFinanceLookups();
  const run = useFinanceMutation(importStatement);
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [channel, setChannel] = useState('online_gateway');
  const [bankAccountId, setBankAccountId] = useState('');
  const parsed = text.trim() ? parseStatement(text) : { lines: [], errors: [] };
  const onFile = async (event) => { const file = event.target.files?.[0]; if (!file) return; setFileName(file.name); setText(await file.text()); };
  const submit = () => run.mutate({ fileName: fileName || `pasted-${new Date().toISOString().slice(0, 10)}.csv`, channel, bankAccountId: bankAccountId ? Number(bankAccountId) : undefined, lines: parsed.lines },
    { onSuccess: (result) => { toast.success(`${plural(result.lineCount, 'line')}: ${result.matched} matched, ${result.suggested} suggested, ${result.unmatched} unmatched, ${result.duplicate} duplicate`); setText(''); setFileName(''); onOpenChange(false); }, onError: (error) => toast.error(error.message) });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title="Import settlement file" className="max-w-3xl" description="CSV with columns date, reference (consumer number or bank reference), amount and optionally description. Re-importing the same file is safe — repeats are marked duplicate."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button loading={run.isPending} disabled={!parsed.lines.length} onClick={submit}>Import {plural(parsed.lines.length, 'line')} · {rupees(parsed.lines.reduce((sum, line) => sum + line.amount, 0))}</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Channel" required>{(field) => <Select id={field.id} value={channel} onChange={(event) => setChannel(event.target.value)}><option value="online_gateway">1Bill / Kuickpay settlement</option><option value="bank_challan">Bank branch collection statement</option></Select>}</Field>
          <Field label="Credited to">{(field) => <Select id={field.id} value={bankAccountId} onChange={(event) => setBankAccountId(event.target.value)}><option value="">Fee collection (default)</option>{(lookups.data?.bankAccounts ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.bankName} · {row.accountNo}</option>)}</Select>}</Field>
        </div>
        <Field label="File">{(field) => <FileInput id={field.id} accept=".csv,.txt" onChange={onFile} fileName={fileName} hint="CSV or tab-separated text" />}</Field>
        <Field label="…or paste the lines" helper="One line per credit; the first row names the columns.">{(field) => <Textarea id={field.id} rows={6} className="font-mono text-[12.5px]" value={text} onChange={(event) => { setText(event.target.value); setFileName(''); }} placeholder={SAMPLE} />}</Field>
        {parsed.errors.length > 0 && <ul className="rounded-lg bg-warning-50 px-3 py-2 text-[12.5px] text-warning-700">{parsed.errors.slice(0, 5).map((error) => <li key={error}>{error}</li>)}</ul>}
        {parsed.lines.length > 0 && <p className="text-[13px] text-ink-600">{plural(parsed.lines.length, 'readable line')}, {formatDate(parsed.lines[0].date)} to {formatDate(parsed.lines.at(-1).date)}.</p>}
      </div>
    </ActionDialog>
  );
}

function MatchDialog({ line, onClose }) {
  const [mode, setMode] = useState('voucher');
  const [consumer, setConsumer] = useState('');
  const vouchers = useOpenVouchers({ search: consumer.trim(), paidOn: line?.transactionDate });
  const pending = usePayments({ status: 'pending_verification' });
  const [paymentId, setPaymentId] = useState('');
  const match = useFinanceMutation(matchStatementLine);
  const voucher = (vouchers.data ?? [])[0];
  const expected = voucher ? Number(voucher.open) + Number(voucher.lateFee) : null;
  const candidates = (pending.data ?? []).filter((row) => Math.abs(Number(row.amount) - Number(line?.amount)) < 0.01);
  const done = () => { toast.success('Line matched'); setConsumer(''); setPaymentId(''); onClose(); };
  return (
    <ActionDialog open={Boolean(line)} onOpenChange={(value) => !value && onClose()} title={`Match ${rupees(line?.amount)} on ${formatDate(line?.transactionDate)}`} description={line?.description ?? line?.bankReference}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button loading={match.isPending} disabled={mode === 'voucher' ? !voucher : !paymentId}
          onClick={() => match.mutate({ id: line.id, ...(mode === 'voucher' ? { voucherId: voucher.id } : { paymentId: Number(paymentId) }) }, { onSuccess: done, onError: (error) => toast.error(error.message) })}>Match</Button></>}>
      <SegmentedControl label="Match to" size="sm" value={mode} onChange={setMode} items={[{ value: 'voucher', label: 'An open voucher' }, { value: 'payment', label: 'A payment waiting for verification' }]} />
      <div className="mt-4">
        {mode === 'voucher' ? (
          <>
            <Field label="Consumer number" helper="Creates a verified receipt for the voucher.">{(field) => <Input id={field.id} inputMode="numeric" value={consumer} onChange={(event) => setConsumer(event.target.value.replace(/\D/g, ''))} placeholder="100126000031" />}</Field>
            {voucher && <p className={`mt-3 rounded-lg px-3 py-2 text-[13px] ${Math.abs(expected - Number(line.amount)) < 0.01 ? 'bg-success-50 text-success-700' : 'bg-warning-50 text-warning-700'}`}>{voucher.payerName} · {voucher.invoiceNo} · open {rupees(voucher.open)}{Number(voucher.lateFee) ? ` + late fee ${rupees(voucher.lateFee)}` : ''}{Math.abs(expected - Number(line.amount)) >= 0.01 && ` — expected ${rupees(expected)}, the line is ${rupees(line.amount)}`}</p>}
            {consumer.length >= 8 && !vouchers.isFetching && !voucher && <p className="mt-3 text-[13px] text-danger-700">No open voucher with this number.</p>}
          </>
        ) : (
          <Field label="Payment" helper="Only payments of the same amount are listed.">{(field) => <Select id={field.id} value={paymentId} onChange={(event) => setPaymentId(event.target.value)}><option value="">{candidates.length ? 'Choose' : 'None with this amount'}</option>{candidates.map((row) => <option key={row.id} value={String(row.id)}>{row.receiptNo} · {row.payerName} · {row.bankReference ?? ''}</option>)}</Select>}</Field>
        )}
      </div>
    </ActionDialog>
  );
}
