import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCheck, Eye, PiggyBank, Plus, ReceiptText, Store, Trash2 } from 'lucide-react';
import { useAccounts, useBills, useBudgets, useCostCenters, useFinanceMutation, useFiscalYears, usePurchaseOrder, useVendors } from '@/features/finance/queries';
import { approveBill, approveBudget, createBill, createBudget, createVendor } from '@/features/finance/api';
import { ActionDialog, Money, rupees, today } from '@/features/finance/components/FinanceUi';
import { FinanceBillDrawer } from './FinanceBillDrawer';
import { Button, EmptyState, Field, Input, PageHeader, Select, StatusBadge, Textarea } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';

const COPY = {
  budgets: { title: 'Budgets', id: 'A-610' },
  vendors: { title: 'Vendors', id: 'A-611' },
  bills: { title: 'Vendor bills', id: 'A-613' },
};

/** A-610 Budgets · A-611 Vendors · A-613 Bills — docs/13 §10.0 F25, F26. */
export default function FinancePayablesPage({ section = 'bills' }) {
  useDocumentTitle(COPY[section].title);
  const Page = section === 'budgets' ? Budgets : section === 'vendors' ? Vendors : Bills;
  return <Page title={COPY[section].title} />;
}

function Budgets({ title }) {
  const budgets = useBudgets();
  const years = useFiscalYears();
  const approve = useFinanceMutation(approveBudget);
  const save = useFinanceMutation(createBudget);
  const [adding, setAdding] = useState(false);
  const accounts = useAccounts();
  const [form, setForm] = useState({ fiscalYearId: '', expenseAccountId: '', name: '', amount: '' });
  const columns = [
    { key: 'name', header: 'Budget', cell: (row) => <span><span className="block font-medium text-ink-900">{row.name}</span><span className="block text-[12px] text-ink-500">{row.fiscalYearCode}{row.accountCode ? ` · ${row.accountCode} ${row.accountName}` : ''}</span></span> },
    { key: 'amount', header: 'Amount', align: 'right', cell: (row) => <Money value={row.amount} /> },
    { key: 'spent', header: 'Spent', align: 'right', cell: (row) => <Money value={row.spent} sub={row.spent !== null && Number(row.amount) ? `${Math.round((Number(row.spent) / Number(row.amount)) * 100)}%` : undefined} tone={Number(row.spent) > Number(row.amount) ? 'danger' : undefined} /> },
    { key: 'status', header: 'Status', cell: (row) => <span><StatusBadge status={row.status} /><span className="block text-[11.5px] text-ink-500">by {row.createdByName}</span></span> },
  ];
  return (
    <>
    <PageHeader title={title} actions={<Button can="finance.budgets.create" onClick={() => setAdding(true)}><Plus className="size-4" />New budget</Button>} />
    <TableCard>
      <DataTable caption="Budgets" columns={columns} rows={budgets.data ?? []} loading={budgets.isLoading} error={budgets.error} onRetry={budgets.refetch}
        rowActions={(row) => row.status === 'draft' && [{ can: 'finance.budgets.approve', label: 'Approve', icon: CheckCheck, onSelect: () => approve.mutate({ id: row.id, version: row.version }, { onSuccess: () => toast.success('Budget approved'), onError: (error) => toast.error(error.message) }) }]}
        empty={<EmptyState icon={PiggyBank} title="No budgets" description="Create the fiscal-year budget lines." />} />
      <ActionDialog open={adding} onOpenChange={setAdding} title="New budget"
        footer={<><Button variant="secondary" onClick={() => setAdding(false)}>Cancel</Button><Button loading={save.isPending} disabled={!form.fiscalYearId || !form.expenseAccountId || !form.name || !(Number(form.amount) > 0)} onClick={() => save.mutate({ fiscalYearId: Number(form.fiscalYearId), expenseAccountId: Number(form.expenseAccountId), name: form.name, amount: Number(form.amount) }, { onSuccess: () => { toast.success('Budget saved as draft'); setAdding(false); setForm({ fiscalYearId: '', name: '', amount: '' }); }, onError: (error) => toast.error(error.message) })}>Save draft</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Fiscal year" required>{(field) => <Select id={field.id} value={form.fiscalYearId} onChange={(event) => setForm({ ...form, fiscalYearId: event.target.value })}><option value="">Choose</option>{(years.data ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.code}</option>)}</Select>}</Field>
          <Field label="Expense account" required>{(field) => <Select id={field.id} value={form.expenseAccountId} onChange={(event) => setForm({ ...form, expenseAccountId: event.target.value })}><option value="">Choose</option>{(accounts.data ?? []).filter((row) => row.accountType === 'expense' && row.isPostable).map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name}</option>)}</Select>}</Field>
          <Field label="Name" required>{(field) => <Input id={field.id} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Utilities" />}</Field>
          <Field label="Amount (PKR)" required>{(field) => <Input id={field.id} type="number" min="1" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} />}</Field>
        </div>
      </ActionDialog>
    </TableCard>
    </>
  );
}

