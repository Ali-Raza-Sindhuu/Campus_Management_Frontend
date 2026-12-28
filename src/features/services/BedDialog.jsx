import { useState } from 'react';
import { toast } from 'sonner';
import { errorsOf } from '@/features/website/api';
import { Button, Dialog, Field, FilterSelect, Input, Skeleton } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/format';
import { giveBed, moveStay, useFreeBeds, useServiceMutation } from './api';
import { fail, sharingWord } from './ui';

/** Give a bed, or move to another one: only beds this student may have (HS1, HS2). Rooms are listed once with their free beds. */
export function BedDialog({ student, stayId, wish, onClose }) {
  const beds = useFreeBeds({ studentId: student.studentId }); const save = useServiceMutation(stayId ? moveStay : giveBed); const errors = errorsOf(save.error);
  const [bedId, setBedId] = useState(null); const [reason, setReason] = useState(''); const [sharing, setSharing] = useState(wish?.sharing ? String(wish.sharing) : ''); const [hostel, setHostel] = useState(wish?.buildingId ? String(wish.buildingId) : '');
  const list = beds.data ?? []; const shown = list.filter((bed) => (!sharing || String(bed.sharing) === sharing) && (!hostel || String(bed.buildingId) === hostel));
  const rooms = [...new Map(shown.map((bed) => [bed.roomCode, { ...bed, beds: shown.filter((other) => other.roomCode === bed.roomCode) }])).values()];
  const submit = (event) => { event.preventDefault(); save.mutate(stayId ? { id: stayId, bedId, reason } : { studentId: student.studentId, bedId }, { onSuccess: () => { toast.success(stayId ? 'Student moved' : 'Bed given'); onClose(); }, onError: fail }); };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={stayId ? `Move ${student.fullName}` : `A bed for ${student.fullName}`} description={`${student.registrationNo}, ${student.programCode}`} className="max-w-2xl">
      <form noValidate onSubmit={submit} className="space-y-4">
        <div className="flex flex-wrap gap-2"><FilterSelect label="Hostel" value={hostel} onChange={setHostel} options={[...new Map(list.map((bed) => [bed.buildingId, bed.buildingName])).entries()].map(([value, label]) => ({ value: String(value), label }))} /><FilterSelect label="Room" value={sharing} onChange={setSharing} options={[...new Set(list.map((bed) => bed.sharing))].sort().map((value) => ({ value: String(value), label: sharingWord(value) }))} /></div>
        {beds.isLoading ? <Skeleton className="h-56" /> : beds.error ? <p className="rounded-xl bg-danger-50 p-4 text-[14px] text-danger-800">{beds.error.message}</p> : rooms.length ? <ul className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2">{rooms.map((room) => <li key={room.roomCode} className="flex items-center justify-between gap-3 rounded-xl border border-ink-200 px-3.5 py-2.5"><span className="min-w-0"><span className="block font-mono text-[14px] font-semibold text-ink-900">{room.roomCode}</span><span className="block truncate text-[12.5px] text-ink-500">{sharingWord(room.sharing)}{room.amount ? `, ${formatMoney(room.amount)}` : ''}</span></span><span className="flex gap-1.5">{room.beds.map((bed) => <button key={bed.id} type="button" aria-pressed={bedId === bed.id} aria-label={`Room ${bed.roomCode}, bed ${bed.bedNo}`} onClick={() => setBedId(bed.id)} className={cn('size-9 rounded-lg border text-[14px] font-semibold focus-visible:shadow-focus focus-visible:outline-none', bedId === bed.id ? 'border-brand-600 bg-brand-600 text-night-0' : 'border-ink-300 text-ink-700 hover:bg-ink-50')}>{bed.bedNo}</button>)}</span></li>)}</ul> : <p className="rounded-xl bg-ink-50 p-4 text-[14px] text-ink-600">No free bed matches. Change the filters.</p>}
        {errors.bedId && <p className="text-[13px] text-danger-700">{errors.bedId}</p>}
        {stayId && <Field label="Reason" required error={errors.reason}>{(field) => <Input {...field} value={reason} maxLength={250} onChange={(event) => setReason(event.target.value)} />}</Field>}
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!bedId} loading={save.isPending}>{stayId ? 'Move' : 'Give bed'}</Button></div>
      </form>
    </Dialog>
  );
}
