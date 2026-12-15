import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Plus, Trash2, XCircle } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import {
  useAdminClassSections,
  useLookupDepartments,
  useSchedulingMutations,
  useTermLookup,
  useTimetable,
  useTimetableValidation,
} from '@/features/academic/queries';
import { lookupRooms } from '@/features/academic/api';
import { AsyncSelect, Button, PageHeader } from '@/shared/ui';
import { Drawer } from '@/shared/ui/Drawer';
import { Field, Input, Select } from '@/shared/ui/Field';

const DAYS = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
  { value: 7, label: 'Sunday' },
];
function SlotForm({ sections, onSave, initialSectionId }) {
  const [room, setRoom] = useState(null);
  return (
    <form
      id="slot-form"
      onSubmit={async (event) => {
        event.preventDefault();
        const raw = Object.fromEntries(new FormData(event.currentTarget));
        const body = {
          classSectionId: Number(raw.classSectionId),
          dayOfWeek: Number(raw.dayOfWeek),
          startTime: raw.startTime,
          endTime: raw.endTime,
          roomId: Number(room?.id),
          slotType: raw.slotType,
        };
        if (!room) return toast.error('Choose a room');
        try {
          await onSave(body);
        } catch (error) {
          toast.error(error.message);
        }
      }}
      className="space-y-4"
    >
      <Field label="Class section" required>
        {(props) => (
          <Select {...props} name="classSectionId" required defaultValue={initialSectionId ?? ''}>
            <option value="">Choose section…</option>
            {sections.map((item) => (
              <option key={item.id} value={item.id}>
                {item.courseCode} · {item.code} · {item.batchSectionCode ?? 'Open'}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Room" required helper={room?.capacity ? `Room capacity: ${room.capacity}` : undefined}>
        {(props) => (
          <AsyncSelect
            id="timetable-room"
            value={room?.id ?? null}
            valueLabel={room?.label}
            onChange={(id, item) => setRoom(item ? { ...item, id } : null)}
            load={lookupRooms}
            queryKey={['admin', 'lookups', 'rooms']}
            placeholder="Choose room…"
            {...props}
          />
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Day" required>
          {(props) => (
            <Select {...props} name="dayOfWeek" defaultValue="1">
              {DAYS.map((day) => (
                <option key={day.value} value={day.value}>
                  {day.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Slot type" required>
          {(props) => (
            <Select {...props} name="slotType">
              <option value="lecture">Lecture</option>
              <option value="lab">Lab</option>
              <option value="tutorial">Tutorial</option>
            </Select>
          )}
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Starts" required>
          {(props) => <Input {...props} name="startTime" type="time" required />}
        </Field>
        <Field label="Ends" required>
          {(props) => <Input {...props} name="endTime" type="time" required />}
        </Field>
      </div>
    </form>
  );
}
export default function TimetablePage() {
  useDocumentTitle('Timetable — Admin');
  const [termId, setTermId] = useState('');
  const [view, setView] = useState('department');
  const [viewId, setViewId] = useState('');
  const [drawer, setDrawer] = useState(null);
  const { data: terms = [] } = useTermLookup();
  const { data: departments = [] } = useLookupDepartments();
  const timetable = useTimetable({ termId, view, viewId: viewId || undefined });
  const validation = useTimetableValidation(termId);
  const sectionsQuery = useAdminClassSections({ page: 1, pageSize: 100, sort: 'course', 'filter[termId]': termId });
  const mutations = useSchedulingMutations();
  const slots = timetable.data ?? [];
  const sections = sectionsQuery.data?.items ?? [];
  const unscheduled = sections.filter((item) => !item.schedule);
  const times = [...new Set(slots.map((slot) => slot.startTime))].sort();
  const rowValues = useMemo(
    () => ({
      department: departments.map((item) => ({ value: item.code, label: item.label })),
      batch: [
        ...new Map(
          slots
            .filter((slot) => slot.batchSectionId)
            .map((slot) => [
              String(slot.batchSectionId),
              { value: String(slot.batchSectionId), label: `${slot.batchCode} · ${slot.batchSectionCode}` },
            ]),
        ).values(),
      ],
      room: [
        ...new Map(slots.map((slot) => [String(slot.roomId), { value: String(slot.roomId), label: slot.roomCode }])).values(),
      ],
      instructor: [...new Set(slots.map((slot) => slot.instructorEmployeeId).filter(Boolean))].map((id) => ({
        value: String(id),
        label: `Employee #${id}`,
      })),
    }),
    [departments, slots],
  );
  const save = async (body) => {
    await mutations.createSlot.mutateAsync(body);
    toast.success('Timetable slot created');
    setDrawer(null);
  };
  const publish = async () => {
    try {
      await mutations.publishTimetable.mutateAsync(Number(termId));
      toast.success('Timetable published');
    } catch (error) {
      toast.error(error.message);
    }
  };
  const remove = async (slot) => {
    try {
      await mutations.removeSlot.mutateAsync(slot.id);
      toast.success('Timetable slot removed');
    } catch (error) {
      toast.error(error.message);
    }
  };
  const filters = rowValues[view] ?? [];
  const gridSlots = slots.filter(
    (slot) =>
      !viewId ||
      String(
        view === 'department'
          ? slot.departmentCode
          : view === 'batch'
            ? slot.batchSectionId
            : view === 'room'
              ? slot.roomId
              : slot.instructorEmployeeId,
      ) === String(viewId),
  );
  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Scheduling' }, { label: 'Timetable' }]}
        title="Timetable"
        description="Place class sections into rooms and periods, detect conflicts and publish the term schedule."
        actions={
          <>
            <Button variant="secondary" disabled={!termId} onClick={() => validation.refetch()}>
              {validation.data?.valid ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}Validate all
            </Button>
            <Button
              disabled={!termId || !validation.data?.valid}
              loading={mutations.publishTimetable.isPending}
              onClick={publish}
            >
              Publish timetable
            </Button>
          </>
        }
      />
      <section className="mt-6 rounded-xl border border-ink-200 bg-white p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Term" required>
            {(props) => (
              <Select
                {...props}
                value={termId}
                onChange={(event) => {
                  setTermId(event.target.value);
                  setViewId('');
                }}
              >
                <option value="">Select term…</option>
                {terms.map((term) => (
                  <option key={term.id} value={term.id}>
                    {term.code} · {term.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="View by">
            {(props) => (
              <Select
                {...props}
                value={view}
                onChange={(event) => {
                  setView(event.target.value);
                  setViewId('');
                }}
              >
                <option value="department">Department</option>
                <option value="batch">Batch section</option>
                <option value="room">Room</option>
                <option value="instructor">Instructor</option>
              </Select>
            )}
          </Field>
          <Field label="Filter view">
            {(props) => (
              <Select {...props} value={viewId} onChange={(event) => setViewId(event.target.value)}>
                <option value="">All {view}s</option>
                {filters.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        {!termId ? (
          <p className="mt-6 text-center text-sm text-ink-500">Select a term to open its timetable.</p>
        ) : (
          <>
            <div className="mt-5 flex items-center justify-between">
              <div>
                <h2 className="font-semibold">Weekly schedule</h2>
                <p className="text-xs text-ink-500">
                  {gridSlots.length} scheduled slots · {unscheduled.length} sections unscheduled
                </p>
              </div>
              <Button onClick={() => setDrawer({})}>
                <Plus className="size-4" />
                Place section
              </Button>
            </div>
            {validation.data && (
              <div
                className={`mt-3 rounded-md px-3 py-2 text-sm ${validation.data.valid ? 'bg-success-50 text-success-700' : 'bg-warning-50 text-warning-700'}`}
              >
                {validation.data.valid
                  ? 'No unscheduled sections or detected clashes.'
                  : `${validation.data.unscheduled.length} sections still need a schedule.`}
              </div>
            )}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[820px] border-l border-t border-ink-200 text-sm">
                <thead>
                  <tr>
                    <th className="w-20 border-b border-r border-ink-200 bg-ink-50 p-2 text-left">Time</th>
                    {DAYS.slice(0, 6).map((day) => (
                      <th key={day.value} className="border-b border-r border-ink-200 bg-ink-50 p-2">
                        {day.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(times.length ? times : ['—']).map((time) => (
                    <tr key={time}>
                      <th className="border-b border-r border-ink-200 bg-ink-25 p-2 text-left font-mono text-xs">{time}</th>
                      {DAYS.slice(0, 6).map((day) => (
                        <td key={day.value} className="h-20 w-[15%] border-b border-r border-ink-200 p-1 align-top">
                          {gridSlots
                            .filter((slot) => slot.dayOfWeek === day.value && slot.startTime === time)
                            .map((slot) => (
                              <article
                                key={slot.id}
                                className="rounded-md border-l-2 border-brand-500 bg-brand-50 p-1.5 text-[11px]"
                              >
                                <div className="flex justify-between gap-1">
                                  <strong>
                                    {slot.courseCode} · {slot.sectionCode}
                                  </strong>
                                  <button type="button" aria-label="Remove timetable slot" onClick={() => remove(slot)}>
                                    <Trash2 className="size-3 text-danger-700" />
                                  </button>
                                </div>
                                <p>
                                  {slot.startTime}–{slot.endTime} · {slot.roomCode}
                                </p>
                                <p>
                                  {slot.batchCode ?? 'Open'} · {slot.batchSectionCode ?? ''}
                                </p>
                              </article>
                            ))}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <aside className="mt-5 rounded-lg border border-ink-200 p-4">
              <h3 className="font-semibold">Unscheduled sections</h3>
              {unscheduled.length ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {unscheduled.map((item) => (
                    <li key={item.id}>
                      <Button size="sm" variant="secondary" onClick={() => setDrawer({ sectionId: item.id })}>
                        {item.courseCode} · {item.code} <Plus className="size-3" />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-sm text-ink-500">Every section is scheduled.</p>
              )}
            </aside>
          </>
        )}
      </section>
      <Drawer
        open={Boolean(drawer)}
        onOpenChange={(open) => !open && setDrawer(null)}
        title="Place class section"
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={requestClose}>
              Cancel
            </Button>
            <Button type="submit" form="slot-form" loading={mutations.createSlot.isPending}>
              Save slot
            </Button>
          </div>
        )}
      >
        {drawer && (
          <SlotForm key={drawer.sectionId ?? 'new'} sections={unscheduled} initialSectionId={drawer.sectionId} onSave={save} />
        )}
      </Drawer>
    </div>
  );
}
