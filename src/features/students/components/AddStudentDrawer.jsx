import { useState } from 'react';
import { toast } from 'sonner';
import { Button, Drawer, Field, Input, Select, Textarea } from '@/shared/ui';
import { FormSection } from '@/shared/ui/FormSection';
import { createStudent } from '../api';
import { useStudentLookups, useStudentMutation } from '../queries';

const EMPTY = { fullName: '', fatherName: '', cnic: '', dob: '', gender: '', email: '', phone: '', programId: '', batchId: '', batchSectionId: '', admissionTermId: '', guardianName: '', guardianRelation: 'father', guardianPhone: '', address: '', reason: '' };
const RELATIONS = ['father', 'mother', 'guardian', 'spouse', 'sibling', 'other'];
const blankToUndefined = (form) => Object.fromEntries(Object.entries(form).filter(([, value]) => value !== ''));

/** A-401 → Add student (ST1 manual entry, e.g. a transfer-in). The account's one-time password is shown on A-402 after saving. */
export function AddStudentDrawer({ open, onOpenChange, onCreated }) {
  const lookups = useStudentLookups();
  const save = useStudentMutation(createStudent);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const set = (patch) => setForm((current) => ({ ...current, ...patch }));
  const batches = (lookups.data?.batches ?? []).filter((batch) => String(batch.programId) === form.programId);
  const sections = (lookups.data?.sections ?? []).filter((section) => String(section.batchId) === form.batchId);
  const dirty = Object.entries(form).some(([name, value]) => value !== EMPTY[name]);
  const close = () => { setForm(EMPTY); setErrors({}); onOpenChange(false); };
  const ready = form.fullName.trim().length > 1 && form.fatherName.trim().length > 1 && form.email && form.programId && form.admissionTermId;

  const submit = () => {
    const body = blankToUndefined({ ...form, programId: Number(form.programId), batchId: form.batchId ? Number(form.batchId) : '', batchSectionId: form.batchSectionId ? Number(form.batchSectionId) : '', admissionTermId: Number(form.admissionTermId) });
    if (!form.guardianName) { delete body.guardianRelation; }
    save.mutate(body, {
      onSuccess: (result) => { toast.success(`Student ${result.registrationNo} added`); close(); onCreated?.(result); },
      onError: (error) => { setErrors(Object.fromEntries((error.errors ?? []).map((item) => [String(item.path).split('.').pop(), item.message]))); toast.error(error.message); },
    });
  };

  const text = (name, label, props = {}) => (
    <Field label={label} required={props.required} error={errors[name]} helper={props.hint} className={props.className}>
      {(field) => <Input id={field.id} type={props.type ?? 'text'} value={form[name]} placeholder={props.placeholder} onChange={(event) => set({ [name]: event.target.value })} />}
    </Field>
  );

  return (
    <Drawer open={open} onOpenChange={(value) => !value && close()} title="Add student" description="For transfer-in and special cases. Students from Admissions are created automatically at enrolment; use Import for many records." dirty={dirty}
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button loading={save.isPending} disabled={!ready} onClick={submit}>Add student</Button></>}>
      <div className="space-y-6">
        <FormSection title="Identity">
          <div className="grid gap-4 sm:grid-cols-2">
            {text('fullName', 'Full name', { required: true })}
            {text('fatherName', 'Father’s name', { required: true })}
            {text('cnic', 'CNIC / B-form', { placeholder: '35202-1234567-1', hint: 'Stored encrypted; must be unique' })}
            {text('dob', 'Date of birth', { type: 'date' })}
            <Field label="Gender">{(field) => <Select id={field.id} value={form.gender} onChange={(event) => set({ gender: event.target.value })}><option value="">Not stated</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></Select>}</Field>
          </div>
        </FormSection>
        <FormSection title="Contact">
          <div className="grid gap-4 sm:grid-cols-2">
            {text('email', 'Personal email', { required: true, type: 'email', hint: 'Used for sign-in recovery' })}
            {text('phone', 'Mobile', { placeholder: '0300-1234567' })}
            <Field label="Address" className="sm:col-span-2" error={errors.address}>{(field) => <Textarea id={field.id} rows={2} value={form.address} onChange={(event) => set({ address: event.target.value })} />}</Field>
          </div>
        </FormSection>
        <FormSection title="Programme">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Programme" required error={errors.programId}>{(field) => <Select id={field.id} value={form.programId} onChange={(event) => set({ programId: event.target.value, batchId: '', batchSectionId: '' })}><option value="">Choose…</option>{(lookups.data?.programs ?? []).map((program) => <option key={program.id} value={String(program.id)}>{program.code} · {program.name}</option>)}</Select>}</Field>
            <Field label="Intake term" required error={errors.admissionTermId}>{(field) => <Select id={field.id} value={form.admissionTermId} onChange={(event) => set({ admissionTermId: event.target.value })}><option value="">Choose…</option>{(lookups.data?.terms ?? []).map((term) => <option key={term.id} value={String(term.id)}>{term.code} · {term.name}</option>)}</Select>}</Field>
            <Field label="Batch" error={errors.batchId}>{(field) => <Select id={field.id} value={form.batchId} disabled={!form.programId} onChange={(event) => set({ batchId: event.target.value, batchSectionId: '' })}><option value="">Not yet</option>{batches.map((batch) => <option key={batch.id} value={String(batch.id)}>{batch.code}</option>)}</Select>}</Field>
            <Field label="Section">{(field) => <Select id={field.id} value={form.batchSectionId} disabled={!form.batchId} onChange={(event) => set({ batchSectionId: event.target.value })}><option value="">Not yet</option>{sections.map((section) => <option key={section.id} value={String(section.id)}>{section.code}</option>)}</Select>}</Field>
          </div>
        </FormSection>
        <FormSection title="Guardian">
          <div className="grid gap-4 sm:grid-cols-3">
            {text('guardianName', 'Name')}
            <Field label="Relation">{(field) => <Select id={field.id} value={form.guardianRelation} onChange={(event) => set({ guardianRelation: event.target.value })}>{RELATIONS.map((relation) => <option key={relation} value={relation}>{relation[0].toUpperCase() + relation.slice(1)}</option>)}</Select>}</Field>
            {text('guardianPhone', 'Mobile', { placeholder: '0300-1234567' })}
          </div>
        </FormSection>
        <Field label="Reason for manual entry" helper="For example: transfer from another university (recorded in the status history)">{(field) => <Input id={field.id} value={form.reason} onChange={(event) => set({ reason: event.target.value })} />}</Field>
      </div>
    </Drawer>
  );
}
