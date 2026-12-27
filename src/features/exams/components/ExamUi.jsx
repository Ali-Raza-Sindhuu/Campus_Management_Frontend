import { useState } from 'react';
import { Badge, Button, Field, Input, Select } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatTime } from '@/shared/lib/format';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useExamStudents, useExamUsers } from '../queries';

/** Shared Exams pieces — docs/13 §9.0. */

const dayFormatter = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' });
const keyFormatter = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Karachi' });
/** "Mon, 4 Jan 2027" */
export const paperDay = (value) => (value ? dayFormatter.format(new Date(value)) : '—');
/** "2027-01-04" in Pakistan time, for grouping. */
export const paperDayKey = (value) => keyFormatter.format(new Date(value));
/** "9:00 AM – 12:00 PM" */
export const paperTime = (startsAt, minutes) => `${formatTime(startsAt)} – ${formatTime(new Date(new Date(startsAt).getTime() + Number(minutes) * 60_000))}`;

/** Exam terms: the term in exams (or in progress) first. */
export function useDefaultExamTerm(terms = []) {
  const [picked, setPicked] = useState('');
  const fallback = terms.find((term) => term.status === 'exams') ?? terms.find((term) => term.status === 'in_progress') ?? terms[0];
  return [picked || (fallback ? String(fallback.id) : ''), setPicked];
}

export function ExamTermSelect({ terms = [], value, onChange }) {
  return (
    <label className="inline-flex items-center gap-2 text-[13px] text-ink-600">
      Term
      <Select aria-label="Term" className="h-9 w-auto min-w-44" value={value ?? ''} onChange={(event) => onChange(event.target.value)}>
        {terms.map((term) => <option key={term.id} value={String(term.id)}>{term.code} · {term.name}{term.status === 'exams' ? ' (exams)' : ''}</option>)}
      </Select>
    </label>
  );
}

const RESULT_STATUS = {
  draft: ['Draft · with teacher', 'neutral'], submitted: ['Awaiting HOD', 'info'], hod_approved: ['Awaiting Controller', 'info'],
  controller_approved: ['Ready to publish', 'warning'], published: ['Published', 'success'], locked: ['Locked', 'success'],
};
export const ResultStatusBadge = ({ status }) => { const [label, intent] = RESULT_STATUS[status] ?? [status, 'neutral']; return <Badge intent={intent} dot>{label}</Badge>; };

const CHANGE_STATUS = { pending: ['Awaiting HOD', 'info'], hod_approved: ['Awaiting Controller', 'warning'], approved: ['Grade changed', 'success'], rejected: ['Rejected', 'danger'] };
export const ChangeStatusBadge = ({ status }) => { const [label, intent] = CHANGE_STATUS[status] ?? [status, 'neutral']; return <Badge intent={intent} dot>{label}</Badge>; };

const PAPER_STATUS = { scheduled: ['Draft', 'warning'], published: ['Published', 'success'], cancelled: ['Cancelled', 'neutral'] };
export const PaperStatusBadge = ({ status }) => { const [label, intent] = PAPER_STATUS[status] ?? [status, 'neutral']; return <Badge dot intent={intent}>{label}</Badge>; };

/** Letter grade with its mark: SA (short attendance), W (withdrawn), R (superseded by a later attempt). */
export function GradeBadge({ letter, mark }) {
  const tone = letter === 'W' ? 'neutral' : letter === 'F' ? 'danger' : ['A', 'A-'].includes(letter) ? 'success' : ['D', 'D+'].includes(letter) ? 'warning' : 'info';
  return (
    <span className="inline-flex items-center gap-1">
      <Badge intent={tone} className="font-mono font-semibold">{letter ?? '—'}</Badge>
      {mark && mark !== letter && <span className={cn('rounded px-1 text-[11px] font-semibold', mark === 'SA' ? 'bg-danger-50 text-danger-700' : 'bg-ink-100 text-ink-600')} title={MARKS[mark]}>{mark}</span>}
    </span>
  );
}
export const MARKS = { SA: 'Short attendance: barred from the final, graded F', W: 'Withdrawn: no grade, not in the GPA', R: 'Repeated: a later attempt counts in the CGPA' };

