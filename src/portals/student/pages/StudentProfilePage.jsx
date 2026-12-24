import { useState } from 'react';
import { toast } from 'sonner';
import { Pencil } from 'lucide-react';
import { updateOwnContact } from '@/features/students/api';
import { useStudentProfile, useStudentSelfMutation } from '@/features/students/queries';
import { ActionDialog, StandingBadge } from '@/features/students/components/StudentUi';
import { StudentAvatar } from '@/features/students/components/StudentPhoto';
import { ownPhotoUrl } from '@/features/students/api';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Badge, Button, Card, DescriptionList, ErrorState, Field, Input, PageHeader, Select, Skeleton, StatusBadge, Textarea } from '@/shared/ui';
import { formatDate, humanize } from '@/shared/lib/format';

const address = (value) => (value && typeof value === 'object' ? value.current ?? Object.values(value).filter(Boolean).join(', ') : value ?? '');

/** S-17 Student profile — docs/14, rule ST18: the student edits only contact details and the emergency contact. */
export default function StudentProfilePage() {
  useDocumentTitle('My profile');
  const query = useStudentProfile();
  const [editing, setEditing] = useState(false);
  if (query.isLoading) return <Skeleton className="h-64" />;
  if (query.error) return <ErrorState error={query.error} onRetry={query.refetch} />;
  const s = query.data;
  return (
    <div>
      <PageHeader title="My profile" description="Your record is kept by the Registrar. You can update your phone, email, address and emergency contact; ask the Registrar to correct anything else."
        actions={<Button onClick={() => setEditing(true)}><Pencil className="size-4" />Update contact details</Button>} />
      <Card className="mt-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4"><StudentAvatar student={s} src={s.hasPhoto ? ownPhotoUrl(s.photoVersion) : null} className="size-16" /><div><h2 className="font-display text-xl font-semibold">{s.fullName}</h2><p className="font-mono text-sm text-ink-500">{s.registrationNo}</p><p className="text-[12.5px] text-ink-500">Your photo is taken by the Registrar’s office for the ID card.</p></div></div>
          <div className="flex gap-2"><StatusBadge status={s.status} /><StandingBadge standing={s.academicStanding} /></div>
        </div>
        <DescriptionList className="mt-5" items={[
          { label: 'Father’s name', value: s.fatherName }, { label: 'CNIC / B-form', value: s.cnicMasked ?? '—' }, { label: 'Date of birth', value: formatDate(s.dob) },
          { label: 'Programme', value: `${s.programCode} · ${s.programName}` }, { label: 'Batch', value: s.batchCode ?? 'Pending' }, { label: 'Semester', value: s.currentSemester || '—' },
          { label: 'CGPA', value: s.resultsHeld ? 'Hidden, results on hold' : Number(s.cgpa).toFixed(2) }, { label: 'Credits earned', value: s.earnedCredits }, { label: 'Intake', value: s.admissionTermCode },
          { label: 'Mobile', value: s.phone ?? '—' }, { label: 'Personal email', value: s.personalEmail ?? '—' }, { label: 'Address', value: address(s.address) || '—' },
        ]} />
      </Card>
      <Card className="mt-5 p-5">
        <h2 className="font-display text-lg font-semibold">Guardians</h2>
        {s.guardians.length ? s.guardians.map((guardian) => (
          <p key={guardian.id} className="mt-2 flex flex-wrap items-center gap-2 text-sm">{guardian.fullName} · {humanize(guardian.relation)} · {guardian.phone ?? 'No phone'}
            {guardian.isPrimary && <Badge intent="brand">Primary</Badge>}{guardian.isEmergencyContact && <Badge intent="warning">Emergency</Badge>}</p>
        )) : <p className="mt-2 text-sm text-ink-500">No guardian on your record yet.</p>}
      </Card>
      {editing && <ContactDialog s={s} onClose={() => setEditing(false)} />}
    </div>
  );
}

function ContactDialog({ s, onClose }) {
  const emergency = s.guardians.find((guardian) => guardian.isEmergencyContact) ?? {};
  const [form, setForm] = useState({ phone: s.phone ?? '', personalEmail: s.personalEmail ?? '', address: address(s.address), name: emergency.fullName ?? '', relation: emergency.relation ?? 'father', emergencyPhone: emergency.phone ?? '' });
  const set = (patch) => setForm((current) => ({ ...current, ...patch }));
  const save = useStudentSelfMutation(updateOwnContact);
  const submit = () => save.mutate({
    phone: form.phone, personalEmail: form.personalEmail, address: form.address,
    emergencyContact: form.name ? { fullName: form.name, relation: form.relation, phone: form.emergencyPhone } : undefined,
  }, { onSuccess: () => { toast.success('Contact details saved'); onClose(); }, onError: (error) => toast.error(error.message) });
  return (
    <ActionDialog open onOpenChange={(value) => !value && onClose()} title="Update contact details"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={!form.phone || !form.personalEmail || form.address.trim().length < 3 || (form.name && !form.emergencyPhone)} onClick={submit}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Mobile" required>{(field) => <Input id={field.id} value={form.phone} placeholder="0300-1234567" onChange={(event) => set({ phone: event.target.value })} />}</Field>
        <Field label="Personal email" required>{(field) => <Input id={field.id} type="email" value={form.personalEmail} onChange={(event) => set({ personalEmail: event.target.value })} />}</Field>
        <Field label="Address" required className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={2} value={form.address} onChange={(event) => set({ address: event.target.value })} />}</Field>
        <p className="text-[13px] font-semibold text-ink-800 sm:col-span-2">Emergency contact</p>
        <Field label="Name">{(field) => <Input id={field.id} value={form.name} onChange={(event) => set({ name: event.target.value })} />}</Field>
        <Field label="Relation">{(field) => <Select id={field.id} value={form.relation} onChange={(event) => set({ relation: event.target.value })}>{['father', 'mother', 'guardian', 'spouse', 'sibling', 'other'].map((relation) => <option key={relation} value={relation}>{humanize(relation)}</option>)}</Select>}</Field>
        <Field label="Mobile">{(field) => <Input id={field.id} value={form.emergencyPhone} placeholder="0300-1234567" onChange={(event) => set({ emergencyPhone: event.target.value })} />}</Field>
      </div>
    </ActionDialog>
  );
}
