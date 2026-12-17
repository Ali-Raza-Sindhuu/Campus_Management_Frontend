import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, CircleAlert, Wand2 } from 'lucide-react';
import { Button, Field, FormSection, Input, Select } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';

/*
 * A-221 term form (docs/13 §5.0, rules T3–T7). Mirrors operations.service.js assertTermDates so mistakes show while
 * typing. Fields the term's stage has frozen (T7) are disabled. "Suggest dates" fills the usual HEC shape: 16 teaching
 * weeks with a midterm week in week 8, one week's gap, ten days of finals, results two weeks later.
 */

const DAY = 86_400_000;
const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
const addDays = (iso, days) => new Date(toDate(iso).getTime() + days * DAY).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / DAY);
export const MIN_WEEKS = { fall: 16, spring: 16, summer: 6 };
export const teachingWeeks = (term) => (term.classesStartOn && term.classesEndOn ? Math.floor((daysBetween(term.classesStartOn, term.classesEndOn) + 1) / 7) : null);

export function dateProblems(term, year) {
  const problems = [];
  const add = (field, message) => problems.push({ field, message });
  if (!term.startsOn || !term.endsOn) return [{ field: 'startsOn', message: 'Set the term start and end' }];
  if (term.startsOn >= term.endsOn) add('endsOn', 'The term must end after it starts');
  if (year && (term.startsOn < year.startsOn || term.endsOn > year.endsOn)) add('startsOn', `The term must sit inside ${year.code}`);
  const order = [
    ['classesStartOn', 'startsOn', 'Classes cannot begin before the term starts'],
    ['classesEndOn', 'classesStartOn', 'Classes must end after they begin'],
    ['midtermStart', 'classesStartOn', 'Midterms fall inside the teaching weeks'],
    ['midtermEnd', 'midtermStart', 'The midterm window ends after it starts'],
    ['finalStart', 'classesEndOn', 'Final examinations start after the last day of classes'],
    ['finalEnd', 'finalStart', 'The final window ends after it starts'],
    ['resultPublishOn', 'finalEnd', 'Results come after the final examinations'],
  ];
  for (const [field, after, message] of order) if (term[field] && term[after] && term[field] < term[after]) add(field, message);
  if (term.finalStart && term.classesEndOn && term.finalStart === term.classesEndOn) add('finalStart', 'Final examinations start after the last day of classes');
  if (term.midtermEnd && term.classesEndOn && term.midtermEnd > term.classesEndOn) add('midtermEnd', 'Midterms fall inside the teaching weeks');
  for (const field of ['classesEndOn', 'finalEnd']) if (term[field] && term[field] > term.endsOn) add(field, 'This date is after the term ends');
  if (term.resultPublishOn && daysBetween(term.endsOn, term.resultPublishOn) > 45) add('resultPublishOn', 'Announce results within 45 days of the term end');
  return problems;
}

/** The usual shape of a semester, from the start of classes (rule T9 needs ≥ 16 teaching weeks for fall/spring). */
export function suggestDates(term) {
  const weeks = MIN_WEEKS[term.termType] ?? 16;
  const classesStartOn = term.startsOn;
  const classesEndOn = addDays(classesStartOn, weeks * 7 - 1);
  const midtermStart = addDays(classesStartOn, Math.floor(weeks / 2) * 7);
  const finalStart = addDays(classesEndOn, 3);
  const finalEnd = addDays(finalStart, 9);
  return { classesStartOn, classesEndOn, midtermStart, midtermEnd: addDays(midtermStart, 5), finalStart, finalEnd, endsOn: addDays(finalEnd, 1), resultPublishOn: addDays(finalEnd, 14) };
}

const DATE_ROWS = [
  { title: 'Term', hint: 'The whole term, inside its academic year.', fields: [['startsOn', 'Term starts', true], ['endsOn', 'Term ends', true]] },
  { title: 'Teaching', hint: 'First and last day of classes. Fall and spring need at least 16 weeks; the midterm week counts.', fields: [['classesStartOn', 'Classes begin'], ['classesEndOn', 'Last day of classes']] },
  { title: 'Midterms', hint: 'Inside the teaching weeks.', fields: [['midtermStart', 'Midterms start'], ['midtermEnd', 'Midterms end']] },
  { title: 'Finals and results', hint: 'Finals after the last day of classes; results within 45 days of the term end.', fields: [['finalStart', 'Finals start'], ['finalEnd', 'Finals end'], ['resultPublishOn', 'Results announced']] },
];

