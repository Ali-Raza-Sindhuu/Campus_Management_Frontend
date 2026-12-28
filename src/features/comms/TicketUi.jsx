import { useRef, useState } from 'react';
import { Lock, Paperclip, Send, X } from 'lucide-react';
import { Badge, Button, Checkbox, Textarea } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/format';
import { ticketFileUrl } from './api';

const STATE = { open: ['Waiting for the office', 'warning'], answered: ['Answered', 'success'], closed: ['Closed', 'neutral'] };
export const TicketState = ({ status, office = false }) => { const [label, intent] = STATE[status] ?? [status, 'neutral']; return <Badge dot intent={intent}>{office && status === 'open' ? 'Open' : label}</Badge>; };

/** One conversation: own messages right, the other side left, notes of the office across (TK4). */
export function Conversation({ messages, portal, ticketId }) {
  return <ol className="space-y-4">{messages.map((message) => {
    const note = message.kind === 'note'; const mine = portal === 'admin' ? message.kind === 'answer' : message.kind === 'question';
    return <li key={message.id} className={cn('max-w-[85%]', note ? 'mx-auto w-full max-w-none' : mine && 'ml-auto')}>
      <p className={cn('mb-1 flex items-center gap-1.5 text-[12.5px] text-ink-500', mine && !note && 'justify-end')}>{note && <Lock className="size-3.5" aria-label="Internal note" />}<span className="font-medium text-ink-700">{message.authorName}</span>{formatDateTime(message.createdAt)}</p>
      <div className={cn('rounded-2xl px-4 py-3 text-[14.5px] leading-6', note ? 'border border-dashed border-ink-300 text-ink-700' : mine ? 'rounded-tr-sm bg-side-900 text-night-0' : 'rounded-tl-sm bg-ink-100 text-ink-900')}>
        <p className="whitespace-pre-line break-words">{message.body}</p>
        {message.file && <a href={ticketFileUrl(portal, ticketId, message.id)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex max-w-full items-center gap-1.5 text-[13.5px] font-medium underline underline-offset-2"><Paperclip className="size-3.5 shrink-0" aria-hidden="true" /><span className="truncate">{message.file.name}</span></a>}
      </div></li>;
  })}</ol>;
}

export function FilePick({ file, onChange }) {
  const input = useRef(null);
  return <span className="inline-flex min-w-0 items-center gap-1"><input ref={input} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-label="File" onChange={(event) => { onChange(event.target.files?.[0] ?? null); event.target.value = ''; }} /><Button type="button" size="sm" variant="ghost" onClick={() => input.current?.click()}><Paperclip className="size-4" /><span className="max-w-40 truncate">{file ? file.name : 'Add file'}</span></Button>{file && <Button type="button" size="sm" variant="ghost" aria-label="Remove file" onClick={() => onChange(null)}><X className="size-4" /></Button>}</span>;
}

/** `send(values, done)`: `done` empties the box after the server has the message. */
export function ReplyBox({ send, pending, office = false, error }) {
  const [body, setBody] = useState(''); const [file, setFile] = useState(null); const [internal, setInternal] = useState(false); const ready = body.trim().length >= 2 && !pending;
  const go = (close) => send({ body, file, ...(office ? { internal, close } : {}) }, () => { setBody(''); setFile(null); setInternal(false); });
  return <form onSubmit={(event) => { event.preventDefault(); if (ready) go(false); }}>
    <Textarea aria-label={internal ? 'Internal note' : 'Message'} rows={3} value={body} maxLength={4000} invalid={Boolean(error)} placeholder={internal ? 'Only colleagues see this' : 'Write a message'} onChange={(event) => setBody(event.target.value)} />{error && <p className="mt-1.5 text-[13px] text-danger-700">{error}</p>}
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="flex flex-wrap items-center gap-3"><FilePick file={file} onChange={setFile} />{office && <Checkbox label="Internal note" checked={internal} onChange={(event) => setInternal(event.target.checked)} />}</span>
      <span className="flex gap-2">{office && !internal && <Button type="button" variant="secondary" disabled={!ready} onClick={() => go(true)}>Answer and close</Button>}<Button type="submit" disabled={!ready} loading={pending}><Send className="size-4" />{internal ? 'Save note' : 'Send'}</Button></span></div>
  </form>;
}
