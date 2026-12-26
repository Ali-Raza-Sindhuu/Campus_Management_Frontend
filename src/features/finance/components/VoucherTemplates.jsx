import { formatNumber, formatMoney } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

const METHOD = { bank_challan: 'Bank challan', online_gateway: '1Bill / Kuickpay', cash: 'Cash', cheque: 'Cheque', bank_transfer: 'Bank transfer' };

/**
 * The five printable fee voucher templates (docs/13 §10.0 F20). All take the backend voucher print data:
 * { institution, banks, voucher, lines, schedule, previousArrears, amounts, consumer, notes, lateFeeRule, admissionChallan }.
 * Researched against Pakistani university challans (NUST/COMSATS/UET/IIU 3-copy bank challans, 1Bill/Kuickpay vouchers).
 */
const rs = (value) => formatMoney(Math.round(Number(value) || 0));
const day = (value) => (value ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

function payerRows(v, admission) {
  return v.payerType === 'student'
    ? [['Name', v.payerName], ['Father', v.fatherName], ['Reg. no.', v.payerReference], ['Programme', `${v.programCode ?? ''}${v.batchCode ? ` · ${v.batchCode}` : ''}${v.sectionCode ? ` · Sec ${v.sectionCode}` : ''}`], ['Term', v.termName ?? '—']]
    : [['Applicant', v.payerName], ['Father / guardian', v.fatherName], ['Application no.', v.applicationNo ?? v.payerReference], ['Admissions challan', admission?.challanNo ?? '—']];
}

const Header = ({ d, label, small }) => (
  <div className={cn('flex items-start justify-between gap-2 border-b-2 border-brand-700 pb-1.5', small ? 'text-[8px]' : 'text-[9.5px]')}>
    <div className="min-w-0">
      <p className={cn('font-display font-bold leading-tight text-brand-800', small ? 'text-[11px]' : 'text-[13px]')}>{d.institution.name}</p>
      <p className="leading-tight text-ink-600">{d.institution.address}, {d.institution.city}</p>
    </div>
    {label && <span className="shrink-0 rounded-sm bg-brand-700 px-1.5 py-0.5 font-semibold uppercase tracking-wide text-white">{label}</span>}
  </div>
);

const Kv = ({ rows, small }) => (
  <dl className={cn('grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5', small ? 'text-[8px]' : 'text-[9.5px]')}>
    {rows.map(([key, value]) => <div key={key} className="contents"><dt className="text-ink-500">{key}</dt><dd className="truncate font-medium text-ink-900">{value ?? '—'}</dd></div>)}
  </dl>
);

const Lines = ({ d, small }) => {
  const total = d.lines.reduce((sum, line) => sum + Number(line.amount), 0);
  return (
    <table className={cn('w-full border-collapse', small ? 'text-[8px]' : 'text-[9.5px]')}>
      <thead><tr className="border-y border-ink-300 text-left text-ink-600"><th className="py-0.5 font-semibold">Particulars</th><th className="py-0.5 text-right font-semibold">PKR</th></tr></thead>
      <tbody>{d.lines.map((line, index) => <tr key={index} className="border-b border-ink-100"><td className="py-[1.5px] pr-1">{line.description}</td><td className="py-[1.5px] text-right tabular-nums">{Number(line.amount) < 0 ? `(${formatNumber(-line.amount)})` : formatNumber(line.amount)}</td></tr>)}</tbody>
      <tfoot><tr className="border-t border-ink-400 font-semibold"><td className="py-0.5">Invoice total</td><td className="py-0.5 text-right tabular-nums">{formatNumber(total)}</td></tr></tfoot>
    </table>
  );
};

const Amounts = ({ d, small }) => {
  const v = d.voucher;
  return (
    <div className={cn('rounded-sm border border-ink-400', small ? 'text-[8px]' : 'text-[9.5px]')}>
      {v.installments > 1 && <p className="border-b border-ink-300 bg-ink-50 px-1.5 py-0.5 font-medium">Instalment {v.sequence} of {v.installments}</p>}
      <div className="flex justify-between px-1.5 py-0.5"><span>Payable by <b>{day(v.dueDate)}</b></span><b className="tabular-nums">{rs(d.amounts.payable)}</b></div>
      {Number(d.amounts.surcharge) > 0 && <div className="flex justify-between border-t border-ink-200 px-1.5 py-0.5"><span>After due date, till {day(v.validUntil)}</span><b className="tabular-nums">{rs(d.amounts.payableAfterDue)}</b></div>}
      <p className="border-t border-ink-200 px-1.5 py-0.5 italic text-ink-700">{d.amounts.inWords}</p>
    </div>
  );
};

const Banks = ({ d, small, limit = 3 }) => (
  <div className={cn('space-y-0.5', small ? 'text-[7.5px]' : 'text-[9px]')}>
    <p className="font-semibold text-ink-700">Pay at any branch of:</p>
    {d.banks.slice(0, limit).map((bank) => <p key={bank.accountNo} className="leading-tight"><b>{bank.bankName}</b> · A/C {bank.accountNo}{bank.iban && !small ? ` · ${bank.iban}` : ''}</p>)}
    <p className="leading-tight">or online: 1Bill / Kuickpay consumer no. <b className="font-mono">{d.consumer.oneBill}</b></p>
  </div>
);

const Stamp = ({ small }) => (
  <div className={cn('mt-auto grid grid-cols-2 gap-3 pt-3', small ? 'text-[7.5px]' : 'text-[8.5px]')}>
    <p className="border-t border-ink-400 pt-0.5 text-center text-ink-600">Depositor's signature</p>
    <p className="border-t border-ink-400 pt-0.5 text-center text-ink-600">Bank stamp & officer</p>
  </div>
);

const Consumer = ({ d, small }) => (
  <div className={cn('flex items-center justify-between rounded-sm bg-ink-100 px-1.5 py-1', small ? 'text-[8px]' : 'text-[9.5px]')}>
    <span className="text-ink-600">Voucher / consumer no.</span><b className={cn('font-mono tracking-wider', small ? 'text-[10px]' : 'text-[12px]')}>{d.voucher.challanNo}</b>
  </div>
);

const Meta = ({ d, small }) => <p className={cn('flex justify-between text-ink-600', small ? 'text-[7.5px]' : 'text-[8.5px]')}><span>Issued {day(d.voucher.issueDate)}</span><span>Invoice {d.voucher.invoiceNo}</span></p>;

function Copy({ d, label, small }) {
  return (
    <section className="copy flex h-full flex-col gap-1.5 px-2">
      <Header d={d} label={label} small={small} />
      <Consumer d={d} small={small} />
      <Meta d={d} small={small} />
      <Kv rows={payerRows(d.voucher, d.admissionChallan)} small={small} />
      <Lines d={d} small={small} />
      <Amounts d={d} small={small} />
      <Banks d={d} small={small} limit={small ? 2 : 3} />
      <Stamp small={small} />
    </section>
  );
}

/** 1 · Bank challan, 3 copies (A4 landscape). */
export function Bank3({ d }) {
  return <div className="sheet sheet-a4-landscape grid grid-cols-3">{['Bank copy', 'University copy', 'Student copy'].map((label, index) => <div key={label} className={cn(index && 'tear-v')}><Copy d={d} label={label} /></div>)}</div>;
}

/** 2 · Bank challan, 4 copies (A4 landscape) — adds a department / hostel copy. */
export function Bank4({ d }) {
  return <div className="sheet sheet-a4-landscape grid grid-cols-4">{['Bank copy', 'Accounts copy', 'Department copy', 'Student copy'].map((label, index) => <div key={label} className={cn(index && 'tear-v')}><Copy d={d} label={label} small /></div>)}</div>;
}

/** 3 · 1Bill / Kuickpay digital voucher (A4 portrait). */
export function Digital({ d }) {
  const v = d.voucher;
  const steps = [
    ['Mobile / internet banking', 'Open your bank app → Bill payment → 1Bill (Invoice / Voucher) or Kuickpay → Education → enter the consumer number → confirm the amount.'],
    ['Easypaisa / JazzCash', 'Bill payment → Education / 1Bill → enter the consumer number → pay from your wallet.'],
    ['ATM', 'Bill payment → 1Bill / Kuickpay → enter the consumer number → confirm.'],
    ['Bank branch', 'Print this page and pay at any listed branch; keep the stamped copy.'],
  ];
  return (
    <div className="sheet sheet-a4-portrait flex flex-col gap-5 text-[11px]">
      <Header d={d} label="Fee voucher" />
      <div className="rounded-lg border-2 border-brand-700 p-4 text-center">
        <p className="text-[11px] uppercase tracking-[0.12em] text-ink-500">1Bill / Kuickpay consumer number</p>
        <p className="mt-1 font-mono text-[30px] font-bold tracking-[0.18em] text-brand-800">{d.consumer.oneBill}</p>
        <p className="mt-2 text-[13px]">Pay <b>{rs(d.amounts.payable)}</b> by <b>{day(v.dueDate)}</b>{Number(d.amounts.surcharge) > 0 && <> · {rs(d.amounts.payableAfterDue)} until {day(v.validUntil)}</>}</p>
        <p className="mt-0.5 italic text-ink-600">{d.amounts.inWords}</p>
      </div>
      <div className="grid grid-cols-2 gap-6">
        <div><h3 className="mb-1.5 text-[12px] font-semibold text-ink-900">Paid by</h3><Kv rows={payerRows(v, d.admissionChallan)} /></div>
        <div><h3 className="mb-1.5 text-[12px] font-semibold text-ink-900">Fee</h3><Lines d={d} />{v.installments > 1 && <p className="mt-1 text-[10px] text-ink-600">This voucher is instalment {v.sequence} of {v.installments}.</p>}</div>
      </div>
      <div>
        <h3 className="mb-2 text-[12px] font-semibold text-ink-900">How to pay</h3>
        <ol className="grid grid-cols-2 gap-3">{steps.map(([title, text], index) => <li key={title} className="rounded-md border border-ink-200 p-2.5"><p className="font-semibold text-ink-900">{index + 1}. {title}</p><p className="mt-0.5 text-[10px] leading-snug text-ink-600">{text}</p></li>)}</ol>
      </div>
      <Banks d={d} />
      <p className="mt-auto border-t border-ink-200 pt-2 text-[9.5px] text-ink-500">{d.notes} Payment reaches the university within one working day; the receipt then appears in the student portal. Issued {day(v.issueDate)} · Invoice {v.invoiceNo}.</p>
    </div>
  );
}

/** 4 · Fee statement with tear-off bank slip (A4 portrait). */
export function Statement({ d }) {
  const v = d.voucher;
  return (
    <div className="sheet sheet-a4-portrait flex flex-col gap-4 text-[11px]">
      <Header d={d} label="Fee statement" />
      <div className="grid grid-cols-[1fr_auto] gap-6"><Kv rows={payerRows(v, d.admissionChallan)} /><div className="text-right text-[10px]"><p>Invoice <b>{v.invoiceNo}</b></p><p>Issued {day(v.issueDate)}</p><p>Consumer no. <b className="font-mono">{v.challanNo}</b></p></div></div>
      <div><h3 className="mb-1 text-[12px] font-semibold">Fee details</h3><Lines d={d} /></div>
      {d.schedule.length > 1 && (
        <div><h3 className="mb-1 text-[12px] font-semibold">Instalment schedule</h3>
          <table className="w-full text-[10px]"><thead><tr className="border-y border-ink-300 text-left text-ink-600"><th className="py-0.5">#</th><th>Consumer no.</th><th>Due</th><th className="text-right">Amount</th><th className="text-right">Paid</th><th className="text-right">Status</th></tr></thead>
            <tbody>{d.schedule.map((row) => <tr key={row.challanNo} className={cn('border-b border-ink-100', row.challanNo === v.challanNo && 'font-semibold')}><td className="py-0.5">{row.sequence}</td><td className="font-mono">{row.challanNo}</td><td>{day(row.dueDate)}</td><td className="text-right">{formatNumber(row.amount)}</td><td className="text-right">{formatNumber(row.paid)}</td><td className="text-right capitalize">{String(row.status).replace('_', ' ')}</td></tr>)}</tbody></table>
        </div>
      )}
      {Number(d.previousArrears) > 0 && <p className="rounded-sm border border-ink-300 px-2 py-1 text-[10px]">Previous dues outstanding: <b>{rs(d.previousArrears)}</b> — payable on their own vouchers.</p>}
      <div className="grid grid-cols-2 gap-6"><Amounts d={d} /><div className="text-[10px] text-ink-600"><p className="font-semibold text-ink-800">Late payment</p><p>PKR {d.lateFeeRule.perDay} per day after the due date{d.lateFeeRule.graceDays ? ` (after ${d.lateFeeRule.graceDays} grace days)` : ''}, up to PKR {formatNumber(d.lateFeeRule.cap)}. The bank refuses this voucher after {day(v.validUntil)}.</p><p className="mt-1">{d.notes}</p></div></div>
      <div className="tear mt-auto pt-3">
        <p className="mb-1.5 text-center text-[9px] uppercase tracking-[0.15em] text-ink-500">✂ Bank slip — cut along the line</p>
        <div className="grid grid-cols-[1.2fr_1fr] gap-4"><div className="space-y-1.5"><Consumer d={d} /><Kv rows={payerRows(v, d.admissionChallan).slice(0, 3)} /><Banks d={d} limit={2} /></div><div className="flex flex-col gap-1.5"><Amounts d={d} /><Stamp /></div></div>
      </div>
    </div>
  );
}

/** 5 · Compact single slip (A5 landscape). */
export function Compact({ d }) {
  const v = d.voucher;
  return (
    <div className="sheet sheet-a5-landscape flex flex-col gap-2 text-[10px]">
      <Header d={d} label={v.installments > 1 ? `Instalment ${v.sequence}/${v.installments}` : 'Fee voucher'} />
      <div className="grid grid-cols-[1fr_auto] items-start gap-4"><Kv rows={payerRows(v, d.admissionChallan).slice(0, 4)} /><div className="text-right"><p className="text-[9px] text-ink-500">Consumer no.</p><p className="font-mono text-[15px] font-bold tracking-wider">{v.challanNo}</p></div></div>
      <div className="grid grid-cols-2 gap-4"><Lines d={d} small /><div className="flex flex-col gap-2"><Amounts d={d} small /><Banks d={d} small limit={2} /></div></div>
      <Stamp small />
    </div>
  );
}

export const TEMPLATES = { bank3: Bank3, bank4: Bank4, digital: Digital, statement: Statement, compact: Compact };

/** A5 payment receipt (issued once a payment is verified). */
export function Receipt({ data }) {
  const p = data.payment;
  return (
    <div className="sheet sheet-receipt flex flex-col gap-3 text-[11px]">
      <Header d={data} label="Payment receipt" />
      <div className="flex items-end justify-between"><div><p className="text-ink-500">Receipt no.</p><p className="font-mono text-[15px] font-bold">{p.receiptNo}</p></div><div className="text-right"><p className="text-ink-500">Amount received</p><p className="text-[18px] font-bold text-brand-800">{rs(p.amount)}</p></div></div>
      <p className="italic text-ink-700">{data.inWords}</p>
      <Kv rows={[['Received from', p.payerName], [p.payerType === 'student' ? 'Reg. no.' : 'Application no.', p.payerReference], ['Paid on', day(p.paidOn)], ['Method', METHOD[p.method] ?? p.method], ['Reference', p.bankReference ?? '—'], Number(p.lateFee) ? ['Includes late fee', rs(p.lateFee)] : null].filter(Boolean)} />
      <table className="w-full text-[10px]"><thead><tr className="border-y border-ink-300 text-left text-ink-600"><th className="py-0.5">Voucher</th><th>Invoice</th><th>Term</th><th className="text-right">Applied</th></tr></thead>
        <tbody>{p.allocations.map((row, index) => <tr key={index} className="border-b border-ink-100"><td className="py-0.5 font-mono">{row.challanNo}</td><td>{row.invoiceNo}</td><td>{row.termCode ?? 'Admissions'}</td><td className="text-right">{formatNumber(row.amount)}</td></tr>)}</tbody></table>
      <p className="mt-auto flex justify-between border-t border-ink-300 pt-1 text-[9px] text-ink-500"><span>{p.recordedByName && p.recordedByName === p.verifiedByName ? `Recorded and verified at the counter by ${p.recordedByName}` : `Recorded by ${p.recordedByName ?? '—'} · verified by ${p.verifiedByName ?? '—'}`}</span><span>Computer-generated receipt — no signature required.</span></p>
    </div>
  );
}

/** A4 statement of account. */
export function AccountStatement({ data }) {
  const s = data.student;
  return (
    <div className="sheet sheet-a4-portrait flex flex-col gap-4 text-[11px]">
      <Header d={data} label="Statement of account" />
      <div className="grid grid-cols-[1fr_auto] gap-6"><Kv rows={[['Student', s.fullName], ['Father', s.fatherName], ['Reg. no.', s.registrationNo], ['Programme', `${s.programName} · ${s.batchCode ?? ''}`]]} /><div className="text-right text-[10px]"><p>As of {day(new Date().toISOString())}</p><p className="mt-1 text-[13px] font-bold">Balance {rs(data.outstanding)}</p>{Number(data.overdue) > 0 && <p className="text-danger-700">Past due {rs(data.overdue)}</p>}</div></div>
      <table className="w-full text-[10px]"><thead><tr className="border-y border-ink-400 text-left text-ink-600"><th className="py-1">Date</th><th>Reference</th><th>Description</th><th className="text-right">Charged</th><th className="text-right">Credit</th><th className="text-right">Balance</th></tr></thead>
        <tbody>{data.statement.map((row, index) => <tr key={index} className="border-b border-ink-100"><td className="py-[3px]">{day(row.date)}</td><td className="font-mono">{row.reference}</td><td>{row.description}</td><td className="text-right">{Number(row.debit) ? formatNumber(row.debit) : ''}</td><td className="text-right">{Number(row.credit) ? formatNumber(row.credit) : ''}</td><td className="text-right font-medium">{formatNumber(row.balance)}</td></tr>)}</tbody>
        <tfoot><tr className="border-t-2 border-ink-400 font-semibold"><td className="py-1" colSpan={3}>Totals</td><td className="text-right">{formatNumber(data.billed)}</td><td className="text-right">{formatNumber(data.received)}</td><td className="text-right">{formatNumber(data.outstanding)}</td></tr></tfoot></table>
      <p className="mt-auto border-t border-ink-200 pt-2 text-[9.5px] text-ink-500">Computer-generated statement. Report discrepancies to the Finance office within 15 days.</p>
    </div>
  );
}
