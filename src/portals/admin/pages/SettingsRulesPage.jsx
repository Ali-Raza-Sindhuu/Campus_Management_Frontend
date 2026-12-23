import { useState } from 'react';
import { toast } from 'sonner';
import { changesOf, useAcademicRules, useSaveSettings } from '@/features/settings/admin';
import { errorsOf } from '@/features/website/api';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, Dialog, Field, FormSection, Input, PageHeader, QueryState, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/format';

const GROUPS = [
  ['Credits in a term', 'Checked when a student registers.', [['creditLoad.min', 'Usual minimum', 'credits', 'Below this the student sees a warning.'], ['creditLoad.normalMax', 'Normal maximum', 'credits'], ['creditLoad.overloadMax', 'Overload maximum', 'credits'], ['creditLoad.overloadMinCgpa', 'CGPA for an overload', ''], ['probationMaxCredits', 'Maximum on probation', 'credits'], ['lateRegistrationFee', 'Late registration fee', 'PKR', '0 means no fee.'], ['withdrawWeeks', 'Withdraw until week', '', 'Counted from the first day of classes. A W is recorded.']]],
  ['Repeating a course', 'Which grades a student may improve.', ['repeat', ['maxRepeatsPerCourse', 'Repeats of one course', 'times']]],
  ['Attendance and exams', 'Decide who may sit the final paper.', [['attendanceMinPercent', 'Attendance needed', '%'], ['attendanceCondonePercent', 'Can be excused', '% below', 'The Dean may excuse a shortage of up to this much.'], ['maxPapersPerDay', 'Papers in one day', 'papers', 'More than this is marked as a heavy day.'], ['gradeChangeDays', 'Grade change', 'days', 'Counted from the day the result was published.']]],
  ['Standing and graduation', 'Applied when a term is closed.', [['probationCgpa', 'Probation below CGPA', ''], ['dismissAfterProbations', 'Dismissal after', 'probations', 'In a row.'], ['deansListSgpa', 'Dean’s list from SGPA', ''], ['deansListMinCredits', 'Dean’s list needs', 'credits'], ['minGraduationCgpa', 'CGPA to graduate', '', 'A programme can set its own.'], ['maxExtraSemesters', 'Extra time', 'semesters', 'After the normal length of the programme.'], ['maxFrozenTerms', 'Freeze at most', 'terms']]],
  ['Fees outside the schedule', '', [['idCardReissueFee', 'Duplicate ID card', 'PKR']]],
];
const GRADES = ['F', 'D', 'D+', 'C-', 'C', 'C+', 'B-'];
const KEYS = GROUPS.flatMap(([, , fields]) => fields.filter(Array.isArray).map(([key]) => key));
const read = (value, key) => key.split('.').reduce((part, name) => part?.[name], value);
const build = (form) => { const value = { creditLoad: {}, repeatGrades: form.repeatGrades }; for (const key of KEYS) { const [first, second] = key.split('.'); const number = form[key] === '' ? NaN : Number(form[key]); if (second) value.creditLoad[second] = number; else value[first] = number; } return value; };

/** A-954 Academic rules — docs/13 §14.1, ST2, ST3. */
export default function SettingsRulesPage() {
  useDocumentTitle('Academic rules');
  const query = useAcademicRules();
  return <div><PageHeader title="Academic rules" description="The limits used in registration, exams and student records. A change applies from now on; results already published stay as they are." /><QueryState query={query}>{(data) => <Editor key={data.version} data={data} />}</QueryState></div>;
}

