import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import { Button, Checkbox, Drawer, Field, Input, Select, Textarea } from '@/shared/ui';
import { FormSection } from '@/shared/ui/FormSection';
import { humanize } from '@/shared/lib/format';
import { changeStatus, overrideStanding, placeHold, updateStudent } from '../api';
import { useStudentLookups, useStudentMutation } from '../queries';
import { ActionDialog, ChipChoice, HOLD_BLOCKS, HOLD_TYPES, TRANSITIONS, today } from './StudentUi';

const RELATIONS = ['father', 'mother', 'guardian', 'spouse', 'sibling', 'other'];
const fail = (error) => toast.error(error.message);
const addressText = (address) => (address && typeof address === 'object' ? address.current ?? Object.values(address).filter(Boolean).join(', ') : address ?? '');

/** A-403 Edit student (ST16): personal, contact and guardians. Programme / batch only via a transfer; status only via ST4. */
export function EditStudentDrawer({ student, open, onOpenChange }) {
  const lookups = useStudentLookups();
  const save = useStudentMutation(updateStudent);
  const initial = () => ({
    fullName: student.fullName ?? '', fatherName: student.fatherName ?? '', cnic: '', dob: student.dob?.slice(0, 10) ?? '', gender: student.gender ?? '', bloodGroup: student.bloodGroup ?? '',
    phone: student.phone ?? '', personalEmail: student.personalEmail ?? '', address: addressText(student.address), batchSectionId: student.batchSectionId ? String(student.batchSectionId) : '',
    guardians: (student.guardians ?? []).map((guardian) => ({ ...guardian, phone: guardian.phone ?? '', email: guardian.email ?? '', occupation: guardian.occupation ?? '' })),
  });
  const [form, setForm] = useState(initial);
  useEffect(() => { if (open) setForm(initial()); }, [open, student.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (patch) => setForm((current) => ({ ...current, ...patch }));
  const setGuardian = (index, patch) => set({ guardians: form.guardians.map((guardian, at) => (at === index ? { ...guardian, ...patch } : guardian)) });
  const sections = (lookups.data?.sections ?? []).filter((section) => Number(section.batchId) === Number(student.batchId));

  const submit = () => {
    const body = {
      id: student.id, version: student.version, fullName: form.fullName, fatherName: form.fatherName, dob: form.dob || null, gender: form.gender || null, bloodGroup: form.bloodGroup || null,
      phone: form.phone || null, personalEmail: form.personalEmail || null, address: form.address || null, batchSectionId: form.batchSectionId ? Number(form.batchSectionId) : null,
      guardians: form.guardians.map(({ id, fullName, relation, phone, email, occupation, isPrimary, isEmergencyContact }) => ({ id, fullName, relation, phone: phone || null, email: email || null, occupation: occupation || null, isPrimary: Boolean(isPrimary), isEmergencyContact: Boolean(isEmergencyContact) })),
    };
    if (form.cnic) body.cnic = form.cnic;
    save.mutate(body, { onSuccess: () => { toast.success('Student record saved'); onOpenChange(false); }, onError: fail });
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} title={`Edit ${student.fullName}`} description="Programme and batch change only through a transfer; status only through Change status." dirty
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button loading={save.isPending} disabled={form.fullName.trim().length < 2 || form.fatherName.trim().length < 2} onClick={submit}>Save changes</Button></>}>
      <div className="space-y-6">
        <FormSection title="Personal">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" required>{(field) => <Input id={field.id} value={form.fullName} onChange={(event) => set({ fullName: event.target.value })} />}</Field>
            <Field label="Father’s name" required>{(field) => <Input id={field.id} value={form.fatherName} onChange={(event) => set({ fatherName: event.target.value })} />}</Field>
            <Field label="CNIC / B-form" helper={student.cnicMasked ? `On record: ${student.cnicMasked}. Leave blank to keep it.` : 'Not on record'}>{(field) => <Input id={field.id} value={form.cnic} placeholder="35202-1234567-1" onChange={(event) => set({ cnic: event.target.value })} />}</Field>
            <Field label="Date of birth">{(field) => <Input id={field.id} type="date" value={form.dob} onChange={(event) => set({ dob: event.target.value })} />}</Field>
            <Field label="Gender">{(field) => <Select id={field.id} value={form.gender} onChange={(event) => set({ gender: event.target.value })}><option value="">Not stated</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></Select>}</Field>
            <Field label="Blood group">{(field) => <Select id={field.id} value={form.bloodGroup} onChange={(event) => set({ bloodGroup: event.target.value })}><option value="">Unknown</option>{['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => <option key={group}>{group}</option>)}</Select>}</Field>
          </div>
        </FormSection>
        <FormSection title="Contact and section">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mobile">{(field) => <Input id={field.id} value={form.phone} onChange={(event) => set({ phone: event.target.value })} />}</Field>
            <Field label="Personal email">{(field) => <Input id={field.id} type="email" value={form.personalEmail} onChange={(event) => set({ personalEmail: event.target.value })} />}</Field>
            <Field label="Address" className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={2} value={form.address} onChange={(event) => set({ address: event.target.value })} />}</Field>
            <Field label="Section" helper={student.batchCode ? `Sections of ${student.batchCode}` : 'Assign a batch through a transfer first'}>{(field) => <Select id={field.id} value={form.batchSectionId} disabled={!sections.length} onChange={(event) => set({ batchSectionId: event.target.value })}><option value="">None</option>{sections.map((section) => <option key={section.id} value={String(section.id)}>{section.code}</option>)}</Select>}</Field>
          </div>
        </FormSection>
        <FormSection title="Guardians" description="The primary guardian receives notices; the emergency contact is printed on the ID card.">
          {form.guardians.map((guardian, index) => (
            <div key={guardian.id ?? `new-${index}`} className="grid gap-3 rounded-lg border border-ink-200 p-3 sm:grid-cols-2">
              <Field label="Name" required>{(field) => <Input id={field.id} value={guardian.fullName} onChange={(event) => setGuardian(index, { fullName: event.target.value })} />}</Field>
              <Field label="Relation">{(field) => <Select id={field.id} value={guardian.relation} onChange={(event) => setGuardian(index, { relation: event.target.value })}>{RELATIONS.map((relation) => <option key={relation} value={relation}>{humanize(relation)}</option>)}</Select>}</Field>
              <Field label="Mobile">{(field) => <Input id={field.id} value={guardian.phone} onChange={(event) => setGuardian(index, { phone: event.target.value })} />}</Field>
              <Field label="Occupation">{(field) => <Input id={field.id} value={guardian.occupation} onChange={(event) => setGuardian(index, { occupation: event.target.value })} />}</Field>
              <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                <Checkbox checked={Boolean(guardian.isPrimary)} onChange={(event) => set({ guardians: form.guardians.map((item, at) => ({ ...item, isPrimary: at === index ? event.target.checked : event.target.checked ? false : item.isPrimary })) })} label="Primary" />
                <Checkbox checked={Boolean(guardian.isEmergencyContact)} onChange={(event) => setGuardian(index, { isEmergencyContact: event.target.checked })} label="Emergency contact" />
                <Button variant="ghost" size="sm" className="ml-auto" onClick={() => set({ guardians: form.guardians.filter((_, at) => at !== index) })}><Trash2 className="size-4" />Remove</Button>
              </div>
            </div>
          ))}
          {form.guardians.length < 5 && <Button variant="secondary" size="sm" onClick={() => set({ guardians: [...form.guardians, { fullName: '', relation: 'guardian', phone: '', email: '', occupation: '', isPrimary: form.guardians.length === 0, isEmergencyContact: form.guardians.length === 0 }] })}><Plus className="size-4" />Add guardian</Button>}
        </FormSection>
      </div>
    </Drawer>
  );
}

/** ST4 Change status — only the transitions the rules allow; a reason is always recorded. */
export function StatusDialog({ student, open, onOpenChange }) {
  const options = TRANSITIONS[student.status] ?? [];
  const [toStatus, setToStatus] = useState('');
  const [reason, setReason] = useState('');
  const [effectiveOn, setEffectiveOn] = useState(today());
  const save = useStudentMutation(changeStatus);
  const close = () => { setToStatus(''); setReason(''); onOpenChange(false); };
  const consequences = {
    withdrawn: 'Current-term courses become W, the seats are freed and a withdrawal clearance opens.',
    dismissed: 'Final. The student loses portal access to registration; only an Academic Council decision can reverse it.',
    suspended: 'The student cannot register while suspended. Prefer a discipline case when it is a penalty.',
    on_leave: 'Use a freeze request when the student asks; this is for the Registrar’s own decision.',
    active: student.status === 'withdrawn' ? 'Readmission — refused if the student has used the maximum duration.' : 'The student returns to normal standing for registration.',
  };
  return (
    <ActionDialog open={open} onOpenChange={(value) => !value && close()} title="Change status" description={`${student.fullName} is ${humanize(student.status).toLowerCase()}.`}
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button variant={['dismissed', 'withdrawn'].includes(toStatus) ? 'danger' : 'primary'} loading={save.isPending} disabled={!toStatus || reason.trim().length < 5}
        onClick={() => save.mutate({ id: student.id, toStatus, reason, effectiveOn }, { onSuccess: () => { toast.success(`Status changed to ${humanize(toStatus).toLowerCase()}`); close(); }, onError: fail })}>Change status</Button></>}>
      {options.length === 0 ? <p className="text-ink-600">A {humanize(student.status).toLowerCase()} record cannot change status.</p> : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="New status" required>{(field) => <Select id={field.id} value={toStatus} onChange={(event) => setToStatus(event.target.value)}><option value="">Choose…</option>{options.map((option) => <option key={option} value={option}>{humanize(option)}</option>)}</Select>}</Field>
          <Field label="Effective on">{(field) => <Input id={field.id} type="date" value={effectiveOn} onChange={(event) => setEffectiveOn(event.target.value)} />}</Field>
          {toStatus && <p className="rounded-lg bg-ink-50 px-3 py-2 text-[13px] text-ink-700 sm:col-span-2">{consequences[toStatus]}</p>}
          <Field label="Reason" required className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Recorded in the status history" />}</Field>
        </div>
      )}
    </ActionDialog>
  );
}

