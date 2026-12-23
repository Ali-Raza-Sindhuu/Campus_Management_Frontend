import { useState } from 'react';
import { toast } from 'sonner';
import { Button, Checkbox, Drawer, Field, FormSection, Input, Select, Textarea } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { humanize } from '@/shared/lib/format';
import { nowInPakistan } from '@/portals/shared/kit';
import { addRooms, addTicket, bookRoom, fieldErrors, saveBuilding, saveRoom, useCampusLookups, useCampusMutation, useFreeRooms } from '../admin';
import { BOOKING_TYPES, bookingWord, plural, PRIORITY, TICKET_CATEGORY } from '../words';
import { BuildingPhoto, RoomPicker } from './CampusUi';

/** Local form state with `bind(key)` for inputs and the API's field messages. Null becomes an empty input. */
export function useForm(initial, mutationFn) {
  const [form, setForm] = useState(() => Object.fromEntries(Object.entries(initial).map(([key, value]) => [key, value ?? ''])));
  const save = useCampusMutation(mutationFn);
  const errors = fieldErrors(save.error);
  const patch = (change) => setForm((current) => ({ ...current, ...change }));
  return { form, patch, errors, save, bind: (key) => ({ value: form[key], onChange: (event) => patch({ [key]: event.target.value }) }), check: (key) => ({ checked: Boolean(form[key]), onChange: (event) => patch({ [key]: event.target.checked }) }),
    submit: (body, done) => (event) => { event.preventDefault(); save.mutate(body(), { onSuccess: done, onError: (error) => { if (!error.errors?.length) toast.error(error.message); } }); } };
}
const Page = ({ id, title, description, label, saving, onClose, children, ...rest }) => (
  <Drawer open onOpenChange={(open) => !open && onClose()} title={title} description={description} {...rest}
    footer={({ requestClose }) => <><Button type="button" variant="secondary" onClick={() => requestClose(false)}>Cancel</Button><Button type="submit" form={id} loading={saving}>{label}</Button></>}>{children}</Drawer>
);
const Options = ({ list, empty, text = (row) => row.name }) => <>{empty !== undefined && <option value="">{empty}</option>}{(list ?? []).map((row) => <option key={row.id} value={String(row.id)}>{text(row)}</option>)}</>;

export function BuildingForm({ building, onClose, onSaved }) {
  const { data: lookups } = useCampusLookups();
  const { form, bind, check, errors, save, submit } = useForm(building ?? { code: '', name: '', buildingType: 'academic', totalFloors: 1, basementFloors: 0, genderRestriction: 'none', managedByDepartmentId: '', yearBuilt: '', coveredAreaSqft: '', latitude: '', longitude: '', photoUrl: '', description: '', isPublic: false }, saveBuilding);
  const locked = Boolean(building?.rooms?.length);
  const body = () => ({ ...(building ? { id: building.id, version: building.version } : {}), ...Object.fromEntries(['code', 'name', 'buildingType', 'totalFloors', 'basementFloors', 'managedByDepartmentId', 'yearBuilt', 'coveredAreaSqft', 'latitude', 'longitude', 'photoUrl', 'description'].map((key) => [key, form[key]])), genderRestriction: form.genderRestriction === 'none' ? '' : form.genderRestriction, isPublic: Boolean(form.isPublic) });
  return (
    <Page id="building-form" title={building ? `Edit ${building.name}` : 'New building'} description={building ? undefined : 'It starts as planned. Mark it in use when it opens.'} label={building ? 'Save building' : 'Add building'} saving={save.isPending} onClose={onClose} formTitle="Building">
      <form id="building-form" onSubmit={submit(body, ({ data, message }) => { toast.success(message); onSaved(data); })}>
        <FormSection title="Name and use">
          <div className="grid gap-5 sm:grid-cols-[140px_minmax(0,1fr)]">
            <Field label="Code" required error={errors.code} helper={locked ? 'Used in the room codes.' : 'For example CSB'}>{(field) => <Input {...field} {...bind('code')} disabled={locked} maxLength={10} className="font-mono uppercase" required />}</Field>
            <Field label="Name" required error={errors.name}>{(field) => <Input {...field} {...bind('name')} maxLength={150} required />}</Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Type" required error={errors.buildingType}>{(field) => <Select {...field} {...bind('buildingType')}>{(lookups?.buildingTypes ?? [form.buildingType]).map((type) => <option key={type} value={type}>{humanize(type)}</option>)}</Select>}</Field>
            <Field label="Looked after by" error={errors.managedByDepartmentId}>{(field) => <Select {...field} value={String(form.managedByDepartmentId)} onChange={bind('managedByDepartmentId').onChange}><Options list={lookups?.departments} empty="No department" /></Select>}</Field>
            {form.buildingType === 'hostel' && <Field label="For" error={errors.genderRestriction}>{(field) => <Select {...field} {...bind('genderRestriction')}><option value="none">Everyone</option><option value="male">Men</option><option value="female">Women</option></Select>}</Field>}
          </div>
        </FormSection>
        <FormSection title="Floors and size" description="Floors are made for you. A floor with rooms cannot be removed.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Floors above ground" required error={errors.totalFloors} helper="Counts the ground floor">{(field) => <Input {...field} type="number" min={1} max={50} {...bind('totalFloors')} required />}</Field>
            <Field label="Basement floors" error={errors.basementFloors}>{(field) => <Input {...field} type="number" min={0} max={5} {...bind('basementFloors')} />}</Field>
            <Field label="Covered area (sq ft)" error={errors.coveredAreaSqft}>{(field) => <Input {...field} type="number" min={1} {...bind('coveredAreaSqft')} />}</Field>
            <Field label="Year built" error={errors.yearBuilt}>{(field) => <Input {...field} type="number" min={1850} max={2100} {...bind('yearBuilt')} />}</Field>
          </div>
        </FormSection>
        <FormSection title="Website" description="A public building appears on the campus page with its photo and text.">
          <Checkbox label="Show on the public website" {...check('isPublic')} />
          <Field label="Photo link" error={errors.photoUrl} helper="A real photo of the building">{(field) => <Input {...field} {...bind('photoUrl')} maxLength={400} />}</Field>
          {form.photoUrl && <div className="aspect-[16/9] max-w-sm overflow-hidden rounded-xl border border-ink-200"><BuildingPhoto key={form.photoUrl} src={form.photoUrl} name={form.name} /></div>}
          <Field label="Description" error={errors.description}>{(field) => <Textarea {...field} {...bind('description')} maxLength={4000} />}</Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Latitude" error={errors.latitude}>{(field) => <Input {...field} inputMode="decimal" {...bind('latitude')} />}</Field>
            <Field label="Longitude" error={errors.longitude}>{(field) => <Input {...field} inputMode="decimal" {...bind('longitude')} />}</Field>
          </div>
        </FormSection>
      </form>
    </Page>
  );
}

