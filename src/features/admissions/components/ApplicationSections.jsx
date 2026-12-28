import { createContext, useContext } from 'react';
import { Controller, get, useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { GraduationCap, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Checkbox, DatePicker, Field, Input, Select, Textarea } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { GENDERS, QUALIFICATION_LEVELS, RELATIONS, blankQualification, formatCnic } from '../schemas';

/**
 * The application form's sections — shared by the online wizard (P-04 /apply) and the walk-in form (A-305), so both
 * channels collect exactly the same record. Each section reads the surrounding react-hook-form via useFormContext.
 */

/** 'split' = label column + fields (full-page admin form); 'stacked' = heading above fields (the narrower public wizard). */
const SectionLayout = createContext('split');
export const SectionLayoutProvider = SectionLayout.Provider;

export function FormSection({ title, description, children, className }) {
  const split = useContext(SectionLayout) === 'split';
  return (
    <section className={cn('grid gap-x-10 gap-y-5 border-b border-ink-100 py-7 first:pt-0 last:border-0 last:pb-0', split && 'lg:grid-cols-[220px_1fr]', className)}>
      <div>
        <h3 className="text-[15px] font-semibold text-ink-900">{title}</h3>
        {description && <p className="mt-1 text-[13px] leading-5 text-ink-500">{description}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const errorOf = (errors, name) => get(errors, name)?.message;

export function TextField({ name, label, required, className, helper, transform, type, inputProps, ...props }) {
  const { register, control, formState: { errors } } = useFormContext();
  const registered = type === 'date' ? null : register(name);
  return (
    <Field label={label} required={required} error={errorOf(errors, name)} helper={helper} className={className}>
      {(field) => type === 'date' ? (
        <Controller control={control} name={name} render={({ field: date }) => (
          <DatePicker id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} name={date.name} ref={date.ref} onBlur={date.onBlur} value={date.value ?? ''} onChange={date.onChange} {...props} />
        )} />
      ) : (
        <Input id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} {...props} {...inputProps} {...registered}
          onChange={transform ? (event) => { event.target.value = transform(event.target.value); registered.onChange(event); } : registered.onChange} />
      )}
    </Field>
  );
}

export function SelectField({ name, label, required, className, placeholder = 'Select…', options, helper }) {
  const { control, formState: { errors } } = useFormContext();
  return (
    <Field label={label} required={required} error={errorOf(errors, name)} helper={helper} className={className}>
      {(field) => (
        <Controller control={control} name={name} render={({ field: control }) => (
          <Select id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} value={String(control.value ?? '')}
            onValueChange={control.onChange} onBlur={control.onBlur} name={control.name}>
            <option value="">{placeholder}</option>
            {options.map((option) => <option key={option.value} value={String(option.value)} disabled={option.disabled}>{option.label}</option>)}
          </Select>
        )} />
      )}
    </Field>
  );
}

/** `locked`: names of fields the applicant may read but not change (AD18). */
export function PersonalSection({ locked = [] }) {
  const { register } = useFormContext();
  const fixed = (name) => (locked.includes(name) ? { readOnly: true, tabIndex: -1, className: 'bg-ink-50 text-ink-600' } : {});
  return (
    <FormSection title="Applicant">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="personal.fullName" label="Full name" required autoComplete="name" className="sm:col-span-2" />
        <TextField name="personal.cnic" label="CNIC / B-form" required inputMode="numeric" placeholder="00000-0000000-0" transform={formatCnic} inputProps={fixed('cnic')} />
        <TextField name="personal.dateOfBirth" label="Date of birth" required type="date" aroundYear={new Date().getFullYear() - 18} />
        <SelectField name="personal.gender" label="Gender" required options={GENDERS} placeholder="Choose" />
        <TextField name="personal.city" label="City" required autoComplete="address-level2" />
        <TextField name="personal.email" label="Email" required type="email" autoComplete="email" inputProps={fixed('email')} />
        <TextField name="personal.phone" label="Mobile number" required type="tel" autoComplete="tel" placeholder="0300-1234567" />
        <AddressField />
        <Checkbox className="sm:col-span-2" label="I am an international / overseas applicant" {...register('isInternational')} />
      </div>
    </FormSection>
  );
}

function AddressField() {
  const { register, formState: { errors } } = useFormContext();
  return (
    <Field label="Postal address" required error={errorOf(errors, 'personal.address')} className="sm:col-span-2">
      {(field) => <Textarea id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} rows={2} autoComplete="street-address" {...register('personal.address')} />}
    </Field>
  );
}

