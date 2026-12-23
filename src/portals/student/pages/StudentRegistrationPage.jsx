import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeftRight, CalendarClock, CheckCircle2, ClipboardCheck, Lock, LogOut, Trash2, Undo2 } from 'lucide-react';
import { studentCheck, studentDropOwn, studentRegister, submitRequest } from '@/features/registration/api';
import { useStudentOffer, useStudentRegistrationMutation, useStudentRequests, useStudentTerms } from '@/features/registration/queries';
import { CreditMeter, RuleChecks, TermSelect, TypeBadge, defaultTerm, formatSchedule } from '@/features/registration/components/RegistrationUi';
import { Badge, Button, ConfirmDialog, EmptyState, PageHeader, StatusBadge, usePrompt } from '@/shared/ui';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

/** One offered section with its checkbox and any failing rules. Declared outside the page so ticking keeps focus. */
function OfferRow({ row, checked, open, onToggle }) {
  return (
    <li className={cn('px-4 py-3', checked && 'bg-brand-50/60')}>
      <label className={cn('flex items-start gap-3', row.ok ? 'cursor-pointer' : 'cursor-not-allowed')}>
        <input type="checkbox" className="mt-1 size-4 accent-brand-600" disabled={!open || (!row.ok && !checked)} checked={checked} onChange={() => onToggle(row.sectionId)} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2"><span className="font-mono text-[13px] font-semibold">{row.courseCode}</span><span className="text-[13.5px] font-medium text-ink-900">{row.courseTitle}</span><TypeBadge type={row.type} />{row.provisional && <Badge intent="info">Prerequisite in progress</Badge>}</span>
          <span className="block text-[12.5px] text-ink-500">{row.credits} credits · Sec {row.sectionCode} · {formatSchedule(row.schedule)} · {row.instructorName ?? 'Instructor TBA'} · {row.seatsLeft} seats left</span>
          {!row.ok && <div className="mt-1"><RuleChecks checks={row.checks.filter((item) => !item.ok)} compact /></div>}
        </span>
      </label>
    </li>
  );
}

