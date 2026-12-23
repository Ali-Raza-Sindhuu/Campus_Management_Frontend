import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Lock, Plus, Trash2 } from 'lucide-react';
import { Section } from '@/features/hr/components/HrUi';
import { Badge, Button, ConfirmDialog, Input, Select } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { humanize } from '@/shared/lib/format';
import { GradeBadge } from './ExamUi';

/** Marks sheet and assessment scheme — docs/13 §9.0 EX5–EX7. The teacher portal and the exam office use the same two components. */
const fail = (error) => toast.error(error.errors?.[0]?.message ?? error.message);
const isAbsent = (value) => /^a(b(s(ent)?)?)?$/i.test(String(value).trim());
const wrong = (value, total) => value !== '' && !isAbsent(value) && !(Number(value) >= 0 && Number(value) <= Number(total));

/**
 * Students down, components across, typed like a spreadsheet: Enter or ↓ goes to the next student, ↑ back, Tab to the
 * next component, "A" marks an absence, and a column copied from Excel pastes downwards. Published columns are read-only.
 * `onSave({ id, marks })` and `onPublish(id)` return promises. `readOnly` shows the sheet only.
 */
export function Gradebook({ detail: d, readOnly = false, onSave, onPublish }) {
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(null);
  const [asking, setAsking] = useState(null);
  const grid = useRef(null);
  const students = d.students;
  const barred = (student, component) => component.componentType === 'final' && student.remark === 'SA';
  const editable = (component) => !readOnly && !component.isPublished;
  const saved = (student, component) => { const mark = student.marks.find((row) => row.componentId === component.id); return mark?.absent ? 'A' : mark?.obtained === null || mark?.obtained === undefined ? '' : String(mark.obtained); };
  const value = (student, component) => draft[`${component.id}:${student.enrollmentId}`] ?? saved(student, component);
  const dirty = (component) => students.some((student) => value(student, component) !== saved(student, component));
  const cells = (component) => students.map((student) => ({ student, value: value(student, component), barred: barred(student, component) }));
  const entered = (component) => cells(component).filter((cell) => cell.barred || cell.value !== '').length;
  const hasError = (component) => cells(component).some((cell) => !cell.barred && wrong(cell.value, component.totalMarks));
  const totalOf = (student) => d.components.reduce((sum, component) => { const raw = value(student, component); return sum + (barred(student, component) || raw === '' || isAbsent(raw) || wrong(raw, component.totalMarks) ? 0 : (Number(raw) / component.totalMarks) * component.weightPercent); }, 0);

  /** The saved grade, or while marks are being typed the grade the current total would give. */
  const gradeOf = (student) => {
    if (student.remark === 'SA' || !d.components.some((component) => value(student, component) !== saved(student, component))) return student.letter;
    const total = Math.round(totalOf(student) * 100) / 100;
    return [...(d.bands ?? [])].sort((a, b) => b.minPercent - a.minPercent).find((band) => total >= band.minPercent)?.letter ?? student.letter;
  };

  const set = (patch) => setDraft((current) => ({ ...current, ...patch }));
  const focus = (row, col) => { const input = grid.current?.querySelector(`[data-cell="${row}:${col}"]`); if (input) { input.focus(); input.select(); return true; } return false; };
  const step = (row, col, by) => { for (let next = row + by; next >= 0 && next < students.length; next += by) if (focus(next, col)) return; };
  const onKeyDown = (event, row, col) => {
    if (event.key === 'Enter' || event.key === 'ArrowDown') { event.preventDefault(); step(row, col, event.shiftKey ? -1 : 1); }
    if (event.key === 'ArrowUp') { event.preventDefault(); step(row, col, -1); }
  };
  const onPaste = (event, row, component) => {
    const lines = event.clipboardData.getData('text').replace(/\r/g, '').replace(/\n+$/, '').split('\n');
    if (lines.length < 2) return;
    event.preventDefault();
    const patch = {};
    lines.forEach((line, index) => { const student = students[row + index]; if (student && !barred(student, component)) patch[`${component.id}:${student.enrollmentId}`] = line.split('\t')[0].trim(); });
    set(patch);
    toast.success(`${Object.keys(patch).length} marks pasted into ${component.name}`);
  };
  const forget = (component) => setDraft((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !key.startsWith(`${component.id}:`))));
  const save = async (component) => {
    setBusy(`save:${component.id}`);
    const marks = cells(component).filter((cell) => cell.barred || cell.value !== '').map((cell) => { const absent = cell.barred || isAbsent(cell.value); return { studentEnrollmentId: Number(cell.student.enrollmentId), obtainedMarks: absent ? 0 : Number(cell.value), isAbsent: absent }; });
    try { await onSave({ id: component.id, marks }); forget(component); toast.success(`${component.name} saved`); } catch (error) { fail(error); } finally { setBusy(null); }
  };
  const publish = async (component) => {
    setBusy(`publish:${component.id}`);
    try { await onPublish(component.id); setAsking(null); toast.success(`${component.name} published. Students can see their marks.`); } catch (error) { fail(error); } finally { setBusy(null); }
  };
  const open = d.components.filter(editable);

  return (
    <div>
      <div ref={grid} className="overflow-x-auto rounded-2xl bg-white shadow-xs ring-1 ring-ink-200">
        <table className="w-full border-separate border-spacing-0 text-[13px]">
          <caption className="sr-only">Marks per student and component</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 min-w-[200px] normal-case">Student</th>
              {d.components.map((component) => (
                <th key={component.id} scope="col" className="min-w-[116px] py-2 text-right normal-case tracking-normal">
                  <span className="block text-[13px] text-ink-800">{component.name}</span>
                  <span className="block font-normal text-ink-500">out of {component.totalMarks} · {component.weightPercent}%</span>
                </th>
              ))}
              <th scope="col" className="min-w-[80px] text-right normal-case">Total</th><th scope="col" className="normal-case">Grade</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student, row) => {
              const missing = d.components.some((component) => !barred(student, component) && value(student, component) === '');
              return (
                <tr key={student.enrollmentId}>
                  <th scope="row" className="sticky left-0 z-10 h-auto border-t border-ink-100 bg-white px-4 py-2 text-left font-normal normal-case tracking-normal"><span className="block text-[13.5px] font-medium text-ink-900">{student.fullName}</span><span className="block font-mono text-[11.5px] text-ink-500">{student.registrationNo}</span></th>
                  {d.components.map((component, col) => {
                    const current = value(student, component);
                    if (barred(student, component)) return <td key={component.id} className="text-right text-[12px] font-medium text-danger-700" title="Short attendance: not allowed in the final">Barred</td>;
                    if (!editable(component)) return <td key={component.id} className={cn('text-right tabular-nums', isAbsent(current) && 'text-danger-700')}>{isAbsent(current) ? 'Absent' : current === '' ? '—' : current}</td>;
                    const bad = wrong(current, component.totalMarks);
                    return (
                      <td key={component.id} className="p-1 text-right">
                        <input data-cell={`${row}:${col}`} inputMode="decimal" autoComplete="off" aria-label={`${student.fullName}, ${component.name}`} aria-invalid={bad || undefined} value={current}
                          onChange={(event) => set({ [`${component.id}:${student.enrollmentId}`]: event.target.value })} onFocus={(event) => event.target.select()} onKeyDown={(event) => onKeyDown(event, row, col)} onPaste={(event) => onPaste(event, row, component)}
                          className={cn('h-9 w-full rounded-md border border-ink-200 bg-white px-2 text-right tabular-nums text-ink-900 outline-none focus:border-brand-600 focus:shadow-focus', current !== saved(student, component) && 'bg-gold-100/60', isAbsent(current) && 'text-danger-700', bad && 'border-danger-700 bg-danger-50 text-danger-700')} />
                      </td>
                    );
                  })}
                  <td className="text-right font-semibold tabular-nums text-ink-900">{totalOf(student).toFixed(1)}%</td>
                  <td>{missing && student.remark !== 'SA' ? <span className="text-[12px] text-ink-500">Incomplete</span> : <GradeBadge letter={gradeOf(student)} mark={student.remark} />}</td>
                </tr>
              );
            })}
            {(d.withdrawn ?? []).map((student) => <tr key={student.enrollmentId}><td className="sticky left-0 bg-white text-ink-500">{student.fullName}<span className="block font-mono text-[11.5px]">{student.registrationNo}</span></td><td colSpan={d.components.length + 1} className="text-ink-500">Withdrawn during the term</td><td><GradeBadge letter="W" /></td></tr>)}
          </tbody>
          {!readOnly && <tfoot>
            <tr>
              <td className="sticky left-0 border-t border-ink-200 bg-ink-25 px-4 py-3 text-[12.5px] text-ink-500">Marks entered</td>
              {d.components.map((component) => (
                <td key={component.id} className="border-t border-ink-200 bg-ink-25 px-1.5 py-3 text-right align-top">
                  {component.isPublished ? <Badge intent="success">Published</Badge> : (
                    <span className="flex flex-col items-end gap-1.5">
                      <span className="text-[12px] tabular-nums text-ink-600">{entered(component)} of {students.length}</span>
                      {dirty(component)
                        ? <Button data-save size="sm" loading={busy === `save:${component.id}`} disabled={hasError(component)} onClick={() => save(component)}>Save</Button>
                        : <Button size="sm" variant="secondary" disabled={entered(component) < students.length} title={entered(component) < students.length ? 'Enter every mark first' : undefined} onClick={() => setAsking(component)}>Publish</Button>}
                    </span>
                  )}
                </td>
              ))}
              <td colSpan={2} className="border-t border-ink-200 bg-ink-25" />
            </tr>
          </tfoot>}
        </table>
      </div>
      {open.length > 0 && <p className="mt-3 text-[12.5px] text-ink-500">Enter moves to the next student and Tab to the next component. Type A for absent. A column copied from Excel can be pasted into the first cell. {open.some(hasError) && <span className="font-medium text-danger-700">Marks in red are above the maximum.</span>}</p>}
      <ConfirmDialog open={Boolean(asking)} onOpenChange={(next) => !next && setAsking(null)} intent="warning" title={`Publish ${asking?.name ?? ''}?`} description="Students see these marks at once and the column becomes read-only. It reopens only if the result is returned to the teacher." confirmLabel="Publish marks" loading={busy === `publish:${asking?.id}`} onConfirm={() => publish(asking)} />
    </div>
  );
}