/** ST11 Place hold. `student` may be preset (A-402) or chosen (A-406, via `picker`). */
export function HoldDialog({ student, open, onOpenChange, picker }) {
  const [chosen, setChosen] = useState(null);
  const [form, setForm] = useState({ holdType: 'ACADEMIC', blocks: ['registration'], reason: '' });
  const save = useStudentMutation(placeHold);
  const target = student ?? chosen;
  const close = () => { setChosen(null); setForm({ holdType: 'ACADEMIC', blocks: ['registration'], reason: '' }); onOpenChange(false); };
  return (
    <ActionDialog open={open} onOpenChange={(value) => !value && close()} title="Place hold" description="A hold blocks the chosen services until it is released. Finance holds are placed and released by Finance automatically."
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button loading={save.isPending} disabled={!target || !form.blocks.length || form.reason.trim().length < 3}
        onClick={() => save.mutate({ id: target.id, ...form }, { onSuccess: () => { toast.success('Hold placed'); close(); }, onError: fail })}>Place hold</Button></>}>
      <div className="space-y-4">
        {!student && picker?.(chosen, setChosen)}
        <Field label="Type" required>{(field) => <Select id={field.id} value={form.holdType} onChange={(event) => setForm({ ...form, holdType: event.target.value })}>{HOLD_TYPES.map((type) => <option key={type} value={type}>{humanize(type.toLowerCase())}</option>)}</Select>}</Field>
        <div><p className="mb-1.5 text-[13px] font-medium text-ink-700">Blocks</p><ChipChoice label="Blocks" options={HOLD_BLOCKS} value={form.blocks} onChange={(blocks) => setForm({ ...form, blocks })} /></div>
        <Field label="Reason" required>{(field) => <Textarea id={field.id} rows={3} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} />}</Field>
      </div>
    </ActionDialog>
  );
}

/** ST5 Registrar override of a probation / dismissal recommendation. */
export function StandingDialog({ student, open, onOpenChange }) {
  const [standing, setStanding] = useState('probation');
  const [note, setNote] = useState('');
  const save = useStudentMutation(overrideStanding);
  const close = () => { setNote(''); onOpenChange(false); };
  return (
    <ActionDialog open={open} onOpenChange={(value) => !value && close()} title="Decide academic standing" description={`Results recommend ${humanize(student.academicStanding).toLowerCase()}. Dismiss through Change status, or keep the student with a recorded reason.`}
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button loading={save.isPending} disabled={note.trim().length < 10} onClick={() => save.mutate({ id: student.id, standing, note }, { onSuccess: () => { toast.success('Standing updated'); close(); }, onError: fail })}>Save decision</Button></>}>
      <div className="grid gap-4">
        <Field label="Standing" required>{(field) => <Select id={field.id} value={standing} onChange={(event) => setStanding(event.target.value)}><option value="probation">Keep on probation (one more term)</option><option value="good">Good standing</option></Select>}</Field>
        <Field label="Committee decision" required>{(field) => <Textarea id={field.id} rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder="At least 10 characters" />}</Field>
      </div>
    </ActionDialog>
  );
}
