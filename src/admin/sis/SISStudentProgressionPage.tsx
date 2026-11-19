import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ClipboardCheck, Search, ShieldAlert } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/apps/campus-erp/store';
import { changeStudentStatus } from '@/apps/campus-erp/store/sisRecordsSlice';
import { recordProgressionReview } from '@/apps/campus-erp/store/sisProgressionSlice';
import { canPerformAdminAction, getActiveAdminRole } from '@/admin/access/adminAccess';

const field = 'h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';
const makeId = () => `PROG-${typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
const round = (value: number) => Number(value.toFixed(2));

export function SISStudentProgressionPage() {
  const dispatch = useAppDispatch();
  const students = useAppSelector((state) => state.sisRecords.records);
  const grades = useAppSelector((state) => state.sisAcademicRecords.records);
  const policy = useAppSelector((state) => state.grading.policy);
  const progressionEvents = useAppSelector((state) => state.sisProgression.events);
  const sessions = useAppSelector((state) => state.academicSessions.list);
  const role = getActiveAdminRole();
  const canEdit = canPerformAdminAction('/admin/sis/student-progression', 'edit', role);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [selectedId, setSelectedId] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const summaries = useMemo(() => students.map((student) => {
    const attempts = grades.filter((grade) => grade.studentId === student.id);
    const grouped = new Map<string, typeof attempts>();
    attempts.forEach((grade) => grouped.set(grade.courseCode, [...(grouped.get(grade.courseCode) ?? []), grade]));
    const counted = [...grouped.values()].map((rows) => policy.repeatPolicy === 'Highest attempt' ? rows.reduce((best, row) => row.gradePoints > best.gradePoints ? row : best) : rows.reduce((latest, row) => row.updatedAt > latest.updatedAt ? row : latest));
    const credits = counted.reduce((sum, row) => sum + row.credits, 0);
    const cgpa = credits > 0 ? round(counted.reduce((sum, row) => sum + row.gradePoints * row.credits, 0) / credits) : null;
    const standing: 'Good Standing' | 'Academic Probation' | 'Insufficient Records' = cgpa === null ? 'Insufficient Records' : cgpa < policy.probationCGPA ? 'Academic Probation' : 'Good Standing';
    const latestReview = progressionEvents.find((event) => event.studentId === student.id);
    return { student, attempts, credits, cgpa, standing, latestReview, session: sessions.find((session) => session.id === student.sessionId) };
  }), [students, grades, policy.repeatPolicy, policy.probationCGPA, progressionEvents, sessions]);

  const visible = summaries.filter((item) => (filter === 'All' || (filter === 'Active' ? item.student.status === 'Active' : filter === 'Probation' ? item.standing === 'Academic Probation' : item.student.status === filter)) && `${item.student.fullName} ${item.student.studentNumber} ${item.student.programCode}`.toLowerCase().includes(query.toLowerCase()));
  const selected = summaries.find((item) => item.student.id === selectedId);

  const review = () => {
    if (!canEdit || !selected) { setError('You do not have permission to record a progression review.'); return; }
    const now = new Date().toISOString();
    dispatch(recordProgressionReview({ id: makeId(), studentId: selected.student.id, standing: selected.standing, cgpa: selected.cgpa, threshold: policy.probationCGPA, note: note.trim() || 'Academic standing reviewed by administrator', reviewedAt: now }));
    setMessage(`Progression review saved for ${selected.student.fullName}.`); setError(''); setNote('');
  };

  const updateLifecycle = (status: 'Active' | 'On Leave' | 'Suspended') => {
    if (!canEdit || !selected) { setError('You do not have permission to change student status.'); return; }
    if (!note.trim()) { setError('Enter a reason before changing the student lifecycle status.'); return; }
    if (selected.student.status === status) { setError(`Student is already ${status}.`); return; }
    dispatch(changeStudentStatus({ id: selected.student.id, status, note: note.trim() }));
    setMessage(`${selected.student.fullName} status changed to ${status}.`); setError(''); setNote('');
  };

  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Student Information System</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Student Progression</h1><p className="mt-1 max-w-3xl text-sm text-slate-500">Review CGPA-based academic standing, record decisions, and manage controlled student lifecycle transitions.</p></div><span className="w-fit rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">Phase 10 · Progression</span></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Student records" value={students.length}/><Metric label="Good standing" value={summaries.filter((item) => item.standing === 'Good Standing').length}/><Metric label="Academic probation" value={summaries.filter((item) => item.standing === 'Academic Probation').length}/><Metric label="Awaiting academic records" value={summaries.filter((item) => item.standing === 'Insufficient Records').length}/></div>
    {(message || error) && <div className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${error ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{error ? <AlertCircle className="size-4"/> : <CheckCircle2 className="size-4"/>}<span>{error || message}</span><button className="ml-auto" onClick={() => { setError(''); setMessage(''); }}>Dismiss</button></div>}
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><div><h2 className="font-semibold text-slate-900">Progression review queue</h2><p className="mt-1 text-xs text-slate-500">Probation threshold: {policy.probationCGPA.toFixed(2)} CGPA · Repeat policy: {policy.repeatPolicy}</p></div><div className="flex flex-col gap-2 sm:flex-row"><div className="relative"><Search className="absolute left-3 top-3 size-4 text-slate-400"/><input className={`${field} pl-9 sm:w-64`} placeholder="Search student" value={query} onChange={(event) => setQuery(event.target.value)}/></div><select className={field} value={filter} onChange={(event) => setFilter(event.target.value)}><option>All</option><option>Active</option><option>Probation</option><option>On Leave</option><option>Suspended</option><option>Withdrawn</option><option>Graduated</option></select></div></div>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><tr>{['Student','Student number','Program','Entry session','CGPA','Academic standing','Lifecycle','Last review'].map((label) => <th key={label} className="px-3 py-3">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{visible.map((item) => <tr key={item.student.id} className="hover:bg-slate-50"><td className="px-3 py-3 font-semibold text-slate-800">{item.student.fullName}</td><td className="px-3 py-3">{item.student.studentNumber}</td><td className="px-3 py-3">{item.student.programCode}</td><td className="px-3 py-3">{item.session ? `${item.session.season} ${item.session.year}` : '—'}</td><td className="px-3 py-3 font-semibold">{item.cgpa === null ? '—' : item.cgpa.toFixed(2)}</td><td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs ${item.standing === 'Academic Probation' ? 'bg-amber-50 text-amber-700' : item.standing === 'Good Standing' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{item.standing}</span></td><td className="px-3 py-3">{item.student.status}</td><td className="px-3 py-3"><button onClick={() => { setSelectedId(item.student.id); setNote(''); setError(''); setMessage(''); }} className="text-xs font-semibold text-emerald-700">Review student</button></td></tr>)}{visible.length === 0 && <tr><td colSpan={8} className="px-3 py-12 text-center text-slate-400">No matching student records.</td></tr>}</tbody></table></div>
    </section>
    {selected && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start gap-3"><span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ClipboardCheck className="size-5"/></span><div><h2 className="font-bold text-slate-900">{selected.student.fullName}</h2><p className="mt-1 text-xs text-slate-500">{selected.student.studentNumber} · {selected.student.programCode} · {selected.student.status}</p></div><button className="ml-auto text-xs text-slate-500" onClick={() => setSelectedId('')}>Close</button></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3"><Metric label="Calculated CGPA" value={selected.cgpa ?? 0}/><Metric label="Counted credits" value={selected.credits}/><Metric label="Graded course attempts" value={selected.attempts.length}/></div>
      <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{selected.cgpa === null ? 'No graded course records exist. Academic standing cannot be determined.' : selected.standing === 'Academic Probation' ? `CGPA is below the configured probation threshold of ${policy.probationCGPA.toFixed(2)}.` : `CGPA meets the configured probation threshold of ${policy.probationCGPA.toFixed(2)}.`}</div>
      <label className="mt-4 block text-xs font-semibold text-slate-600">Review / transition reason<textarea className="mt-1 min-h-20 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add the reason, decision reference, or review note"/></label>
      <div className="mt-4 flex flex-wrap gap-2"><button disabled={!canEdit} onClick={review} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40">Record academic review</button><button disabled={!canEdit || selected.student.status !== 'Active'} onClick={() => updateLifecycle('On Leave')} className="rounded-xl border border-amber-200 px-3 py-2.5 text-sm font-semibold text-amber-700 disabled:opacity-40">Place on leave</button><button disabled={!canEdit || selected.student.status !== 'Active'} onClick={() => updateLifecycle('Suspended')} className="rounded-xl border border-rose-200 px-3 py-2.5 text-sm font-semibold text-rose-700 disabled:opacity-40">Suspend</button><button disabled={!canEdit || !['On Leave', 'Suspended'].includes(selected.student.status)} onClick={() => updateLifecycle('Active')} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-40">Reactivate</button></div>
      <div className="mt-5"><h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><ShieldAlert className="size-4 text-emerald-700"/>Review history</h3><div className="mt-2 space-y-2">{progressionEvents.filter((event) => event.studentId === selected.student.id).map((event) => <div key={event.id} className="rounded-xl border border-slate-100 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-slate-800">{event.standing}</span><span className="text-xs text-slate-400">{new Date(event.reviewedAt).toLocaleString()}</span></div><p className="mt-1 text-xs text-slate-500">CGPA {event.cgpa === null ? 'not available' : event.cgpa.toFixed(2)} · threshold {event.threshold.toFixed(2)}</p><p className="mt-1 text-sm text-slate-600">{event.note}</p></div>)}{!progressionEvents.some((event) => event.studentId === selected.student.id) && <p className="text-xs text-slate-400">No progression reviews have been recorded.</p>}</div></div>
    </section>}
    <p className="text-xs leading-5 text-slate-400">This phase calculates academic standing using available SIS grade records and the configured probation CGPA/repeat policy. It does not automatically promote students between semesters because program credit requirements, semester sequencing, and promotion rules are not configured in the current data model. Records are currently stored in browser-backed Redux persistence, not a server database.</p>
  </div>;
}

function Metric({ label, value }: { label: string; value: number | string }) { return <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{typeof value === 'number' ? value : value}</p></div>; }