const PATTERN = [['Quizzes', 'quiz', 10, 10], ['Assignments', 'assignment', 10, 10], ['Midterm exam', 'midterm', 30, 25], ['Project', 'project', 20, 15], ['Final exam', 'final', 50, 40]].map(([name, componentType, totalMarks, weightPercent]) => ({ name, componentType, totalMarks, weightPercent }));
const TYPES = ['quiz', 'assignment', 'midterm', 'final', 'project', 'lab', 'presentation'];
/** EX5 scheme: components must total exactly 100 % before the scheme is locked. `onSave(components)` and `onLock()` return promises. */
export function SchemeEditor({ components, onSave, onLock }) {
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(false);
  const list = useMemo(() => rows ?? (components.length ? components.map(({ name, componentType, totalMarks, weightPercent }) => ({ name, componentType, totalMarks, weightPercent })) : PATTERN), [rows, components]);
  const weight = list.reduce((sum, row) => sum + Number(row.weightPercent || 0), 0);
  const set = (index, patch) => setRows(list.map((row, at) => (at === index ? { ...row, ...patch } : row)));
  const submit = async () => {
    setBusy(true);
    try { await onSave(list.map((row) => ({ ...row, totalMarks: Number(row.totalMarks), weightPercent: Number(row.weightPercent) }))); await onLock(); setRows(null); toast.success('Assessment scheme locked. Marks can be entered.'); } catch (error) { fail(error); } finally { setBusy(false); }
  };
  return (
    <Section title="Assessment scheme" description="Decide how the course is marked. Start from the usual pattern, adjust it, then lock it at 100%." action={<Badge intent={Math.abs(weight - 100) < 0.01 ? 'success' : 'warning'}>{weight}% of 100%</Badge>}>
      <div className="overflow-x-auto"><div className="min-w-[560px]">
        <div className="mb-1.5 grid grid-cols-[1fr_140px_96px_96px_36px] gap-2 text-[12px] font-medium text-ink-500"><span>Component</span><span>Type</span><span>Total marks</span><span>Weight %</span><span /></div>
        <ul className="space-y-2">
          {list.map((row, index) => (
            <li key={index} className="grid grid-cols-[1fr_140px_96px_96px_36px] items-center gap-2">
              <Input aria-label="Component name" value={row.name} onChange={(event) => set(index, { name: event.target.value })} />
              <Select aria-label="Type" value={row.componentType} onChange={(event) => set(index, { componentType: event.target.value })}>{TYPES.map((value) => <option key={value} value={value}>{humanize(value)}</option>)}</Select>
              <Input aria-label="Total marks" type="number" min="1" value={row.totalMarks} onChange={(event) => set(index, { totalMarks: event.target.value })} />
              <Input aria-label="Weight percent" type="number" min="0" max="100" value={row.weightPercent} onChange={(event) => set(index, { weightPercent: event.target.value })} />
              <Button variant="ghost" size="icon-sm" aria-label={`Remove ${row.name}`} onClick={() => setRows(list.filter((_, at) => at !== index))}><Trash2 /></Button>
            </li>
          ))}
        </ul>
      </div></div>
      <div className="mt-4 flex flex-wrap justify-between gap-2"><Button variant="secondary" onClick={() => setRows([...list, { name: '', componentType: 'quiz', totalMarks: 10, weightPercent: 0 }])}><Plus />Add component</Button>
        <Button onClick={submit} loading={busy} disabled={Math.abs(weight - 100) > 0.01 || list.some((row) => row.name.trim().length < 2 || !(Number(row.totalMarks) > 0))}><Lock />Save and lock</Button></div>
    </Section>
  );
}
