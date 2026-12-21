import { useEffect, useState } from 'react';
import { FormProvider, useFieldArray, useForm, useFormContext, useWatch } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Check, Info, Plus, Trash2 } from 'lucide-react';
import { useEmployee, useHrLookups, useHrMutation } from '@/features/hr/queries';
import { createEmployee, updateEmployee } from '@/features/hr/api';
import { FormSection, SelectField, TextField } from '@/features/admissions/components/ApplicationSections';
import { formatCnic } from '@/features/admissions/schemas';
import { rupees, today, typeLabel } from '@/features/hr/components/HrUi';
import { Button, Checkbox, FormBar, QueryState, Skeleton } from '@/shared/ui';
import { applyServerErrors, zodResolver } from '@/shared/lib/forms';
import { cn } from '@/shared/lib/cn';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const text = (label, min = 1, max = 150) => z.string().trim().min(min, `${label} is required`).max(max);
const optional = (max = 300) => z.string().trim().max(max).optional().or(z.literal(''));
const idField = (label) => z.coerce.number({ invalid_type_error: `Choose a ${label}` }).int().positive(`Choose a ${label}`);
const optionalId = z.union([z.literal(''), z.coerce.number().int().positive()]).optional();

const base = {
  fullName: text('Full name', 3), fatherName: text('Father’s name', 3),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose the date of birth').refine((value) => value < `${new Date().getFullYear() - 17}`, 'An employee must be at least 18'),
  gender: z.enum(['male', 'female', 'other'], { errorMap: () => ({ message: 'Choose gender' }) }), maritalStatus: z.union([z.literal(''), z.enum(['single', 'married', 'widowed', 'divorced'])]).optional(),
  phone: z.string().trim().regex(/^[+0-9][0-9 -]{9,18}$/, 'Enter a full phone number, e.g. 0300-1234567'), personalEmail: z.string().trim().email('Enter a valid email'),
  address: optional(300), departmentId: idField('department'), designationId: idField('designation'),
  employmentType: z.enum(['permanent', 'contract', 'visiting', 'tenure_track', 'daily_wage'], { errorMap: () => ({ message: 'Choose the employment type' }) }),
  reportingToEmployeeId: optionalId, officeRoomId: optionalId, bankName: optional(100),
  bankIban: z.string().trim().toUpperCase().regex(/^(PK\d{2}[A-Z]{4}\d{16})?$/, 'IBAN looks like PK36SCBL0000001123456702').optional(),
  payScaleId: optionalId, payStage: z.union([z.literal(''), z.coerce.number().int().min(0).max(40)]).optional(),
};
const createSchema = z.object({
  ...base,
  cnic: z.string().regex(/^\d{5}-\d{7}-\d$/, 'Use the format 35202-1234567-1'),
  joiningDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose the joining date'),
  qualifications: z.array(z.object({ degree: text('Degree', 2), institution: text('Institution', 2, 180), year: z.union([z.literal(''), z.coerce.number().int().min(1950).max(2100)]).optional(), result: optional(40), hecAttested: z.boolean().optional() })).max(10),
  experiences: z.array(z.object({ employer: text('Employer', 2, 180), title: text('Job title', 2, 120), startsOn: optional(10), endsOn: optional(10) })).max(15),
});
const editSchema = z.object(base);
const clean = (values) => Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value === '' ? null : value]));

const STEPS = [
  { id: 'emp-personal', label: 'Personal', fields: ['fullName', 'fatherName', 'cnic', 'dob', 'gender', 'phone', 'personalEmail'] },
  { id: 'emp-job', label: 'Job', fields: ['departmentId', 'designationId', 'employmentType', 'joiningDate'] },
  { id: 'emp-qualifications', label: 'Qualifications', create: true, done: (v) => (v.qualifications ?? []).length > 0 && v.qualifications.every((q) => q.degree && q.institution) },
  { id: 'emp-experience', label: 'Experience', create: true, done: () => true },
  { id: 'emp-pay', label: 'Bank & pay', done: (v) => Boolean(v.payScaleId) },
];

/** A-703 New employee (and the edit form of A-704) — docs/13 §11.0, design ref 03 / walk-in step rail. */
export default function HrEmployeeFormPage() {
  const { id } = useParams();
  useDocumentTitle(id ? 'Edit employee' : 'New employee');
  const lookups = useHrLookups();
  const employee = useEmployee(id);
  if (id) {
    return <QueryState query={employee} loading={<Skeleton className="h-[520px] rounded-xl" />}>{(record) => (lookups.data ? <EmployeeForm lookups={lookups.data} record={record} /> : <Skeleton className="h-[520px] rounded-xl" />)}</QueryState>;
  }
  return <QueryState query={lookups} loading={<Skeleton className="h-[520px] rounded-xl" />}>{(data) => <EmployeeForm lookups={data} />}</QueryState>;
}