function SeatFields({ form, bind, check, errors, lookups }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Room type" required error={errors.roomType}>{(field) => <Select {...field} {...bind('roomType')}>{(lookups?.roomTypes ?? [form.roomType]).map((type) => <option key={type} value={type}>{humanize(type)}</option>)}</Select>}</Field>
      <Field label="Department that owns it" error={errors.ownerDepartmentId}>{(field) => <Select {...field} value={String(form.ownerDepartmentId)} onChange={bind('ownerDepartmentId').onChange}><Options list={lookups?.departments} empty="Shared" /></Select>}</Field>
      <Field label="Seats" required error={errors.capacity}>{(field) => <Input {...field} type="number" min={1} {...bind('capacity')} required />}</Field>
      <Field label="Seats in an exam" error={errors.examCapacity} helper="With space between students. 0 means no exams here.">{(field) => <Input {...field} type="number" min={0} {...bind('examCapacity')} />}</Field>
      <Checkbox label="Can be booked" {...check('isBookable')} />
    </div>
  );
}
const roomStart = { roomType: 'classroom', capacity: 40, examCapacity: 20, ownerDepartmentId: '', isBookable: true };

export function RoomForm({ room, buildingId, floorId, onClose, onSaved }) {
  const { data: lookups } = useCampusLookups();
  const { form, patch, bind, check, errors, save, submit } = useForm(room ?? { ...roomStart, buildingId: buildingId ?? '', floorId: floorId ?? '', number: '', name: '', areaSqft: '', isAccessible: false, notes: '' }, saveRoom);
  const [features, setFeatures] = useState(() => Object.fromEntries((room?.features ?? []).map((feature) => [feature.id, feature.quantity])));
  const building = lookups?.buildings.find((row) => Number(row.id) === Number(form.buildingId));
  const floor = lookups?.floors.find((row) => Number(row.id) === Number(form.floorId));
  const body = () => ({ ...(room ? { id: room.id, version: room.version } : { buildingId: form.buildingId, floorId: form.floorId, number: form.number }), name: form.name, roomType: form.roomType, capacity: form.capacity, examCapacity: form.examCapacity, areaSqft: form.areaSqft, ownerDepartmentId: form.ownerDepartmentId, isBookable: Boolean(form.isBookable), isAccessible: Boolean(form.isAccessible), notes: form.notes,
    features: Object.entries(features).map(([featureId, quantity]) => ({ featureId: Number(featureId), quantity: Number(quantity) || 1 })) });
  return (
    <Page id="room-form" title={room ? `Edit ${room.code}` : 'New room'} label={room ? 'Save room' : 'Add room'} saving={save.isPending} onClose={onClose} formTitle="Room">
      <form id="room-form" onSubmit={submit(body, ({ data, message }) => { toast.success(message); onSaved(data); })}>
        <FormSection title="Place" description={room ? 'The code is on doors and slips, so the place stays the same.' : 'The code is made from the building, floor and number.'}>
          {room ? <p className="text-[14px] text-ink-800"><span className="font-mono font-semibold">{room.code}</span>, {room.floorName}, {room.buildingName}</p> : (
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Building" required error={errors.buildingId}>{(field) => <Select {...field} value={String(form.buildingId)} onChange={(event) => patch({ buildingId: event.target.value, floorId: '' })} required><Options list={lookups?.buildings} empty="Choose" /></Select>}</Field>
              <Field label="Floor" required error={errors.floorId}>{(field) => <Select {...field} value={String(form.floorId)} onChange={bind('floorId').onChange} disabled={!building} required><Options list={lookups?.floors.filter((row) => Number(row.buildingId) === Number(form.buildingId))} empty="Choose" /></Select>}</Field>
              <Field label="Number" required error={errors.number} helper={building && floor && form.number ? `Code: ${building.code}-${floor.level < 0 ? `B${-floor.level}` : floor.level}-${form.number}` : 'For example 101'}>{(field) => <Input {...field} {...bind('number')} maxLength={10} className="font-mono" required />}</Field>
            </div>
          )}
          <Field label="Name" error={errors.name} helper="Only if people call it by a name, such as Seminar Hall A">{(field) => <Input {...field} {...bind('name')} maxLength={120} />}</Field>
        </FormSection>
        <FormSection title="Use and seats"><SeatFields {...{ form, bind, check, errors, lookups }} /></FormSection>
        <FormSection title="Equipment" description="People can search for a room by what it has.">
          <ul className="grid gap-2 sm:grid-cols-2">
            {lookups?.features.map((feature) => { const on = features[feature.id] !== undefined; return (
              <li key={feature.id} className={cn('flex h-12 items-center justify-between gap-3 rounded-lg border px-3', on ? 'border-brand-300 bg-brand-50' : 'border-ink-200')}>
                <Checkbox label={feature.name} checked={on} onChange={() => setFeatures((current) => { const next = { ...current }; if (on) delete next[feature.id]; else next[feature.id] = 1; return next; })} />
                {on && <Input type="number" min={1} max={999} aria-label={`How many: ${feature.name}`} value={features[feature.id]} onChange={(event) => setFeatures({ ...features, [feature.id]: event.target.value })} className="h-8 w-16" />}
              </li>
            ); })}
          </ul>
          <Checkbox label="A wheelchair can get in" {...check('isAccessible')} />
        </FormSection>
        <FormSection title="Other">
          <Field label="Area (sq ft)" error={errors.areaSqft} className="max-w-[200px]">{(field) => <Input {...field} type="number" min={1} {...bind('areaSqft')} />}</Field>
          <Field label="Notes" error={errors.notes}>{(field) => <Textarea {...field} rows={3} {...bind('notes')} maxLength={500} />}</Field>
        </FormSection>
      </form>
    </Page>
  );
}

