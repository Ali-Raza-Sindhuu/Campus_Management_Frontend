import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ApiError } from '@/shared/api/errors';
import { listAcademicYears } from '../api/calendarApi';
import {
  assignConvocationAward,
  createConvocationEvent,
  deleteConvocationEvent,
  downloadConvocationAttendeesCsv,
  generateConvocationInvitations,
  listConvocationEvents,
  listConvocationRegistrations,
  markConvocationAttendance,
  markConvocationAttendanceBulk,
  transitionConvocationEvent,
  updateConvocationEvent,
  type ConvocationAttendanceStatus,
  type ConvocationEvent,
  type ConvocationEventInput,
  type ConvocationEventStatus,
  type ConvocationRegistration,
  type ConvocationTransition,
} from '../api/convocationApi';

type EventForm = ConvocationEventInput;
const allowedTransitions: Record<ConvocationEventStatus, Array<{ status: ConvocationTransition; label: string }>> = {
  DRAFT: [{ status: 'OPEN', label: 'Open event' }, { status: 'CANCELLED', label: 'Cancel event' }],
  OPEN: [{ status: 'CLOSED', label: 'Close registration' }, { status: 'CANCELLED', label: 'Cancel event' }],
  CLOSED: [{ status: 'OPEN', label: 'Reopen event' }, { status: 'COMPLETED', label: 'Complete event' }, { status: 'CANCELLED', label: 'Cancel event' }],
  COMPLETED: [],
  CANCELLED: [],
};
const initialForm = (): EventForm => ({ title: '', academicYearId: 0, date: '', venue: '', registrationDeadline: '' });

function messageFor(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) return 'You do not have permission to manage convocations.';
  if (error instanceof ApiError) return error.apiMessage;
  return error instanceof Error ? error.message : 'The request could not be completed.';
}

