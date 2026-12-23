import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ShieldCheck } from 'lucide-react';
import { Badge, Button, Checkbox, Drawer, Field, Textarea } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { StudentPicker } from '@/features/students/components/StudentUi';
import { checkRegistration, registerStudent } from '../api';
import { useEnrollments, useRegistrationMutation, useTermSections } from '../queries';
import { CreditMeter, RuleChecks, TypeBadge, formatSchedule } from './RegistrationUi';

/**
 * A-242 Register student — docs/13 RG2–RG10, RG16. Choose sections → Check (the API runs every rule, nothing saved) → Register.
 * Holders of registration.enrollments.approve may waive the prerequisite (RG4) or credit limit (RG7) with a reason.
 */
export function RegisterStudentDrawer({ open, onOpenChange, termId, termCode, canOverride }) {
  const [student, setStudent] = useState(null);
  const [picked, setPicked] = useState([]);
  const [result, setResult] = useState(null);
  const [override, setOverride] = useState({ prerequisite: false, creditLoad: false, reason: '' });
  const sections = useTermSections({ termId, batchSectionId: student?.batchSectionId });
  const current = useEnrollments({ termId: student ? termId : undefined, search: student?.registrationNo, status: 'registered', pageSize: 100 });
  const have = new Set((current.data?.items ?? []).filter((row) => Number(row.studentId) === Number(student?.id)).map((row) => Number(row.classSectionId)));
  const check = useRegistrationMutation(checkRegistration);
  const save = useRegistrationMutation(registerStudent);
  useEffect(() => { if (open) { setStudent(null); setPicked([]); setResult(null); setOverride({ prerequisite: false, creditLoad: false, reason: '' }); } }, [open]);
  useEffect(() => setResult(null), [picked, override.prerequisite, override.creditLoad]);

  const wantsOverride = override.prerequisite || override.creditLoad;
  const body = () => ({ studentId: student.id, termId: Number(termId), sectionIds: picked.map(Number), ...(wantsOverride ? { override } : {}) });
  const toggle = (id) => setPicked((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  const runCheck = () => check.mutate(body(), { onSuccess: setResult, onError: (error) => toast.error(error.message) });
  const submit = () => save.mutate(body(), {
    onSuccess: (data) => { toast.success(`${data.registered.length} course${data.registered.length === 1 ? '' : 's'} registered${data.warning ? ` — ${data.warning}` : ''}`); onOpenChange(false); },
    onError: (error) => { toast.error(error.message); runCheck(); },
  });
  const failing = result?.failures ?? [];
  const needsOverride = failing.length > 0 && failing.every((item) => ['PREREQUISITE_MISSING', 'CREDIT_LIMIT'].includes(item.code));

  return (
    <Drawer open={open} onOpenChange={onOpenChange} title="Register student" description={`Term ${termCode ?? ''} · every rule is checked by the server; one failing course means nothing is saved.`} size="wide"
      footer={<>
        <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button variant="secondary" onClick={runCheck} disabled={!student || !picked.length || (wantsOverride && override.reason.trim().length < 10)} loading={check.isPending}>Check</Button>
        <Button onClick={submit} disabled={!result?.ok} loading={save.isPending}>Register {picked.length ? `${picked.length} course${picked.length === 1 ? '' : 's'}` : ''}</Button>
      </>}>
      <div className="space-y-5">
        <StudentPicker value={student} onChange={(value) => { setStudent(value); setPicked([]); }} />
        {student && (
          <div>
            <p className="mb-2 text-[13px] font-medium text-ink-700">Sections offered in {termCode} <span className="font-normal text-ink-500">(this student’s batch first; any course of their curriculum may be chosen)</span></p>
            <ul className="max-h-80 divide-y divide-ink-100 overflow-y-auto rounded-lg border border-ink-200">
              {(sections.data ?? []).map((row) => {
                const checked = result?.sections?.find((item) => Number(item.sectionId) === Number(row.sectionId));
                const registered = have.has(Number(row.sectionId));
                return (
                  <li key={row.sectionId} className={cn('px-3 py-2.5', picked.includes(row.sectionId) && 'bg-brand-50/60')}>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" className="mt-1 size-4 accent-brand-600" disabled={registered} checked={registered || picked.includes(row.sectionId)} onChange={() => toggle(row.sectionId)} />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2 text-[13px]"><span className="font-mono font-semibold">{row.courseCode}</span><span className="text-ink-800">{row.courseTitle}</span>
                          <span className="text-ink-500">· {row.credits} cr · Sec {row.sectionCode} · {row.batchCode ?? 'Open to all'}</span>{registered && <Badge intent="success">Registered</Badge>}{checked && <TypeBadge type={checked.type} />}</span>
                        <span className="block text-[12px] text-ink-500">{formatSchedule(row.schedule)} · {row.instructorName ?? 'Instructor TBA'} · {row.maxSeats - row.enrolledCount} seats left</span>
                        {checked && <div className="mt-1.5"><RuleChecks checks={checked.checks} compact /></div>}
                      </span>
                    </label>
                  </li>
                );
              })}
              {sections.data?.length === 0 && <li className="px-3 py-4 text-[13px] text-ink-500">No open sections in this term.</li>}
            </ul>
          </div>
        )}
        {result && (
          <div className="space-y-4 rounded-lg border border-ink-200 p-4">
            <RuleChecks checks={result.eligibility} />
            <CreditMeter load={result.load} selected={result.load.selected} owner="the student’s" />
            <RuleChecks checks={[result.load.check]} />
            <p className={cn('text-[13px] font-semibold', result.ok ? 'text-success-700' : 'text-danger-700')}>{result.ok ? 'All checks pass — ready to register.' : `${failing.length} check${failing.length === 1 ? '' : 's'} failed — nothing will be saved.`}</p>
          </div>
        )}
        {canOverride && student && (needsOverride || wantsOverride) && (
          <fieldset className="space-y-3 rounded-lg border border-warning-200 bg-warning-50 p-4">
            <legend className="flex items-center gap-1.5 px-1 text-[13px] font-semibold text-warning-700"><ShieldCheck className="size-4" aria-hidden="true" />Registrar override (RG16)</legend>
            <p className="text-[12.5px] text-ink-700">Waives only the prerequisite or the credit limit. Activation, holds, clashes and seats are never waived. Saved on the enrolment and in the audit log.</p>
            <Checkbox label="Waive missing prerequisites" checked={override.prerequisite} onChange={(event) => setOverride({ ...override, prerequisite: event.target.checked })} />
            <Checkbox label="Allow above the credit limit" checked={override.creditLoad} onChange={(event) => setOverride({ ...override, creditLoad: event.target.checked })} />
            <Field label="Reason" required helper="At least 10 characters, e.g. who approved it.">
              {(field) => <Textarea id={field.id} rows={2} value={override.reason} onChange={(event) => setOverride({ ...override, reason: event.target.value })} />}
            </Field>
          </fieldset>
        )}
      </div>
    </Drawer>
  );
}