/** A-104 — a run of rooms on one floor. The codes are checked before anything is saved. */
export function BulkRooms({ building, floor, onClose }) {
  const { data: lookups } = useCampusLookups();
  const { form, bind, check, errors, save, submit } = useForm({ ...roomStart, floorId: floor.id, from: Math.max(1, floor.level * 100 + 1), to: Math.max(1, floor.level * 100 + 1) + 9 }, addRooms);
  const preview = useCampusMutation(addRooms);
  const [features, setFeatures] = useState([]);
  const body = (extra) => ({ buildingId: building.id, floorId: form.floorId, from: form.from, to: form.to, roomType: form.roomType, capacity: form.capacity, examCapacity: form.examCapacity, ownerDepartmentId: form.ownerDepartmentId, isBookable: Boolean(form.isBookable), featureIds: features, ...extra });
  const list = preview.data?.data.list; const taken = list?.filter((row) => row.exists).length ?? 0;
  const problems = { ...fieldErrors(preview.error), ...errors };
  return (
    <Page id="bulk-rooms" title={`Add rooms to ${floor.name.toLowerCase()}`} description={building.name} label={list && !taken ? `Add ${plural(list.length, 'room')}` : 'Check numbers'} saving={save.isPending || preview.isPending} onClose={onClose} formTitle="Rooms" formHint="All rooms get the same type and seats. Change single ones afterwards.">
      <form id="bulk-rooms" onChange={() => preview.data && preview.reset()} onSubmit={list && !taken ? submit(() => body(), ({ data }) => { toast.success(`${plural(data.created, 'room')} added`); onClose(); }) : (event) => { event.preventDefault(); preview.mutate(body({ preview: true }), { onError: (error) => { if (!error.errors?.length) toast.error(error.message); } }); }}>
        <FormSection title="Numbers">
          <div className="grid max-w-md gap-5 sm:grid-cols-2">
            <Field label="From" required error={problems.from}>{(field) => <Input {...field} type="number" min={1} max={999} {...bind('from')} required />}</Field>
            <Field label="To" required error={problems.to}>{(field) => <Input {...field} type="number" min={1} max={999} {...bind('to')} required />}</Field>
          </div>
          {list && <div role="status"><p className={cn('mb-2 text-[13.5px]', taken ? 'text-danger-700' : 'text-ink-600')}>{taken ? `${plural(taken, 'number')} already used. Change the range.` : 'All numbers are free.'}</p><ul className="flex flex-wrap gap-1.5">{list.map((row) => <li key={row.code} className={cn('rounded-md border px-2 py-1 font-mono text-[12.5px]', row.exists ? 'border-danger-200 bg-danger-50 text-danger-700 line-through' : 'border-ink-200 text-ink-800')}>{row.code}</li>)}</ul></div>}
        </FormSection>
        <FormSection title="Use and seats"><SeatFields {...{ form, bind, check, errors: problems, lookups }} /></FormSection>
        <FormSection title="Equipment"><div className="grid gap-3 sm:grid-cols-2">{lookups?.features.map((feature) => <Checkbox key={feature.id} label={feature.name} checked={features.includes(feature.id)} onChange={(event) => setFeatures(event.target.checked ? [...features, feature.id] : features.filter((item) => item !== feature.id))} />)}</div></FormSection>
      </form>
    </Page>
  );
}

