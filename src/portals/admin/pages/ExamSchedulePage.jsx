import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, CalendarPlus, CalendarRange, Send, Sparkles, XCircle } from 'lucide-react';
import { createExamSession, generateDateSheet, publishDateSheet, transitionExamSession } from '@/features/exams/api';
import { useExamMutation, useExamSections, useExamSessions, useExamTerms } from '@/features/exams/queries';
import { ExamTermSelect, PaperStatusBadge, paperDay, paperDayKey, paperTime, useDefaultExamTerm } from '@/features/exams/components/ExamUi';
import { Tile } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, Card, Dialog, Drawer, EmptyState, Field, Input, PageHeader, SegmentedControl, Select } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { cn } from '@/shared/lib/cn';

const TYPES = [{ value: 'final', label: 'Final' }, { value: 'midterm', label: 'Midterm' }];

/** A-501 Date sheet — docs/13 §9.0 EX1: one paper per section, no student clash, generate → preview → save, publish. */
export default function ExamSchedulePage() {
  useDocumentTitle('Date sheet');
  const { data: me } = useMe();
  const terms = useExamTerms();
  const [termId, setTermId] = useDefaultExamTerm(terms.data ?? []);
  const [examType, setExamType] = useState('final');
  const sessions = useExamSessions({ termId, examType });
  const [generating, setGenerating] = useState(false);
  const [adding, setAdding] = useState(false);
  const publish = useExamMutation(publishDateSheet);
  const transition = useExamMutation(transitionExamSession);
  const canEdit = hasPermission(me, 'exams.schedule.create');
  const canPublish = hasPermission(me, 'exams.schedule.publish');
  const data = sessions.data ?? { sessions: [], heavyDays: [], unscheduled: [] };
  const live = data.sessions.filter((row) => row.status !== 'cancelled');
  const drafts = live.filter((row) => row.status === 'scheduled').length;
  const days = useMemo(() => {
    const map = new Map();
    for (const row of data.sessions) { const key = paperDayKey(row.startsAt); if (!map.has(key)) map.set(key, []); map.get(key).push(row); }
    return [...map.entries()];
  }, [data.sessions]);
  const heavy = new Map(data.heavyDays.map((row) => [row.date, row.students]));

  const doPublish = () => publish.mutate({ termId: Number(termId), examType }, { onSuccess: (result) => toast.success(`${result.published} paper${result.published === 1 ? '' : 's'} published — students can see the date sheet`), onError: (error) => toast.error(error.message) });
  const doTransition = (row, status) => transition.mutate({ id: row.id, status }, { onSuccess: () => toast.success(status === 'cancelled' ? 'Paper cancelled' : 'Paper published'), onError: (error) => toast.error(error.message) });

  return (
    <div>
      <PageHeader title="Date sheet" description="One paper per section. No student may sit two papers at once; more than two papers on one day is flagged. Students see a paper once it is published."
        actions={<div className="flex flex-wrap items-center gap-2">
          <ExamTermSelect terms={terms.data ?? []} value={termId} onChange={setTermId} />
          {canEdit && <Button variant="secondary" onClick={() => setAdding(true)}><CalendarPlus className="size-4" />Add paper</Button>}
          {canEdit && <Button onClick={() => setGenerating(true)} disabled={!data.unscheduled.length}><Sparkles className="size-4" />Generate</Button>}
        </div>} />
      <div className="mt-4"><SegmentedControl value={examType} onChange={setExamType} items={TYPES} label="Exam type" /></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Papers scheduled" value={live.length} foot={`${data.unscheduled.length} section${data.unscheduled.length === 1 ? '' : 's'} still without a paper`} icon={CalendarRange} tone={data.unscheduled.length ? 'warn' : 'default'} />
        <Tile label="Draft (not visible)" value={drafts} foot="Publish to show students" icon={Send} tone={drafts ? 'warn' : 'default'} />
        <Tile label="Exam days" value={days.length} foot={days.length ? `${paperDay(days[0][1][0].startsAt)} onwards` : 'Nothing scheduled'} icon={CalendarRange} />
        <Tile label="Heavy days" value={data.heavyDays.length} foot={`Students with more than ${data.maxPapersPerDay ?? 2} papers a day`} icon={AlertTriangle} tone={data.heavyDays.length ? 'warn' : 'default'} />
      </div>
      {canPublish && drafts > 0 && (
        <Card className="mt-4 flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-[13.5px] text-ink-700"><b>{drafts}</b> {examType} paper{drafts === 1 ? ' is' : 's are'} still draft. Publishing shows the date sheet and roll-number slips to students.</p>
          <Button onClick={doPublish} loading={publish.isPending}><Send className="size-4" />Publish date sheet</Button>
        </Card>
      )}
      <div className="mt-6 space-y-4">
        {sessions.isLoading && <Card className="p-6 text-[13px] text-ink-500">Loading…</Card>}
        {!sessions.isLoading && !days.length && <EmptyState icon={CalendarRange} title={`No ${examType} papers yet`} description="Use Generate to place every section into dates and slots without clashes, or add papers one by one." />}
        {days.map(([day, list]) => (
          <Card key={day} className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-ink-100 bg-ink-25 px-4 py-2.5">
              <h2 className="text-[14px] font-semibold text-ink-900">{paperDay(list[0].startsAt)}</h2>
              {heavy.get(day) && <Badge intent="warning"><AlertTriangle className="size-3.5" />{heavy.get(day)} student{heavy.get(day) === 1 ? '' : 's'} with more than {data.maxPapersPerDay} papers</Badge>}
            </div>
            <ul className="divide-y divide-ink-100">
              {list.map((row) => (
                <li key={row.id} className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-[13px]', row.status === 'cancelled' && 'opacity-60')}>
                  <span className="w-40 shrink-0 tabular-nums text-ink-700">{paperTime(row.startsAt, row.durationMin)}</span>
                  <span className="min-w-0 flex-1"><span className="font-mono font-semibold">{row.courseCode}</span> {row.courseTitle} <span className="text-ink-500">· Sec {row.sectionCode} · {row.batchCode ?? 'Open'} · {row.enrolled} students</span>
                    <span className="block text-[12px] text-ink-500">{row.instructorName ?? 'Instructor TBA'} · {row.rooms ? `Rooms ${row.rooms} · ${row.assignedSeats} seated` : 'No room yet'}</span></span>
                  <PaperStatusBadge status={row.status} />
                  {canPublish && row.status === 'scheduled' && <Button size="sm" variant="ghost" onClick={() => doTransition(row, 'published')}><Send className="size-4" />Publish</Button>}
                  {canPublish && row.status !== 'cancelled' && <Button size="sm" variant="ghost" onClick={() => doTransition(row, 'cancelled')}><XCircle className="size-4" />Cancel</Button>}
                </li>
              ))}
            </ul>
          </Card>
        ))}
        {data.unscheduled.length > 0 && days.length > 0 && (
          <p className="text-[13px] text-warning-700">Without a {examType} paper: {data.unscheduled.map((row) => `${row.courseCode} (${row.sectionCode})`).join(', ')}</p>
        )}
      </div>
      <GenerateDrawer open={generating} onOpenChange={setGenerating} termId={termId} examType={examType} />
      <AddPaperDialog open={adding} onOpenChange={setAdding} termId={termId} examType={examType} />
    </div>
  );
}