export function TermForm({ term, years, onSubmit, formId = 'term-form' }) {
  const editing = Boolean(term?.id);
  const [values, setValues] = useState(() => ({
    academicYearId: term?.academicYearId ?? years.find((year) => year.status !== 'closed')?.id ?? '',
    code: term?.code ?? '', name: term?.name ?? '', termType: term?.termType ?? 'fall',
    ...Object.fromEntries(DATE_ROWS.flatMap((row) => row.fields).map(([field]) => [field, term?.[field] ?? ''])),
  }));
  const [serverErrors, setServerErrors] = useState({});
  const year = years.find((item) => item.id === Number(values.academicYearId));
  const problems = useMemo(() => dateProblems(values, year), [values, year]);
  const weeks = teachingWeeks(values);
  const minimum = MIN_WEEKS[values.termType];
  const editable = (field) => !editing || term.editable.includes(field);
  const set = (field, value) => { setValues((current) => ({ ...current, [field]: value })); setServerErrors((current) => ({ ...current, [field]: undefined })); };
  const errorOf = (field) => serverErrors[field] ?? problems.find((problem) => problem.field === field)?.message;

  const submit = async (event) => {
    event.preventDefault();
    if (problems.length) { toast.error(problems[0].message); return; }
    const body = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value === '' ? null : value]));
    body.academicYearId = Number(body.academicYearId);
    if (editing) {
      delete body.academicYearId; delete body.code;
      for (const key of Object.keys(body)) if (!term.editable.includes(key)) delete body[key];
      body.version = term.version;
    } else body.code = body.code?.toUpperCase();
    try { await onSubmit(body); } catch (error) {
      const map = Object.fromEntries((error.errors ?? []).map((item) => [item.path, item.message]));
      setServerErrors(map);
      if (!Object.keys(map).length) toast.error(error.message);
    }
  };

  return (
    <form id={formId} onSubmit={submit} noValidate>
      <FormSection title="Term" description={editing ? `${term.code} · ${term.academicYearCode}. Dates its stage has passed are locked.` : 'One fall, one spring and at most one summer term per academic year.'}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Academic year" required error={errorOf('academicYearId')}>
            {(props) => <Select {...props} disabled={editing} value={values.academicYearId} onChange={(event) => set('academicYearId', event.target.value)}><option value="">Choose…</option>{years.map((item) => <option key={item.id} value={item.id} disabled={item.status === 'closed'}>{item.code} · {item.status}</option>)}</Select>}
          </Field>
          <Field label="Type" required error={errorOf('termType')}>
            {(props) => <Select {...props} disabled={!editable('termType')} value={values.termType} onChange={(event) => set('termType', event.target.value)}><option value="fall">Fall</option><option value="spring">Spring</option><option value="summer">Summer</option></Select>}
          </Field>
          <Field label="Code" required error={errorOf('code')} helper="e.g. FA27 — permanent">
            {(props) => <Input {...props} disabled={editing} className="uppercase" value={values.code} onChange={(event) => set('code', event.target.value)} />}
          </Field>
          <Field label="Name" required error={errorOf('name')}>
            {(props) => <Input {...props} disabled={!editable('name')} value={values.name} placeholder="Fall 2027" onChange={(event) => set('name', event.target.value)} />}
          </Field>
        </div>
      </FormSection>
      {DATE_ROWS.map((row) => (
        <FormSection key={row.title} title={row.title} description={row.hint}>
          <div className={cn('grid gap-5', row.fields.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
            {row.fields.map(([field, label, required]) => (
              <Field key={field} label={label} required={required} error={errorOf(field)}>
                {(props) => <Input {...props} type="date" disabled={!editable(field)} value={values[field] ?? ''} onChange={(event) => set(field, event.target.value)} />}
              </Field>
            ))}
          </div>
          {row.title === 'Term' && editable('classesStartOn') && (
            <Button type="button" variant="secondary" size="sm" disabled={!values.startsOn} onClick={() => setValues((current) => ({ ...current, ...suggestDates(current) }))}>
              <Wand2 className="size-3.5" aria-hidden="true" />Suggest the other dates from the start
            </Button>
          )}
          {row.title === 'Teaching' && (
            <p className={cn('flex items-center gap-2 text-[13px]', weeks === null ? 'text-ink-500' : weeks >= minimum ? 'text-success-700' : 'text-warning-700')} aria-live="polite">
              {weeks !== null && (weeks >= minimum ? <CheckCircle2 className="size-4" aria-hidden="true" /> : <CircleAlert className="size-4" aria-hidden="true" />)}
              {weeks === null ? `Needs at least ${minimum} teaching weeks` : `${weeks} teaching weeks · minimum ${minimum} to open registration`}
            </p>
          )}
        </FormSection>
      ))}
    </form>
  );
}