function EmployeeForm({ lookups, record }) {
  const navigate = useNavigate();
  const editing = Boolean(record);
  const save = useHrMutation(editing ? (body) => updateEmployee(record.id, body) : createEmployee);
  const form = useForm({
    resolver: zodResolver(editing ? editSchema : createSchema),
    mode: 'onTouched',
    defaultValues: editing ? {
      fullName: record.fullName, fatherName: record.fatherName ?? '', dob: record.dob ?? '', gender: record.gender ?? '', maritalStatus: record.maritalStatus ?? '',
      phone: record.phone ?? '', personalEmail: record.personalEmail ?? '', address: record.address ?? '', departmentId: record.departmentId, designationId: record.designationId,
      employmentType: record.employmentType, reportingToEmployeeId: record.reportingToEmployeeId ?? '', officeRoomId: record.officeRoomId ?? '',
      bankName: record.bankName ?? '', bankIban: record.bankIban ?? '', payScaleId: record.payScaleId ?? '', payStage: record.payStage ?? '',
    } : {
      fullName: '', fatherName: '', cnic: '', dob: '', gender: '', maritalStatus: '', phone: '', personalEmail: '', address: '',
      departmentId: '', designationId: '', employmentType: '', joiningDate: today(), reportingToEmployeeId: '', officeRoomId: '',
      qualifications: [{ degree: '', institution: '', year: '', result: '', hecAttested: false }], experiences: [], bankName: '', bankIban: '', payScaleId: '', payStage: 0,
    },
  });
  const submit = form.handleSubmit((values) => {
    const body = clean(values);
    if (body.qualifications) body.qualifications = body.qualifications.map(clean);
    if (body.experiences) body.experiences = body.experiences.map(clean);
    if (editing) body.version = record.version;
    save.mutate(body, {
      onSuccess: (saved) => {
        toast.success(editing ? 'Employee updated' : `Employee ${saved.employeeNo} created`, { description: editing ? undefined : 'Next: complete the joining checklist, then activate the portal account.' });
        navigate(`/admin/hr/employees/${saved.id}`);
      },
      onError: (error) => { applyServerErrors(error, form.setError); toast.error(error.message); },
    });
  }, () => {
    toast.error('Please complete the highlighted fields.');
    requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  });
  const steps = STEPS.filter((step) => !(editing && step.create));
  const back = editing ? `/admin/hr/employees/${record.id}` : '/admin/hr/employees';

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); submit(); } }}>
        <FormBar title={editing ? `Edit ${record.fullName}` : 'New employee'} backTo={back} unsaved={form.formState.isDirty}
          description={editing ? `${record.employeeNo} · CNIC ${record.cnicMasked ?? '—'}` : 'Creates the personal file in onboarding. The portal account opens after the joining checklist.'}>
          <Button asChild variant="secondary"><Link to={back}>Cancel</Link></Button>
          <Button type="submit" loading={save.isPending}>{editing ? 'Save changes' : 'Create employee'}</Button>
        </FormBar>
        <div className="mx-auto grid max-w-[1180px] gap-6 lg:grid-cols-[232px_minmax(0,1fr)]">
          <StepRail steps={steps} />
          <div className="rounded-xl border border-ink-200 bg-white px-6 py-7 shadow-xs sm:px-8">
            <div id="emp-personal" className="scroll-mt-48"><PersonalSection editing={editing} /></div>
            <div id="emp-job" className="scroll-mt-48"><JobSection lookups={lookups} editing={editing} record={record} /></div>
            {!editing && <div id="emp-qualifications" className="scroll-mt-48"><QualificationsSection /></div>}
            {!editing && <div id="emp-experience" className="scroll-mt-48"><ExperienceSection /></div>}
            <div id="emp-pay" className="scroll-mt-48"><PaySection lookups={lookups} /></div>
          </div>
        </div>
      </form>
    </FormProvider>
  );
}