export function BookingForm({ start, onClose }) {
  const { form, patch, bind, errors, save, submit } = useForm({ roomId: '', roomLabel: '', date: nowInPakistan().date, startTime: '09:00', endTime: '10:00', bookingType: 'meeting', title: '', repeatUntil: '', people: '', ...start }, bookRoom);
  const ready = form.date && form.startTime && form.endTime > form.startTime;
  const free = useFreeRooms({ date: form.date, startTime: form.startTime, endTime: form.endTime, capacity: form.people || 1 }, Boolean(ready));
  const picked = free.data?.find((room) => Number(room.id) === Number(form.roomId));
  const stillFree = !form.roomId || !free.data || picked;
  return (
    <Page id="booking-form" title="Book a room" label="Book room" saving={save.isPending} onClose={onClose} formTitle="Booking" formHint="Only rooms that are free for the whole time are listed.">
      <form id="booking-form" onSubmit={submit(() => ({ roomId: form.roomId, date: form.date, startTime: form.startTime, endTime: form.endTime, bookingType: form.bookingType, title: form.title, repeatUntil: form.repeatUntil }), ({ data }) => { toast.success(data.created > 1 ? `Booked for ${data.created} weeks` : 'Room booked'); onClose(); })}>
        <FormSection title="When">
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Date" required error={errors.date}>{(field) => <Input {...field} type="date" min={nowInPakistan().date} {...bind('date')} required />}</Field>
            <Field label="From" required error={errors.startTime}>{(field) => <Input {...field} type="time" step={300} {...bind('startTime')} required />}</Field>
            <Field label="To" required error={errors.endTime ?? (form.endTime <= form.startTime ? 'Must be after the start' : undefined)}>{(field) => <Input {...field} type="time" step={300} {...bind('endTime')} required />}</Field>
          </div>
          <Field label="Repeat every week until" error={errors.repeatUntil} helper="Leave empty for one day. All weeks must be free." className="max-w-[260px]">{(field) => <Input {...field} type="date" min={form.date} {...bind('repeatUntil')} />}</Field>
        </FormSection>
        <FormSection title="What for">
          <div className="grid gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
            <Field label="Type">{(field) => <Select {...field} {...bind('bookingType')}>{BOOKING_TYPES.map((type) => <option key={type} value={type}>{bookingWord(type)}</option>)}</Select>}</Field>
            <Field label="Title" required error={errors.title}>{(field) => <Input {...field} {...bind('title')} maxLength={160} placeholder="Faculty board meeting" required />}</Field>
          </div>
        </FormSection>
        <FormSection title="Room" description={free.data ? `${plural(free.data.length, 'room')} free at this time.` : undefined}>
          <Field label="People" className="max-w-[140px]">{(field) => <Input {...field} type="number" min={1} {...bind('people')} />}</Field>
          {(!stillFree || errors.roomId) && <p role="alert" className="text-[13.5px] text-danger-700">{errors.roomId ?? `${form.roomLabel || 'The room'} is not free at this time. Choose another.`}</p>}
          {ready && free.data?.length === 0 && <p className="text-[13.5px] text-ink-600">No room is free. Try another time.</p>}
          <div role="radiogroup" aria-label="Free rooms" className="grid max-h-[340px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {free.data?.map((room) => { const on = Number(room.id) === Number(form.roomId); return (
              <button key={room.id} type="button" role="radio" aria-checked={on} onClick={() => patch({ roomId: room.id, roomLabel: room.code })} className={cn('rounded-lg border px-3 py-2.5 text-left transition', on ? 'border-brand-600 bg-brand-50 shadow-focus' : 'border-ink-200 hover:border-ink-400')}>
                <span className="flex items-baseline justify-between gap-2"><span className="font-mono text-[13px] font-semibold text-ink-900">{room.code}</span><span className="text-[12.5px] tabular-nums text-ink-600">{room.capacity} seats</span></span>
                <span className="mt-0.5 block truncate text-[12.5px] text-ink-500">{room.name ?? humanize(room.roomType)}, {room.buildingName}</span>
              </button>
            ); })}
          </div>
        </FormSection>
      </form>
    </Page>
  );
}

