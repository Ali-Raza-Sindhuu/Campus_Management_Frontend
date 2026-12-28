import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { CalendarDays, Plus } from 'lucide-react';
import { defaultTerm } from '@/features/registration/components/RegistrationUi';
import { LockNote } from '@/features/academic/components/LockNote';
import { PeriodsDialog } from '@/features/academic/components/PeriodsDialog';
import { SlotForm } from '@/features/academic/components/SlotForm';
import { TimetableBoard } from '@/features/academic/components/TimetableBoard';
import { useAdminClassSections, useLookupDepartments, useSchedulingMutations, useTeachingPeriods, useTermLookup, useTimetable, useTimetableValidation } from '@/features/academic/queries';
import { canEditSections } from '@/features/academic/termStage';
import { choicesOf, DAYS, hhmm, inView } from '@/features/academic/week';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, ConfirmDialog, Drawer, EmptyState, ErrorState, FilterSelect, PageHeader, Popover, PopoverContent, PopoverTrigger, SegmentedControl, Skeleton, StatusBadge } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { plural } from '@/shared/lib/format';

const VIEWS = [{ value: 'department', label: 'Department' }, { value: 'batch', label: 'Batch' }, { value: 'room', label: 'Room' }, { value: 'teacher', label: 'Teacher' }];
const linkClass = 'font-medium text-ink-900 underline decoration-ink-300 underline-offset-4 hover:decoration-ink-900 focus-visible:shadow-focus focus-visible:outline-none';