function GenerateDrawer({ open, onOpenChange, termId, examType }) {
  const [form, setForm] = useState({ from: '', days: 6, skipFriday: true, slots: '09:00, 13:30', durationMin: examType === 'final' ? 180 : 90 });
  const [preview, setPreview] = useState(null);
  const run = useExamMutation(generateDateSheet);
  const set = (patch) => { setForm((value) => ({ ...value, ...patch })); setPreview(null); };
  const dates = useMemo(() => {
    if (!form.from) return [];
    const list = []; const day = new Date(`${form.from}T00:00:00Z`);
    while (list.length < Number(form.days) && list.length < 40) {
      const weekday = day.getUTCDay();
      if (weekday !== 0 && !(form.skipFriday && weekday === 5)) list.push(day.toISOString().slice(0, 10));
      day.setUTCDate(day.getUTCDate() + 1);
    }
    return list;
  }, [form.from, form.days, form.skipFriday]);
  const slots = form.slots.split(',').map((value) => value.trim()).filter((value) => /^\d{2}:\d{2}$/.test(value));
  const body = (save) => ({ termId: Number(termId), examType, dates, slots, durationMin: Number(form.durationMin), save });
  const go = (save) => run.mutate(body(save), {
    onSuccess: (result) => { if (save) { toast.success(`${result.saved} papers saved as draft`); onOpenChange(false); setPreview(null); } else setPreview(result); },
    onError: (error) => toast.error(error.message),
  });
  return (
    <Drawer open={open} onOpenChange={onOpenChange} title={`Generate ${examType} date sheet`} description="Sections are placed largest first into the earliest slot where none of their students has another paper, avoiding more than two papers a day where possible."
      footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => go(false)} loading={run.isPending && !preview} disabled={!dates.length || !slots.length}>Preview</Button>
        <Button onClick={() => go(true)} disabled={!preview?.preview.length} loading={run.isPending && Boolean(preview)}>Save {preview?.preview.length ?? ''} papers</Button></div>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First exam day" required>{(field) => <Input id={field.id} type="date" value={form.from} onChange={(event) => set({ from: event.target.value })} />}</Field>
        <Field label="Exam days" helper="Sundays are skipped">{(field) => <Input id={field.id} type="number" min="1" max="30" value={form.days} onChange={(event) => set({ days: event.target.value })} />}</Field>
        <Field label="Start times" helper="Comma separated, 24-hour (09:00, 13:30)">{(field) => <Input id={field.id} value={form.slots} onChange={(event) => set({ slots: event.target.value })} />}</Field>
        <Field label="Duration (minutes)">{(field) => <Input id={field.id} type="number" min="30" max="300" step="15" value={form.durationMin} onChange={(event) => set({ durationMin: event.target.value })} />}</Field>
      </div>
      <label className="mt-3 flex items-center gap-2 text-[13px] text-ink-700"><input type="checkbox" className="size-4 accent-brand-600" checked={form.skipFriday} onChange={(event) => set({ skipFriday: event.target.checked })} />Skip Fridays</label>
      {dates.length > 0 && <p className="mt-3 text-[12.5px] text-ink-500">{dates.length} days × {slots.length} slots = {dates.length * slots.length} slots: {dates.map((date) => paperDay(`${date}T12:00:00+05:00`)).join(' · ')}</p>}
      {preview && (
        <div className="mt-5">
          <p className="text-[13.5px] font-semibold text-ink-900">{preview.preview.length} placed · {preview.unplaced.length} not placed · {preview.preview.filter((row) => row.heavy).length} on a heavy day</p>
          <ul className="mt-2 max-h-96 divide-y divide-ink-100 overflow-y-auto rounded-lg border border-ink-200">
            {preview.preview.map((row) => (
              <li key={row.classSectionId} className="flex items-center justify-between gap-3 px-3 py-2 text-[12.5px]">
                <span><span className="font-mono font-semibold">{row.courseCode}</span> · Sec {row.sectionCode} <span className="text-ink-500">· {row.students} students</span></span>
                <span className="flex items-center gap-2 tabular-nums">{paperDay(row.startsAt)} {row.time}{row.heavy && <Badge intent="warning">3rd paper that day</Badge>}</span>
              </li>
            ))}
            {preview.unplaced.map((row) => <li key={row.id} className="px-3 py-2 text-[12.5px] text-danger-700"><span className="font-mono font-semibold">{row.courseCode}</span> · {row.reason} — add more days or slots</li>)}
          </ul>
        </div>
      )}
    </Drawer>
  );
}

