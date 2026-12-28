import { useState } from 'react';
import { toast } from 'sonner';
import { useRaiseComplaint } from '@/features/admissions/queries';
import { GRIEVANCE_CATEGORIES } from '@/features/admissions/schemas';
import { Badge, Button, Field, Select, Textarea } from '@/shared/ui';
import { formatDate } from '@/shared/lib/format';

const label = (value) => GRIEVANCE_CATEGORIES.find((row) => row.value === value)?.label ?? value;

/** Complaints of one application on the public tracking page — docs/13 AD15. `identity` = the number and CNIC that opened it. */
export function ApplicationComplaints({ identity, complaints }) {
  const raise = useRaiseComplaint(identity);
  const [writing, setWriting] = useState(false);
  const [form, setForm] = useState({ category: '', description: '' });
  const send = (event) => {
    event.preventDefault();
    raise.mutate({ category: form.category, description: form.description.trim() }, {
      onSuccess: () => { toast.success('Your complaint has been sent'); setWriting(false); setForm({ category: '', description: '' }); },
      onError: (error) => toast.error(error.errors?.[0]?.message ?? error.message),
    });
  };
  return (
    <section className="mt-7 border-t border-ink-100 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-[14px] font-semibold text-ink-900">Complaints</h3>
        {!writing && <Button variant="secondary" size="sm" onClick={() => setWriting(true)}>Write a complaint</Button>}
      </div>
      {writing && (
        <form onSubmit={send} className="mt-4 space-y-4 rounded-xl bg-ink-25 p-4 sm:p-5">
          <Field label="About" required>{(field) => <Select id={field.id} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}><option value="">Choose</option>{GRIEVANCE_CATEGORIES.map((row) => <option key={row.value} value={row.value}>{row.label}</option>)}</Select>}</Field>
          <Field label="What went wrong?" required>{(field) => <Textarea id={field.id} rows={4} maxLength={2000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />}</Field>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setWriting(false)}>Cancel</Button><Button type="submit" loading={raise.isPending} disabled={!form.category || form.description.trim().length < 20}>Send complaint</Button></div>
        </form>
      )}
      {complaints.length > 0 && (
        <ul className="mt-4 space-y-4">
          {complaints.map((row, index) => (
            <li key={index} className="rounded-xl border border-ink-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[14px] font-medium text-ink-900">{label(row.category)}</span><Badge dot intent={row.status === 'resolved' ? 'success' : row.status === 'in_review' ? 'info' : 'neutral'}>{row.status === 'resolved' ? 'Answered' : row.status === 'in_review' ? 'Being checked' : 'Received'}</Badge></div>
              <p className="mt-1.5 whitespace-pre-line text-[14px] text-ink-700">{row.description}</p>
              <p className="mt-1.5 text-[12.5px] text-ink-500">Sent {formatDate(row.createdAt)}</p>
              {row.response && <p className="mt-3 whitespace-pre-line border-t border-ink-100 pt-3 text-[14px] text-ink-900"><span className="font-medium">Answer: </span>{row.response}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
