import { Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui';
import { Button } from '@/shared/ui';
import { formatNumber, humanize } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

/** Shared Finance building blocks (docs/13 §10.0). Generic tiles/sections come from the HR kit so both modules look the same. */
export { ActionDialog, Section, Stepper, Tile, today } from '@/features/hr/components/HrUi';

export const rupees = (value) => (value === null || value === undefined || value === '' ? '—' : `Rs ${formatNumber(Math.round(Number(value)))}`);
export const methodLabel = (value) => ({ bank_challan: 'Bank challan', online_gateway: '1Bill / Kuickpay', cash: 'Cash', cheque: 'Cheque', bank_transfer: 'Bank transfer', waived: 'Waived', counter: 'Counter' }[value] ?? humanize(value));
export const sourceLabel = (value) => ({ term_billing: 'Term fee', admission_processing: 'Processing fee', admission_offer: 'Admission fee', adhoc: 'Ad hoc', fine: 'Fine' }[value] ?? humanize(value));

/** The five voucher templates (F20) — keys match finance.policies.voucherTemplate. */
export const VOUCHER_TEMPLATES = [
  { value: 'bank3', label: 'Bank challan · 3 copies', hint: 'A4 landscape — Bank, University and Student copies side by side. The usual Pakistani university challan.' },
  { value: 'bank4', label: 'Bank challan · 4 copies', hint: 'A4 landscape — adds a Department copy (hostel, transport or a faculty office keeps one).' },
  { value: 'digital', label: '1Bill / Kuickpay voucher', hint: 'A4 portrait — consumer number first, steps to pay by app, ATM or internet banking.' },
  { value: 'statement', label: 'Fee statement + slip', hint: 'A4 portrait — full fee breakdown, instalment schedule and arrears, with a tear-off bank slip.' },
  { value: 'compact', label: 'Compact slip', hint: 'A5 landscape — one copy with the essentials, for re-prints and walk-ins.' },
];

/** Payer name + registration / application number; students link to their account (A-614). */
export function PayerCell({ payerType, payerId, name, reference, hint }) {
  const body = (
    <span className="block min-w-0">
      <span className="block truncate font-medium text-ink-900">{name ?? '—'}</span>
      <span className="block truncate font-mono text-[11.5px] text-ink-500">{reference ?? '—'}{hint ? <span className="font-sans"> · {hint}</span> : null}{payerType === 'applicant' ? <span className="font-sans"> · applicant</span> : null}</span>
    </span>
  );
  return payerType === 'student' && payerId
    ? <Link to={`/admin/finance/accounts?student=${payerId}`} onClick={(event) => event.stopPropagation()} className="block rounded-md hover:[&_span.font-medium]:text-brand-700 focus-visible:shadow-focus focus-visible:outline-none">{body}</Link>
    : body;
}

/** Right-aligned amount with an optional muted second line. */
export const Money = ({ value, sub, strong, tone }) => (
  <span className="block text-right tabular-nums">
    <span className={cn(strong && 'font-semibold', tone === 'danger' ? 'text-danger-700' : tone === 'success' ? 'text-success-700' : 'text-ink-900')}>{rupees(value)}</span>
    {sub && <span className="block text-[11.5px] text-ink-500">{sub}</span>}
  </span>
);

/** "Print voucher ▾" — opens the print route in a new tab with the chosen template. */
export function PrintVoucherMenu({ voucherNo, scope = 'admin', label = 'Print voucher', size = 'md', variant = 'secondary' }) {
  const href = (template) => `/print/voucher/${encodeURIComponent(voucherNo)}?template=${template}${scope === 'student' ? '&as=student' : ''}`;
  return (
    <Popover>
      <PopoverTrigger asChild><Button variant={variant} size={size} onClick={(event) => event.stopPropagation()}><Printer className="size-4" />{label}</Button></PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-1.5">
        <p className="px-2.5 pb-1.5 pt-1 text-[12px] font-medium text-ink-500">Choose a template</p>
        {VOUCHER_TEMPLATES.map((template) => (
          <a key={template.value} href={href(template.value)} target="_blank" rel="noreferrer" className="block rounded-lg px-2.5 py-2 hover:bg-ink-50 focus-visible:shadow-focus focus-visible:outline-none">
            <span className="block text-[13.5px] font-medium text-ink-900">{template.label}</span>
            <span className="block text-[12px] leading-snug text-ink-500">{template.hint}</span>
          </a>
        ))}
      </PopoverContent>
    </Popover>
  );
}

/** Small key/value grid used in drawers and detail headers. */
export const Facts = ({ items, className }) => (
  <dl className={cn('grid gap-x-6 gap-y-3 text-[13px] sm:grid-cols-2', className)}>
    {items.filter(Boolean).map(([label, value]) => (
      <div key={label} className="min-w-0"><dt className="text-ink-500">{label}</dt><dd className="mt-0.5 truncate text-ink-900">{value ?? '—'}</dd></div>
    ))}
  </dl>
);
