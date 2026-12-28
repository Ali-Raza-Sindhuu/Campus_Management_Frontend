import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCheck, PackageCheck, Pencil, Plus, Printer, ReceiptText, ShoppingCart, Trash2, Undo2 } from 'lucide-react';
import { useAccounts, useCostCenters, useFinanceMutation, usePurchaseOrder, usePurchaseOrders, useVendors } from '@/features/finance/queries';
import { approveOrder, cancelOrder, receiveOrder, saveOrder } from '@/features/finance/api';
import { ActionDialog, Facts, Money, Section, rupees, today } from '@/features/finance/components/FinanceUi';
import { Button, Drawer, EmptyState, Field, Input, PageHeader, Select, StatusBadge, Textarea } from '@/shared/ui';
import { PageLink } from '@/shared/ui/PageLink';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { hasPermission, useMe } from '@/features/identity/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatNumber } from '@/shared/lib/format';

/** A-615 Purchase orders — docs/13 §10.0 F27: written → approved by another person → goods received → billed. */
export default function FinancePurchaseOrdersPage() {
  useDocumentTitle('Purchase orders');
  const orders = usePurchaseOrders();
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState(null);
  const open = (id) => setParams(id ? { order: String(id) } : {}, { replace: true });
  const columns = [
    { key: 'orderNo', header: 'Order', cell: (row) => <span><span className="block font-mono text-[12.5px] text-ink-900">{row.orderNo}</span><span className="block text-[11.5px] text-ink-500">{formatDate(row.orderDate)}</span></span> },
    { key: 'vendorName', header: 'Vendor' },
    { key: 'description', header: 'For', cell: (row) => <span className="block max-w-72 whitespace-normal text-[12.5px]"><span className="line-clamp-2">{row.description}</span>{row.costCenterName && <span className="block text-ink-500">{row.costCenterName}</span>}</span> },
    { key: 'total', header: 'Total', align: 'right', cell: (row) => <Money value={row.total} sub={row.billable > 0 ? `${rupees(row.billable)} to bill` : undefined} /> },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ];
  return (
    <>
      <PageHeader title="Purchase orders" actions={<Button can="finance.vendors.create" onClick={() => setEditing({})}><Plus className="size-4" />New order</Button>} />
      <TableCard>
        <DataTable caption="Purchase orders" columns={columns} rows={orders.data ?? []} loading={orders.isLoading} error={orders.error} onRetry={orders.refetch} paginate onRowClick={(row) => open(row.id)}
          empty={<EmptyState icon={ShoppingCart} title="No purchase orders" description="Write an order before you buy." />} />
      </TableCard>
      <OrderDrawer id={editing ? null : params.get('order')} onClose={() => open(null)} onEdit={setEditing} />
      {editing && <OrderForm order={editing} onClose={() => setEditing(null)} onSaved={(id) => { setEditing(null); open(id); }} />}
    </>
  );
}

