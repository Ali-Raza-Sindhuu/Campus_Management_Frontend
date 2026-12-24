import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeftRight, CalendarClock, CheckCircle2, ClipboardCheck, Lock, LogOut, Plus, Trash2, Undo2 } from 'lucide-react';
import { studentCheck, studentDropOwn, studentRegister, submitRequest } from '@/features/registration/api';
import { useStudentOffer, useStudentRegistrationMutation, useStudentRequests, useStudentTerms } from '@/features/registration/queries';
import { CreditMeter, RuleChecks, TermSelect, TypeBadge, defaultTerm, formatSchedule } from '@/features/registration/components/RegistrationUi';
import { clock, nowInPakistan } from '@/portals/shared/kit';
import { Badge, Button, ConfirmDialog, EmptyState, PageHeader, StatusBadge, usePrompt } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatDateTime, formatMoney } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

/** One offered section with its checkbox and any failing rules. Declared outside the page so ticking keeps focus. */
function OfferRow({ row, checked, open, onToggle, onAsk, asked }) {
  return (
    <li className={cn('flex items-start gap-3 px-4 py-3', checked && 'bg-brand-50/60')}>
      <label className={cn('flex min-w-0 flex-1 items-start gap-3', open && (row.ok ? 'cursor-pointer' : 'cursor-not-allowed'))}>
        {open && <input type="checkbox" className="mt-1 size-4 accent-brand-600" disabled={!row.ok && !checked} checked={checked} onChange={() => onToggle(row.sectionId)} />}
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2"><span className="font-mono text-[13px] font-semibold">{row.courseCode}</span><span className="text-[13.5px] font-medium text-ink-900">{row.courseTitle}</span><TypeBadge type={row.type} />{row.provisional && <Badge intent="info">Prerequisite in progress</Badge>}</span>
          <span className="block text-[12.5px] text-ink-500">{row.credits} credits · Sec {row.sectionCode} · {formatSchedule(row.schedule, clock)} · {row.instructorName ?? 'Instructor TBA'} · {row.seatsLeft} seats left</span>
          {!row.ok && <div className="mt-1"><RuleChecks checks={row.checks.filter((item) => !item.ok)} compact forStudent /></div>}
        </span>
      </label>
      {onAsk && row.ok && (asked ? <span className="shrink-0 text-[12.5px] text-ink-500">Request sent</span> : <Button size="sm" variant="secondary" onClick={() => onAsk(row)}><Plus className="size-3.5" />Ask to add</Button>)}
    </li>
  );
}