export function GuardianSection() {
  return (
    <FormSection title="Guardian">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="guardian.name" label="Guardian name" required />
        <SelectField name="guardian.relation" label="Relation" required options={RELATIONS.map((relation) => ({ value: relation, label: relation }))} placeholder="Choose" />
        <TextField name="guardian.phone" label="Guardian phone" required type="tel" placeholder="0300-1234567" />
        <TextField name="guardian.occupation" label="Occupation" />
      </div>
    </FormSection>
  );
}

function Percent({ index }) {
  const [total, obtained] = useWatch({ name: [`qualifications.${index}.totalMarks`, `qualifications.${index}.obtainedMarks`] });
  const percent = Number(total) > 0 && obtained !== '' ? (Number(obtained) / Number(total)) * 100 : null;
  return (
    <div className="flex h-9 items-center justify-center rounded-md bg-ink-50 px-3 text-sm font-semibold tabular-nums text-ink-800" aria-live="polite">
      {percent === null || Number.isNaN(percent) ? '—' : `${percent.toFixed(2)}%`}
    </div>
  );
}

export function AcademicsSection() {
  const { control, formState: { errors } } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name: 'qualifications' });
  return (
    <FormSection title="Academic record">
      <div className="space-y-4">
        {fields.map((row, index) => (
          <div key={row.id} className="rounded-xl border border-ink-200 p-4">
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-[13px] font-semibold text-ink-800"><GraduationCap className="size-4 text-brand-600" aria-hidden="true" />Qualification {index + 1}</span>
              {fields.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => remove(index)}><Trash2 aria-hidden="true" />Remove</Button>}
            </div>
            <div className="grid gap-4 sm:grid-cols-6">
              <SelectField name={`qualifications.${index}.level`} label="Level" required options={QUALIFICATION_LEVELS} className="sm:col-span-2" />
              <TextField name={`qualifications.${index}.boardUniversity`} label="Board / university" required placeholder="BISE Lahore" className="sm:col-span-2" />
              <TextField name={`qualifications.${index}.passingYear`} label="Passing year" required inputMode="numeric" placeholder="2025" className="sm:col-span-1" />
              <TextField name={`qualifications.${index}.rollNo`} label="Roll no." className="sm:col-span-1" />
              <TextField name={`qualifications.${index}.institution`} label="Institution" required className="sm:col-span-3" />
              <TextField name={`qualifications.${index}.totalMarks`} label="Total" required inputMode="decimal" />
              <TextField name={`qualifications.${index}.obtainedMarks`} label="Obtained" required inputMode="decimal" />
              <div className="flex flex-col gap-1.5"><span className="text-[13px] font-medium text-ink-700">Percent</span><Percent index={index} /></div>
            </div>
          </div>
        ))}
        {errorOf(errors, 'qualifications') && <p className="text-[13px] text-danger-700" role="alert">{errorOf(errors, 'qualifications')}</p>}
        {fields.length < 4 && (
          <Button type="button" variant="secondary" size="sm" onClick={() => append(blankQualification(fields.length === 2 ? 'bachelor' : ''))}><Plus aria-hidden="true" />Add qualification</Button>
        )}
      </div>
    </FormSection>
  );
}