function OrderDrawer({ id, onClose, onEdit }) {
  const { data: me } = useMe();
  const { data: order } = usePurchaseOrder(id);
  const approve = useFinanceMutation(approveOrder); const cancel = useFinanceMutation(cancelOrder);
  const [receiving, setReceiving] = useState(false);
  const may = hasPermission(me, 'finance.vendors.update');
  const act = (mutation, message) => mutation.mutate({ id: order.id, version: order.version }, { onSuccess: () => toast.success(message), onError: (error) => toast.error(error.message) });
  const draft = order?.status === 'draft'; const arriving = ['approved', 'partly_received'].includes(order?.status);
  return (
    <Drawer open={Boolean(id)} onOpenChange={(value) => !value && onClose()} title={order?.orderNo ?? 'Purchase order'} formTitle="Purchase order" size="preview" description={order ? `${order.vendorName}, ${formatDate(order.orderDate)}` : undefined}
      footer={order && <>
        {(draft || order.status === 'approved') && may && <Button variant="ghost" loading={cancel.isPending} onClick={() => act(cancel, 'Order cancelled')}><Undo2 className="size-4" />Cancel order</Button>}
        {draft && may && <Button variant="secondary" onClick={() => onEdit(order)}><Pencil className="size-4" />Edit</Button>}
        {!draft && order.status !== 'cancelled' && <Button asChild variant="secondary"><Link to={`/print/purchase-order/${order.id}`} target="_blank"><Printer className="size-4" />Print</Link></Button>}
        {draft && may && <Button loading={approve.isPending} onClick={() => act(approve, 'Order approved')}><CheckCheck className="size-4" />Approve</Button>}
        {arriving && may && <Button variant={order.billable > 0 ? 'secondary' : 'primary'} onClick={() => setReceiving(true)}><PackageCheck className="size-4" />Receive goods</Button>}
        {order.billable > 0 && <Button can="finance.vendors.create" asChild><Link to={`/admin/finance/bills?order=${order.id}`}><ReceiptText className="size-4" />Enter bill</Link></Button>}
      </>}>
      {order && (
        <div className="space-y-6">
          <div className="flex items-start justify-between gap-4"><p className="text-[14px] text-ink-800">{order.description}</p><StatusBadge status={order.status} /></div>
          <Facts items={[['Needed by', order.neededBy ? formatDate(order.neededBy) : '—'], ['Cost centre', order.costCenterName ?? '—'], ['Written by', order.createdByName], ['Approved by', order.approvedByName ?? 'Waiting for another person']]} />
          <Section title="Goods and services">
            <table className="stack-rows w-full text-[13px]">
              <thead className="border-b border-ink-200 text-left text-ink-500"><tr><th className="py-2 font-medium">What</th><th className="py-2 text-right font-medium">Ordered</th><th className="py-2 text-right font-medium">Received</th><th className="py-2 text-right font-medium">Price</th><th className="py-2 text-right font-medium">Amount</th></tr></thead>
              <tbody className="divide-y divide-ink-100">{order.lines.map((row) => <tr key={row.id}><td data-label="What" className="py-2">{row.description}<span className="block text-ink-500">{row.accountCode ? `${row.accountCode} ${row.accountName}` : '5140 Operating expenses'}</span></td><td data-label="Ordered" className="py-2 text-right tabular-nums">{formatNumber(row.quantity)}</td><td data-label="Received" className="py-2 text-right tabular-nums">{formatNumber(row.receivedQty)}</td><td data-label="Price" className="py-2 text-right tabular-nums">{rupees(row.unitPrice)}</td><td data-label="Amount" className="py-2 text-right font-medium tabular-nums">{rupees(row.amount)}</td></tr>)}</tbody>
            </table>
            <dl className="ml-auto mt-3 max-w-64 text-[13px]"><div className="flex justify-between py-1"><dt className="text-ink-500">Tax</dt><dd className="tabular-nums">{rupees(order.tax)}</dd></div><div className="flex justify-between border-t border-ink-200 py-2 font-semibold"><dt>Total</dt><dd className="tabular-nums">{rupees(order.total)}</dd></div></dl>
          </Section>
          {order.bills.length > 0 && <Section title="Bills"><ul className="divide-y divide-ink-100 text-[13px]">{order.bills.map((bill) => <li key={bill.id} className="flex items-center justify-between gap-4 py-2.5"><PageLink can="finance.vendors.view" to={`/admin/finance/bills?bill=${bill.id}`} className="font-medium text-brand-700 hover:underline">{bill.billNo}</PageLink><span className="flex items-center gap-4"><StatusBadge status={bill.status} /><span className="tabular-nums">{rupees(bill.total)}</span></span></li>)}</ul></Section>}
        </div>
      )}
      {order && receiving && <ReceiveDialog order={order} onClose={() => setReceiving(false)} />}
    </Drawer>
  );
}

