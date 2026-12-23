import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Armchair, DoorOpen, Printer, Sparkles, Trash2, UserPlus, Users } from 'lucide-react';
import { allocateExamRoom, assignInvigilator, generateExamSeats, releaseExamRoom, removeInvigilator, seatAllPapers } from '@/features/exams/api';
import { useExamAllocations, useExamInvigilators, useExamMutation, useExamRooms, useExamSeats, useExamSessions, useExamTerms } from '@/features/exams/queries';
import { CapacityBar, ExamStaffPicker, ExamTermSelect, PaperStatusBadge, paperDay, paperTime, useDefaultExamTerm } from '@/features/exams/components/ExamUi';
import { ActionDialog, Section, Tile } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, Input, PageHeader, SegmentedControl, Select, Skeleton } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { cn } from '@/shared/lib/cn';
import { humanize } from '@/shared/lib/format';

const TYPES = [{ value: 'final', label: 'Final' }, { value: 'midterm', label: 'Midterm' }];

/** A-502 Seating & invigilation — docs/13 §9.0 EX4: rooms, seats for allowed students only, invigilators without overlaps. */
export default function ExamSeatingPage() {
  useDocumentTitle('Seating & invigilation');
  const terms = useExamTerms();
  const [termId, setTermId] = useDefaultExamTerm(terms.data ?? []);
  const [examType, setExamType] = useState('final');
  const sessions = useExamSessions({ termId, examType });
  const papers = (sessions.data?.sessions ?? []).filter((row) => row.status !== 'cancelled');
  const [picked, setPicked] = useState(null);
  const current = papers.find((row) => row.id === picked) ?? papers[0];
  const withRooms = papers.filter((row) => row.rooms).length;
  const seated = papers.filter((row) => row.assignedSeats > 0).length;
  const { data: me } = useMe();
  const auto = useExamMutation(seatAllPapers);
  const seatAll = () => auto.mutate({ termId: Number(termId), examType }, {
    onSuccess: (result) => { toast.success(`${result.papers} papers seated · ${result.students} seats${result.barred ? ` · ${result.barred} barred` : ''}`); if (result.failed.length) toast.error(`Not seated: ${result.failed.map((row) => `${row.courseCode} (${row.reason})`).join('; ')}`); },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div>
      <PageHeader title="Seating & invigilation" description="Book rooms for each paper, seat the students who are allowed to sit, and assign invigilators. Barred students get no seat in a final."
        actions={<><ExamTermSelect terms={terms.data ?? []} value={termId} onChange={setTermId} />{hasPermission(me, 'exams.seating.create') && <Button onClick={seatAll} loading={auto.isPending} disabled={papers.length === seated} title={papers.length === seated ? 'Every paper is seated' : undefined}><Sparkles className="size-4" />Seat all papers</Button>}</>} />
      <div className="mt-4"><SegmentedControl value={examType} onChange={setExamType} items={TYPES} label="Exam type" /></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Tile label="Papers" value={papers.length} foot="Scheduled and published" icon={Users} />
        <Tile label="With a room" value={withRooms} foot={`${papers.length - withRooms} still without a room`} icon={DoorOpen} tone={papers.length - withRooms ? 'warn' : 'default'} />
        <Tile label="Seated" value={seated} foot={`${papers.length - seated} without a seating plan`} icon={Armchair} tone={papers.length - seated ? 'warn' : 'default'} />
      </div>
      {sessions.error && <div className="mt-6"><ErrorState error={sessions.error} onRetry={sessions.refetch} /></div>}
      {sessions.isLoading && <Skeleton className="mt-6 h-72" />}
      {sessions.data && !papers.length && <div className="mt-6"><EmptyState icon={Armchair} title={`No ${examType} papers to seat`} description="Make the date sheet first; every paper then appears here." /></div>}
      {current && (
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[320px_1fr]">
          <Card className="overflow-hidden">
            <ul className="max-h-[70vh] divide-y divide-ink-100 overflow-y-auto" aria-label="Papers">
              {papers.map((row) => (
                <li key={row.id}>
                  <button type="button" aria-current={row.id === current.id} onClick={() => setPicked(row.id)} className={cn('w-full px-4 py-3 text-left text-[13px] hover:bg-ink-25', row.id === current.id && 'bg-brand-50 hover:bg-brand-50')}>
                    <span className="flex items-center justify-between gap-2"><span><span className="font-mono font-semibold">{row.courseCode}</span> <span className="text-ink-500">· Sec {row.sectionCode}</span></span>
                      <Badge intent={row.assignedSeats ? 'success' : row.rooms ? 'warning' : 'neutral'}>{row.assignedSeats ? `${row.assignedSeats} seated` : row.rooms ? 'Room only' : 'No room'}</Badge></span>
                    <span className="mt-0.5 block text-[12px] text-ink-500">{paperDay(row.startsAt)} · {paperTime(row.startsAt, row.durationMin)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <PaperPlan key={current.id} paper={current} termId={termId} />
        </div>
      )}
    </div>
  );
}

function PaperPlan({ paper, termId }) {
  const { data: me } = useMe();
  const canCreate = hasPermission(me, 'exams.seating.create');
  const canDelete = hasPermission(me, 'exams.seating.delete');
  const allocations = useExamAllocations(paper.id);
  const seats = useExamSeats(paper.id);
  const duties = useExamInvigilators(paper.id);
  const generate = useExamMutation(generateExamSeats);
  const release = useExamMutation(releaseExamRoom);
  const unassign = useExamMutation(removeInvigilator);
  const [addingRoom, setAddingRoom] = useState(false);
  const [assigning, setAssigning] = useState(null);
  const [releasing, setReleasing] = useState(null);
  const rooms = allocations.data ?? [];
  const capacity = rooms.reduce((sum, row) => sum + row.seatsAllocated, 0);
  const seatPlan = () => generate.mutate({ id: paper.id, allocationIds: rooms.map((row) => Number(row.id)) }, {
    onSuccess: (result) => toast.success(`${result.seated} student${result.seated === 1 ? '' : 's'} seated${result.barred ? ` · ${result.barred} barred, no seat` : ''}`), onError: (error) => toast.error(error.message),
  });
  return (
    <div className="space-y-5">
      <Section title={<span><span className="font-mono">{paper.courseCode}</span> {paper.courseTitle} · Sec {paper.sectionCode}</span>} description={`${paperDay(paper.startsAt)} · ${paperTime(paper.startsAt, paper.durationMin)} · ${paper.enrolled} enrolled`} action={<PaperStatusBadge status={paper.status} />}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-ink-600">{rooms.length ? <><b className="text-ink-900">{capacity}</b> seats booked in {rooms.length} room{rooms.length === 1 ? '' : 's'}</> : 'Add a room, then generate the seating.'}</p>
          <div className="flex flex-wrap gap-2">
            {canCreate && <Button variant="secondary" size="sm" onClick={() => setAddingRoom(true)}><DoorOpen className="size-4" />Add room</Button>}
            {canCreate && <Button size="sm" onClick={seatPlan} disabled={!rooms.length} loading={generate.isPending}><Armchair className="size-4" />{seats.data?.length ? 'Regenerate seating' : 'Generate seating'}</Button>}
            {seats.data?.length > 0 && <Button variant="secondary" size="sm" asChild><a href={`/print/door-list/${paper.id}?termId=${termId}`} target="_blank" rel="noreferrer"><Printer className="size-4" />Door list</a></Button>}
          </div>
        </div>
      </Section>
      {allocations.isLoading && <Skeleton className="h-40" />}
      {rooms.map((room) => {
        const list = (seats.data ?? []).filter((row) => row.roomCode === room.roomCode);
        const staff = (duties.data ?? []).filter((row) => Number(row.examRoomAllocationId) === Number(room.id));
        return (
          <Section key={room.id} title={<span><span className="font-mono">{room.roomCode}</span> {room.roomName}</span>} description={`Exam capacity ${room.examCapacity}`}
            action={<div className="flex items-center gap-3"><CapacityBar used={room.assignedSeats} total={room.seatsAllocated} />{canDelete && <Button variant="ghost" size="sm" aria-label={`Release room ${room.roomCode}`} onClick={() => setReleasing(room)}><Trash2 className="size-4" /></Button>}</div>}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] text-ink-500">Invigilators</span>
              {staff.map((row) => (
                <span key={row.id} className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 py-1 pl-3 pr-1.5 text-[12.5px]">{row.fullName}{row.role === 'chief' && <Badge intent="brand">Chief</Badge>}
                  {canDelete && <button type="button" aria-label={`Remove ${row.fullName}`} className="rounded-full p-1 text-ink-500 hover:bg-ink-200 hover:text-danger-700" onClick={() => unassign.mutate(row.id, { onSuccess: () => toast.success(`${row.fullName} removed`), onError: (error) => toast.error(error.message) })}><Trash2 className="size-3" /></button>}
                </span>
              ))}
              {!staff.length && <span className="text-[12.5px] text-warning-700">None yet</span>}
              {canCreate && <Button variant="ghost" size="sm" onClick={() => setAssigning(room)}><UserPlus className="size-4" />Assign</Button>}
            </div>
            {list.length > 0 ? (
              <ol className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((row) => <li key={row.seatNo} className="flex items-center gap-3 rounded-lg border border-ink-200 px-3 py-2 text-[12.5px]"><span className="font-mono font-semibold text-brand-700">{row.seatNo}</span><span className="min-w-0"><span className="block truncate font-medium text-ink-900">{row.fullName}</span><span className="font-mono text-[11.5px] text-ink-500">{row.registrationNo}</span></span></li>)}
              </ol>
            ) : <p className="mt-4 text-[13px] text-ink-500">No students seated in this room yet.</p>}
          </Section>
        );
      })}
      <AddRoomDialog open={addingRoom} onOpenChange={setAddingRoom} paper={paper} taken={rooms.map((row) => Number(row.roomId))} remaining={Math.max(0, paper.enrolled - capacity)} />
      <AssignDialog room={assigning} onClose={() => setAssigning(null)} />
      <ConfirmDialog open={Boolean(releasing)} onOpenChange={(open) => !open && setReleasing(null)} title={`Release room ${releasing?.roomCode ?? ''}?`} description="Its seats and invigilators for this paper are removed and the room becomes free. Generate the seating again afterwards." confirmLabel="Release room" loading={release.isPending}
        onConfirm={() => release.mutate(releasing.id, { onSuccess: () => { toast.success(`Room ${releasing.roomCode} released`); setReleasing(null); }, onError: (error) => toast.error(error.message) })} />
    </div>
  );
}

function AddRoomDialog({ open, onOpenChange, paper, taken, remaining }) {
  const rooms = useExamRooms();
  const [form, setForm] = useState({ roomId: '', seats: '' });
  const save = useExamMutation(allocateExamRoom);
  useEffect(() => { if (open) setForm({ roomId: '', seats: '' }); }, [open]);
  const choose = (roomId) => { const room = (rooms.data ?? []).find((row) => String(row.id) === roomId); setForm({ roomId, seats: room ? String(Math.min(room.examCapacity, remaining || paper.enrolled)) : '' }); };
  const submit = () => save.mutate({ id: paper.id, body: { roomId: Number(form.roomId), seatsAllocated: Number(form.seats) } }, { onSuccess: () => { toast.success('Room booked for this paper'); onOpenChange(false); }, onError: (error) => toast.error(error.errors?.[0]?.message ?? error.message) });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title="Add exam room" description="The room is booked for the length of the paper. A room that is already booked at that time is refused."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit} loading={save.isPending} disabled={!form.roomId || !(Number(form.seats) > 0)}>Book room</Button></>}>
      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
        <Field label="Room" required>{(field) => <Select id={field.id} value={form.roomId} onChange={(event) => choose(event.target.value)}><option value="">Choose a room</option>{(rooms.data ?? []).filter((row) => !taken.includes(Number(row.id))).map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name ?? humanize(row.roomType)} · {row.examCapacity} seats</option>)}</Select>}</Field>
        <Field label="Seats" required>{(field) => <Input id={field.id} type="number" min="1" value={form.seats} onChange={(event) => setForm({ ...form, seats: event.target.value })} />}</Field>
      </div>
    </ActionDialog>
  );
}

function AssignDialog({ room, onClose }) {
  const [person, setPerson] = useState(null);
  const [role, setRole] = useState('invigilator');
  const save = useExamMutation(assignInvigilator);
  useEffect(() => { if (room) { setPerson(null); setRole('invigilator'); } }, [room]);
  const submit = () => save.mutate({ allocationId: Number(room.id), userId: Number(person.id), role }, { onSuccess: () => { toast.success(`${person.fullName} assigned to ${room.roomCode}`); onClose(); }, onError: (error) => toast.error(error.message) });
  return (
    <ActionDialog open={Boolean(room)} onOpenChange={(open) => !open && onClose()} title={`Assign invigilator · ${room?.roomCode ?? ''}`} description="Someone already on duty in another room at that time is refused."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={save.isPending} disabled={!person}>Assign</Button></>}>
      <div className="space-y-4">
        <ExamStaffPicker value={person} onChange={setPerson} />
        <div><p className="mb-1.5 text-sm font-medium text-ink-800">Role</p><SegmentedControl label="Role" value={role} onChange={setRole} items={[{ value: 'invigilator', label: 'Invigilator' }, { value: 'chief', label: 'Chief invigilator' }]} /></div>
      </div>
    </ActionDialog>
  );
}
