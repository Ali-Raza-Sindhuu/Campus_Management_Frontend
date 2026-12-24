import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertTriangle, Download, ExternalLink, FileText, Megaphone, Pin, Plus, Send, Trash2 } from 'lucide-react';
import { lockMyScheme, openClass, publishMyMarks, removePost, saveMyMarks, saveMyScheme, sharePost, submitMyResult, teacherPhotoUrl, useMySection, useMySectionResults, useSectionClasses, useSectionPosts, useTeacherMutation, useUnmarked } from '@/features/teaching/api';
import { DistributionBars, ResultStatusBadge } from '@/features/exams/components/ExamUi';
import { Gradebook, SchemeEditor } from '@/features/exams/components/Gradebook';
import { ActionDialog, Section } from '@/features/hr/components/HrUi';
import { DAYS, PersonPhoto, clock, dayShort, nowInPakistan } from '@/portals/shared/kit';
import { Badge, Button, Checkbox, ConfirmDialog, EmptyState, ErrorState, Field, Input, PageHeader, SearchInput, SegmentedControl, Skeleton, Tabs, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
import { useStartClass } from './TeacherDashboardPage';

const fail = (error) => toast.error(error.errors?.[0]?.message ?? error.message);

/** T-03 — everything about one section in four tabs. The tab is in the URL so links and Back work. */
export function SectionWorkspacePage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { data: d, error, refetch, isLoading } = useMySection(id);
  useDocumentTitle(d ? `${d.courseCode} ${d.courseTitle}` : 'Section');
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  return (
    <>
      <PageHeader title={d.courseTitle} breadcrumbs={[{ label: 'My sections', to: '/teacher/sections' }, { label: `${d.courseCode} ${d.batchCode ?? ''}` }]} badge={<ResultStatusBadge status={d.resultStatus ?? 'draft'} />}
        description={[`${d.courseCode}, ${d.batchCode ? `${d.batchCode} ` : ''}section ${d.sectionCode}`, d.termName, `${d.credits} credit hours`, d.slots.map((slot) => `${DAYS[slot.dayOfWeek - 1].slice(0, 3)} ${clock(slot.startTime)} in ${slot.roomCode ?? 'TBA'}`).join(', ')].filter(Boolean).join(' · ')} />
      <Tabs label="Section" value={params.get('tab') ?? 'students'} onValueChange={(tab) => setParams({ tab }, { replace: true })} tabs={[
        { value: 'students', label: 'Students', count: d.roster.length, content: <Roster d={d} /> },
        { value: 'attendance', label: 'Attendance', content: <Classes d={d} /> },
        { value: 'marks', label: 'Marks', content: <Marks sectionId={d.id} returnNote={d.returnNote} /> },
        { value: 'posts', label: 'Notices and materials', content: <Posts sectionId={d.id} /> },
      ]} />
    </>
  );
}