function ReceiveDialog({ order, onClose }) {
  const receive = useFinanceMutation(receiveOrder);
  const left = order.lines.filter((line) => line.receivedQty < line.quantity).map((line) => ({ ...line, open: Math.round((line.quantity - line.receivedQty) * 100) / 100 }));
  const [now, setNow] = useState(() => Object.fromEntries(left.map((line) => [line.id, String(line.open)])));
  const lines = left.filter((line) => Number(now[line.id]) > 0).map((line) => ({ id: line.id, quantity: Number(now[line.id]) }));
  const wrong = left.some((line) => Number(now[line.id]) > line.open);
  const submit = () => receive.mutate({ id: order.id, version: order.version, lines }, { onSuccess: () => { toast.success('Goods received'); onClose(); }, onError: (error) => toast.error(error.errors?.[0]?.message ?? error.message) });
  return (
    <ActionDialog open onOpenChange={(value) => !value && onClose()} title="What arrived?" description={order.orderNo}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={receive.isPending} disabled={!lines.length || wrong} onClick={submit}>Save</Button></>}>
      <div className="space-y-4">{left.map((line) => (
        <Field key={line.id} label={line.description} helper={`${formatNumber(line.open)} open`} error={Number(now[line.id]) > line.open ? `At most ${formatNumber(line.open)}` : undefined}>{(field) => <Input id={field.id} aria-describedby={field.describedBy} type="number" min="0" className="max-w-40 text-right" value={now[line.id]} onChange={(event) => setNow({ ...now, [line.id]: event.target.value })} />}</Field>
      ))}</div>
    </ActionDialog>
  );
}

const blankLine = { description: '', quantity: '1', unitPrice: '', expenseAccountId: '' };
const text = (value) => (value === null || value === undefined ? '' : String(value));