/** Grade distribution as horizontal bars. */
export function DistributionBars({ distribution = [] }) {
  const max = Math.max(1, ...distribution.map((row) => row.count));
  return (
    <div className="space-y-1">
      {distribution.map((row) => (
        <div key={row.letter} className="grid grid-cols-[2.5rem_1fr_2rem] items-center gap-2 text-[12.5px]">
          <span className="font-mono font-semibold text-ink-700">{row.letter}</span>
          <span className="h-3 rounded bg-ink-100"><span className={cn('block h-3 rounded', row.letter === 'F' ? 'bg-danger-700' : 'bg-brand-500')} style={{ width: `${(100 * row.count) / max}%` }} /></span>
          <span className="text-right tabular-nums text-ink-600">{row.count}</span>
        </div>
      ))}
    </div>
  );
}

/** Seats used out of allocated, as a bar. */
export function CapacityBar({ used, total }) {
  const percent = total ? Math.min(100, Math.round((100 * used) / total)) : 0;
  return (
    <span className="flex items-center gap-2 text-[12.5px]">
      <span className="h-2 w-24 rounded bg-ink-100"><span className={cn('block h-2 rounded', percent >= 100 ? 'bg-brand-600' : 'bg-success-700')} style={{ width: `${percent}%` }} /></span>
      <span className="tabular-nums text-ink-600">{used}/{total}</span>
    </span>
  );
}

/** Student name over registration number (exam staff may not open the student record, so it is not a link). */
export function PersonCell({ name, registrationNo, hint }) {
  return (
    <span className="block min-w-0">
      <span className="font-medium text-ink-900">{name}</span>
      <span className="block font-mono text-[11.5px] text-ink-500">{registrationNo}{hint ? ` · ${hint}` : ''}</span>
    </span>
  );
}
export function CourseCell({ code, title, section, hint }) {
  return (
    <span className="block min-w-0">
      <span className="font-mono text-[12.5px] font-semibold">{code}</span>{section && <span className="text-ink-500"> · Sec {section}</span>}
      <span className="block max-w-64 truncate text-[12px] text-ink-600">{title}{hint ? ` · ${hint}` : ''}</span>
    </span>
  );
}

/** Search-as-you-type chooser: the results list under one input; the chosen item with Change. */
export function SearchPicker({ label, placeholder, value, onChange, useResults, render, emptyText = 'Nothing matches', required = true }) {
  const [term, setTerm] = useState('');
  const debounced = useDebouncedValue(term, 250);
  const results = useResults(debounced);
  if (value) {
    return (
      <div>
        <p className="mb-1.5 text-sm font-medium text-ink-800">{label}</p>
        <div className="flex items-center justify-between gap-3 rounded-lg bg-ink-50 px-3 py-2 text-[13px]"><span className="min-w-0">{render(value)}</span><Button variant="ghost" size="sm" onClick={() => onChange(null)}>Change</Button></div>
      </div>
    );
  }
  return (
    <Field label={label} required={required}>
      {(field) => (
        <div>
          <Input id={field.id} value={term} onChange={(event) => setTerm(event.target.value)} placeholder={placeholder} autoComplete="off" />
          {debounced.trim().length >= 2 && (
            <ul className="mt-1 max-h-56 overflow-y-auto rounded-lg border border-ink-200">
              {results.isLoading && <li className="px-3 py-2 text-[13px] text-ink-500">Searching…</li>}
              {results.error && <li className="px-3 py-2 text-[13px] text-danger-700">{results.error.message}</li>}
              {results.data?.length === 0 && <li className="px-3 py-2 text-[13px] text-ink-500">{emptyText} “{debounced}”.</li>}
              {(results.data ?? []).map((row) => (
                <li key={row.id}><button type="button" className="w-full px-3 py-2 text-left text-[13px] hover:bg-ink-50" onClick={() => { onChange(row); setTerm(''); }}>{render(row)}</button></li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Field>
  );
}
const personLine = (row) => <>{row.fullName} <span className="font-mono text-ink-500">{row.registrationNo ?? row.username}</span></>;
export const ExamStudentPicker = (props) => <SearchPicker label="Student" placeholder="Name or registration number" emptyText="No student matches" useResults={useExamStudents} render={personLine} {...props} />;
export const ExamStaffPicker = (props) => <SearchPicker label="Invigilator" placeholder="Staff name, email or username" emptyText="No staff member matches" useResults={useExamUsers} render={personLine} {...props} />;
