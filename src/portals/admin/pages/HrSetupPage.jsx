import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { useHrLookups, useHrMutation } from '@/features/hr/queries';
import { createLeaveType, saveDesignation } from '@/features/hr/api';
import { ActionDialog, Section, typeLabel } from '@/features/hr/components/HrUi';
import { Badge, Button, Checkbox, Field, Input, PageHeader, QueryState, Select, Skeleton, StatusBadge } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const fail = (error) => toast.error(error.message);

/** A-714 HR setup — docs/13 §11.0: cadres with BPS and teaching load (HR14), leave types. Pay scales live in Pay setup. */
export default function HrSetupPage() {
  useDocumentTitle('HR setup');
  const lookups = useHrLookups();
  const [dialog, setDialog] = useState(null);
  return (
    <div className="space-y-6">
      <PageHeader title="HR setup" description="Designations (cadre, BPS grade, teaching load limit) and leave types. Pay scales and tax slabs are in Payroll → Pay setup."
        actions={<Button asChild variant="secondary"><Link to="/admin/hr/payroll/setup">Pay setup</Link></Button>} />
      <QueryState query={lookups} loading={<Skeleton className="h-96 rounded-xl" />}>{(data) => (
        <>
          <TableCard>
            <div className="flex items-center justify-between gap-3 border-b border-ink-100 px-5 py-3"><p className="text-[13px] text-ink-500">The teaching load limit is checked when Academics assigns a section to an instructor.</p><Button size="sm" onClick={() => setDialog({ kind: 'designation', row: null })}><Plus className="size-4" />Add designation</Button></div>
            <DataTable caption="Designations" rows={data.designations} columns={[
              { key: 'code', header: 'Code', cell: (row) => <span className="font-mono text-[13px] font-semibold text-ink-900">{row.code}</span> },
              { key: 'title', header: 'Title' },
              { key: 'category', header: 'Category', cell: (row) => <Badge intent={row.category === 'teaching' ? 'brand' : 'neutral'}>{typeLabel(row.category)}</Badge> },
              { key: 'bpsGrade', header: 'BPS', cell: (row) => row.bpsGrade ?? '—' },
              { key: 'maxCreditHours', header: 'Max credit hours / term', align: 'right', cell: (row) => row.maxCreditHours ?? '—' },
              { key: 'minQualification', header: 'Minimum qualification', priority: 1 },
              { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
              { key: 'edit', header: '', cell: (row) => <Button size="sm" variant="ghost" onClick={() => setDialog({ kind: 'designation', row })}>Edit</Button> },
            ]} />
          </TableCard>
          <Section title="Leave types" description="Days per calendar year; joiners get a prorated share. Casual leave is limited to 5 working days per request." action={<Button size="sm" variant="secondary" onClick={() => setDialog({ kind: 'leave' })}><Plus className="size-4" />Add leave type</Button>} bodyClassName="p-0">
            <table className="w-full text-sm"><thead className="bg-ink-25 text-left text-[12.5px] text-ink-500"><tr><th className="px-5 py-2.5 font-medium">Code</th><th className="px-5 py-2.5 font-medium">Name</th><th className="px-5 py-2.5 text-right font-medium">Days / year</th><th className="px-5 py-2.5 font-medium">Carry forward</th></tr></thead>
              <tbody className="divide-y divide-ink-100">{data.leaveTypes.map((row) => <tr key={row.id}><td className="px-5 py-2.5 font-mono text-[13px] font-semibold">{row.code}</td><td className="px-5 py-2.5">{row.name}</td><td className="px-5 py-2.5 text-right tabular-nums">{Number(row.annualDays)}</td><td className="px-5 py-2.5">{row.carryForward ? 'Yes' : 'No'}</td></tr>)}</tbody></table>
          </Section>
        </>
      )}</QueryState>
      {dialog?.kind === 'designation' && <DesignationDialog row={dialog.row} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'leave' && <LeaveTypeDialog onClose={() => setDialog(null)} />}
    </div>
  );
}

function DesignationDialog({ row, onClose }) {
  const [form, setForm] = useState(row ? { code: row.code, title: row.title, category: row.category, bpsGrade: row.bpsGrade ?? '', minQualification: row.minQualification ?? '', maxCreditHours: row.maxCreditHours ?? '', status: row.status } : { code: '', title: '', category: 'teaching', bpsGrade: '', minQualification: '', maxCreditHours: '', status: 'active' });
  const save = useHrMutation(saveDesignation);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const submit = () => save.mutate({ id: row?.id, code: form.code.toUpperCase(), title: form.title, category: form.category, bpsGrade: form.bpsGrade || null, minQualification: form.minQualification || null, maxCreditHours: form.category === 'teaching' && form.maxCreditHours !== '' ? Number(form.maxCreditHours) : null, status: form.status }, {
    onSuccess: () => { toast.success(row ? 'Designation updated' : 'Designation added'); onClose(); }, onError: fail,
  });
  return (
    <ActionDialog open onOpenChange={(open) => !open && onClose()} title={row ? `Edit ${row.title}` : 'Add designation'} description="Teaching designations make their holders faculty with access to the teacher portal."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} onClick={submit}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code" required>{(field) => <Input id={field.id} value={form.code} onChange={set('code')} placeholder="ASST_PROF" />}</Field>
        <Field label="Title" required>{(field) => <Input id={field.id} value={form.title} onChange={set('title')} />}</Field>
        <Field label="Category" required>{(field) => <Select id={field.id} value={form.category} onChange={set('category')}><option value="teaching">Teaching</option><option value="non_teaching">Non-teaching</option></Select>}</Field>
        <Field label="BPS grade">{(field) => <Input id={field.id} value={form.bpsGrade} onChange={set('bpsGrade')} placeholder="BPS-19" />}</Field>
        {form.category === 'teaching' && <Field label="Max credit hours a term">{(field) => <Input id={field.id} inputMode="numeric" value={form.maxCreditHours} onChange={set('maxCreditHours')} />}</Field>}
        <Field label="Status">{(field) => <Select id={field.id} value={form.status} onChange={set('status')}><option value="active">Active</option><option value="inactive">Inactive</option></Select>}</Field>
        <Field label="Minimum qualification" className="sm:col-span-2">{(field) => <Input id={field.id} value={form.minQualification} onChange={set('minQualification')} />}</Field>
      </div>
    </ActionDialog>
  );
}

function LeaveTypeDialog({ onClose }) {
  const [form, setForm] = useState({ code: '', name: '', annualDays: '', carryForward: false });
  const save = useHrMutation(createLeaveType);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  return (
    <ActionDialog open onOpenChange={(open) => !open && onClose()} title="Add leave type"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate({ ...form, code: form.code.toUpperCase() }, { onSuccess: () => { toast.success('Leave type added'); onClose(); }, onError: fail })}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code" required>{(field) => <Input id={field.id} value={form.code} onChange={set('code')} placeholder="HAJJ" />}</Field>
        <Field label="Days a year" required>{(field) => <Input id={field.id} inputMode="numeric" value={form.annualDays} onChange={set('annualDays')} />}</Field>
        <Field label="Name" required className="sm:col-span-2">{(field) => <Input id={field.id} value={form.name} onChange={set('name')} />}</Field>
        <Checkbox label="Unused days carry forward to next year" checked={form.carryForward} onChange={(event) => setForm({ ...form, carryForward: event.target.checked })} />
      </div>
    </ActionDialog>
  );
}