/** S-04 Course registration — docs/14 S-04, rules docs/13 RG1–RG12 (RG11a self-remove). The server decides; Check shows every rule before saving. */
export default function StudentRegistrationPage() {
  const terms = useStudentTerms();
  const [picked, setPicked] = useState('');
  const termId = picked || defaultTerm(terms.data ?? [], 'next');
  const offer = useStudentOffer(termId);
  const requests = useStudentRequests();
  const [cart, setCart] = useState([]);
  const [result, setResult] = useState(null);
  const check = useStudentRegistrationMutation(studentCheck);
  const save = useStudentRegistrationMutation(studentRegister);
  const ask = useStudentRegistrationMutation(submitRequest);
  const remove = useStudentRegistrationMutation(studentDropOwn);
  const [removing, setRemoving] = useState(null);
  const [prompt, promptDialog] = usePrompt();
  useEffect(() => { setCart([]); setResult(null); }, [termId]);
  useEffect(() => setResult(null), [cart]);

  const data = offer.data;
  const offered = data?.offered ?? [];
  const mine = offered.filter((row) => row.forMyBatch);
  const others = offered.filter((row) => !row.forMyBatch);
  const selected = useMemo(() => offered.filter((row) => cart.includes(row.sectionId)), [offered, cart]);
  const selectedCredits = selected.reduce((sum, row) => sum + Number(row.credits), 0);
  const registered = (data?.registered ?? []).filter((row) => row.status === 'registered');
  const blocked = (data?.eligibility ?? []).filter((item) => !item.ok);
  // RG11a: own courses can be removed directly while the own window is open and classes have not started.
  const canRemove = Boolean(data?.window) && data?.change.mode === 'drop' && !(data?.change.classesStart && new Date().toISOString().slice(0, 10) >= data.change.classesStart);
  const myRequests = (requests.data ?? []).filter((row) => String(row.termId) === termId);
  const toggle = (id) => setCart((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  const body = { termId: Number(termId), sectionIds: cart };

  const change = async (row, action) => {
    const values = await prompt({
      title: action === 'withdraw' ? `Withdraw from ${row.courseCode}?` : action === 'swap' ? `Change section of ${row.courseCode}` : `Drop ${row.courseCode}?`,
      description: action === 'withdraw' ? `Your transcript will show W (no effect on CGPA). Allowed until ${formatDate(data.change.withdrawUntil)}.` : 'The Registrar or your HOD decides; the rules are checked again on approval.',
      submitLabel: 'Send request',
      fields: [
        ...(action === 'swap' ? [{ name: 'to', label: 'New section', type: 'select', required: true, options: offered.filter((item) => item.courseCode === row.courseCode && item.sectionId !== row.classSectionId).map((item) => ({ value: String(item.sectionId), label: `Sec ${item.sectionCode} · ${formatSchedule(item.schedule)}` })) }] : []),
        { name: 'reason', label: 'Reason', type: 'textarea', required: true },
      ],
    });
    if (!values) return;
    ask.mutate({ termId: Number(termId), action, classSectionId: row.classSectionId, toClassSectionId: values.to ? Number(values.to) : undefined, reason: values.reason.trim() },
      { onSuccess: () => toast.success('Request sent'), onError: (error) => toast.error(error.message) });
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Course registration" description="Choose your sections, press Check to see every rule, then Register. Either all chosen courses are saved or none." actions={<TermSelect terms={terms.data ?? []} value={termId} onChange={setPicked} />} />
      {offer.isLoading ? <p className="mt-6 text-sm text-ink-500">Loading…</p> : offer.error ? <p role="alert" className="mt-6 text-danger-700">{offer.error.message}</p> : data && (
        <>
          <section className="mt-5 grid gap-3 rounded-xl border border-ink-200 bg-white p-4 md:grid-cols-[1fr_1fr_1.2fr]">
            <div className="flex items-start gap-2.5">
              <CalendarClock className={cn('mt-0.5 size-5', data.window ? 'text-success-700' : 'text-ink-400')} aria-hidden="true" />
              <div className="text-[13px]"><p className="font-semibold text-ink-900">{data.window ? `${data.window.windowType === 'late' ? 'Late registration' : 'Registration'} open` : 'Registration closed'}</p>
                <p className="text-ink-500">{data.window ? `Until ${formatDateTime(data.window.closesAt)}${data.window.windowType === 'late' ? ' · late fee applies' : ''}` : 'Watch announcements for the registration window.'}</p></div>
            </div>
            <div className="text-[13px]">{blocked.length ? <div className="flex items-start gap-2.5 text-danger-700"><Lock className="mt-0.5 size-5 shrink-0" aria-hidden="true" /><div><p className="font-semibold">You cannot register yet</p><RuleChecks checks={blocked} compact /></div></div>
              : <div className="flex items-start gap-2.5"><CheckCircle2 className="mt-0.5 size-5 text-success-700" aria-hidden="true" /><div><p className="font-semibold text-ink-900">Semester {data.student.semesterNo} activated</p><p className="text-ink-500">No holds · CGPA {Number(data.student.cgpa ?? 0).toFixed(2)}</p></div></div>}</div>
            <CreditMeter load={data.load} selected={selectedCredits} />
          </section>
          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="space-y-5">
              <section className="overflow-hidden rounded-xl border border-ink-200 bg-white">
                <h2 className="border-b border-ink-100 px-4 py-3 text-[14.5px] font-semibold">Offered for my batch · semester {data.student.semesterNo ?? '—'}</h2>
                {mine.length ? <ul className="divide-y divide-ink-100">{mine.map((row) => <OfferRow key={row.sectionId} row={row} checked={cart.includes(row.sectionId)} open={data.registrationOpen} onToggle={toggle} />)}</ul> : <p className="px-4 py-4 text-[13px] text-ink-500">Nothing open for your batch in this term.</p>}
              </section>
              {others.length > 0 && (
                <section className="overflow-hidden rounded-xl border border-ink-200 bg-white">
                  <h2 className="border-b border-ink-100 px-4 py-3 text-[14.5px] font-semibold">Repeat, improvement and backlog courses</h2>
                  <ul className="divide-y divide-ink-100">{others.map((row) => <OfferRow key={row.sectionId} row={row} checked={cart.includes(row.sectionId)} open={data.registrationOpen} onToggle={toggle} />)}</ul>
                </section>
              )}
            </div>
            <aside className="space-y-4">
              <section className="rounded-xl border border-ink-200 bg-white p-4">
                <h2 className="text-[14.5px] font-semibold">Selection</h2>
                {selected.length ? <ul className="mt-2 space-y-1 text-[13px]">{selected.map((row) => <li key={row.sectionId} className="flex justify-between"><span className="font-mono">{row.courseCode}</span><span>{row.credits} cr</span></li>)}</ul> : <p className="mt-2 text-[13px] text-ink-500">Tick sections on the left.</p>}
                {result && (
                  <div className="mt-3 space-y-2 border-t border-ink-100 pt-3">
                    {result.sections.map((row) => <div key={row.sectionId}><p className="text-[12.5px] font-semibold">{row.courseCode}</p><RuleChecks checks={row.checks} compact /></div>)}
                    <RuleChecks checks={[result.load.check]} compact />
                    {result.load.warning && <p className="text-[12.5px] text-warning-700">{result.load.warning}</p>}
                    <p className={cn('text-[13px] font-semibold', result.ok ? 'text-success-700' : 'text-danger-700')}>{result.ok ? 'All checks pass.' : 'Fix the red items — nothing will be saved.'}</p>
                  </div>
                )}
                <div className="mt-4 flex gap-2">
                  <Button variant="secondary" className="flex-1" disabled={!cart.length} loading={check.isPending} onClick={() => check.mutate(body, { onSuccess: setResult, onError: (error) => toast.error(error.message) })}>Check</Button>
                  <Button className="flex-1" disabled={!result?.ok || !data.registrationOpen} loading={save.isPending} onClick={() => save.mutate(body, {
                    onSuccess: (done) => { toast.success(`${done.registered.length} course${done.registered.length === 1 ? '' : 's'} registered${done.lateFine ? ` · late fee Rs ${done.lateFine.amount} added to your fees` : ''}`); setCart([]); },
                    onError: (error) => toast.error(error.message),
                  })}>Register</Button>
                </div>
              </section>
              <section className="rounded-xl border border-ink-200 bg-white p-4">
                <h2 className="text-[14.5px] font-semibold">My change requests</h2>
                {myRequests.length ? <ul className="mt-2 space-y-2 text-[13px]">{myRequests.map((row) => <li key={row.id}><span className="flex justify-between gap-2"><span>{row.action === 'withdraw' ? 'Withdraw' : row.action === 'swap' ? 'Swap' : row.action === 'add' ? 'Add' : 'Drop'} {row.courseCode}</span><StatusBadge status={row.status} /></span>{row.reviewNote && <span className="block text-[12px] text-ink-500">{row.reviewNote}</span>}</li>)}</ul> : <p className="mt-2 text-[13px] text-ink-500">None for this term.</p>}
              </section>
            </aside>
          </div>
          <section className="mt-5 overflow-hidden rounded-xl border border-ink-200 bg-white">
            <h2 className="flex items-center justify-between border-b border-ink-100 px-4 py-3 text-[14.5px] font-semibold">My registered courses
              <span className="text-[12.5px] font-normal text-ink-500">{data.change.mode === 'drop' ? (data.change.addDropOpen ? 'Add/drop is open' : 'Changes before classes start are drops') : data.change.mode === 'withdraw' ? `Withdrawal (W) until ${formatDate(data.change.withdrawUntil)}` : 'Changes are closed'}</span></h2>
            {registered.length ? (
              <ul className="divide-y divide-ink-100">
                {registered.map((row) => (
                  <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px]">
                    <span><span className="font-mono font-semibold">{row.courseCode}</span> {row.courseTitle} <span className="text-ink-500">· Sec {row.sectionCode} · {row.credits} cr</span> <TypeBadge type={row.enrollmentType} /></span>
                    <span className="flex gap-2">
                      {canRemove && <Button size="sm" variant="secondary" onClick={() => setRemoving(row)}><Trash2 className="size-3.5" />Remove</Button>}
                      {!canRemove && data.change.mode === 'drop' && data.change.addDropOpen && <>
                        <Button size="sm" variant="secondary" onClick={() => change(row, 'swap')}><ArrowLeftRight className="size-3.5" />Swap</Button>
                        <Button size="sm" variant="secondary" onClick={() => change(row, 'drop')}><Undo2 className="size-3.5" />Drop</Button>
                      </>}
                      {data.change.mode === 'withdraw' && <Button size="sm" variant="secondary" onClick={() => change(row, 'withdraw')}><LogOut className="size-3.5" />Withdraw (W)</Button>}
                    </span>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon={ClipboardCheck} title="Nothing registered yet" description="Your registered courses appear here." />}
          </section>
        </>
      )}
      {promptDialog}
      <ConfirmDialog open={Boolean(removing)} onOpenChange={(open) => !open && setRemoving(null)} title={removing ? `Remove ${removing.courseCode}?` : ''}
        description="The seat is released and nothing appears on your transcript. You can register again while the window is open. A late registration fee already charged is not refunded."
        confirmLabel="Remove course" loading={remove.isPending}
        onConfirm={() => remove.mutate(removing.id, { onSuccess: () => { toast.success(`${removing.courseCode} removed`); setRemoving(null); }, onError: (error) => toast.error(error.message) })} />
    </div>
  );
}
