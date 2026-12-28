import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Field, Input } from '@/shared/ui';
import { humanize } from '@/shared/lib/format';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { hasPermission, useMe } from '@/features/identity/queries';
import { useStudentSearch } from '../queries';

/** Shared Students UI — docs/13 §8.0. */
export { ActionDialog, Section, Tile, today } from '@/features/hr/components/HrUi';

export const STATUSES = ['active', 'on_leave', 'suspended', 'withdrawn', 'dismissed', 'graduated'];
export const STANDINGS = ['good', 'probation', 'dismissal_recommended', 'deans_list'];
export const HOLD_TYPES = ['FINANCE', 'ACADEMIC', 'LIBRARY', 'DISCIPLINE', 'DOCUMENTS', 'HOSTEL'];
export const HOLD_BLOCKS = ['registration', 'exams', 'results', 'transcript', 'degree'];
/** ST4 — what each status may become (mirrors the backend; `graduated` only through Exams). */
export const TRANSITIONS = { active: ['on_leave', 'suspended', 'withdrawn', 'dismissed'], on_leave: ['active', 'withdrawn'], suspended: ['active', 'dismissed'], withdrawn: ['active'], dismissed: [], graduated: [] };

const STANDING_INTENT = { good: 'neutral', probation: 'warning', dismissal_recommended: 'danger', deans_list: 'gold' };
export function StandingBadge({ standing }) {
  if (!standing) return null;
  return <Badge dot intent={STANDING_INTENT[standing] ?? 'neutral'}>{standing === 'deans_list' ? "Dean's list" : humanize(standing)}</Badge>;
}

export function StudentCell({ id, name, registrationNo, hint }) {
  const { data: me } = useMe();
  const canOpen = hasPermission(me, 'students.students.view');
  return (
    <span className="block min-w-0">
      {canOpen ? <Link to={`/admin/students/${id}`} onClick={(event) => event.stopPropagation()} className="font-medium text-ink-900 hover:text-brand-700 hover:underline">{name}</Link> : <span className="font-medium text-ink-900">{name}</span>}
      <span className="block font-mono text-[11.5px] text-ink-500">{registrationNo}{hint ? ` · ${hint}` : ''}</span>
    </span>
  );
}

/** Search-as-you-type student chooser (name or registration number). */
export function StudentPicker({ value, onChange, label = 'Student', required = true }) {
  const [term, setTerm] = useState('');
  const debounced = useDebouncedValue(term, 250);
  const results = useStudentSearch(debounced);
  if (value) {
    return (
      <div>
        <p className="mb-1.5 text-sm font-medium text-ink-800">{label}</p>
        <div className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2 text-[13px]">
          <span><span className="font-semibold">{value.fullName}</span> · <span className="font-mono">{value.registrationNo}</span> <span className="text-ink-500">· {value.programCode}</span></span>
          <Button variant="ghost" size="sm" onClick={() => onChange(null)}>Change</Button>
        </div>
      </div>
    );
  }
  return (
    <Field label={label} required={required}>
      {(field) => (
        <div>
          <Input id={field.id} value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Name or registration number" autoComplete="off" />
          {debounced.trim().length >= 2 && (
            <ul className="mt-1 max-h-56 overflow-y-auto rounded-lg border border-ink-200">
              {results.isLoading && <li className="px-3 py-2 text-[13px] text-ink-500">Searching…</li>}
              {results.data?.length === 0 && <li className="px-3 py-2 text-[13px] text-ink-500">No student matches “{debounced}”.</li>}
              {(results.data ?? []).map((row) => (
                <li key={row.id}><button type="button" className="w-full px-3 py-2 text-left text-[13px] hover:bg-ink-50" onClick={() => { onChange(row); setTerm(''); }}>
                  {row.fullName} <span className="font-mono text-ink-500">{row.registrationNo}</span> <span className="text-ink-500">· {row.programCode} · {humanize(row.status)}</span>
                </button></li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Field>
  );
}

/** Small check-chip group for multi-select of a short list (hold blocks). */
export function ChipChoice({ options, value, onChange, label }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const on = value.includes(option);
        return (
          <button key={option} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((item) => item !== option) : [...value, option])}
            className={on ? 'rounded-full bg-brand-600 px-3 py-1 text-[12.5px] font-semibold text-night-0' : 'rounded-full bg-ink-100 px-3 py-1 text-[12.5px] font-medium text-ink-700 hover:bg-ink-200'}>
            {humanize(option)}
          </button>
        );
      })}
    </div>
  );
}
