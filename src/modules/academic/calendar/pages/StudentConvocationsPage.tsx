import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { ApiError } from '@/shared/api/errors';
import {
  listStudentConvocationInvitations,
  respondToConvocationInvitation,
  type ConvocationResponseStatus,
} from '../api/convocationApi';

function messageFor(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) return 'You do not have permission to view these invitations.';
  if (error instanceof ApiError) return error.apiMessage;
  return error instanceof Error ? error.message : 'The request could not be completed.';
}

export function StudentConvocationsPage() {
  const client = useQueryClient();
  const [guestCounts, setGuestCounts] = useState<Record<number, string>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const invitationsQuery = useQuery({
    queryKey: ['student-convocation-invitations'],
    queryFn: listStudentConvocationInvitations,
  });
  const responseMutation = useMutation({
    mutationFn: (input: { eventId: number; status: ConvocationResponseStatus; guestCount?: number }) =>
      respondToConvocationInvitation(input.eventId, input.status, input.guestCount),
    onSuccess: async (_result, input) => {
      setError('');
      setNotice(`Your response was recorded as ${input.status.toLowerCase()}.`);
      await client.invalidateQueries({ queryKey: ['student-convocation-invitations'] });
    },
    onError: (cause: unknown) => setError(messageFor(cause)),
  });
  const invitations = invitationsQuery.data ?? [];

  return <main className="space-y-5">
    <PageHeader title="My Convocation Invitations" subtitle="Review your invitation and respond before the event registration deadline." />
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
    {invitationsQuery.isPending && <p role="status">Loading your invitations…</p>}
    {invitationsQuery.isError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{messageFor(invitationsQuery.error)}</p>}
    {!invitationsQuery.isPending && !invitationsQuery.isError && invitations.length === 0 && <p className="rounded-xl border bg-white p-5 text-sm text-slate-600">You do not have any convocation invitations.</p>}
    <div className="grid gap-4 lg:grid-cols-2">
      {invitations.map((invitation) => {
        const deadline = invitation.registrationDeadline ?? invitation.date;
        const beforeDeadline = deadline.slice(0, 10) >= new Date().toISOString().slice(0, 10);
        const canRespond = invitation.eventStatus === 'OPEN' && invitation.status === 'INVITED' && beforeDeadline;
        const guests = guestCounts[invitation.eventId] ?? String(invitation.guestCount);
        return <article className="space-y-3 rounded-xl border bg-white p-5" key={invitation.eventId}>
          <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{invitation.title}</h2><p className="text-sm text-slate-600">{invitation.date} · {invitation.venue}</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium">{invitation.status}</span></div>
          <p className="text-sm">Event status: {invitation.eventStatus}</p>
          <p className="text-sm">Response deadline: {deadline}</p>
          {invitation.award && <p className="text-sm">Award: {invitation.award}</p>}
          {canRespond ? <div className="flex flex-wrap items-end gap-2">
            <label className="text-sm">Guests<Input aria-label={`Guests for ${invitation.title}`} type="number" min={0} max={10} step={1} value={guests} onChange={(event) => setGuestCounts((values) => ({ ...values, [invitation.eventId]: event.target.value }))} /></label>
            <Button type="button" disabled={responseMutation.isPending} onClick={() => responseMutation.mutate({ eventId: invitation.eventId, status: 'CONFIRMED', guestCount: Number(guests) })}>Confirm attendance</Button>
            <Button type="button" variant="outline" disabled={responseMutation.isPending} onClick={() => responseMutation.mutate({ eventId: invitation.eventId, status: 'DECLINED' })}>Decline invitation</Button>
          </div> : <p className="text-sm text-slate-500">{invitation.eventStatus !== 'OPEN' || !beforeDeadline ? 'Responses are closed for this event.' : 'You have already responded.'}</p>}
        </article>;
      })}
    </div>
  </main>;
}
