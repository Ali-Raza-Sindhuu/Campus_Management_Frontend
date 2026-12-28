import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { LifeBuoy, Plus } from 'lucide-react';
import { closeTicket, openTicket, replyTicket, useCommsMutation, useMyTicket, useMyTickets } from '@/features/comms/api';
import { Conversation, FilePick, ReplyBox, TicketState } from '@/features/comms/TicketUi';
import { errorsOf } from '@/features/website/api';
import { Button, Dialog, EmptyState, Field, Input, PageHeader, QueryState, Select, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDateTime } from '@/shared/lib/format';

const card = 'rounded-2xl border border-ink-200 bg-white shadow-xs';
/** S-16 Support — docs/14, rules docs/13 TK1–TK6. */
export default function StudentSupportPage() {
  useDocumentTitle('Support'); const query = useMyTickets(); const [asking, setAsking] = useState(false);
  return <div><PageHeader title="Support" actions={<Button onClick={() => setAsking(true)}><Plus className="size-4" />New ticket</Button>} />
    <QueryState query={query}>{({ tickets, categories }) => <>{tickets.length ? <ul className={`${card} divide-y divide-ink-100 overflow-hidden`}>{tickets.map((row) => <li key={row.publicId}><Link to={`/student/support/${row.publicId}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-ink-50 focus-visible:shadow-focus focus-visible:outline-none"><span className="min-w-0"><span className="block text-[15px] font-medium text-ink-900">{row.subject}</span><span className="text-[13px] text-ink-500">{categories.find((item) => item.value === row.category)?.label}, {formatDateTime(row.lastMessageAt)}</span></span><TicketState status={row.status} /></Link></li>)}</ul> : <EmptyState icon={LifeBuoy} title="No tickets yet" description="Ask any office of the university here." />}{asking && <NewTicket categories={categories} onClose={() => setAsking(false)} />}</>}</QueryState></div>;
}

function NewTicket({ categories, onClose }) {
  const send = useCommsMutation(openTicket); const navigate = useNavigate(); const errors = errorsOf(send.error); const [form, setForm] = useState({ category: '', subject: '', body: '' }); const [file, setFile] = useState(null); const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const submit = (event) => { event.preventDefault(); send.mutate({ ...form, file }, { onSuccess: ({ data }) => { toast.success('Ticket sent'); navigate(`/student/support/${data.publicId}`); }, onError: (error) => { if (!error.errors?.length || errorsOf(error).file) toast.error(error.message); } }); };
  return <Dialog open onOpenChange={(next) => !next && onClose()} title="New ticket" className="max-w-lg"><form noValidate onSubmit={submit} className="space-y-4">
    <Field label="About" required error={errors.category && 'Choose one'}>{(field) => <Select id={field.id} invalid={field.invalid} value={form.category} onChange={set('category')}><option value="">Choose</option>{categories.map((row) => <option key={row.value} value={row.value}>{row.label}</option>)}</Select>}</Field>
    <Field label="Subject" required error={errors.subject}>{(field) => <Input id={field.id} invalid={field.invalid} value={form.subject} maxLength={160} onChange={set('subject')} />}</Field>
    <Field label="Message" required error={errors.body}>{(field) => <Textarea id={field.id} invalid={field.invalid} rows={5} value={form.body} maxLength={4000} onChange={set('body')} />}</Field>
    <div className="flex flex-wrap items-center justify-between gap-2"><FilePick file={file} onChange={setFile} /><Button type="submit" loading={send.isPending} disabled={!form.category}>Send ticket</Button></div></form></Dialog>;
}

export function StudentTicketPage() {
  const { id } = useParams(); const query = useMyTicket(id); const reply = useCommsMutation(replyTicket); const close = useCommsMutation(closeTicket); useDocumentTitle(query.data?.subject ?? 'Support');
  return <div className="max-w-3xl"><QueryState query={query}>{(ticket) => <><PageHeader title={ticket.subject} description={`${ticket.ticketNo}${ticket.answeredBy ? `, with ${ticket.answeredBy}` : ''}`} actions={<><Button asChild variant="secondary"><Link to="/student/support">All tickets</Link></Button>{ticket.status !== 'closed' && <Button variant="ghost" loading={close.isPending} onClick={() => close.mutate(id, { onSuccess: () => toast.success('Ticket closed'), onError: (error) => toast.error(error.message) })}>Close ticket</Button>}</>} />
    <section className={`${card} p-5 sm:p-6`}><div className="mb-5"><TicketState status={ticket.status} /></div><Conversation messages={ticket.messages} portal="student" ticketId={id} /><div className="mt-6 border-t border-ink-100 pt-5"><ReplyBox pending={reply.isPending} error={errorsOf(reply.error).body} send={(values, done) => reply.mutate({ id, ...values }, { onSuccess: done, onError: (error) => toast.error(error.message) })} /></div></section></>}</QueryState></div>;
}