export function PreferencesSection({ options }) {
  const { control, formState: { errors } } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name: 'preferences' });
  const chosen = useWatch({ name: 'preferences' }) ?? [];
  const programs = options?.programs ?? [];
  const quotas = (options?.quotas ?? []).map((quota) => ({ value: quota.id, label: quota.name }));
  return (
    <FormSection title="Programme preferences">
      <ol className="space-y-3">
        {fields.map((row, index) => {
          const selected = programs.find((program) => String(program.cycleProgramId) === String(chosen[index]?.cycleProgramId));
          const taken = new Set(chosen.filter((_, other) => other !== index).map((preference) => String(preference.cycleProgramId)));
          return (
            <li key={row.id} className="grid gap-4 rounded-xl border border-ink-200 p-4 sm:grid-cols-[32px_1fr_200px_auto] sm:items-start">
              <span className="flex size-8 items-center justify-center rounded-full bg-brand-50 text-[13px] font-semibold text-brand-700 sm:mt-6">{index + 1}</span>
              <div className="min-w-0">
                <SelectField name={`preferences.${index}.cycleProgramId`} label={index === 0 ? 'First choice' : `Choice ${index + 1}`} required placeholder="Choose a programme"
                  options={programs.map((program) => ({ value: program.cycleProgramId, label: `${program.name} (${program.code})`, disabled: taken.has(String(program.cycleProgramId)) }))} />
                {selected && (
                  <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-ink-500">
                    <span>{selected.departmentName}</span><span aria-hidden="true">·</span><span>{formatNumber(selected.totalSeats)} seats</span>
                    {selected.requiresTest && <Badge intent="neutral">Entry test</Badge>}
                    {selected.requiresInterview && <Badge intent="neutral">Interview</Badge>}
                  </p>
                )}
              </div>
              <SelectField name={`preferences.${index}.quotaTypeId`} label="Quota" required options={quotas} placeholder="Choose" />
              <div className="sm:mt-6">{fields.length > 1 && <Button type="button" variant="ghost" size="icon-md" aria-label={`Remove choice ${index + 1}`} onClick={() => remove(index)}><Trash2 aria-hidden="true" /></Button>}</div>
            </li>
          );
        })}
      </ol>
      {errorOf(errors, 'preferences') && <p className="mt-2 text-[13px] text-danger-700" role="alert">{errorOf(errors, 'preferences')}</p>}
      {fields.length < 3 && <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={() => append({ cycleProgramId: '', quotaTypeId: quotas[0]?.value ?? '' })}><Plus aria-hidden="true" />Add another choice</Button>}
    </FormSection>
  );
}

/** Read-only summary used on the review step and before saving a walk-in. */
export function ApplicationSummary({ values, options }) {
  const programs = new Map((options?.programs ?? []).map((program) => [String(program.cycleProgramId), program]));
  const quotas = new Map((options?.quotas ?? []).map((quota) => [String(quota.id), quota.name]));
  const levels = new Map(QUALIFICATION_LEVELS.map((level) => [level.value, level.label]));
  const rows = [
    ['Applicant', `${values.personal.fullName} · ${values.personal.cnic}`],
    ['Contact', `${values.personal.email} · ${values.personal.phone}`],
    ['Address', `${values.personal.address}, ${values.personal.city}`],
    ['Guardian', `${values.guardian.name} (${values.guardian.relation}) · ${values.guardian.phone}`],
  ];
  return (
    <div className="space-y-6">
      <dl className="divide-y divide-ink-100 rounded-xl border border-ink-200">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 px-4 py-3 sm:grid-cols-[140px_1fr]"><dt className="text-[13px] text-ink-500">{label}</dt><dd className="text-sm text-ink-900">{value}</dd></div>
        ))}
      </dl>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-ink-200 p-4">
          <p className="text-[13px] font-semibold text-ink-800">Qualifications</p>
          <ul className="mt-3 space-y-2">
            {values.qualifications.map((row, index) => (
              <li key={index} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-ink-700">{levels.get(row.level) ?? row.level} <span className="text-ink-400">· {row.boardUniversity} {row.passingYear}</span></span>
                <span className="font-semibold tabular-nums text-ink-900">{Number(row.totalMarks) > 0 ? `${((Number(row.obtainedMarks) / Number(row.totalMarks)) * 100).toFixed(2)}%` : '—'}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-ink-200 p-4">
          <p className="text-[13px] font-semibold text-ink-800">Preferences</p>
          <ol className="mt-3 space-y-2">
            {values.preferences.map((row, index) => (
              <li key={index} className="flex items-baseline gap-3 text-sm">
                <span className="text-xs font-semibold tabular-nums text-brand-700">{index + 1}</span>
                <span className="min-w-0 flex-1 truncate text-ink-800">{programs.get(String(row.cycleProgramId))?.name ?? '—'}</span>
                <span className="text-xs text-ink-500">{quotas.get(String(row.quotaTypeId))}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