/** S-04 Course registration — docs/14 S-04, rules docs/13 RG1–RG12 (RG11a self-remove). The server decides; Check shows every rule before saving. */
export default function StudentRegistrationPage() {
  useDocumentTitle('Course registration');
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
  const canRemove = Boolean(data?.window) && data?.change.mode === 'drop' && !(data?.change.classesStart && nowInPakistan().date >= data.change.classesStart);
  const myRequests = (requests.data ?? []).filter((row) => String(row.termId) === termId);
  // RG11: while only add/drop is open, a course is added by request, not by ticking it.
  const askMode = Boolean(data?.change.addDropOpen) && !data?.registrationOpen && !blocked.length;
  const pending = new Set(myRequests.filter((row) => row.status === 'pending').map((row) => Number(row.classSectionId)));
  const toggle = (id) => setCart((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  const body = { termId: Number(termId), sectionIds: cart };

  const otherSections = (row) => offered.filter((item) => item.courseCode === row.courseCode && item.sectionId !== row.classSectionId);

  const change = async (row, action) => {
    const values = await prompt({
      title: action === 'add' ? `Ask to add ${row.courseCode}?` : action === 'withdraw' ? `Withdraw from ${row.courseCode}?` : action === 'swap' ? `Change section of ${row.courseCode}` : `Drop ${row.courseCode}?`,
      description: action === 'withdraw' ? `Your transcript will show W (no effect on CGPA). Allowed until ${formatDate(data.change.withdrawUntil)}.` : 'Your advisor gives an opinion, then the Registrar or your HOD decides. You see the answer on this page.',
      submitLabel: 'Send request',
      fields: [
        ...(action === 'swap' ? [{ name: 'to', label: 'New section', type: 'select', required: true, options: otherSections(row).map((item) => ({ value: String(item.sectionId), label: `Sec ${item.sectionCode} · ${formatSchedule(item.schedule, clock)}` })) }] : []),
        { name: 'reason', label: 'Reason', type: 'textarea', required: true },
      ],
    });
    if (!values) return;
    ask.mutate({ termId: Number(termId), action, classSectionId: row.classSectionId ?? row.sectionId, toClassSectionId: values.to ? Number(values.to) : undefined, reason: values.reason.trim() },
      { onSuccess: () => toast.success('Request sent'), onError: (error) => toast.error(error.message) });
  };

  return (
    <div>
      <PageHeader title="Course registration" description={askMode ? 'Registration is over. Until add/drop closes you can ask to add, change or drop a course.' : data && !data.registrationOpen ? 'What is offered to you, and the courses you are registered in.' : 'Choose your sections, check them, then register. Either all chosen courses are saved or none.'} actions={<TermSelect terms={terms.data ?? []} value={termId} onChange={setPicked} />} />
      {offer.isLoading ? <p className="mt-6 text-sm text-ink-500">Loading…</p> : offer.error ? <p role="alert" className="mt-6 text-danger-700">{offer.error.message}</p> : data && (
        <>
          <section className="mt-5 grid gap-3 rounded-xl border border-ink-200 bg-white p-4 md:grid-cols-[1fr_1fr_1.2fr]">
            <div className="flex items-start gap-2.5">
              <CalendarClock className={cn('mt-0.5 size-5', data.window ? 'text-success-700' : 'text-ink-400')} aria-hidden="true" />
              <div className="text-[13px]"><p className="font-semibold text-ink-900">{data.window ? `${data.window.windowType === 'late' ? 'Late registration' : 'Registration'} open` : 'Registration closed'}</p>
                <p className="text-ink-500">{data.window ? `Until ${formatDateTime(data.window.closesAt)}${data.window.windowType === 'late' ? ' · late fee applies' : ''}` : data.change.addDropOpen ? 'Add/drop is open: ask for a change below.' : data.nextWindow ? `Opens ${formatDateTime(data.nextWindow.opensAt)}, until ${formatDate(data.nextWindow.closesAt)}` : 'No date is announced yet.'}</p></div>
            </div>
            <div className="text-[13px]">{blocked.length ? <div className="flex items-start gap-2.5 text-danger-700"><Lock className="mt-0.5 size-5 shrink-0" aria-hidden="true" /><div><p className="font-semibold">You cannot register yet</p><RuleChecks checks={blocked} compact forStudent /></div></div>
              : <div className="flex items-start gap-2.5"><CheckCircle2 className="mt-0.5 size-5 text-success-700" aria-hidden="true" /><div><p className="font-semibold text-ink-900">Semester {data.student.semesterNo} activated</p><p className="text-ink-500">{data.student.cgpa === null ? 'Your CGPA is hidden while your results are on hold' : `No holds, CGPA ${Number(data.student.cgpa).toFixed(2)}`}</p></div></div>}</div>
            <CreditMeter load={data.load} selected={selectedCredits} />
          </section>
          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="space-y-5">
              <section className="overflow-hidden rounded-xl border border-ink-200 bg-white">
                <h2 className="border-b border-ink-100 px-4 py-3 text-[14.5px] font-semibold">Offered for my batch{data.student.semesterNo ? `, semester ${data.student.semesterNo}` : ''}</h2>
                {mine.length ? <ul className="divide-y divide-ink-100">{mine.map((row) => <OfferRow key={row.sectionId} row={row} checked={cart.includes(row.sectionId)} open={data.registrationOpen} onToggle={toggle} onAsk={askMode ? (item) => change(item, 'add') : null} asked={pending.has(row.sectionId)} />)}</ul> : <p className="px-4 py-4 text-[13px] text-ink-500">Nothing open for your batch in this term.</p>}
              </section>
              {others.length > 0 && (
                <section className="overflow-hidden rounded-xl border border-ink-200 bg-white">
                  <h2 className="border-b border-ink-100 px-4 py-3 text-[14.5px] font-semibold">Repeat, improvement and backlog courses</h2>
                  <ul className="divide-y divide-ink-100">{others.map((row) => <OfferRow key={row.sectionId} row={row} checked={cart.includes(row.sectionId)} open={data.registrationOpen} onToggle={toggle} onAsk={askMode ? (item) => change(item, 'add') : null} asked={pending.has(row.sectionId)} />)}</ul>
                </section>
              )}
            </div>
            <aside className="space-y-4">
              {data.registrationOpen && <section className="rounded-xl border border-ink-200 bg-white p-4">
                <h2 className="text-[14.5px] font-semibold">Selection</h2>
                {selected.length ? <ul className="mt-2 space-y-1 text-[13px]">{selected.map((row) => <li key={row.sectionId} className="flex justify-between"><span className="font-mono">{row.courseCode}</span><span>{row.credits} cr</span></li>)}</ul> : <p className="mt-2 text-[13px] text-ink-500">Tick sections on the left.</p>}
                {result && (
                  <div className="mt-3 space-y-2 border-t border-ink-100 pt-3">
                    {result.sections.map((row) => <div key={row.sectionId}><p className="text-[12.5px] font-semibold">{row.courseCode}</p><RuleChecks checks={row.checks} compact forStudent /></div>)}
                    <RuleChecks checks={[result.load.check]} compact forStudent />
                    {result.load.warning && <p className="text-[12.5px] text-warning-700">{result.load.warning}</p>}
                    <p className={cn('text-[13px] font-semibold', result.ok ? 'text-success-700' : 'text-danger-700')}>{result.ok ? 'All checks pass.' : 'Nothing is saved until the red items are fixed.'}</p>
                  </div>
                )}
                <div className="mt-4 flex gap-2">
                  <Button variant="secondary" className="flex-1" disabled={!cart.length} loading={check.isPending} onClick={() => check.mutate(body, { onSuccess: setResult, onError: (error) => toast.error(error.message) })}>Check</Button>
                  <Button className="flex-1" disabled={!result?.ok || !data.registrationOpen} loading={save.isPending} onClick={() => save.mutate(body, {
                    onSuccess: (done) => { toast.success(`${done.registered.length} course${done.registered.length === 1 ? '' : 's'} registered${done.lateFine ? `, late fee ${formatMoney(done.lateFine.amount)} added to your fees` : ''}`); setCart([]); },
                    onError: (error) => toast.error(error.message),
                  })}>Register</Button>
                </div>
              </section>}
              <section className="rounded-xl border border-ink-200 bg-white p-4">
                <h2 className="text-[14.5px] font-semibold">My change requests</h2>
                {myRequests.length ? <ul className="mt-2 space-y-2 text-[13px]">{myRequests.map((row) => <li key={row.id}><span className="flex justify-between gap-2"><span>{row.action === 'withdraw' ? 'Withdraw' : row.action === 'swap' ? 'Swap' : row.action === 'add' ? 'Add' : 'Drop'} {row.courseCode}</span><StatusBadge status={row.status} /></span>{row.reviewNote && <span className="block text-[12px] text-ink-500">{row.reviewNote}</span>}</li>)}</ul> : <p className="mt-2 text-[13px] text-ink-500">None for this term.</p>}
              </section>
            </aside>
          </div>
          <section className="mt-5 overflow-hidden rounded-xl border border-ink-200 bg-white">
            <h2 className="flex items-center justify-between border-b border-ink-100 px-4 py-3 text-[14.5px] font-semibold">My registered courses
              <span className="text-[12.5px] font-normal text-ink-500">{data.change.mode === 'drop' ? (data.change.addDropOpen ? 'Add/drop is open' : 'Removed before classes start, a course leaves no mark on your record') : data.change.mode === 'withdraw' ? `Withdrawal (W) until ${formatDate(data.change.withdrawUntil)}` : 'Changes are closed'}</span></h2>
            {registered.length ? (
              <ul className="divide-y divide-ink-100">
                {registered.map((row) => (
                  <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px]">
                    <span><span className="font-mono font-semibold">{row.courseCode}</span> {row.courseTitle} <span className="text-ink-500">· Sec {row.sectionCode} · {row.credits} cr</span> <TypeBadge type={row.enrollmentType} /></span>
                    <span className="flex gap-2">
                      {canRemove && <Button size="sm" variant="secondary" onClick={() => setRemoving(row)}><Trash2 className="size-3.5" />Remove</Button>}
                      {!canRemove && data.change.mode === 'drop' && data.change.addDropOpen && <>
                        {otherSections(row).length > 0 && <Button size="sm" variant="secondary" onClick={() => change(row, 'swap')}><ArrowLeftRight className="size-3.5" />Swap</Button>}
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
