import { useEffect, useMemo } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { CheckCircle2, CircleAlert, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { zodResolver, applyServerErrors } from '@/shared/lib/forms';
import { Button, Checkbox, Field, FormSection, Input, Select, Textarea } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { useAdminDegreeLevels, useLookupDepartments } from '../queries';

/**
 * A-204 Programme form (docs/13 §4). The "Fits the degree level" panel runs the same checks as the API
 * (structure rules R4–R6, docs/13 §4.0) while the user types, so a wrong duration or credit load is visible before Save.
 */
export const MAX_CREDITS_PER_SEMESTER = 21;
const MODE_OPTIONS = [{ value: 'morning', label: 'Morning' }, { value: 'evening', label: 'Evening' }, { value: 'weekend', label: 'Weekend' }];

const schema = z.object({
  code: z.string().trim().min(2, 'Use at least 2 characters').max(20).regex(/^[A-Za-z0-9-]+$/, 'Letters, digits and hyphens only'),
  name: z.string().trim().min(3, 'Use at least 3 characters').max(190),
  shortName: z.string().trim().min(1, 'Required').max(40),
  departmentId: z.coerce.number({ message: 'Choose a department' }).positive('Choose a department'),
  degreeLevelId: z.coerce.number({ message: 'Choose a degree level' }).positive('Choose a degree level'),
  mode: z.enum(['morning', 'evening', 'weekend']),
  durationYears: z.coerce.number({ message: 'Enter the duration' }).min(0.5).max(10),
  totalSemesters: z.coerce.number({ message: 'Enter the semesters' }).int().min(1).max(20),
  totalCreditHours: z.coerce.number({ message: 'Enter the credit hours' }).int().min(1).max(999),
  minCgpaGraduation: z.coerce.number().min(1, 'At least 1.00').max(4, 'At most 4.00'),
  summary: z.string().max(300).optional().default(''),
  description: z.string().max(5000).optional().default(''),
  isPublic: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  plos: z.array(z.object({
    id: z.number().optional(),
    code: z.string().trim().min(2, 'e.g. PLO1').max(10),
    statement: z.string().trim().min(10, 'Write the outcome as a full sentence').max(500),
  })).max(20),
}).superRefine((values, context) => {
  const seen = new Set();
  values.plos.forEach((plo, index) => {
    const key = plo.code.toUpperCase();
    if (seen.has(key)) context.addIssue({ code: 'custom', path: ['plos', index, 'code'], message: `${key} is listed twice` });
    seen.add(key);
  });
});

const blank = { code: '', name: '', shortName: '', departmentId: '', degreeLevelId: '', mode: 'morning', durationYears: '', totalSemesters: '', totalCreditHours: '', minCgpaGraduation: 2.0, summary: '', description: '', isPublic: true, isFeatured: false, plos: [] };

const fromProgram = (program) => ({
  code: program.code, name: program.name, shortName: program.shortName ?? '', departmentId: program.departmentId, degreeLevelId: program.degreeLevelId,
  mode: program.mode, durationYears: program.durationYears, totalSemesters: program.totalSemesters, totalCreditHours: program.totalCreditHours,
  minCgpaGraduation: program.minCgpaGraduation ?? 2.0, summary: program.summary ?? '', description: program.description ?? '',
  isPublic: program.isPublic ?? true, isFeatured: program.isFeatured ?? false,
  plos: (program.plos ?? []).map(({ id, code, statement }) => ({ id, code, statement })),
});

/** R4–R6 in the browser — mirrors programs.service.js assertFitsLevel. */
export function levelChecks(level, values) {
  if (!level) return [];
  const years = Number(values.durationYears);
  const semesters = Number(values.totalSemesters);
  const credits = Number(values.totalCreditHours);
  const perSemester = semesters > 0 ? credits / semesters : 0;
  return [
    { key: 'years', ok: years >= level.minYears && years <= level.maxYears, label: `Duration ${level.minYears}–${level.maxYears} years`, value: years ? `${years} yrs` : '—' },
    { key: 'credits', ok: credits >= level.minCreditHours, label: `At least ${level.minCreditHours} credit hours`, value: credits ? `${credits} cr` : '—' },
    { key: 'semesters', ok: semesters >= Math.ceil(years) && semesters <= Math.ceil(years * 3), label: 'Semesters cover the duration', value: semesters ? `${semesters} sem` : '—' },
    { key: 'load', ok: perSemester > 0 && perSemester <= MAX_CREDITS_PER_SEMESTER, label: `Average load ≤ ${MAX_CREDITS_PER_SEMESTER} cr / semester`, value: perSemester ? `${perSemester.toFixed(1)} cr` : '—' },
  ];
}

export function ProgramForm({ program, onSubmit, formId = 'program-form' }) {
  const editing = Boolean(program);
  const { data: departments = [] } = useLookupDepartments();
  const { data: levels = [] } = useAdminDegreeLevels();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: program ? fromProgram(program) : blank });
  const { register, handleSubmit, control, setValue, setError, clearErrors, getFieldState, formState: { errors } } = form;
  const { fields, append, remove, move } = useFieldArray({ control, name: 'plos', keyName: 'key' });
  const values = useWatch({ control });
  const level = useMemo(() => levels.find((row) => row.id === Number(values.degreeLevelId)), [levels, values.degreeLevelId]);
  const checks = levelChecks(level, values);

  // New programme: choosing a level fills the usual plan (min years, two semesters a year, the level's credit minimum).
  useEffect(() => {
    if (editing || !level) return;
    if (!getFieldState('durationYears').isDirty) setValue('durationYears', level.minYears);
    if (!getFieldState('totalSemesters').isDirty) setValue('totalSemesters', level.minYears * 2);
    if (!getFieldState('totalCreditHours').isDirty) setValue('totalCreditHours', level.minCreditHours);
  }, [editing, level, getFieldState, setValue]);

  const submit = handleSubmit(async (data) => {
    try {
      const body = {
        ...data,
        code: data.code.toUpperCase(),
        summary: data.summary || null,
        description: data.description || null,
        plos: data.plos.map((plo) => ({ ...plo, code: plo.code.toUpperCase() })),
      };
      if (editing) body.version = program.version;
      await onSubmit(body);
    } catch (error) {
      if (!applyServerErrors(error, setError)) toast.error(error.message);
    }
  });

  return (
    <form id={formId} onSubmit={submit} noValidate>
      <FormSection title="Identity" description="The code is permanent once saved — it appears on transcripts, fee challans and student IDs.">
        <div className="grid gap-5 sm:grid-cols-[1fr_1fr]">
          <Field label="Programme code" required error={errors.code?.message} helper={editing ? 'Codes cannot change after creation' : 'e.g. BSCS'}>
            {(props) => <Input {...register('code')} disabled={editing} className="uppercase" {...props} />}
          </Field>
          <Field label="Short name" required error={errors.shortName?.message} helper="Used in tight places: chips, timetables">
            {(props) => <Input {...register('shortName')} placeholder="e.g. CS" {...props} />}
          </Field>
        </div>
        <Field label="Full name" required error={errors.name?.message}>
          {(props) => <Input {...register('name')} placeholder="e.g. BS Computer Science" {...props} />}
        </Field>
      </FormSection>

      <FormSection title="Placement" description="Which department owns it and what award it leads to. Only active departments can take new programmes.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Owning department" required error={errors.departmentId?.message}>
            {(props) => (
              <Select {...register('departmentId')} {...props}>
                <option value="">Select department…</option>
                {departments.map((row) => (
                  <option key={row.id} value={row.id} disabled={row.status !== 'active' && row.id !== program?.departmentId}>
                    {row.label}{row.status !== 'active' ? ' — inactive' : ''}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Degree level" required error={errors.degreeLevelId?.message}>
            {(props) => (
              <Select {...register('degreeLevelId')} {...props}>
                <option value="">Select level…</option>
                {levels.map((row) => <option key={row.id} value={row.id}>{row.code} — {row.name}</option>)}
              </Select>
            )}
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Mode" required error={errors.mode?.message} helper="When classes run">
            {(props) => (
              <Select {...register('mode')} {...props}>
                {MODE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </Select>
            )}
          </Field>
        </div>
      </FormSection>

      <FormSection title="Study plan" description="Length and load. The panel checks them against the degree level as you type.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Duration (years)" required error={errors.durationYears?.message}>
            {(props) => <Input type="number" step="0.5" min="0.5" {...register('durationYears')} {...props} />}
          </Field>
          <Field label="Semesters" required error={errors.totalSemesters?.message}>
            {(props) => <Input type="number" min="1" {...register('totalSemesters')} {...props} />}
          </Field>
          <Field label="Credit hours" required error={errors.totalCreditHours?.message}>
            {(props) => <Input type="number" min="1" {...register('totalCreditHours')} {...props} />}
          </Field>
          <Field label="Min CGPA to graduate" required error={errors.minCgpaGraduation?.message}>
            {(props) => <Input type="number" step="0.01" min="1" max="4" {...register('minCgpaGraduation')} {...props} />}
          </Field>
        </div>
        <div className="rounded-xl border border-ink-200 bg-ink-50/60 p-4" aria-live="polite">
          <p className="text-[13px] font-medium text-ink-800">{level ? `Fits ${level.code} — ${level.name}` : 'Choose a degree level to check the plan'}</p>
          {level && (
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {checks.map((check) => (
                <li key={check.key} className="flex items-center gap-2 text-[13px]">
                  {check.ok
                    ? <CheckCircle2 className="size-4 shrink-0 text-success-700" aria-hidden="true" />
                    : <CircleAlert className="size-4 shrink-0 text-danger-700" aria-hidden="true" />}
                  <span className={cn('min-w-0 flex-1', check.ok ? 'text-ink-700' : 'text-danger-700')}>{check.label}</span>
                  <span className="tabular-nums text-ink-500">{check.value}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </FormSection>

      <FormSection title="Learning outcomes" description="Programme learning outcomes (PLOs) — what every graduate can do. At least one is needed before the programme can go live. Course outcomes (CLOs) map to these.">
        {errors.plos?.message && <p className="text-[13px] text-danger-700" role="alert">{errors.plos.message}</p>}
        {fields.length === 0 && <p className="rounded-xl border border-dashed border-ink-300 px-4 py-6 text-center text-[13px] text-ink-500">No PLOs yet. HEC outcome-based education expects 8–12.</p>}
        <ol className="space-y-3">
          {fields.map((field, index) => (
            <li key={field.key} className="flex items-start gap-2">
              <div className="mt-2 flex flex-col">
                <button type="button" className="text-ink-400 hover:text-ink-700 disabled:opacity-30" disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={`Move ${values.plos?.[index]?.code ?? 'PLO'} up`}><ChevronUp className="size-4" aria-hidden="true" /></button>
              </div>
              <Field className="w-24 shrink-0" error={errors.plos?.[index]?.code?.message}>
                {(props) => <Input {...register(`plos.${index}.code`)} aria-label={`PLO ${index + 1} code`} className="uppercase" {...props} />}
              </Field>
              <Field className="min-w-0 flex-1" error={errors.plos?.[index]?.statement?.message}>
                {(props) => <Input {...register(`plos.${index}.statement`)} aria-label={`PLO ${index + 1} statement`} placeholder="Graduates will be able to…" {...props} />}
              </Field>
              <button type="button" onClick={() => remove(index)} className="mt-2.5 text-ink-400 hover:text-danger-700" aria-label={`Remove PLO ${index + 1}`}><Trash2 className="size-4" aria-hidden="true" /></button>
            </li>
          ))}
        </ol>
        <Button type="button" variant="secondary" size="sm" onClick={() => { const index = fields.length; append({ code: `PLO${index + 1}`, statement: '' }, { shouldFocus: false }); requestAnimationFrame(() => clearErrors(`plos.${index}`)); }} disabled={fields.length >= 20}>
          <Plus className="size-3.5" aria-hidden="true" />Add PLO
        </Button>
      </FormSection>

      <FormSection title="Website" description="What visitors see on the public programmes page. Only active programmes are listed.">
        <Field label="Summary" helper="One or two sentences, max 300 characters" error={errors.summary?.message}>
          {(props) => <Textarea {...register('summary')} rows={2} maxLength={300} {...props} />}
        </Field>
        <Field label="Description" error={errors.description?.message}>
          {(props) => <Textarea {...register('description')} rows={4} {...props} />}
        </Field>
        <div className="flex flex-wrap gap-6">
          <Checkbox {...register('isPublic')} label="Visible on the public website" />
          <Checkbox {...register('isFeatured')} label="Feature on the home page" />
        </div>
      </FormSection>
    </form>
  );
}
