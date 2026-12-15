import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post } from '@/shared/api/httpClient';
import { Button, Input, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { toast } from 'sonner';
const money = (value) => `PKR ${Number(value ?? 0).toLocaleString()}`;
export default function StudentFinancePage() {
  const client = useQueryClient();
  const [application, setApplication] = useState({ schemeId: '', statement: '' });
  const invoices = useQuery({
    queryKey: ['student', 'finance', 'invoices'],
    queryFn: ({ signal }) => get('student/finance/invoices', undefined, signal),
  });
  const payments = useQuery({
    queryKey: ['student', 'finance', 'payments'],
    queryFn: ({ signal }) => get('student/finance/payments', undefined, signal),
  });
  const scholarships = useQuery({
    queryKey: ['student', 'finance', 'scholarships'],
    queryFn: ({ signal }) => get('student/finance/scholarships', undefined, signal),
  });
  const apply = useMutation({
    mutationFn: () =>
      post('student/finance/scholarships/applications', {
        schemeId: Number(application.schemeId),
        statement: application.statement,
      }),
    onSuccess: () => {
      toast.success('Scholarship application submitted');
      setApplication({ ...application, statement: '' });
      client.invalidateQueries({ queryKey: ['student', 'finance', 'scholarships'] });
    },
  });
  return (
    <div className="space-y-5">
      <PageHeader title="Fees & payments" description="View your invoices, active bank challans and verified payment receipts." />
      <section className="overflow-auto rounded-xl border bg-white">
        <h2 className="border-b p-4 font-semibold">Invoices and challans</h2>
        {invoices.isLoading ? (
          <p className="p-4">Loading…</p>
        ) : invoices.isError ? (
          <p role="alert" className="p-4">
            {invoices.error.message}
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {['Invoice', 'Due date', 'Total', 'Paid', 'Balance', 'Challan', 'Status'].map((x) => (
                  <th className="p-3" key={x}>
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(invoices.data ?? []).map((row) => (
                <tr className="border-t" key={row.publicId}>
                  <td className="p-3">{row.invoiceNo}</td>
                  <td>{row.dueDate}</td>
                  <td>{money(row.total)}</td>
                  <td>{money(row.paid)}</td>
                  <td>{money(row.balance)}</td>
                  <td>{row.challanNo ?? '—'}</td>
                  <td>
                    <StatusBadge status={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!invoices.isLoading && !invoices.isError && !invoices.data?.length && (
          <p className="p-4 text-sm text-ink-500">No invoices found.</p>
        )}
      </section>
      <section className="overflow-auto rounded-xl border bg-white">
        <h2 className="border-b p-4 font-semibold">Payment receipts</h2>
        {payments.isError ? (
          <p role="alert" className="p-4">
            {payments.error.message}
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {['Receipt', 'Paid on', 'Method', 'Reference', 'Amount', 'Status'].map((x) => (
                  <th className="p-3" key={x}>
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(payments.data ?? []).map((row) => (
                <tr className="border-t" key={row.receiptNo}>
                  <td className="p-3">{row.receiptNo}</td>
                  <td>{row.paidOn}</td>
                  <td>{row.method}</td>
                  <td>{row.bankReference ?? '—'}</td>
                  <td>{money(row.amount)}</td>
                  <td>
                    <StatusBadge status={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!payments.isLoading && !payments.isError && !payments.data?.length && (
          <p className="p-4 text-sm text-ink-500">No payment receipts found.</p>
        )}
      </section>
      <section className="space-y-4 rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Scholarship schemes</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {(scholarships.data?.schemes ?? []).map((s) => (
            <article className="rounded-lg bg-ink-50 p-4" key={s.code}>
              <h3 className="font-medium">{s.name}</h3>
              <p className="mt-1 text-sm text-ink-500">{s.summary}</p>
              <p className="mt-2 text-sm">
                {s.valueType === 'percent' ? `${s.value}%` : `${money(s.value)}`} · {s.fundingSource ?? s.schemeType}
              </p>
            </article>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-[1fr_2fr_auto]">
          <Select
            aria-label="Scholarship scheme"
            value={application.schemeId}
            onChange={(e) => setApplication({ ...application, schemeId: e.target.value })}
          >
            <option value="">Choose scheme</option>
            {(scholarships.data?.schemes ?? []).map((s) => (
              <option value={s.id} key={s.code}>
                {s.name}
              </option>
            ))}
          </Select>
          <Input
            aria-label="Application statement"
            placeholder="Explain your eligibility and need"
            value={application.statement}
            onChange={(e) => setApplication({ ...application, statement: e.target.value })}
          />
          <Button
            disabled={!application.schemeId || application.statement.length < 10 || apply.isPending}
            onClick={() => apply.mutate()}
          >
            Apply
          </Button>
        </div>
        <div className="space-y-2">
          {(scholarships.data?.applications ?? []).map((a) => (
            <p className="flex justify-between border-t pt-2 text-sm" key={a.id}>
              <span>{a.schemeName}</span>
              <StatusBadge status={a.status} />
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}