function Editor({ data }) {
  const { data: me } = useMe(); const canEdit = hasPermission(me, 'settings.system.update');
  const start = { ...Object.fromEntries(KEYS.map((key) => [key, String(read(data.value, key) ?? '')])), repeatGrades: data.value.repeatGrades ?? [] };
  const [form, setForm] = useState(start); const [reason, setReason] = useState(''); const [asking, setAsking] = useState(false);
  const save = useSaveSettings('academic-rules'); const errors = errorsOf(save.error); const changes = changesOf(data.value, build(form));
  const submit = (event) => { event.preventDefault(); save.mutate({ version: data.version, reason, ...build(form) }, { onSuccess: () => toast.success('Rules saved'), onError: (error) => { if (!error.errors?.some((item) => String(item.path) === 'reason')) setAsking(false); toast.error(error.errors?.length ? 'Some limits need your attention.' : error.message); } }); };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <form noValidate className="rounded-2xl border border-ink-200 bg-white shadow-xs" onSubmit={(event) => { event.preventDefault(); setAsking(true); }}>
        <fieldset disabled={!canEdit} className="p-5 sm:p-7">
          {GROUPS.map(([title, description, fields]) => (
            <FormSection key={title} title={title} description={description}>
              <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">{fields.map((item) => (item === 'repeat' ? (
                <fieldset key="repeat" className="sm:col-span-2"><legend className="mb-2 text-[13px] font-medium text-ink-700">Grades that may be repeated</legend><div className="flex flex-wrap gap-2">{GRADES.map((grade) => { const on = form.repeatGrades.includes(grade); return <button key={grade} type="button" aria-pressed={on} onClick={() => setForm({ ...form, repeatGrades: GRADES.filter((value) => (value === grade ? !on : form.repeatGrades.includes(value))) })} className={cn('h-9 min-w-12 rounded-lg border px-3 text-[14px] font-medium tabular-nums transition focus-visible:shadow-focus focus-visible:outline-none', on ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-300 text-ink-600 hover:bg-ink-50')}>{grade}</button>; })}</div>{errors.repeatGrades && <p className="mt-2 text-[13px] text-danger-700">{errors.repeatGrades}</p>}</fieldset>
              ) : (
                <Field key={item[0]} label={item[1]} helper={item[3]} error={errors[item[0]]}>{(field) => <span className="flex items-center gap-2.5"><Input {...field} inputMode="decimal" className="w-28 tabular-nums" value={form[item[0]]} onChange={(event) => setForm({ ...form, [item[0]]: event.target.value.replace(/[^\d.]/g, '') })} />{item[2] && <span className="text-[13.5px] text-ink-600">{item[2]}</span>}</span>}</Field>
              )))}</div>
            </FormSection>
          ))}
        </fieldset>
        {canEdit && changes.length > 0 && <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-2 rounded-b-2xl border-t border-ink-200 bg-ink-50 px-5 py-3"><p className="text-[13.5px] text-ink-700">{changes.length} {changes.length === 1 ? 'limit' : 'limits'} changed</p><div className="flex gap-2"><Button type="button" variant="secondary" onClick={() => setForm(start)}>Undo changes</Button><Button type="submit">Review and save</Button></div></div>}
      </form>
      <aside className="space-y-6 self-start">
        <section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs"><h2 className="text-[15px] font-semibold text-ink-900">Changes so far</h2>
          {data.history.length ? <ol className="mt-3 divide-y divide-ink-100">{data.history.map((row) => <li key={row.id} className="py-3 first:pt-0 last:pb-0"><p className="text-[13px] text-ink-500">{row.userName ?? 'System'}, {formatDateTime(row.at)}</p>{row.reason && <p className="mt-0.5 text-[14px] text-ink-900">{row.reason}</p>}<ul className="mt-1 text-[13px] text-ink-600">{changesOf(row.before, row.after).map((change) => <li key={change.label}>{change.label}: {change.from} to {change.to}</li>)}</ul></li>)}</ol> : <p className="mt-2 text-[13.5px] leading-6 text-ink-600">Nobody has changed a limit here yet. Each change is kept with its reason.</p>}</section>
        <section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs"><h2 className="text-[15px] font-semibold text-ink-900">Sign-in</h2><dl className="mt-3 space-y-2 text-[13.5px]">{[['Admin signs out after', `${data.session.idleMinutes.admin} idle minutes`], ['Teacher and student after', `${data.session.idleMinutes.student} idle minutes`], ['Longest session', `${data.session.absoluteHours} hours`]].map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-ink-600">{label}</dt><dd className="text-right font-medium text-ink-900">{value}</dd></div>)}</dl><p className="mt-3 text-[12.5px] text-ink-500">Set on the server by the IT team.</p></section>
      </aside>
      {asking && (
        <Dialog open onOpenChange={(open) => !open && setAsking(false)} title="Save these rules?" description="They apply to every student from now on." className="max-w-lg">
          <form noValidate onSubmit={submit} className="space-y-5">
            <table className="w-full text-[14px]"><thead className="sr-only"><tr><th>Limit</th><th>Now</th><th>New</th></tr></thead><tbody className="divide-y divide-ink-100">{changes.map((change) => <tr key={change.label}><td className="py-2 pr-3 text-ink-700">{change.label}</td><td className="py-2 pr-3 text-right text-ink-500 line-through">{change.from}</td><td className="py-2 text-right font-semibold text-ink-900">{change.to}</td></tr>)}</tbody></table>
            <Field label="Who decided this, and when" required error={errors.reason}>{(field) => <Textarea {...field} rows={2} autoFocus value={reason} onChange={(event) => setReason(event.target.value)} maxLength={300} placeholder="Academic Council, meeting 42, 15 December 2026" />}</Field>
            <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setAsking(false)}>Go back</Button><Button type="submit" disabled={reason.trim().length < 5} loading={save.isPending}>Save rules</Button></div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
