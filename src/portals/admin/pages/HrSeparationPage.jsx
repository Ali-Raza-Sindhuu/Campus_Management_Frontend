import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { get, post, request } from '@/shared/api/httpClient';
import { Button, Field, Input, PageHeader, Select, StatusBadge, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

export default function HrSeparationPage() {
  useDocumentTitle('Separation — Admin');
  const client = useQueryClient();
  const [selectedId, setSelectedId] = useState('');
  const [notes, setNotes] = useState({});
  const [form, setForm] = useState({
    employeeId: '',
    separationType: 'resigned',
    requestedOn: new Date().toISOString().slice(0, 10),
    lastWorkingDay: '',
    reason: '',
  });
  const list = useQuery({
    queryKey: ['hr', 'separations'],
    queryFn: ({ signal }) => get('admin/hr/separations', undefined, signal).then((r) => r.data),
  });
  const detail = useQuery({
    queryKey: ['hr', 'separation', selectedId],
    queryFn: ({ signal }) => get(`admin/hr/separations/${selectedId}`, undefined, signal).then((r) => r.data),
    enabled: Boolean(selectedId),
  });
  const lookups = useQuery({
    queryKey: ['hr', 'lookups'],
    queryFn: ({ signal }) => get('admin/hr/lookups', undefined, signal).then((r) => r.data),
  });
  const refresh = () => {
    client.invalidateQueries({ queryKey: ['hr', 'separations'] });
    if (selectedId) client.invalidateQueries({ queryKey: ['hr', 'separation', selectedId] });
  };
  const create = useMutation({
    mutationFn: () => post('admin/hr/separations', { ...form, employeeId: Number(form.employeeId) }),
    onSuccess: (r) => {
      setSelectedId(String(r.data.id));
      toast.success('Separation checklist created');
      refresh();
    },
  });
  const review = useMutation({
    mutationFn: ({ decision, version }) => post(`admin/hr/separations/${selectedId}/review`, { decision, version }),
    onSuccess: refresh,
  });
  const clearance = useMutation({
    mutationFn: ({ clearanceId, body }) =>
      request(`admin/hr/separations/${selectedId}/clearances/${clearanceId}`, { method: 'PATCH', body }),
    onSuccess: refresh,
  });
  const complete = useMutation({
    mutationFn: (version) => post(`admin/hr/separations/${selectedId}/complete`, { version }),
    onSuccess: () => {
      toast.success('Separation completed and staff access revoked');
      refresh();
    },
  });
  return (
    <div className="space-y-5">
      <PageHeader
        title="Separations"
        description="Review employee impact, collect clearances, and revoke access after handover is complete."
      />
      <section className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Start a separation</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <Field label="Employee">
            <Select value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
              <option value="">Choose employee</option>
              {(lookups.data?.employees ?? [])
                .filter((e) => ['active', 'on_leave', 'suspended'].includes(e.status))
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.employeeNo} · {e.fullName}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Type">
            <Select value={form.separationType} onChange={(e) => setForm({ ...form, separationType: e.target.value })}>
              {['resigned', 'terminated', 'retired'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </Select>
          </Field>
          <Field label="Request date">
            <Input type="date" value={form.requestedOn} onChange={(e) => setForm({ ...form, requestedOn: e.target.value })} />
          </Field>
          <Field label="Last working day">
            <Input
              type="date"
              value={form.lastWorkingDay}
              onChange={(e) => setForm({ ...form, lastWorkingDay: e.target.value })}
            />
          </Field>
          <Field label="Reason">
            <Textarea value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </Field>
        </div>
        <Button
          className="mt-3"
          disabled={!form.employeeId || !form.lastWorkingDay || form.reason.length < 5}
          onClick={() => create.mutate()}
        >
          Create separation request
        </Button>
      </section>
      <section className="overflow-auto rounded-xl border bg-white">
        <h2 className="border-b px-5 py-4 font-semibold">Separation requests</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-ink-500">
              <th className="p-3">Employee</th>
              <th>Type</th>
              <th>Last day</th>
              <th>Clearances</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(list.data ?? []).map((r) => (
              <tr className="border-b" key={r.id}>
                <td className="p-3">
                  {r.employeeNo} · {r.fullName}
                </td>
                <td>{r.separationType}</td>
                <td>{r.lastWorkingDay}</td>
                <td>
                  {r.clearedCount ?? 0}/{r.clearanceCount ?? 0}
                </td>
                <td>
                  <StatusBadge status={r.status} />
                </td>
                <td>
                  <Button size="sm" variant="secondary" onClick={() => setSelectedId(String(r.id))}>
                    Open
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {detail.data && (
        <section className="space-y-4 rounded-xl border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">
                {detail.data.employeeNo} · {detail.data.fullName}
              </h2>
              <p className="text-sm text-ink-500">
                {detail.data.departmentName} · last working day {detail.data.lastWorkingDay}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={detail.data.status} />
              {detail.data.status === 'requested' && (
                <>
                  <Button size="sm" onClick={() => review.mutate({ decision: 'approve', version: detail.data.version })}>
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => review.mutate({ decision: 'reject', version: detail.data.version })}
                  >
                    Reject
                  </Button>
                </>
              )}
              {detail.data.status === 'cleared' && (
                <Button size="sm" onClick={() => complete.mutate(detail.data.version)}>
                  Complete separation
                </Button>
              )}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg bg-ink-50 p-4">
              <h3 className="font-medium">Academic handover</h3>
              {detail.data.impact.sections.length ? (
                detail.data.impact.sections.map((s) => (
                  <p className="mt-2 text-sm" key={s.id}>
                    {s.courseCode} · {s.courseTitle} · Section {s.code} · through {s.endsOn}
                  </p>
                ))
              ) : (
                <p className="mt-2 text-sm text-ink-500">No active class sections assigned.</p>
              )}
            </div>
            <div className="rounded-lg bg-ink-50 p-4">
              <h3 className="font-medium">Finance & loans</h3>
              {detail.data.impact.loans.length ? (
                detail.data.impact.loans.map((l) => (
                  <p className="mt-2 text-sm" key={l.id}>
                    {l.loanNo} · remaining {l.remainingBalance}
                  </p>
                ))
              ) : (
                <p className="mt-2 text-sm text-ink-500">No outstanding loans.</p>
              )}
            </div>
          </div>
          <div className="space-y-3">
            {detail.data.clearances.map((c) => (
              <div className="grid gap-3 border-t pt-3 md:grid-cols-[1fr_130px_1fr_auto] md:items-center" key={c.id}>
                <div>
                  <p className="font-medium">{c.officeName}</p>
                  <p className="text-xs text-ink-500">{c.note ?? 'Clearance required'}</p>
                </div>
                <StatusBadge status={c.status} />
                <Input
                  aria-label={`Note for ${c.officeName}`}
                  placeholder="Clearance note"
                  value={notes[c.id] ?? c.note ?? ''}
                  onChange={(e) => setNotes((v) => ({ ...v, [c.id]: e.target.value }))}
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={!['clearing', 'approved'].includes(detail.data.status)}
                    onClick={() =>
                      clearance.mutate({
                        clearanceId: c.id,
                        body: { status: 'cleared', version: c.version, note: notes[c.id] ?? c.note ?? '' },
                      })
                    }
                  >
                    Clear
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!['clearing', 'approved'].includes(detail.data.status)}
                    onClick={() =>
                      clearance.mutate({
                        clearanceId: c.id,
                        body: { status: 'blocked', version: c.version, note: notes[c.id] ?? c.note ?? '' },
                      })
                    }
                  >
                    Block
                  </Button>
                </div>
              </div>
            ))}
          </div>
          {complete.isError && <p className="text-sm text-danger-700">{complete.error.message}</p>}
        </section>
      )}
    </div>
  );
}
