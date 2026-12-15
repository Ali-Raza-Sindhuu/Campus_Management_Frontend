import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { get, post, request } from '@/shared/api/httpClient';
import { Button, Field, Input, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

export default function HrContractsPage() {
  useDocumentTitle('Contracts — Admin');
  const client = useQueryClient();
  const [form, setForm] = useState({ employeeId: '', contractType: 'fixed_term', startsOn: '', endsOn: '', status: 'draft' });
  const list = useQuery({
    queryKey: ['hr', 'contracts'],
    queryFn: ({ signal }) => get('admin/hr/contracts', { expiringWithinDays: 60 }, signal).then((r) => r.data),
  });
  const employees = useQuery({
    queryKey: ['hr', 'lookups'],
    queryFn: ({ signal }) => get('admin/hr/lookups', undefined, signal).then((r) => r.data),
  });
  const refresh = () => client.invalidateQueries({ queryKey: ['hr', 'contracts'] });
  const create = useMutation({
    mutationFn: () => post('admin/hr/contracts', { ...form, employeeId: Number(form.employeeId), endsOn: form.endsOn || null }),
    onSuccess: () => {
      toast.success('Contract recorded');
      refresh();
    },
  });
  const update = useMutation({
    mutationFn: ({ id, body }) => request(`admin/hr/contracts/${id}/status`, { method: 'PATCH', body }),
    onSuccess: () => {
      toast.success('Contract updated');
      refresh();
    },
  });
  return (
    <div className="space-y-5">
      <PageHeader title="Contracts" description="Record employment agreements and review contracts nearing expiry." />
      <section className="rounded-xl border border-ink-200 bg-white p-5">
        <h2 className="font-semibold">Add or renew a contract</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <Field label="Employee" required>
            <Select value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
              <option value="">Choose employee</option>
              {(employees.data?.employees ?? []).map((e) => (
                <option key={e.id} value={e.id}>
                  {e.employeeNo} · {e.fullName}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Contract type">
            <Select value={form.contractType} onChange={(e) => setForm({ ...form, contractType: e.target.value })}>
              {['permanent', 'fixed_term', 'visiting', 'daily_wage'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </Select>
          </Field>
          <Field label="Starts on">
            <Input type="date" value={form.startsOn} onChange={(e) => setForm({ ...form, startsOn: e.target.value })} />
          </Field>
          <Field label="Ends on">
            <Input type="date" value={form.endsOn} onChange={(e) => setForm({ ...form, endsOn: e.target.value })} />
          </Field>
          <Field label="Initial status">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="draft">Draft</option>
              <option value="active">Active</option>
            </Select>
          </Field>
        </div>
        <Button
          className="mt-4"
          disabled={!form.employeeId || !form.startsOn}
          loading={create.isPending}
          onClick={() => create.mutate()}
        >
          Save contract
        </Button>
        {create.isError && <p className="mt-2 text-sm text-danger-700">{create.error.message}</p>}
      </section>
      <section className="overflow-hidden rounded-xl border border-ink-200 bg-white">
        <h2 className="border-b px-5 py-4 font-semibold">Employee contracts</h2>
        <div className="overflow-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-ink-500">
                <th className="p-3">Employee</th>
                <th>Department</th>
                <th>Type</th>
                <th>Starts</th>
                <th>Expires</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {(list.data ?? []).map((c) => (
                <tr key={c.id} className="border-b">
                  <td className="p-3">
                    {c.employeeNo} · {c.fullName}
                  </td>
                  <td>{c.departmentName}</td>
                  <td>{c.contractType}</td>
                  <td>{c.startsOn}</td>
                  <td>
                    {c.endsOn ?? 'No expiry'}{' '}
                    {c.expiringSoon && (
                      <span className="ml-1 rounded bg-warning-100 px-2 py-1 text-xs text-warning-800">
                        Expires within 60 days
                      </span>
                    )}
                  </td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td>
                    {c.status === 'draft' && (
                      <Button
                        size="sm"
                        onClick={() => update.mutate({ id: c.id, body: { status: 'active', version: c.version } })}
                      >
                        Activate
                      </Button>
                    )}
                    {c.status === 'active' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => update.mutate({ id: c.id, body: { status: 'terminated', version: c.version } })}
                      >
                        End contract
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.data && !list.data.length && <p className="p-5 text-sm text-ink-500">No contracts recorded.</p>}
        </div>
      </section>
    </div>
  );
}