function AddPaperDialog({ open, onOpenChange, termId, examType }) {
  const sections = useExamSections(open ? termId : undefined);
  const [form, setForm] = useState({ classSectionId: '', date: '', time: '09:00', durationMin: examType === 'final' ? 180 : 90 });
  const save = useExamMutation(createExamSession);
  const submit = () => save.mutate({ termId: Number(termId), examType, classSectionId: Number(form.classSectionId), startsAt: `${form.date}T${form.time}:00+05:00`, durationMin: Number(form.durationMin) }, {
    onSuccess: () => { toast.success('Paper added as draft'); onOpenChange(false); }, onError: (error) => toast.error(error.message),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`Add ${examType} paper`} description="Clashes with other papers of the same students are refused.">
      <div className="grid gap-3">
        <Field label="Section" required>{(field) => <Select id={field.id} value={form.classSectionId} onChange={(event) => setForm({ ...form, classSectionId: event.target.value })}>
          <option value="">Choose a section</option>{(sections.data ?? []).map((row) => <option key={row.id} value={row.id}>{row.courseCode} · {row.courseTitle} · Sec {row.code}</option>)}</Select>}</Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Date" required>{(field) => <Input id={field.id} type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />}</Field>
          <Field label="Start" required>{(field) => <Input id={field.id} type="time" value={form.time} onChange={(event) => setForm({ ...form, time: event.target.value })} />}</Field>
          <Field label="Minutes">{(field) => <Input id={field.id} type="number" min="30" max="300" step="15" value={form.durationMin} onChange={(event) => setForm({ ...form, durationMin: event.target.value })} />}</Field>
        </div>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit} loading={save.isPending} disabled={!form.classSectionId || !form.date}>Add paper</Button></div>
      </div>
    </Dialog>
  );
}