/** A-226 Timetable — docs/13 §5.1: the week of a term, the few things still wrong with it, and publishing. */
export default function TimetablePage() {
  useDocumentTitle('Timetable — Admin');
  const { data: me } = useMe();
  const [params, update] = useListParams({ term: '', by: 'department', of: '' });
  const { data: terms = [] } = useTermLookup();
  const termId = params.term || defaultTerm(terms);
  const term = terms.find((item) => String(item.id) === String(termId));
  const open = canEditSections(term);
  const canPlace = open && hasPermission(me, 'academic.timetable.update');
  const { data: departments = [] } = useLookupDepartments();
  const timetable = useTimetable({ termId });
  const { data: check } = useTimetableValidation(termId);
  const { data: periods = [] } = useTeachingPeriods();
  const sections = useAdminClassSections({ page: 1, pageSize: 100, sort: 'course', 'filter[termId]': termId }).data?.items ?? [];
  const { createSlot, removeSlot, publishTimetable } = useSchedulingMutations();
  const [placing, setPlacing] = useState(null);
  const [editingPeriods, setEditingPeriods] = useState(false);
  const [removing, setRemoving] = useState(null);

  const all = timetable.data ?? [];
  const slots = all.filter((slot) => inView(params.by, params.of, slot));
  const toPlace = sections.filter((item) => item.status !== 'cancelled' && (item.underScheduled || !item.slotCount));
  const noTeacher = `/admin/academic/sections?${new URLSearchParams({ 'filter[termId]': termId, 'filter[unassignedOnly]': 'true' })}`;

  const save = async (body) => { await createSlot.mutateAsync(body); toast.success('Class placed'); setPlacing(null); };
  const publish = async () => {
    try { await publishTimetable.mutateAsync(Number(termId)); toast.success('Timetable published'); } catch (error) { toast.error(error.message); }
  };
  const remove = async () => {
    try { await removeSlot.mutateAsync(removing.id); toast.success('Class removed'); } catch (error) { toast.error(error.message); }
    setRemoving(null);
  };

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Scheduling' }, { label: 'Timetable' }]}
        title="Timetable"
        actions={<>
          {!open && <LockNote term={term} />}
          {hasPermission(me, 'academic.timetable.update') && <Button variant="ghost" onClick={() => setEditingPeriods(true)}>Class periods</Button>}
          {canPlace && <Button variant="secondary" onClick={() => setPlacing({})}><Plus className="size-4" />Place a class</Button>}
          {check && !check.published && check.sectionCount > 0 && hasPermission(me, 'academic.timetable.publish') && <Button disabled={!check.valid} title={check.valid ? undefined : 'Place every section first'} loading={publishTimetable.isPending} onClick={publish}>Publish</Button>}
        </>}
      />
      <section className="overflow-clip rounded-2xl border border-ink-200 bg-white">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-ink-200 px-4 py-3">
          <FilterSelect label="Term" required value={termId} onChange={(value) => update({ term: value, of: '' })} options={terms.map((item) => ({ value: String(item.id), label: item.code }))} />
          <SegmentedControl label="View by" value={params.by} onChange={(by) => update({ by, of: '' })} items={VIEWS} />
          <FilterSelect label={VIEWS.find((view) => view.value === params.by)?.label} value={params.of} onChange={(of) => update({ of })} options={choicesOf(params.by, all, departments)} />
          {check?.published && <span className="ml-auto"><StatusBadge status="published" /></span>}
        </div>
        {check && check.sectionCount > 0 && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-ink-200 px-4 py-2.5 text-[13px] text-ink-700">
            <span>{plural(slots.length, 'class', 'classes')} a week</span>
            {check.underScheduled.length > 0 && (
              <Popover>
                <PopoverTrigger className={linkClass}>{plural(check.underScheduled.length, 'section')} with too few hours</PopoverTrigger>
                <PopoverContent className="max-h-72 w-72 overflow-y-auto rounded-xl p-4">
                  <ul className="space-y-1.5 text-[13px]">{check.underScheduled.map((item) => <li key={item.id} className="flex justify-between gap-4"><span className="font-medium text-ink-900">{item.courseCode} {item.code}</span><span className="tabular-nums text-ink-600">{item.scheduledHours} of {item.requiredHours} h</span></li>)}</ul>
                </PopoverContent>
              </Popover>
            )}
            {check.unstaffed > 0 && <Link to={noTeacher} className={linkClass}>{plural(check.unstaffed, 'section')} without a teacher</Link>}
            {check.unscheduled.length > 0 && (
              <span className="flex flex-wrap items-center gap-2">Still to place
                {check.unscheduled.map((item) => <Button can="academic.timetable.update" key={item.id} size="sm" variant="secondary" disabled={!canPlace} onClick={() => setPlacing({ sectionId: item.id })}>{item.courseCode} {item.code}</Button>)}
              </span>
            )}
          </div>
        )}
        {timetable.isError ? <ErrorState error={timetable.error} onRetry={timetable.refetch} />
          : timetable.isLoading || !termId ? <Skeleton className="m-4 h-72" />
            : !all.length && !canPlace ? <EmptyState icon={CalendarDays} title="No classes in this term" />
              : <TimetableBoard slots={slots} periods={periods} onPlace={canPlace ? setPlacing : undefined} onRemove={canPlace ? setRemoving : undefined} />}
      </section>
      <Drawer
        open={Boolean(placing)}
        onOpenChange={(next) => !next && setPlacing(null)}
        title="Place a class"
        footer={({ requestClose }) => (
          <>
            <Button variant="secondary" onClick={requestClose}>Cancel</Button>
            <Button type="submit" form="slot-form" loading={createSlot.isPending}>Place class</Button>
          </>
        )}
      >
        {placing && <SlotForm sections={toPlace} periods={periods} start={placing} onSave={save} />}
      </Drawer>
      {editingPeriods && <PeriodsDialog periods={periods} onClose={() => setEditingPeriods(false)} />}
      <ConfirmDialog open={Boolean(removing)} onOpenChange={(next) => !next && setRemoving(null)} loading={removeSlot.isPending} onConfirm={remove}
        title={removing ? `Remove ${removing.courseCode} ${removing.sectionCode}?` : ''} confirmLabel="Remove"
        description={removing && `${DAYS[removing.dayOfWeek - 1]}, ${hhmm(removing.startTime)} in ${removing.roomCode}.${check?.published ? ' The timetable goes back to unpublished.' : ''}`} />
    </div>
  );
}