function OrderForm({ order, onClose, onSaved }) {
  const vendors = useVendors(); const accounts = useAccounts(); const centers = useCostCenters();
  const save = useFinanceMutation(saveOrder);
  const [form, setForm] = useState({ vendorId: '', costCenterId: '', orderDate: today(), neededBy: '', description: '', tax: '', lines: [blankLine] });
  useEffect(() => {
    if (order.id) setForm({ vendorId: text(order.vendorId), costCenterId: text(order.costCenterId), orderDate: order.orderDate.slice(0, 10), neededBy: text(order.neededBy).slice(0, 10), description: order.description, tax: order.tax ? text(order.tax) : '',
      lines: order.lines.map((line) => ({ description: line.description, quantity: text(line.quantity), unitPrice: text(line.unitPrice), expenseAccountId: text(line.expenseAccountId) })) });
  }, [order]);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const setLine = (index, key, value) => setForm({ ...form, lines: form.lines.map((line, at) => (at === index ? { ...line, [key]: value } : line)) });
  const expense = (accounts.data ?? []).filter((row) => row.accountType === 'expense' && row.isPostable);
  const lines = form.lines.filter((line) => line.description.trim().length > 1 && Number(line.quantity) > 0 && Number(line.unitPrice) > 0);
  const total = lines.reduce((sum, line) => sum + Number(line.quantity) * Number(line.unitPrice), 0) + (Number(form.tax) || 0);
  const errors = Object.fromEntries((save.error?.errors ?? []).map((row) => [row.path, row.message]));
  const submit = (event) => {
    event.preventDefault();
    save.mutate({ id: order.id, version: order.version, vendorId: Number(form.vendorId), costCenterId: form.costCenterId ? Number(form.costCenterId) : undefined, orderDate: form.orderDate, neededBy: form.neededBy || undefined, description: form.description, tax: Number(form.tax) || 0,
      lines: lines.map((line) => ({ description: line.description, quantity: Number(line.quantity), unitPrice: Number(line.unitPrice), expenseAccountId: line.expenseAccountId ? Number(line.expenseAccountId) : undefined })) },
    { onSuccess: (saved) => { toast.success(order.id ? 'Order saved' : 'Order saved as draft'); onSaved(saved.id); }, onError: (error) => { if (!error.errors?.length) toast.error(error.message); } });
  };
  return (
    <Drawer open onOpenChange={(value) => !value && onClose()} title={order.id ? `Edit ${order.orderNo}` : 'New purchase order'} formTitle="Purchase order" size="wide"
      footer={({ requestClose }) => <><Button variant="secondary" onClick={() => requestClose(false)}>Cancel</Button><Button type="submit" form="order-form" loading={save.isPending} disabled={!form.vendorId || form.description.trim().length < 3 || !lines.length}>Save, {rupees(total)}</Button></>}>
      <form id="order-form" onSubmit={submit} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Vendor" required error={errors.vendorId} className="lg:col-span-2">{(field) => <Select id={field.id} value={form.vendorId} onChange={set('vendorId')}><option value="">Choose</option>{(vendors.data ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.name}</option>)}</Select>}</Field>
          <Field label="Order date" required>{(field) => <Input id={field.id} type="date" value={form.orderDate} onChange={set('orderDate')} required />}</Field>
          <Field label="Needed by" error={errors.neededBy}>{(field) => <Input id={field.id} type="date" min={form.orderDate} value={form.neededBy} onChange={set('neededBy')} />}</Field>
          <Field label="What for" required error={errors.description} className="lg:col-span-2">{(field) => <Textarea id={field.id} rows={1} value={form.description} onChange={set('description')} maxLength={500} />}</Field>
          <Field label="Cost centre" error={errors.costCenterId} className="lg:col-span-2">{(field) => <Select id={field.id} value={form.costCenterId} onChange={set('costCenterId')}><option value="">None</option>{(centers.data ?? []).filter((row) => row.status === 'active' || String(row.id) === form.costCenterId).map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name}</option>)}</Select>}</Field>
        </div>
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-semibold text-ink-900">Goods and services</legend>
          <div aria-hidden="true" className="hidden gap-2 text-[12.5px] text-ink-500 sm:grid sm:grid-cols-[1.6fr_1.2fr_5.5rem_8rem_7rem_2.25rem]"><span>Item</span><span>Expense account</span><span className="text-right">Quantity</span><span className="text-right">Price</span><span className="text-right">Amount</span><span /></div>
          {form.lines.map((line, index) => (
            <div key={index} className="grid gap-2 border-b border-ink-100 pb-3 sm:grid-cols-[1.6fr_1.2fr_5.5rem_8rem_7rem_2.25rem] sm:items-center sm:border-0 sm:pb-0">
              <Input aria-label={`Item ${index + 1}`} value={line.description} onChange={(event) => setLine(index, 'description', event.target.value)} placeholder="Item" />
              <Select aria-label={`Expense account ${index + 1}`} value={line.expenseAccountId} onChange={(event) => setLine(index, 'expenseAccountId', event.target.value)}><option value="">5140 Operating (default)</option>{expense.map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name}</option>)}</Select>
              <Input aria-label={`Quantity ${index + 1}`} type="number" min="0" step="any" className="text-right" value={line.quantity} onChange={(event) => setLine(index, 'quantity', event.target.value)} />
              <Input aria-label={`Price ${index + 1}`} type="number" min="0" step="any" className="text-right" value={line.unitPrice} onChange={(event) => setLine(index, 'unitPrice', event.target.value)} placeholder="PKR" />
              <span className="text-right text-[13px] font-medium tabular-nums text-ink-900">{rupees((Number(line.quantity) || 0) * (Number(line.unitPrice) || 0))}</span>
              {form.lines.length > 1 ? <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove item ${index + 1}`} onClick={() => setForm({ ...form, lines: form.lines.filter((_, at) => at !== index) })}><Trash2 /></Button> : <span />}
            </div>
          ))}
        </fieldset>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <Button type="button" variant="secondary" size="sm" onClick={() => setForm({ ...form, lines: [...form.lines, blankLine] })}><Plus />Add item</Button>
          <Field label="Tax (PKR)" className="w-40">{(field) => <Input id={field.id} type="number" min="0" step="any" className="text-right" value={form.tax} onChange={set('tax')} />}</Field>
        </div>
      </form>
    </Drawer>
  );
}
