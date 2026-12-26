import { useRef } from 'react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Archive, ArrowLeft, Inbox, Mail, Phone } from 'lucide-react';
import { deleteMessage, updateMessage, useMessages, useWebsiteMutation } from '@/features/website/api';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, ConfirmDialog, EmptyState, Field, PageHeader, Pagination, QueryState, SearchInput, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatDateTime } from '@/shared/lib/format';

const TABS = [['', 'Inbox'], ['new', 'New'], ['replied', 'Answered'], ['archived', 'Archived']];
/** A-904 Contact messages — docs/13 §13.0, WB8: an inbox, list on the left, message on the right. */
export default function WebsiteMessagesPage() {
  useDocumentTitle('Contact messages');
  const { data: me } = useMe(); const [params, setParams] = useListParams({ page: 1, pageSize: 20, q: '', status: '', message: '' });
  const { message, ...filters } = params; const query = useMessages(filters); const can = hasPermission(me, 'content.contact-messages.update');
  const list = query.data?.rows ?? []; // Opening a message marks it read, which drops it from the "New" tab; keep showing it until another one is chosen.
  const found = list.find((row) => String(row.id) === message); const kept = useRef(null); if (found) kept.current = found;
  const selected = found ?? (String(kept.current?.id) === message ? kept.current : undefined); const counts = query.data?.summary ?? {};
  const update = useWebsiteMutation(updateMessage);
  const open = (row) => { setParams({ message: String(row.id), page: params.page }); if (row.status === 'new' && can) update.mutate({ id: row.id, status: 'read' }); };
  return (
    <div>
      <PageHeader title="Contact messages" description={counts.new ? `${counts.new} new from the website.` : 'What visitors send from the contact page.'} />
      <div className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 px-3 py-2">
          <div role="group" aria-label="Messages shown" className="flex gap-1 overflow-x-auto">{TABS.map(([value, label]) => <button key={label} type="button" aria-pressed={params.status === value} onClick={() => setParams({ status: value, message: '' })} className={cn('shrink-0 rounded-lg px-3 py-1.5 text-[13.5px] transition', params.status === value ? 'bg-brand-50 font-semibold text-brand-700' : 'text-ink-600 hover:bg-ink-50')}>{label}{value && counts[value] ? <span className="ml-1.5 tabular-nums text-ink-500">{counts[value]}</span> : null}</button>)}</div>
          <SearchInput value={params.q} onChange={(q) => setParams({ q })} placeholder="Name, email or words" />
        </div>
        <QueryState query={query}>
          {list.length || selected ? (
            <div className="grid grid-cols-[minmax(0,1fr)] lg:min-h-[480px] lg:grid-cols-[360px_minmax(0,1fr)]">
              <ul className={cn('divide-y divide-ink-100 border-ink-200 lg:max-h-[640px] lg:overflow-y-auto lg:border-r', selected && 'max-lg:hidden')}>
                {list.map((row) => <li key={row.id}><button type="button" aria-current={row.id === selected?.id || undefined} onClick={() => open(row)} className={cn('block w-full px-4 py-3.5 text-left transition hover:bg-ink-50 focus-visible:bg-ink-50 focus-visible:outline-none', row.id === selected?.id && 'bg-brand-50 hover:bg-brand-50')}><span className="flex items-baseline justify-between gap-3"><span className={cn('truncate text-[14px]', row.status === 'new' ? 'font-semibold text-ink-900' : 'text-ink-700')}>{row.status === 'new' && <span className="mr-2 inline-block size-2 rounded-full bg-brand-600" aria-label="New" />}{row.name}</span><span className="shrink-0 text-[12px] text-ink-500">{formatDate(row.createdAt)}</span></span><span className={cn('mt-0.5 block truncate text-[13.5px]', row.status === 'new' ? 'font-medium text-ink-900' : 'text-ink-700')}>{row.subject}</span><span className="block truncate text-[13px] text-ink-500">{row.message}</span></button></li>)}
              </ul>
              {selected ? <Message key={selected.id} message={selected} can={can} canDelete={hasPermission(me, 'content.contact-messages.delete')} onBack={() => setParams({ message: '' })} /> : <div className="hidden items-center justify-center p-10 text-[14px] text-ink-500 lg:flex">Choose a message to read it.</div>}
            </div>
          ) : <EmptyState icon={Inbox} title={params.q || params.status ? 'No message matches' : 'No messages yet'} description="Messages from the contact page of the website arrive here." />}
        </QueryState>
      </div>
      <Pagination meta={query.data?.meta} onPageChange={(page) => setParams({ page })} />
    </div>
  );
}