function startCsvDownload(blob: Blob, eventId: number) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `convocation-${eventId}-attendees.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function ConvocationAdminPage() {
  const client = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [form, setForm] = useState<EventForm | null>(null);
  const [editing, setEditing] = useState<ConvocationEvent | null>(null);
  const [prompt, setPrompt] = useState<{ status: ConvocationTransition; label: string } | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedRegistrationIds, setSelectedRegistrationIds] = useState<number[]>([]);
  const [bulkStatus, setBulkStatus] = useState<ConvocationAttendanceStatus>('ATTENDED');
  const [awardDrafts, setAwardDrafts] = useState<Record<number, string>>({});
  const eventsQuery = useQuery({ queryKey: ['convocation-events'], queryFn: listConvocationEvents });
  const yearsQuery = useQuery({ queryKey: ['academic-years'], queryFn: listAcademicYears });
  const events = eventsQuery.data ?? [];
  const selectedEvent = events.find((event) => event.id === selectedId) ?? null;
  const registrationsQuery = useQuery({
    queryKey: ['convocation-registrations', selectedId],
    queryFn: () => listConvocationRegistrations(selectedId as number),
    enabled: selectedId !== null,
  });
  const registrations = registrationsQuery.data ?? [];
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['convocation-events'] }),
      client.invalidateQueries({ queryKey: ['convocation-registrations', selectedId] }),
    ]);
  };
  const saveMutation = useMutation({
    mutationFn: (input: { form: EventForm; event: ConvocationEvent | null }) => {
      if (input.event) return updateConvocationEvent(input.event.id, {
        ...input.form,
        registrationDeadline: input.form.registrationDeadline || null,
        expectedVersion: input.event.version,
      });
      return createConvocationEvent({ ...input.form, registrationDeadline: input.form.registrationDeadline || null });
    },
    onSuccess: async (event, input) => { setError(''); setNotice(inputNotice(event, input.event)); setSelectedId(event.id); setForm(null); setEditing(null); await refresh(); },
    onError: (cause: unknown) => setError(messageFor(cause)),
  });
  const transitionMutation = useMutation({
    mutationFn: (status: ConvocationTransition) => {
      if (!selectedEvent) throw new Error('Select a convocation event before changing its status.');
      return transitionConvocationEvent(selectedEvent.id, status, selectedEvent.version);
    },
    onSuccess: async (event) => { setError(''); setNotice(`${event.title} is now ${event.status}.`); setPrompt(null); await refresh(); },
    onError: (cause: unknown) => setError(messageFor(cause)),
  });
  const deleteMutation = useMutation({
    mutationFn: deleteConvocationEvent,
    onSuccess: async () => { setError(''); setNotice('Draft event deleted.'); setSelectedId(null); await refresh(); },
    onError: (cause: unknown) => setError(messageFor(cause)),
  });
  const generateMutation = useMutation({
    mutationFn: generateConvocationInvitations,
    onSuccess: async (result) => { setError(''); setNotice(`Invitations generated: ${result.created} created, ${result.skipped} already existed.`); await refresh(); },
    onError: (cause: unknown) => setError(messageFor(cause)),
  });
  const attendanceMutation = useMutation({
    mutationFn: (input: { registrationId: number; status: ConvocationAttendanceStatus }) => {
      if (!selectedEvent) throw new Error('Select a convocation event first.');
      return markConvocationAttendance(selectedEvent.id, input.registrationId, input.status);
    },
    onSuccess: async () => { setError(''); setNotice('Attendance saved.'); await refresh(); },
    onError: (cause: unknown) => setError(messageFor(cause)),
  });
  const bulkAttendanceMutation = useMutation({
    mutationFn: () => {
      if (!selectedEvent) throw new Error('Select a convocation event first.');
      return markConvocationAttendanceBulk(selectedEvent.id, selectedRegistrationIds.map((registrationId) => ({ registrationId, status: bulkStatus })));
    },
    onSuccess: async () => { setError(''); setNotice('Bulk attendance saved.'); setSelectedRegistrationIds([]); await refresh(); },
    onError: (cause: unknown) => setError(messageFor(cause)),
  });
  const awardMutation = useMutation({
    mutationFn: (input: { registrationId: number; award: string | null }) => {
      if (!selectedEvent) throw new Error('Select a convocation event first.');
      return assignConvocationAward(selectedEvent.id, input.registrationId, input.award);
    },
    onSuccess: async (_result, input) => {
      setError('');
      setNotice('Award saved.');
      setAwardDrafts((drafts) => { const next = { ...drafts }; delete next[input.registrationId]; return next; });
      await refresh();
    },
    onError: (cause: unknown) => setError(messageFor(cause)),
  });
  const csvMutation = useMutation({
    mutationFn: downloadConvocationAttendeesCsv,
    onSuccess: (blob) => {
      if (!selectedEvent) return;
      startCsvDownload(blob, selectedEvent.id);
      setError('');
      setNotice('Attendee CSV downloaded.');
    },
    onError: (cause: unknown) => setError(messageFor(cause)),
  });

  useEffect(() => {
    if (selectedId === null && events.length) setSelectedId(events[0].id);
  }, [events, selectedId]);
  useEffect(() => {
    setSelectedRegistrationIds([]);
    setAwardDrafts({});
  }, [selectedId]);

  function submitEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || !form.title.trim() || !form.academicYearId || !form.date || !form.venue.trim()) {
      setError('Title, academic year, event date, and venue are required.');
      return;
    }
    if (form.registrationDeadline && form.registrationDeadline > form.date) {
      setError('Registration deadline cannot be after the event date.');
      return;
    }
    setError('');
    saveMutation.mutate({ form: { ...form, title: form.title.trim(), venue: form.venue.trim() }, event: editing });
  }

  function toggleRegistration(registrationId: number, checked: boolean) {
    setSelectedRegistrationIds((ids) => checked
      ? [...new Set([...ids, registrationId])]
      : ids.filter((id) => id !== registrationId));
  }

  const canMarkAttendance = selectedEvent !== null && ['OPEN', 'COMPLETED'].includes(selectedEvent.status);

  return (
    <main className="space-y-5">
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
      {eventsQuery.isPending && <p role="status">Loading convocation events…</p>}
      {eventsQuery.isError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{messageFor(eventsQuery.error)}</p>}
      {yearsQuery.isError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{messageFor(yearsQuery.error)}</p>}

      <section className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4">
        <label className="min-w-64 flex-1 text-sm">Event<select aria-label="Convocation event" className="mt-1 h-10 w-full rounded-md border px-3" value={selectedId ?? ''} onChange={(event) => setSelectedId(event.target.value ? Number(event.target.value) : null)}>
          <option value="">Select event</option>{events.map((item) => <option key={item.id} value={item.id}>{item.title} · {item.status}</option>)}
        </select></label>
        <Button type="button" onClick={() => { setForm(initialForm()); setEditing(null); setError(''); }}>New event</Button>
        {selectedEvent && <div className="flex flex-wrap gap-2">
          {allowedTransitions[selectedEvent.status].map(({ status, label }) => <Button key={status} type="button" variant={status === 'CANCELLED' ? 'destructive' : 'outline'} onClick={() => setPrompt({ status, label })}>{label}</Button>)}
          {selectedEvent.status === 'OPEN' && <Button type="button" onClick={() => generateMutation.mutate(selectedEvent.id)} disabled={generateMutation.isPending}>{generateMutation.isPending ? 'Generating…' : 'Generate invitations'}</Button>}
          <Button type="button" variant="outline" disabled={!selectedEvent || csvMutation.isPending} onClick={() => selectedEvent && csvMutation.mutate(selectedEvent.id)}>{csvMutation.isPending ? 'Exporting…' : 'Export attendees CSV'}</Button>
          {selectedEvent.status === 'DRAFT' && registrations.length === 0 && <Button type="button" variant="destructive" onClick={() => window.confirm(`Delete ${selectedEvent.title}?`) && deleteMutation.mutate(selectedEvent.id)}>Delete draft</Button>}
        </div>}
      </section>

      {events.length === 0 && !eventsQuery.isPending && !eventsQuery.isError && <p className="rounded-xl border bg-white p-5 text-sm text-slate-600">No convocation events exist yet.</p>}

      {form && <section className="rounded-xl border bg-white p-4">
        <h2 className="mb-3 font-semibold">{editing ? `Edit ${editing.title}` : 'Create convocation event'}</h2>
        <form className="grid gap-3 md:grid-cols-2" onSubmit={submitEvent}>
          <label className="text-sm">Title<Input required maxLength={180} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <label className="text-sm">Academic year<select required className="mt-1 h-10 w-full rounded-md border px-3" value={form.academicYearId || ''} onChange={(event) => setForm({ ...form, academicYearId: Number(event.target.value) })}><option value="">Select academic year</option>{(yearsQuery.data?.items ?? []).map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}</select></label>
          <label className="text-sm">Event date<Input required type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></label>
          <label className="text-sm">Registration deadline<Input type="date" value={form.registrationDeadline ?? ''} onChange={(event) => setForm({ ...form, registrationDeadline: event.target.value })} /></label>
          <label className="text-sm md:col-span-2">Venue<Input required maxLength={255} value={form.venue} onChange={(event) => setForm({ ...form, venue: event.target.value })} /></label>
          <div className="flex gap-2 md:col-span-2"><Button type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? 'Saving…' : editing ? 'Save event' : 'Create event'}</Button><Button type="button" variant="outline" onClick={() => { setForm(null); setEditing(null); }}>Cancel</Button></div>
        </form>
      </section>}

      {selectedEvent && <section className="space-y-4 rounded-xl border bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{selectedEvent.title}</h2><p className="text-sm text-slate-600">{selectedEvent.date} · {selectedEvent.venue} · {selectedEvent.status}</p><p className="text-xs text-slate-500">Version {selectedEvent.version} · Registration deadline {selectedEvent.registrationDeadline ?? 'not set'}</p></div>
          {selectedEvent.status === 'DRAFT' && <Button type="button" variant="outline" onClick={() => { setEditing(selectedEvent); setForm({ title: selectedEvent.title, academicYearId: selectedEvent.academicYearId, date: selectedEvent.date, venue: selectedEvent.venue, registrationDeadline: selectedEvent.registrationDeadline }); setError(''); }}>Edit event</Button>}
        </div>
        {registrationsQuery.isPending && <p role="status">Loading registrations…</p>}
        {registrationsQuery.isError && <p role="alert" className="text-sm text-rose-700">{messageFor(registrationsQuery.error)}</p>}
        {registrations.length > 0 && <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm">Bulk mark<select className="ml-2 h-9 rounded border px-2" value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value as ConvocationAttendanceStatus)}><option value="ATTENDED">Attended</option><option value="ABSENT">Absent</option></select></label>
          <Button type="button" size="sm" disabled={!canMarkAttendance || selectedRegistrationIds.length === 0 || bulkAttendanceMutation.isPending} onClick={() => bulkAttendanceMutation.mutate()}>{bulkAttendanceMutation.isPending ? 'Saving…' : `Mark selected (${selectedRegistrationIds.length})`}</Button>
        </div>}
        {registrations.length === 0 && !registrationsQuery.isPending && !registrationsQuery.isError && <p className="text-sm text-slate-500">No invitations have been generated for this event.</p>}
        {registrations.length > 0 && <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50"><tr>{['Select', 'Student', 'Status', 'Guests', 'Attendance', 'Award', 'Actions'].map((label) => <th className="px-2 py-2" key={label}>{label}</th>)}</tr></thead>
          <tbody>{registrations.map((registration) => <RegistrationRow
            key={registration.registrationId}
            registration={registration}
            selected={selectedRegistrationIds.includes(registration.registrationId)}
            awardDraft={awardDrafts[registration.registrationId] ?? registration.award ?? ''}
            canMarkAttendance={canMarkAttendance}
            attendanceBusy={attendanceMutation.isPending}
            awardBusy={awardMutation.isPending}
            onSelect={(checked) => toggleRegistration(registration.registrationId, checked)}
            onAttendance={(status) => attendanceMutation.mutate({ registrationId: registration.registrationId, status })}
            onAwardChange={(award) => setAwardDrafts((drafts) => ({ ...drafts, [registration.registrationId]: award }))}
            onAwardSave={() => awardMutation.mutate({ registrationId: registration.registrationId, award: awardDrafts[registration.registrationId]?.trim() || null })}
          />)}</tbody>
        </table></div>}
      </section>}

      <ConfirmDialog
        open={!!prompt}
        title={`${prompt?.label ?? 'Update event'}?`}
        description={`Confirm the status change for ${selectedEvent?.title ?? 'this event'}.`}
        confirmLabel={transitionMutation.isPending ? 'Updating…' : 'Confirm'}
        onCancel={() => setPrompt(null)}
        onConfirm={() => {
          if (!prompt || transitionMutation.isPending) return;
          transitionMutation.mutate(prompt.status);
        }}
      >
        {prompt?.status === 'CANCELLED' && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">The backend will reject cancellation if any invitation is confirmed or attendance has been recorded.</p>}
      </ConfirmDialog>
    </main>
  );
}

function inputNotice(event: ConvocationEvent, previous: ConvocationEvent | null): string {
  return previous ? `${event.title} updated.` : `${event.title} created as a draft.`;
}

function RegistrationRow({
  registration,
  selected,
  awardDraft,
  canMarkAttendance,
  attendanceBusy,
  awardBusy,
  onSelect,
  onAttendance,
  onAwardChange,
  onAwardSave,
}: {
  registration: ConvocationRegistration;
  selected: boolean;
  awardDraft: string;
  canMarkAttendance: boolean;
  attendanceBusy: boolean;
  awardBusy: boolean;
  onSelect: (checked: boolean) => void;
  onAttendance: (status: ConvocationAttendanceStatus) => void;
  onAwardChange: (value: string) => void;
  onAwardSave: () => void;
}) {
  const attendanceEligible = ['CONFIRMED', 'ATTENDED', 'ABSENT'].includes(registration.status);
  return <tr className="border-b last:border-0">
    <td className="px-2 py-2"><input aria-label={`Select ${registration.studentName}`} type="checkbox" checked={selected} disabled={!canMarkAttendance || !attendanceEligible} onChange={(event) => onSelect(event.target.checked)} /></td>
    <td className="px-2 py-2">{registration.studentName}<small className="block text-slate-500">{registration.studentEmail}</small></td>
    <td className="px-2 py-2">{registration.status}</td>
    <td className="px-2 py-2">{registration.guestCount}</td>
    <td className="px-2 py-2">{registration.attendanceMarkedAt ?? '—'}</td>
    <td className="px-2 py-2"><Input aria-label={`Award for ${registration.studentName}`} maxLength={255} value={awardDraft} onChange={(event) => onAwardChange(event.target.value)} /></td>
    <td className="px-2 py-2"><div className="flex flex-wrap gap-1">
      <Button type="button" size="sm" variant="outline" disabled={!canMarkAttendance || !attendanceEligible || attendanceBusy} onClick={() => onAttendance('ATTENDED')}>Attended</Button>
      <Button type="button" size="sm" variant="outline" disabled={!canMarkAttendance || !attendanceEligible || attendanceBusy} onClick={() => onAttendance('ABSENT')}>Absent</Button>
      <Button type="button" size="sm" disabled={awardBusy} onClick={onAwardSave}>Save award</Button>
    </div></td>
  </tr>;
}
