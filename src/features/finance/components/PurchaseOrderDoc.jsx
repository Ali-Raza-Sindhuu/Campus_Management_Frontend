import { formatDate, formatNumber } from '@/shared/lib/format';
import { rupees } from './FinanceUi';

/** The order as the vendor gets it, on A4 (docs/13 A-615). */
export function PurchaseOrderDoc({ order, institution }) {
  if (!order) return null;
  return (
    <article className="flex min-h-[250mm] flex-col text-[13.5px] leading-6 text-ink-900">
      <header className="flex items-start justify-between gap-6 border-b-2 border-ink-900 pb-4">
        <div><p className="font-display text-[24px] font-semibold leading-tight">{institution?.name ?? 'Northbridge University'}</p><p className="text-[12.5px] leading-5 text-ink-600">{[institution?.address, institution?.city, institution?.phone].filter(Boolean).join(', ')}</p></div>
        <div className="shrink-0 text-right"><h1 className="text-[17px] font-semibold">Purchase order</h1><p className="font-mono text-[13px]">{order.orderNo}</p></div>
      </header>
      <div className="mt-6 grid grid-cols-2 gap-8">
        <div><p className="text-ink-600">To</p><p className="text-[15px] font-semibold">{order.vendorName}</p>{[order.vendorAddress, order.vendorPhone, order.vendorEmail].filter(Boolean).map((line) => <p key={line}>{line}</p>)}{order.vendorTaxId && <p>NTN / STRN {order.vendorTaxId}</p>}</div>
        <dl className="grid grid-cols-[auto_1fr] content-start gap-x-6">{[['Order date', formatDate(order.orderDate)], ['Needed by', order.neededBy && formatDate(order.neededBy)], ['For', order.description]].filter(([, value]) => value).map(([label, value]) => <div key={label} className="contents"><dt className="text-ink-600">{label}</dt><dd>{value}</dd></div>)}</dl>
      </div>
      <table className="mt-8 w-full">
        <thead className="border-y border-ink-900 text-left"><tr><th className="w-10 py-2 font-semibold">No.</th><th className="py-2 font-semibold">Item</th><th className="py-2 text-right font-semibold">Quantity</th><th className="py-2 text-right font-semibold">Price</th><th className="py-2 text-right font-semibold">Amount</th></tr></thead>
        <tbody className="divide-y divide-ink-200">{order.lines.map((line, index) => <tr key={line.id}><td className="py-2">{index + 1}</td><td className="py-2 pr-4">{line.description}</td><td className="py-2 text-right tabular-nums">{formatNumber(line.quantity)}</td><td className="py-2 text-right tabular-nums">{rupees(line.unitPrice)}</td><td className="py-2 text-right tabular-nums">{rupees(line.amount)}</td></tr>)}</tbody>
      </table>
      <dl className="ml-auto mt-3 w-64 border-t border-ink-900 pt-2">{[['Subtotal', order.subtotal], ['Tax', order.tax]].map(([label, value]) => <div key={label} className="flex justify-between"><dt>{label}</dt><dd className="tabular-nums">{rupees(value)}</dd></div>)}<div className="mt-1 flex justify-between border-t border-ink-300 pt-1 text-[15px] font-semibold"><dt>Total</dt><dd className="tabular-nums">{rupees(order.total)}</dd></div></dl>
      <footer className="mt-auto flex justify-between gap-10 pt-16 text-center text-[13px] leading-5">
        {[[order.createdByName, 'Written by'], [order.approvedByName, 'Approved by']].map(([name, label]) => <div key={label} className="w-56 border-t border-ink-600 pt-2"><span className="block font-medium">{name ?? ' '}</span>{label}</div>)}
      </footer>
    </article>
  );
}