function Message({ message, can, canDelete, onBack }) {
  const update = useWebsiteMutation(updateMessage); const remove = useWebsiteMutation(deleteMessage);
  const [note, setNote] = useState(message.note ?? ''); const [removing, setRemoving] = useState(false);
  useEffect(() => setNote(message.note ?? ''), [message.note]);
  const send = (change, text) => update.mutate({ id: message.id, note, ...change }, { onSuccess: () => { toast.success(text); if (change.status === 'archived') onBack(); }, onError: (error) => toast.error(error.message) });
  const reply = `mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`;
  return (
    <article className="flex min-w-0 flex-col p-5 sm:p-7">
      <Button variant="ghost" size="sm" className="-ml-2 mb-3 self-start lg:hidden" onClick={onBack}><ArrowLeft className="size-4" />All messages</Button>
      <header className="border-b border-ink-100 pb-5"><h2 className="text-[19px] font-semibold leading-snug text-ink-900">{message.subject}</h2><p className="mt-2 text-[14px] text-ink-700">{message.name}, {formatDateTime(message.createdAt)}</p><p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-[13.5px]"><a className="flex items-center gap-1.5 text-brand-700 hover:underline" href={`mailto:${message.email}`}><Mail className="size-3.5" aria-hidden="true" />{message.email}</a>{message.phone && <a className="flex items-center gap-1.5 text-brand-700 hover:underline" href={`tel:${message.phone}`}><Phone className="size-3.5" aria-hidden="true" />{message.phone}</a>}</p></header>
      <p className="my-6 max-w-[68ch] flex-1 whitespace-pre-line break-words text-[15px] leading-7 text-ink-800">{message.message}</p>
      {can && <div className="border-t border-ink-100 pt-5">
        <Field label="Note for colleagues" helper={message.handledByName ? `Last change by ${message.handledByName}, ${formatDateTime(message.handledAt)}` : 'The visitor does not see it.'}>{(field) => <Textarea {...field} rows={2} value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} />}</Field>
        <div className="mt-4 flex flex-wrap items-center gap-2"><Button asChild><a href={reply}><Mail className="size-4" />Reply by email</a></Button>{message.status !== 'replied' && <Button variant="secondary" disabled={update.isPending} onClick={() => send({ status: 'replied' }, 'Marked as answered')}>Mark as answered</Button>}{note !== (message.note ?? '') && <Button variant="secondary" disabled={update.isPending} onClick={() => send({}, 'Note saved')}>Save note</Button>}
          {message.status !== 'archived' ? <Button variant="ghost" disabled={update.isPending} onClick={() => send({ status: 'archived' }, 'Archived')}><Archive className="size-4" />Archive</Button> : <><Button variant="ghost" disabled={update.isPending} onClick={() => send({ status: 'read' }, 'Moved to the inbox')}>Move to inbox</Button>{canDelete && <Button variant="ghost" className="text-danger-700" onClick={() => setRemoving(true)}>Delete</Button>}</>}</div>
      </div>}
      <ConfirmDialog open={removing} onOpenChange={setRemoving} title="Delete this message?" description="It is removed for good." confirmLabel="Delete message" loading={remove.isPending} onConfirm={() => remove.mutate(message.id, { onSuccess: () => { toast.success('Message deleted'); onBack(); }, onError: (error) => toast.error(error.message) })} />
    </article>
  );
}
