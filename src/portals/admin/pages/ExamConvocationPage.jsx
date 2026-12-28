import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Award, CalendarPlus, CheckCheck, GraduationCap, Pencil, ScrollText, XCircle } from 'lucide-react';
import { closeConvocation, conferDegree, saveConvocation } from '@/features/exams/api';
import { useConferrals, useConvocations, useEligibleGraduates, useExamMutation, useExamRooms } from '@/features/exams/queries';
import { PersonCell } from '@/features/exams/components/ExamUi';
import { ActionDialog, Tile } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, ConfirmDialog, EmptyState, Field, Input, PageHeader, SegmentedControl, Select, StatusBadge } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';

/** A-507 Convocation — docs/13 §9.0 EX15: confer only with a current eligible audit and completed graduation clearance. */
export default function ExamConvocationPage() {
  useDocumentTitle('Convocation');
  const { data: me } = useMe();
  const convocations = useConvocations();
  const graduates = useEligibleGraduates();
  const [picked, setPicked] = useState('');
  const [view, setView] = useState('graduates');
  const [editing, setEditing] = useState(null);
  const [closing, setClosing] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const list = convocations.data ?? [];
  const current = list.find((row) => String(row.id) === picked) ?? list.find((row) => ['planned', 'open'].includes(row.status)) ?? list[0];
  const conferred = useConferrals(current?.id);
  const confer = useExamMutation(conferDegree);
  const close = useExamMutation(closeConvocation);
  const canConfer = hasPermission(me, 'exams.convocation.update') && current && ['planned', 'open'].includes(current.status);
  const cleared = (row) => Boolean(Number(row.isCleared));
  const waiting = graduates.data ?? [];
  return (
    <div>
      <PageHeader title="Convocation"
        actions={<>
          {list.length > 0 && <label className="inline-flex items-center gap-2 text-[13px] text-ink-600">Convocation<Select aria-label="Convocation" className="h-9 w-auto min-w-52" value={current ? String(current.id) : ''} onChange={(event) => setPicked(event.target.value)}>{list.map((row) => <option key={row.id} value={String(row.id)}>{row.title}</option>)}</Select></label>}
          {hasPermission(me, 'exams.convocation.create') && <Button onClick={() => setEditing({})}><CalendarPlus className="size-4" />New convocation</Button>}
        </>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Tile label="Convocation" value={current ? formatDate(current.heldOn) : 'None planned'} foot={current ? <span className="flex items-center gap-2">{current.roomCode} <StatusBadge status={current.status} /></span> : 'Plan one to confer degrees'} icon={Award} />
        <Tile label="Ready to confer" value={waiting.filter(cleared).length} foot={`${waiting.filter((row) => !cleared(row)).length} waiting for clearance`} icon={GraduationCap} />
        <Tile label="Conferred" value={current?.conferralCount ?? 0} foot="At this convocation" icon={ScrollText} />
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl label="Show" value={view} onChange={setView} items={[{ value: 'graduates', label: 'Eligible graduates' }, { value: 'conferred', label: 'Conferred' }]} />
        {canConfer && <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setEditing(current)}><Pencil className="size-4" />Edit</Button>
          {!current.conferralCount && <Button variant="secondary" onClick={() => setClosing('cancel')}><XCircle className="size-4" />Cancel it</Button>}
          {Boolean(Number(current.isDue)) && <Button variant="secondary" onClick={() => setClosing('complete')}><CheckCheck className="size-4" />Mark completed</Button>}
        </div>}
      </div>
      <TableCard className="mt-4">
        {view === 'graduates' ? (
          <DataTable key="graduates" caption="Eligible graduates" rows={waiting} loading={graduates.isLoading} error={graduates.error} onRetry={graduates.refetch} paginate
            columns={[
              { key: 'fullName', header: 'Student', priority: 1, cell: (row) => <PersonCell name={row.fullName} registrationNo={row.registrationNo} hint={row.batchCode} /> },
              { key: 'cgpa', header: 'CGPA', align: 'right', cell: (row) => <span className="tabular-nums">{Number(row.cgpa).toFixed(2)}</span> },
              { key: 'auditedAt', header: 'Audited', cell: (row) => formatDate(row.auditedAt) },
              { key: 'isCleared', header: 'Clearance', priority: 1, cell: (row) => (cleared(row) ? <Badge intent="success" dot>Complete</Badge> : <Badge intent="warning" dot>Not complete</Badge>) },
              { key: 'act', header: 'Degree', priority: 1, cell: (row) => (canConfer ? <Button size="sm" disabled={!cleared(row)} title={cleared(row) ? undefined : 'Finish the graduation clearance in Students first'} onClick={() => setConfirming(row)}>Confer</Button> : <span className="text-ink-500">—</span>) },
            ]}
            empty={<EmptyState icon={GraduationCap} title="No eligible graduates" description="Students appear here when their latest degree audit meets every requirement." />} />
        ) : (
          <DataTable key="conferred" caption="Conferred degrees" rows={current ? conferred.data ?? [] : []} loading={conferred.isLoading} error={conferred.error} onRetry={conferred.refetch} paginate
            columns={[
              { key: 'degreeNo', header: 'Degree no', priority: 1, cell: (row) => <span className="font-mono text-[12.5px] font-semibold">{row.degreeNo}</span> },
              { key: 'fullName', header: 'Graduate', priority: 1, cell: (row) => <PersonCell name={row.fullName} registrationNo={row.registrationNo} /> },
              { key: 'programName', header: 'Programme', cell: (row) => row.programName },
              { key: 'cgpa', header: 'CGPA', align: 'right', cell: (row) => <span className="tabular-nums">{Number(row.cgpa).toFixed(2)}</span> },
              { key: 'conferredOn', header: 'Conferred', cell: (row) => formatDate(row.conferredOn) },
            ]}
            empty={<EmptyState icon={Award} title="No degrees conferred" description="Conferred degrees and their numbers are listed here." />} />
        )}
      </TableCard>
      <ConfirmDialog open={Boolean(confirming)} onOpenChange={(open) => !open && setConfirming(null)} intent="warning" title={`Confer the degree on ${confirming?.fullName ?? ''}?`} description="A degree number is generated and the student becomes a graduate. This cannot be undone here." confirmLabel="Confer degree" loading={confer.isPending}
        onConfirm={() => confer.mutate({ convocationId: Number(current.id), studentId: Number(confirming.id) }, { onSuccess: (row) => { toast.success(`Degree ${row.degreeNo} conferred`); setConfirming(null); }, onError: (error) => toast.error(error.message) })} />
      <ConfirmDialog open={Boolean(closing)} onOpenChange={(open) => !open && setClosing(null)} intent="warning" loading={close.isPending} title={closing === 'complete' ? `Complete ${current?.title}?` : `Cancel ${current?.title}?`}
        description={closing === 'complete' ? 'No more degrees can be conferred at it.' : 'The venue becomes free again.'} confirmLabel={closing === 'complete' ? 'Mark completed' : 'Cancel convocation'}
        onConfirm={() => close.mutate({ id: current.id, action: closing }, { onSuccess: () => { toast.success(closing === 'complete' ? 'Convocation completed' : 'Convocation cancelled'); setClosing(null); }, onError: (error) => toast.error(error.message) })} />
      <ConvocationDialog value={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

/** Plans a convocation or changes a planned one. The venue is booked in Campus for that day. */
function ConvocationDialog({ value, onClose }) {
  const rooms = useExamRooms();
  const [form, setForm] = useState({ title: '', heldOn: '', venueRoomId: '' });
  const [errors, setErrors] = useState({});
  const save = useExamMutation(saveConvocation);
  useEffect(() => { if (value) { setErrors({}); setForm({ title: value.title ?? '', heldOn: String(value.heldOn ?? '').slice(0, 10), venueRoomId: value.venueRoomId ? String(value.venueRoomId) : '' }); } }, [value]);
  const submit = () => save.mutate({ id: value.id, title: form.title.trim(), heldOn: form.heldOn, venueRoomId: Number(form.venueRoomId) }, {
    onSuccess: () => { toast.success(value.id ? 'Convocation saved' : 'Convocation planned'); onClose(); },
    onError: (error) => { setErrors(Object.fromEntries((error.errors ?? []).map((item) => [item.path, item.message]))); if (!error.errors?.length) toast.error(error.message); },
  });
  return (
    <ActionDialog open={Boolean(value)} onOpenChange={(open) => !open && onClose()} title={value?.id ? 'Edit convocation' : 'New convocation'} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={save.isPending} disabled={form.title.trim().length < 3 || !form.heldOn || !form.venueRoomId}>{value?.id ? 'Save' : 'Plan convocation'}</Button></>}>
      <div className="space-y-4">
        <Field label="Title" required error={errors.title}>{(field) => <Input id={field.id} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Convocation 2027" />}</Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Date" required helper="Also the date on the degree" error={errors.heldOn}>{(field) => <Input id={field.id} type="date" value={form.heldOn} onChange={(event) => setForm({ ...form, heldOn: event.target.value })} />}</Field>
          <Field label="Venue" required error={errors.venueRoomId}>{(field) => <Select id={field.id} value={form.venueRoomId} onChange={(event) => setForm({ ...form, venueRoomId: event.target.value })}><option value="">Choose a room</option>{(rooms.data ?? []).map((row) => <option key={row.id} value={row.id}>{row.code} · {row.name ?? ''}</option>)}</Select>}</Field>
        </div>
      </div>
    </ActionDialog>
  );
}
