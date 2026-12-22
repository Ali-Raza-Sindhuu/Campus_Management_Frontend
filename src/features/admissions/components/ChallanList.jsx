import { toast } from 'sonner';
import { Receipt } from 'lucide-react';
import { Button, StatusBadge, usePrompt } from '@/shared/ui';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

/**
 * Fee challans (docs/13 §7.0 AD4, AD5, AD11; Finance F19). `processing` = PF-…, `admission` = AF-…; each is mirrored by a Finance
 * invoice whose voucher carries the bank consumer number (`voucherNo`). `renderPrint(challan)` adds a print action for unpaid ones.
 * `useChallanPayment` asks for the payment date, bank/counter and reference, then records it (one-way).
 */
const KIND = { processing: 'Processing fee', admission: 'Admission fee' };

export function useChallanPayment(mutation) {
  const [ask, dialog] = usePrompt();
  const pay = async (challan) => {
    const values = await ask({
      title: `Record payment · ${challan.challanNo}`,
      description: `${KIND[challan.kind] ?? 'Fee'} of ${formatMoney(challan.amount)}. This cannot be undone — check the bank stamp or counter receipt first.`,
      submitLabel: 'Mark paid',
      fields: [
        { name: 'paidOn', label: 'Paid on', type: 'date', required: true, defaultValue: new Date().toISOString().slice(0, 10) },
        { name: 'paidVia', label: 'Bank branch or counter', required: true, defaultValue: '', helper: 'e.g. HBL Model Town, or "counter"' },
        { name: 'reference', label: 'Transaction / receipt no.', required: true, defaultValue: '' },
      ],
    });
    if (!values) return false;
    try {
      await mutation.mutateAsync({ id: challan.id ?? challan.challanId, body: values });
      toast.success(`${challan.challanNo} marked paid`);
      return true;
    } catch (error) {
      toast.error(error.message);
      return false;
    }
  };
  return [pay, dialog];
}

export function ChallanList({ challans = [], onPay, canPay = true, renderPrint, className }) {
  if (!challans.length) return <p className={cn('text-[13px] text-ink-500', className)}>No challan generated yet.</p>;
  return (
    <ul className={cn('divide-y divide-ink-100', className)}>
      {challans.map((challan) => (
        <li key={challan.challanNo} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
          <Receipt className={cn('mt-0.5 size-4 shrink-0', challan.status === 'paid' ? 'text-success-700' : 'text-ink-400')} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[12.5px] text-ink-900">{challan.challanNo}{challan.voucherNo && <span className="ml-2 font-sans text-ink-500">consumer no. <span className="font-mono text-ink-800">{challan.voucherNo}</span></span>}</p>
            <p className="text-[12.5px] text-ink-500">{KIND[challan.kind]} · {formatMoney(challan.amount)}</p>
            <p className="text-[12px] text-ink-400">
              {challan.status === 'paid' ? `Paid ${formatDate(challan.paidOn)}${challan.paidVia ? ` · ${challan.paidVia}` : ''}` : `Due ${formatDate(challan.dueOn)}`}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <StatusBadge status={challan.status} />
            {renderPrint && challan.status === 'unpaid' && challan.voucherNo && renderPrint(challan)}
            {canPay && onPay && challan.status === 'unpaid' && <Button size="sm" variant="soft" onClick={() => onPay(challan)}>Mark paid</Button>}
          </div>
        </li>
      ))}
    </ul>
  );
}
