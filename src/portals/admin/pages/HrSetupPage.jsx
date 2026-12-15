import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { get, post } from '@/shared/api/httpClient';
import { Button, Field, Input, PageHeader, Select } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

export default function HrSetupPage() {
  useDocumentTitle('HR setup — Admin');
  const client = useQueryClient();
  const [designation, setDesignation] = useState({
    code: '',
    title: '',
    category: 'teaching',
    bpsGrade: '',
    minQualification: '',
  });
  const [leave, setLeave] = useState({ code: '', name: '', annualDays: 0, carryForward: false });
  const data = useQuery({
    queryKey: ['hr', 'lookups'],
    queryFn: ({ signal }) => get('admin/hr/lookups', undefined, signal).then((r) => r.data),
  });
  const refresh = () => client.invalidateQueries({ queryKey: ['hr', 'lookups'] });
  const addDesignation = useMutation({
    mutationFn: () => post('admin/hr/designations', designation),
    onSuccess: () => {
      toast.success('Designation added');
      setDesignation({ code: '', title: '', category: 'teaching', bpsGrade: '', minQualification: '' });
      refresh();
    },
  });
  const addLeave = useMutation({
    mutationFn: () => post('admin/hr/leave-types', { ...leave, annualDays: Number(leave.annualDays) }),
    onSuccess: () => {
      toast.success('Leave type added');
      setLeave({ code: '', name: '', annualDays: 0, carryForward: false });
      refresh();
    },
  });
  return (
    <div className="space-y-5">
      <PageHeader
        title="HR setup"
        description="Manage job designations and leave entitlements used by employee and teacher workflows."
      />
      <section className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Designations</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <Field label="Code">
            <Input
              value={designation.code}
              onChange={(e) => setDesignation({ ...designation, code: e.target.value.toUpperCase() })}
            />
          </Field>
          <Field label="Title">
            <Input value={designation.title} onChange={(e) => setDesignation({ ...designation, title: e.target.value })} />
          </Field>
          <Field label="Category">
            <Select value={designation.category} onChange={(e) => setDesignation({ ...designation, category: e.target.value })}>
              <option value="teaching">Teaching</option>
              <option value="non_teaching">Non teaching</option>
            </Select>
          </Field>
          <Field label="BPS grade">
            <Input value={designation.bpsGrade} onChange={(e) => setDesignation({ ...designation, bpsGrade: e.target.value })} />
          </Field>
          <Field label="Minimum qualification">
            <Input
              value={designation.minQualification}
              onChange={(e) => setDesignation({ ...designation, minQualification: e.target.value })}
            />
          </Field>
        </div>
        <Button className="mt-3" onClick={() => addDesignation.mutate()}>
          Add designation
        </Button>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {(data.data?.designations ?? []).map((d) => (
            <p className="rounded bg-ink-50 px-3 py-2 text-sm" key={d.id}>
              {d.code} · {d.title} · {d.category}
            </p>
          ))}
        </div>
      </section>
      <section className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Leave types</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-4">
          <Field label="Code">
            <Input value={leave.code} onChange={(e) => setLeave({ ...leave, code: e.target.value.toUpperCase() })} />
          </Field>
          <Field label="Name">
            <Input value={leave.name} onChange={(e) => setLeave({ ...leave, name: e.target.value })} />
          </Field>
          <Field label="Annual days">
            <Input
              type="number"
              min="0"
              max="365"
              value={leave.annualDays}
              onChange={(e) => setLeave({ ...leave, annualDays: e.target.value })}
            />
          </Field>
          <label className="flex items-center gap-2 self-end pb-2">
            <input
              type="checkbox"
              checked={leave.carryForward}
              onChange={(e) => setLeave({ ...leave, carryForward: e.target.checked })}
            />
            Carry unused days forward
          </label>
        </div>
        <Button className="mt-3" onClick={() => addLeave.mutate()}>
          Add leave type
        </Button>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {(data.data?.leaveTypes ?? []).map((l) => (
            <p className="rounded bg-ink-50 px-3 py-2 text-sm" key={l.id}>
              {l.code} · {l.name} · {l.annualDays} days
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}