function Vendors({ title }) {
  const vendors = useVendors();
  const save = useFinanceMutation(createVendor);
  const [adding, setAdding] = useState(false);
  const blank = { code: '', name: '', taxId: '', email: '', phone: '', address: '' };
  const [form, setForm] = useState(blank);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const columns = [
    { key: 'name', header: 'Vendor', cell: (row) => <span><span className="block font-medium text-ink-900">{row.name}</span><span className="font-mono text-[11.5px] text-ink-500">{row.code}</span></span> },
    { key: 'taxId', header: 'NTN / STRN', cell: (row) => row.taxId ?? '—' },
    { key: 'contact', header: 'Contact', cell: (row) => <span className="text-[12.5px]">{row.phone ?? '—'}<span className="block text-ink-500">{row.email}</span></span> },
    { key: 'bills', header: 'Bills', align: 'right' },
    { key: 'payable', header: 'Payable', align: 'right', cell: (row) => <Money value={row.payable} strong={Number(row.payable) > 0} /> },
  ];
  return (
    <>
    <PageHeader title={title} actions={<Button can="finance.vendors.create" onClick={() => setAdding(true)}><Plus className="size-4" />New vendor</Button>} />
    <TableCard>
      <DataTable caption="Vendors" columns={columns} rows={vendors.data ?? []} loading={vendors.isLoading} error={vendors.error} onRetry={vendors.refetch} empty={<EmptyState icon={Store} title="No vendors" description="Add suppliers before entering their bills." />} />
      <ActionDialog open={adding} onOpenChange={setAdding} title="New vendor"
        footer={<><Button variant="secondary" onClick={() => setAdding(false)}>Cancel</Button><Button loading={save.isPending} disabled={!form.code || !form.name} onClick={() => save.mutate(Object.fromEntries(Object.entries(form).filter(([, v]) => v)), { onSuccess: () => { toast.success('Vendor added'); setAdding(false); setForm(blank); }, onError: (error) => toast.error(error.message) })}>Save</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Code" required>{(field) => <Input id={field.id} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} placeholder="LESCO" />}</Field>
          <Field label="Name" required>{(field) => <Input id={field.id} value={form.name} onChange={set('name')} />}</Field>
          <Field label="NTN / STRN">{(field) => <Input id={field.id} value={form.taxId} onChange={set('taxId')} />}</Field>
          <Field label="Phone">{(field) => <Input id={field.id} value={form.phone} onChange={set('phone')} />}</Field>
          <Field label="Email">{(field) => <Input id={field.id} type="email" value={form.email} onChange={set('email')} />}</Field>
          <Field label="Address">{(field) => <Input id={field.id} value={form.address} onChange={set('address')} />}</Field>
        </div>
      </ActionDialog>
    </TableCard>
    </>
  );
}

function Bills({ title }) {
  const bills = useBills();
  const [params, setParams] = useSearchParams();
  const openBill = (id) => setParams(id ? { bill: String(id) } : {}, { replace: true });
  const approve = useFinanceMutation(approveBill);
  const [adding, setAdding] = useState(false);
  const columns = [
    { key: 'billNo', header: 'Bill', cell: (row) => <span><span className="block font-mono text-[12.5px] text-ink-900">{row.billNo}</span><span className="block text-[11.5px] text-ink-500">{formatDate(row.billDate)}{row.dueDate ? ` · due ${formatDate(row.dueDate)}` : ''}</span></span> },
    { key: 'vendorName', header: 'Vendor', cell: (row) => <span>{row.vendorName}<span className="block font-mono text-[11.5px] text-ink-500">{row.vendorCode}</span></span> },
    { key: 'description', header: 'For', cell: (row) => <span className="block max-w-72 whitespace-normal text-[12.5px]"><span className="line-clamp-2">{row.description}</span>{(row.orderNo || row.costCenterName) && <span className="block text-ink-500">{[row.orderNo, row.costCenterName].filter(Boolean).join(', ')}</span>}</span> },
    { key: 'total', header: 'Total', align: 'right', cell: (row) => <Money value={row.total} sub={row.status === 'partially_paid' ? `${rupees(row.balance)} open` : Number(row.tax) ? `incl. tax ${rupees(row.tax)}` : undefined} /> },
    { key: 'status', header: 'Status', cell: (row) => <span><StatusBadge status={row.status} /><span className="block text-[11.5px] text-ink-500">{row.createdByName}{row.approvedByName ? `, approved by ${row.approvedByName}` : ''}</span></span> },
  ];
  return (
    <>
    <PageHeader title={title} actions={<Button can="finance.vendors.create" onClick={() => setAdding(true)}><Plus className="size-4" />New bill</Button>} />
    <TableCard>
      <DataTable caption="Vendor bills" columns={columns} rows={bills.data ?? []} loading={bills.isLoading} error={bills.error} onRetry={bills.refetch} paginate onRowClick={(row) => openBill(row.id)}
        rowActions={(row) => [{ label: 'Open', icon: Eye, onSelect: () => openBill(row.id) }, row.status === 'draft' && { can: 'finance.vendors.update', label: 'Approve and book', icon: CheckCheck, onSelect: () => approve.mutate(row.id, { onSuccess: () => toast.success('Bill approved and booked'), onError: (error) => toast.error(error.message) }) }].filter(Boolean)}
        empty={<EmptyState icon={ReceiptText} title="No bills" description="Enter supplier invoices to track what the university owes." />} />
      <BillDialog open={adding || Boolean(params.get('order'))} orderId={params.get('order')} onOpenChange={(value) => { setAdding(value); if (!value && params.get('order')) openBill(null); }} />
      <FinanceBillDrawer id={params.get('bill')} onClose={() => openBill(null)} />
    </TableCard>
    </>
  );
}

/** `orderId`: the bill is filled from the goods that arrived on this purchase order (F27). */
function BillDialog({ open, orderId, onOpenChange }) {
  const centers = useCostCenters(); const { data: order } = usePurchaseOrder(orderId);
  const vendors = useVendors();
  const accounts = useAccounts();
  const save = useFinanceMutation(createBill);
  const blankLine = { description: '', amount: '', expenseAccountId: '' };
  const blank = { vendorId: '', billNo: '', billDate: today(), dueDate: '', description: '', tax: '', costCenterId: '', lines: [blankLine] };
  const [form, setForm] = useState(blank);
  useEffect(() => {
    if (!order || !open) return;
    const cents = (value) => Math.round(value * 100) / 100;
    // After a first bill only the rest is open: one line, as the parts already billed are not known by item.
    const arrived = order.billed > 0 ? [{ description: `${order.description}, rest`, receivedQty: 1, unitPrice: cents((order.billable * order.subtotal) / order.total), expenseAccountId: order.lines[0].expenseAccountId }] : order.lines.filter((line) => line.receivedQty > 0);
    const value = arrived.reduce((sum, line) => sum + line.receivedQty * line.unitPrice, 0);
    setForm({ ...blank, vendorId: String(order.vendorId), description: order.description, costCenterId: order.costCenterId ? String(order.costCenterId) : '', tax: order.tax ? String(cents((order.tax * value) / order.subtotal)) : '',
      lines: arrived.map((line) => ({ description: line.description, amount: String(cents(line.receivedQty * line.unitPrice)), expenseAccountId: line.expenseAccountId ? String(line.expenseAccountId) : '' })) });
  }, [order?.id, order?.version, open]); // eslint-disable-line react-hooks/exhaustive-deps
  const expense = (accounts.data ?? []).filter((row) => row.accountType === 'expense' && row.isPostable);
  const lines = form.lines.filter((line) => line.description && Number(line.amount) > 0);
  const subtotal = lines.reduce((sum, line) => sum + Number(line.amount), 0);
  const setLine = (index, key, value) => setForm({ ...form, lines: form.lines.map((line, i) => (i === index ? { ...line, [key]: value } : line)) });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title="New vendor bill" description={order ? `${order.orderNo}, ${rupees(order.billable)} to bill` : undefined} className="max-w-3xl"
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button loading={save.isPending} disabled={!form.vendorId || !form.billNo || form.description.trim().length < 3 || !lines.length}
        onClick={() => save.mutate({ vendorId: Number(form.vendorId), purchaseOrderId: orderId ? Number(orderId) : undefined, costCenterId: form.costCenterId ? Number(form.costCenterId) : undefined, billNo: form.billNo, billDate: form.billDate, dueDate: form.dueDate || undefined, description: form.description, tax: Number(form.tax) || 0, lines: lines.map((line) => ({ description: line.description, amount: Number(line.amount), expenseAccountId: line.expenseAccountId ? Number(line.expenseAccountId) : undefined })) },
          { onSuccess: () => { toast.success('Bill saved as draft'); setForm(blank); onOpenChange(false); }, onError: (error) => toast.error(error.message) })}>Save · {rupees(subtotal + (Number(form.tax) || 0))}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Vendor" required className="sm:col-span-2">{(field) => <Select id={field.id} value={form.vendorId} disabled={Boolean(orderId)} onChange={(event) => setForm({ ...form, vendorId: event.target.value })}><option value="">Choose</option>{(vendors.data ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.name}</option>)}</Select>}</Field>
        <Field label="Bill no." required>{(field) => <Input id={field.id} value={form.billNo} onChange={(event) => setForm({ ...form, billNo: event.target.value })} />}</Field>
        <Field label="Bill date" required>{(field) => <Input id={field.id} type="date" value={form.billDate} onChange={(event) => setForm({ ...form, billDate: event.target.value })} />}</Field>
        <Field label="Description" required className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={1} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />}</Field>
        <Field label="Due date">{(field) => <Input id={field.id} type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} />}</Field>
        <Field label="Cost centre">{(field) => <Select id={field.id} value={form.costCenterId} onChange={(event) => setForm({ ...form, costCenterId: event.target.value })}><option value="">None</option>{(centers.data ?? []).filter((row) => row.status === 'active').map((row) => <option key={row.id} value={String(row.id)}>{row.name}</option>)}</Select>}</Field>
      </div>
      <div className="mt-4 space-y-2">
        {form.lines.map((line, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[1.5fr_1fr_8rem_2.25rem]">
            <Input aria-label={`Line ${index + 1}`} value={line.description} onChange={(event) => setLine(index, 'description', event.target.value)} placeholder="Line description" />
            <Select aria-label={`Expense account ${index + 1}`} value={line.expenseAccountId} onChange={(event) => setLine(index, 'expenseAccountId', event.target.value)}><option value="">5140 Operating (default)</option>{expense.map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name}</option>)}</Select>
            <Input aria-label={`Amount ${index + 1}`} type="number" min="1" className="text-right" value={line.amount} onChange={(event) => setLine(index, 'amount', event.target.value)} placeholder="PKR" />
            {form.lines.length > 1 ? <Button variant="ghost" size="icon-sm" aria-label="Remove line" onClick={() => setForm({ ...form, lines: form.lines.filter((_, i) => i !== index) })}><Trash2 /></Button> : <span />}
          </div>
        ))}
        <div className="flex items-center justify-between gap-3">
          <Button variant="secondary" size="sm" onClick={() => setForm({ ...form, lines: [...form.lines, blankLine] })}><Plus />Add line</Button>
          <Field label="Tax (PKR)" className="w-40">{(field) => <Input id={field.id} type="number" min="0" className="text-right" value={form.tax} onChange={(event) => setForm({ ...form, tax: event.target.value })} />}</Field>
        </div>
      </div>
    </ActionDialog>
  );
}
