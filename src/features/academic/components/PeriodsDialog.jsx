import { useState } from 'react';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { useSchedulingMutations } from '@/features/academic/queries';
import { hhmm } from '@/features/academic/week';
import { Button, Dialog, Field, Input } from '@/shared/ui';
import { plural } from '@/shared/lib/format';

/** The bell schedule of the timetable — docs/13 §5.1 S15. */
export function PeriodsDialog({ periods, onClose }) {
  const { createPeriod, removePeriod } = useSchedulingMutations();
  const last = periods.at(-1);
  const [form, setForm] = useState({ code: `P${periods.length + 1}`, startTime: last ? hhmm(last.endTime) : '08:00', endTime: '' });
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const errors = Object.fromEntries((createPeriod.error?.errors ?? []).map((item) => [item.path, item.message]));
  const add = (event) => {
    event.preventDefault();
    createPeriod.mutate(form, { onSuccess: () => { toast.success(`${form.code.toUpperCase()} added`); setForm({ code: '', startTime: form.endTime, endTime: '' }); }, onError: (error) => { if (!error.errors?.length) toast.error(error.message); } });
  };
  const remove = (period) => removePeriod.mutate(period.id, { onSuccess: () => toast.success(`${period.code} deleted`), onError: (error) => toast.error(error.message) });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title="Class periods" className="max-w-lg">
      <ul className="divide-y divide-ink-100 border-y border-ink-100">
        {periods.map((period) => (
          <li key={period.id} className="flex items-center gap-4 py-2 text-[13.5px]">
            <span className="w-12 font-semibold text-ink-900">{period.code}</span>
            <span className="flex-1 tabular-nums text-ink-700">{hhmm(period.startTime)} to {hhmm(period.endTime)}</span>
            {period.uses ? <span className="text-ink-500">{plural(period.uses, 'class', 'classes')}</span>
              : <Button size="sm" variant="ghost" aria-label={`Delete ${period.code}`} loading={removePeriod.isPending && removePeriod.variables === period.id} onClick={() => remove(period)}><Trash2 className="size-4" /></Button>}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-5 grid items-start gap-4 sm:grid-cols-[90px_1fr_1fr_auto]">
        <Field label="Name" error={errors.code}>{(field) => <Input {...field} value={form.code} onChange={set('code')} maxLength={10} required />}</Field>
        <Field label="From" error={errors.startTime}>{(field) => <Input {...field} type="time" value={form.startTime} onChange={set('startTime')} required />}</Field>
        <Field label="To" error={errors.endTime}>{(field) => <Input {...field} type="time" value={form.endTime} onChange={set('endTime')} required />}</Field>
        <Button type="submit" className="sm:mt-7" loading={createPeriod.isPending}>Add</Button>
      </form>
    </Dialog>
  );
}