const csvCell = (value) => { const text = String(value ?? ''); return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`; };
function exportRoster(d) {
  const lines = [['Registration no', 'Name', 'Attendance %', 'Present', 'Late', 'Absent', 'Leave', 'Marks so far %'], ...d.roster.map((row) => [row.registrationNo, row.fullName, row.attendancePercent, row.present, row.late, row.absent, row.onLeave, row.totalPercent])];
  const url = URL.createObjectURL(new Blob([`\ufeff${lines.map((line) => line.map(csvCell).join(',')).join('\r\n')}`], { type: 'text/csv' }));
  const link = document.createElement('a'); link.href = url; link.download = `${d.courseCode}-${d.batchCode ?? d.sectionCode}-students.csv`; link.click(); URL.revokeObjectURL(url);
}

function Roster({ d }) {
  const [search, setSearch] = useState('');
  const [view, setView] = useState('all');
  const risky = d.roster.filter((row) => row.risk !== 'ok');
  const rows = (view === 'risk' ? risky : d.roster).filter((row) => `${row.fullName} ${row.registrationNo}`.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Name or registration number" className="w-full sm:w-72" />
        <SegmentedControl label="Show" value={view} onChange={setView} items={[{ value: 'all', label: 'All students' }, { value: 'risk', label: `Low attendance (${risky.length})` }]} />
        <Button variant="secondary" className="ml-auto" onClick={() => exportRoster(d)}><Download />Export</Button>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-xs ring-1 ring-ink-200">
        <table><thead><tr><th scope="col">Student</th><th scope="col" className="w-[34%]">Attendance</th><th scope="col">Absent</th><th scope="col">Marks so far</th></tr></thead>
          <tbody>{rows.map((row) => (
            <tr key={row.enrollmentId}>
              <td><span className="flex items-center gap-3"><PersonPhoto name={row.fullName} src={teacherPhotoUrl(row.studentId, row.photoVersion)} /><span><span className="block font-medium text-ink-900">{row.fullName}</span><span className="font-mono text-[12px] text-ink-500">{row.registrationNo}</span></span></span></td>
              <td>{row.attendancePercent === null ? <span className="text-ink-500">No class yet</span> : <span className="flex items-center gap-3"><span className="relative h-2 min-w-24 flex-1 rounded-full bg-ink-100"><span className={cn('absolute inset-y-0 left-0 rounded-full', row.risk === 'ok' ? 'bg-success-700' : row.attendancePercent < d.minPercent ? 'bg-danger-700' : 'bg-gold-500')} style={{ width: `${row.attendancePercent}%` }} /><span className="absolute -inset-y-1 w-px bg-ink-400" style={{ left: `${d.minPercent}%` }} title={`${d.minPercent}% needed for the final`} /></span><span className="w-12 text-right font-medium tabular-nums text-ink-900">{row.attendancePercent}%</span></span>}</td>
              <td className="tabular-nums">{row.absent} of {row.held}</td>
              <td className="tabular-nums">{row.totalPercent === null ? '—' : `${row.totalPercent}%`}</td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={4} className="py-10 text-center text-ink-500">{d.roster.length ? 'No student matches.' : 'No student is registered in this section.'}</td></tr>}</tbody></table>
      </div>
      <p className="mt-3 text-[12.5px] text-ink-500">The line on each bar is {d.minPercent}%, the attendance a student needs to sit the final.</p>
    </>
  );
}

function Classes({ d }) {
  const list = useSectionClasses(d.id);
  const unmarked = useUnmarked(d.id);
  const { start } = useStartClass();
  const open = useTeacherMutation(openClass);
  const [form, setForm] = useState(null);
  const slot = d.slots[0];
  const add = (event) => { event.preventDefault(); open.mutate({ sectionId: d.id, ...form }, { onSuccess: () => { setForm(null); toast.success('Class added. Open it from the list to mark attendance.'); }, onError: fail }); };
  if (list.error) return <ErrorState error={list.error} onRetry={list.refetch} />;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Section title="Classes held" bodyClassName="p-0" action={<Button size="sm" variant="secondary" onClick={() => setForm({ sessionDate: nowInPakistan().date, startTime: slot?.startTime ?? '09:00', endTime: slot?.endTime ?? '10:00', topic: '' })}><Plus />Extra class</Button>}>
        {list.isLoading ? <Skeleton className="m-5 h-48" /> : (
          <ul className="divide-y divide-ink-100">
            {list.data.map((row) => (
              <li key={row.id}><Link to={`/teacher/attendance/${row.id}`} className="grid grid-cols-[104px_1fr_auto] items-center gap-4 px-5 py-3 hover:bg-ink-25">
                <span className="text-[13px] font-medium text-ink-900">{dayShort(row.sessionDate)}<span className="block text-[12px] font-normal text-ink-500">{clock(row.startTime)}</span></span>
                <span className="min-w-0 truncate text-[13.5px] text-ink-700">{row.topic || <span className="text-ink-500">No topic written</span>}</span>
                {['submitted', 'locked'].includes(row.status) ? <span className="text-right text-[13px] tabular-nums text-ink-900">{row.present + row.late} of {row.total}<span className="block text-[12px] text-ink-500">{row.absent ? `${row.absent} absent` : 'full class'}</span></span> : <Badge intent="warning">Not submitted</Badge>}
              </Link></li>
            ))}
            {!list.data.length && <li className="px-5 py-10 text-center text-ink-500">No class has been recorded yet.</li>}
          </ul>
        )}
      </Section>
      <Section title="Not marked yet" bodyClassName="px-5 py-2">
        {unmarked.data?.length ? <ul className="divide-y divide-ink-100">{unmarked.data.map((row) => <li key={row.date + row.startTime} className="flex items-center justify-between gap-3 py-2.5"><span className="text-[13.5px] text-ink-900">{dayShort(row.date)}<span className="block text-[12px] text-ink-500">{clock(row.startTime)}</span></span><Button size="sm" variant="soft" onClick={() => start(row, row.date)}>{row.sessionId ? 'Continue' : 'Mark'}</Button></li>)}</ul> : <p className="py-3 text-ink-500">Every timetabled class is marked.</p>}
      </Section>
      <ActionDialog open={Boolean(form)} onOpenChange={(next) => !next && setForm(null)} title="Add an extra class" description="For a class outside the timetable, such as a makeup class." className="max-w-md">
        {form && <form onSubmit={add} className="space-y-4">
          <Field label="Date" required>{(field) => <Input id={field.id} type="date" required max={nowInPakistan().date} value={form.sessionDate} onChange={(event) => setForm({ ...form, sessionDate: event.target.value })} />}</Field>
          <div className="grid grid-cols-2 gap-3">{[['startTime', 'From'], ['endTime', 'To']].map(([name, label]) => <Field key={name} label={label} required>{(field) => <Input id={field.id} type="time" required value={form[name]} onChange={(event) => setForm({ ...form, [name]: event.target.value })} />}</Field>)}</div>
          <Field label="Topic">{(field) => <Input id={field.id} value={form.topic} onChange={(event) => setForm({ ...form, topic: event.target.value })} />}</Field>
          <div className="flex justify-end gap-2 pt-2"><Button variant="secondary" onClick={() => setForm(null)} type="button">Cancel</Button><Button type="submit" loading={open.isPending}>Add class</Button></div>
        </form>}
      </ActionDialog>
    </div>
  );
}

function Marks({ sectionId, returnNote }) {
  const { data: d, error, refetch, isLoading } = useMySectionResults(sectionId);
  const scheme = useTeacherMutation(saveMyScheme); const lock = useTeacherMutation(lockMyScheme);
  const save = useTeacherMutation(saveMyMarks); const publish = useTeacherMutation(publishMyMarks); const submit = useTeacherMutation(submitMyResult);
  const [confirm, setConfirm] = useState(false);
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading) return <Skeleton className="h-80 rounded-2xl" />;
  const draft = d.status === 'draft';
  const allPublished = d.components.length > 0 && d.components.every((row) => row.isPublished);
  const left = d.components.filter((row) => !row.isPublished).length;
  if (draft && d.schemeStatus !== 'locked') return <SchemeEditor components={d.components} onSave={(components) => scheme.mutateAsync({ sectionId, components })} onLock={() => lock.mutateAsync(sectionId)} />;
  return (
    <div className="space-y-5">
      {returnNote && draft && <p className="rounded-xl bg-warning-50 px-4 py-3 text-[13.5px] text-warning-700"><b>Returned for correction:</b> {returnNote}</p>}
      {d.anomalies.length > 0 && <ul className="space-y-1 rounded-xl bg-warning-50 px-4 py-3 text-[13px] text-warning-700">{d.anomalies.map((line) => <li key={line} className="flex items-center gap-2"><AlertTriangle className="size-4 shrink-0" />{line}</li>)}</ul>}
      {!draft && <p className="text-[13.5px] text-ink-600">This result has been submitted, so marks are read-only. It opens again if the HOD or the Controller returns it.</p>}
      <Gradebook detail={d} readOnly={!draft} onSave={save.mutateAsync} onPublish={publish.mutateAsync} />
      {(allPublished || !draft) && <Section title="Grade distribution" description={`${d.students.filter((row) => row.passed).length} of ${d.students.length} students pass`} className="max-w-xl"><DistributionBars distribution={d.distribution} /></Section>}
      {draft && <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-4 shadow-xs ring-1 ring-ink-200"><p className="text-[13.5px] text-ink-700">{allPublished ? 'All marks are published. Submit the result to your HOD.' : `Publish ${left} more ${left === 1 ? 'component' : 'components'} before you submit the result.`}</p><Button disabled={!allPublished} onClick={() => setConfirm(true)}><Send />Submit result</Button></div>}
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} intent="warning" title="Submit this result?" description="Grades are calculated from the marks and go to your HOD, then the Controller. You cannot change marks after this unless the result is returned." confirmLabel="Submit to HOD" loading={submit.isPending} onConfirm={() => submit.mutate(sectionId, { onSuccess: () => { setConfirm(false); toast.success('Result submitted to the HOD'); }, onError: fail })} />
    </div>
  );
}

const EMPTY = { kind: 'notice', title: '', body: '', linkUrl: '', isPinned: false };
function Posts({ sectionId }) {
  const list = useSectionPosts(sectionId);
  const share = useTeacherMutation(sharePost); const remove = useTeacherMutation(removePost);
  const [form, setForm] = useState(EMPTY);
  const [removing, setRemoving] = useState(null);
  const set = (patch) => setForm((current) => ({ ...current, ...patch }));
  const submit = (event) => { event.preventDefault(); share.mutate({ sectionId, ...form, body: form.body.trim() || undefined, linkUrl: form.linkUrl.trim() || undefined }, { onSuccess: () => { setForm({ ...EMPTY, kind: form.kind }); toast.success('Shared with the class'); }, onError: fail }); };
  if (list.error) return <ErrorState error={list.error} onRetry={list.refetch} />;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
      <Section title="Share with the class">
        <form onSubmit={submit} className="space-y-4">
          <SegmentedControl label="Kind" value={form.kind} onChange={(kind) => set({ kind })} items={[{ value: 'notice', label: 'Notice' }, { value: 'material', label: 'Material' }]} />
          <Field label="Title" required>{(field) => <Input id={field.id} required minLength={3} maxLength={160} value={form.title} onChange={(event) => set({ title: event.target.value })} />}</Field>
          <Field label={form.kind === 'notice' ? 'Message' : 'Description'}>{(field) => <Textarea id={field.id} rows={4} maxLength={4000} value={form.body} onChange={(event) => set({ body: event.target.value })} />}</Field>
          <Field label="Link" helper="Slides, a document or a video. It must start with https://">{(field) => <Input id={field.id} type="url" placeholder="https://" value={form.linkUrl} onChange={(event) => set({ linkUrl: event.target.value })} />}</Field>
          <Checkbox label="Keep at the top" checked={form.isPinned} onChange={(event) => set({ isPinned: event.target.checked })} />
          <Button type="submit" className="w-full" loading={share.isPending}>Share</Button>
        </form>
      </Section>
      <div>
        {list.isLoading && <Skeleton className="h-48 rounded-2xl" />}
        {list.data?.length === 0 && <EmptyState icon={Megaphone} title="Nothing shared yet" description="Students of this section see your notices and materials on their course page and under the bell." />}
        <ul className="space-y-3">{list.data?.map((post) => (
          <li key={post.id} className="flex gap-4 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-ink-200">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">{post.kind === 'notice' ? <Megaphone className="size-4" /> : <FileText className="size-4" />}</span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-ink-900">{post.title}{Boolean(post.isPinned) && <Pin className="size-3.5 text-brand-600" aria-label="Pinned" />}</p>
              <p className="text-[12.5px] text-ink-500">{post.postedByName}, {formatDate(post.createdAt)}</p>
              {post.body && <p className="mt-2 max-w-prose whitespace-pre-line text-[14px] text-ink-800">{post.body}</p>}
              {post.linkUrl && <a href={post.linkUrl} target="_blank" rel="noreferrer noopener" className="mt-2 inline-flex max-w-full items-center gap-1.5 text-[13.5px] font-medium text-brand-700 hover:underline"><ExternalLink className="size-3.5 shrink-0" /><span className="truncate">{post.linkUrl.replace(/^https?:\/\//, '')}</span></a>}
            </div>
            <Button variant="ghost" size="icon-sm" aria-label={`Remove ${post.title}`} onClick={() => setRemoving(post)}><Trash2 /></Button>
          </li>
        ))}</ul>
      </div>
      <ConfirmDialog open={Boolean(removing)} onOpenChange={(next) => !next && setRemoving(null)} title={`Remove “${removing?.title ?? ''}”?`} description="Students will no longer see it." confirmLabel="Remove" loading={remove.isPending} onConfirm={() => remove.mutate(removing.id, { onSuccess: () => { setRemoving(null); toast.success('Removed'); }, onError: fail })} />
    </div>
  );
}