export function TicketForm({ start, onClose }) {
  const { data: lookups } = useCampusLookups();
  const { form, patch, bind, check, errors, save, submit } = useForm({ buildingId: '', roomId: '', assetId: '', category: 'electrical', priority: 'medium', title: '', description: '', blocksRoom: false, assignedEmployeeId: '', ...start }, addTicket);
  return (
    <Page id="ticket-form" title="New maintenance request" label="Add request" saving={save.isPending} onClose={onClose} formTitle="Request">
      <form id="ticket-form" onSubmit={submit(() => ({ buildingId: form.buildingId, roomId: form.roomId, assetId: form.assetId, category: form.category, priority: form.priority, title: form.title, description: form.description, blocksRoom: Boolean(form.blocksRoom), assignedEmployeeId: form.assignedEmployeeId }), ({ data }) => { toast.success(`${data.ticketNo} added`); onClose(); })}>
        <FormSection title="Where" description="Choose a room, or only the building for stairs, roof and outside.">
          {start?.placeLabel ? <p className="text-[14px] font-medium text-ink-900">{start.placeLabel}</p> : <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Room" error={errors.roomId}>{(field) => <RoomPicker {...field} value={form.roomId || null} onChange={(id) => patch({ roomId: id ?? '', ...(id ? { buildingId: '' } : { blocksRoom: false }) })} />}</Field>
            <Field label="Or building" error={errors.buildingId}>{(field) => <Select {...field} value={String(form.buildingId)} onChange={bind('buildingId').onChange} disabled={Boolean(form.roomId)}><Options list={lookups?.buildings} empty="Choose" /></Select>}</Field>
          </div>}
        </FormSection>
        <FormSection title="Problem">
          <Field label="In a few words" required error={errors.title}>{(field) => <Input {...field} {...bind('title')} maxLength={160} placeholder="Projector does not turn on" required />}</Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Kind of work">{(field) => <Select {...field} {...bind('category')}>{Object.entries(TICKET_CATEGORY).map(([value, [label]]) => <option key={value} value={value}>{label}</option>)}</Select>}</Field>
            <Field label="Priority">{(field) => <Select {...field} {...bind('priority')}>{Object.entries(PRIORITY).map(([value, [label]]) => <option key={value} value={value}>{label}</option>)}</Select>}</Field>
          </div>
          <Field label="Details" error={errors.description}>{(field) => <Textarea {...field} {...bind('description')} maxLength={2000} />}</Field>
          {form.roomId && <Checkbox label="Close the room until this is fixed. It opens again when you resolve the request." {...check('blocksRoom')} />}
        </FormSection>
        <FormSection title="Who does it"><Field label="Person" error={errors.assignedEmployeeId} helper="Can be chosen later.">{(field) => <Select {...field} {...bind('assignedEmployeeId')}><Options list={lookups?.employees} empty="Not decided" text={(row) => `${row.fullName} (${row.employeeNo})`} /></Select>}</Field></FormSection>
      </form>
    </Page>
  );
}