function StepRail({ steps }) {
  const values = useWatch();
  const { formState: { errors } } = useFormContext();
  const [active, setActive] = useState(steps[0].id);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: '-200px 0px -55% 0px' });
    steps.forEach((step) => { const node = document.getElementById(step.id); if (node) observer.observe(node); });
    return () => observer.disconnect();
  }, [steps]);
  const isDone = (step) => (step.done ? step.done(values) : step.fields.every((key) => String(values[key] ?? '').trim() && !errors[key]));
  const doneCount = steps.filter(isDone).length;
  return (
    <aside className="hidden lg:block">
      <div className="sticky top-48 space-y-3">
        <nav aria-label="Form sections" className="rounded-xl border border-ink-200 bg-white p-2 shadow-xs">
          <p className="px-3 pb-2 pt-2 text-[12px] font-medium text-ink-500">{doneCount} of {steps.length} sections complete</p>
          <ol className="space-y-0.5">
            {steps.map((step, index) => {
              const done = isDone(step);
              const current = active === step.id;
              return (
                <li key={step.id}>
                  <button type="button" onClick={() => document.getElementById(step.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} aria-current={current ? 'step' : undefined}
                    className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13.5px] transition-colors', current ? 'bg-brand-50 font-medium text-brand-700' : 'text-ink-700 hover:bg-ink-50')}>
                    <span className={cn('w-4 text-right text-[12px] tabular-nums', current ? 'text-brand-600' : 'text-ink-400')}>{index + 1}</span>
                    <span className="flex-1">{step.label}</span>
                    <span className={cn('flex size-[18px] items-center justify-center rounded-full border', done ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-300 bg-white')} aria-label={done ? 'Complete' : 'Not complete'}>
                      {done && <Check className="size-3" strokeWidth={3} aria-hidden="true" />}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
        <div className="flex items-start gap-3 rounded-xl border border-ink-200 bg-white px-4 py-3.5 shadow-xs">
          <Info className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden="true" />
          <p className="text-[12.5px] leading-5 text-ink-600">The CNIC is stored encrypted and shown masked. Faculty status follows the designation’s category.</p>
        </div>
      </div>
    </aside>
  );
}

function PersonalSection({ editing }) {
  return (
    <FormSection title="Personal" description="As on the CNIC. The CNIC cannot be changed after the record is created.">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="fullName" label="Full name" required autoComplete="off" helper="With title, e.g. Dr. Hina Javed" />
        <TextField name="fatherName" label="Father’s name" required />
        {!editing && <TextField name="cnic" label="CNIC" required placeholder="35202-1234567-1" inputMode="numeric" transform={formatCnic} />}
        <TextField name="dob" label="Date of birth" required type="date" />
        <SelectField name="gender" label="Gender" required options={[{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }, { value: 'other', label: 'Other' }]} placeholder="Choose" />
        <SelectField name="maritalStatus" label="Marital status" options={['single', 'married', 'widowed', 'divorced'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} placeholder="Not recorded" />
        <TextField name="phone" label="Mobile" required placeholder="0300-1234567" />
        <TextField name="personalEmail" label="Email" required type="email" helper="The portal sign-in is sent here on activation" />
        <TextField name="address" label="Address" className="sm:col-span-2" />
      </div>
    </FormSection>
  );
}

function JobSection({ lookups, editing, record }) {
  const designationId = useWatch({ name: 'designationId' });
  const designation = lookups.designations.find((row) => String(row.id) === String(designationId));
  return (
    <FormSection title="Job" description="Department, cadre and terms of appointment. Teaching designations make the employee faculty.">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="departmentId" label="Department / office" required options={lookups.departments.map((row) => ({ value: row.id, label: `${row.code} · ${row.name}` }))} placeholder="Choose" />
        <SelectField name="designationId" label="Designation" required options={lookups.designations.filter((row) => row.status === 'active').map((row) => ({ value: row.id, label: `${row.title}${row.bpsGrade ? ` (${row.bpsGrade})` : ''}` }))} placeholder="Choose"
          helper={designation ? `${designation.category === 'teaching' ? 'Faculty' : 'Staff'}${designation.maxCreditHours ? ` · up to ${designation.maxCreditHours} credit hours a term` : ''}${designation.minQualification ? ` · ${designation.minQualification}` : ''}` : undefined} />
        <SelectField name="employmentType" label="Employment type" required options={['permanent', 'tenure_track', 'contract', 'visiting', 'daily_wage'].map((value) => ({ value, label: typeLabel(value) }))} placeholder="Choose" />
        {!editing && <TextField name="joiningDate" label="Joining date" required type="date" />}
        <SelectField name="reportingToEmployeeId" label="Reports to" options={lookups.employees.filter((row) => row.id !== record?.id).map((row) => ({ value: row.id, label: `${row.fullName} · ${row.designationTitle}` }))} placeholder="Not set" />
        <SelectField name="officeRoomId" label="Office" options={lookups.rooms.map((row) => ({ value: row.id, label: row.name ? `${row.code} · ${row.name}` : row.code }))} placeholder="Not assigned" />
      </div>
    </FormSection>
  );
}

function QualificationsSection() {
  const { control, register } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name: 'qualifications' });
  return (
    <FormSection title="Qualifications" description="Highest first. Tick HEC attested once the degree attestation has been seen.">
      <div className="space-y-4">
        {fields.map((row, index) => (
          <div key={row.id} className="rounded-xl border border-ink-200 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField name={`qualifications.${index}.degree`} label="Degree" required placeholder="PhD Computer Science" />
              <TextField name={`qualifications.${index}.institution`} label="Institution" required placeholder="LUMS" />
              <TextField name={`qualifications.${index}.year`} label="Year" inputMode="numeric" />
              <TextField name={`qualifications.${index}.result`} label="Result" placeholder="3.6 CGPA" />
            </div>
            <div className="mt-3 flex items-center justify-between">
              <Checkbox label="HEC attested" {...register(`qualifications.${index}.hecAttested`)} />
              <Button type="button" variant="ghost" size="sm" onClick={() => remove(index)} disabled={fields.length === 1}><Trash2 className="size-4" />Remove</Button>
            </div>
          </div>
        ))}
        <Button type="button" variant="secondary" size="sm" onClick={() => append({ degree: '', institution: '', year: '', result: '', hecAttested: false })} disabled={fields.length >= 10}><Plus className="size-4" />Add qualification</Button>
      </div>
    </FormSection>
  );
}

function ExperienceSection() {
  const { control } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name: 'experiences' });
  return (
    <FormSection title="Experience" description="Previous employment, most recent first. Optional for fresh graduates.">
      <div className="space-y-4">
        {fields.map((row, index) => (
          <div key={row.id} className="rounded-xl border border-ink-200 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField name={`experiences.${index}.employer`} label="Employer" required />
              <TextField name={`experiences.${index}.title`} label="Job title" required />
              <TextField name={`experiences.${index}.startsOn`} label="From" type="date" />
              <TextField name={`experiences.${index}.endsOn`} label="To" type="date" />
            </div>
            <div className="mt-3 flex justify-end"><Button type="button" variant="ghost" size="sm" onClick={() => remove(index)}><Trash2 className="size-4" />Remove</Button></div>
          </div>
        ))}
        {!fields.length && <p className="text-[13px] text-ink-500">No previous employment added.</p>}
        <Button type="button" variant="secondary" size="sm" onClick={() => append({ employer: '', title: '', startsOn: '', endsOn: '' })} disabled={fields.length >= 15}><Plus className="size-4" />Add experience</Button>
      </div>
    </FormSection>
  );
}

function PaySection({ lookups }) {
  const [payScaleId, payStage] = useWatch({ name: ['payScaleId', 'payStage'] });
  const scale = lookups.payScales.find((row) => String(row.id) === String(payScaleId));
  const basic = scale ? Math.min(Number(scale.maxSalary), Number(scale.minSalary) + Number(scale.annualIncrement) * (Number(payStage) || 0)) : null;
  return (
    <FormSection title="Bank & pay" description="Salary is paid to this IBAN. The pay scale and stage give the basic pay; apply the full package from the Pay tab.">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="bankName" label="Bank" placeholder="HBL" />
        <TextField name="bankIban" label="IBAN" placeholder="PK36SCBL0000001123456702" transform={(value) => value.toUpperCase().replace(/\s/g, '')} />
        <SelectField name="payScaleId" label="Pay scale" options={lookups.payScales.map((row) => ({ value: row.id, label: `${row.code} · ${rupees(row.minSalary)} – ${rupees(row.maxSalary)}` }))} placeholder="Not set" />
        <TextField name="payStage" label="Stage (increments)" inputMode="numeric" helper="0 = minimum of the scale" />
      </div>
      {scale && <p className="mt-4 rounded-lg bg-ink-50 px-4 py-3 text-[13px] text-ink-700">Basic pay at {scale.code} stage {Number(payStage) || 0}: <span className="font-semibold text-ink-900">{rupees(basic)}</span> a month (increment {rupees(scale.annualIncrement)}).</p>}
    </FormSection>
  );
}
