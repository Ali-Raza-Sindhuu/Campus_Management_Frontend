import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CalendarDays, Plus } from 'lucide-react';
import {
  useAdmissionsLookups,
  useAdmissionsOperations,
  useApplications,
  useCycle,
  useCycles,
  useInterviews,
} from '@/features/admissions/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, Checkbox, DateTimePicker, EmptyState, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { Drawer } from '@/shared/ui/Drawer';
import { Field, Input, Textarea } from '@/shared/ui/Field';
import { formatDate, formatTime } from '@/shared/lib/format';

const criteriaDefaults = ['Subject knowledge', 'Problem solving', 'Communication', 'Motivation'];

function ScheduleForm({ cycles, lookups, onSave, busy }) {
  const [cycleId, setCycleId] = useState('');
  const cycle = useCycle(cycleId);
  const [form, setForm] = useState({
    cycleProgramId: '',
    scheduledAt: '',
    durationMin: 20,
    roomId: '',
    onlineLink: '',
    panel: [],
    applicationIds: [],
  });
  const apps = useApplications({ 'filter[cycleId]': cycleId, 'filter[status]': 'eligible', page: 1, pageSize: 100 });
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const save = async (e) => {
    e.preventDefault();
    await onSave({
      cycleId: Number(cycleId),
      cycleProgramId: Number(form.cycleProgramId),
      scheduledAt: new Date(form.scheduledAt).toISOString(),
      durationMin: Number(form.durationMin),
      roomId: form.roomId ? Number(form.roomId) : null,
      onlineLink: form.onlineLink || null,
      panel: form.panel.map(Number),
      applicationIds: form.applicationIds.map(Number),
    });
  };
  return (
    <form id="interview-form" onSubmit={save} className="space-y-4">
      <Field label="Admission cycle" required>
        {(props) => (
          <Select
            required
            value={cycleId}
            onChange={(e) => {
              setCycleId(e.target.value);
              setForm((current) => ({ ...current, cycleProgramId: '', applicationIds: [] }));
            }}
            {...props}
          >
            <option value="">Choose cycle…</option>
            {cycles.map((cycle) => (
              <option key={cycle.id} value={cycle.id}>
                {cycle.code} · {cycle.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Programme" required>
        {(props) => (
          <Select required value={form.cycleProgramId} onChange={(e) => set('cycleProgramId', e.target.value)} {...props}>
            <option value="">Choose programme…</option>
            {(cycle.data?.programs ?? []).map((program) => (
              <option key={program.id} value={program.id}>
                {program.programCode} · {program.programName}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Eligible applications" helper="Select applicants for this interview slot." required>
        {() => (
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-ink-200 p-2">
            {(apps.data?.items ?? []).map((app) => (
              <label key={app.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-ink-50">
                <input
                  type="checkbox"
                  checked={form.applicationIds.includes(app.id)}
                  onChange={(e) =>
                    set(
                      'applicationIds',
                      e.target.checked ? [...form.applicationIds, app.id] : form.applicationIds.filter((id) => id !== app.id),
                    )
                  }
                />
                <span className="font-mono text-xs">{app.applicationNo}</span>
                <span>{app.applicantName}</span>
                <span className="text-ink-500">{app.firstProgramCode}</span>
              </label>
            ))}
            {apps.isLoading && <p className="p-2 text-sm">Loading eligible applicants…</p>}
            {!apps.isLoading && !apps.data?.items?.length && (
              <p className="p-2 text-sm text-ink-500">No eligible applicants for this cycle.</p>
            )}
          </div>
        )}
      </Field>
      <Field label="Date & time" required>
        {(props) => (
          <DateTimePicker required value={form.scheduledAt} onChange={(e) => set('scheduledAt', e.target.value)} {...props} />
        )}
      </Field>
      <Field label="Slot length (minutes)" required>
        {(props) => (
          <Input
            type="number"
            min="10"
            max="240"
            value={form.durationMin}
            onChange={(e) => set('durationMin', e.target.value)}
            {...props}
          />
        )}
      </Field>
      <Field label="Room">
        {(props) => (
          <Select
            value={form.roomId}
            onChange={(e) => {
              set('roomId', e.target.value);
              if (e.target.value) set('onlineLink', '');
            }}
            {...props}
          >
            <option value="">Online interview</option>
            {lookups.rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.buildingName} · {room.code}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {!form.roomId && (
        <Field label="Online meeting link">
          {(props) => <Input type="url" value={form.onlineLink} onChange={(e) => set('onlineLink', e.target.value)} {...props} />}
        </Field>
      )}
      <Field label="Panel members" helper="Active HR employees with a portal account." required>
        {(props) => (
          <div id={props.id} role="group" aria-label="Panel members" className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-ink-300 p-2">
            {lookups.staff.map((person) => (
              <Checkbox key={person.id} label={person.fullName} checked={form.panel.map(String).includes(String(person.id))}
                onChange={(event) => set('panel', event.target.checked ? [...form.panel, String(person.id)] : form.panel.filter((id) => String(id) !== String(person.id)))} />
            ))}
          </div>
        )}
      </Field>
      <Button type="submit" className="sr-only" loading={busy}>
        Schedule interview
      </Button>
    </form>
  );
}

function ScoreEditor({ interview, operations }) {
  const [criteria, setCriteria] = useState(criteriaDefaults.map((criterion) => ({ criterion, score: '', remarks: '' })));
  const save = async () => {
    if (criteria.some((item) => String(item.score).trim() === '')) return toast.error('Enter a score for every criterion');
    try {
      await operations.interviewScores.mutateAsync({
        id: interview.id,
        criteria: criteria.map((item) => ({ ...item, score: Number(item.score) })),
      });
      toast.success('Interview scores saved');
    } catch (error) {
      toast.error(error.message);
    }
  };
  return (
    <div className="mt-3 space-y-2 border-t border-ink-100 pt-3">
      <p className="text-xs font-semibold uppercase text-ink-500">Scoring grid · 0–100</p>
      {criteria.map((item, index) => (
        <div key={item.criterion} className="grid gap-2 sm:grid-cols-[1fr_90px_1.5fr]">
          <label className="self-center text-sm">{item.criterion}</label>
          <Input
            aria-label={`${item.criterion} score`}
            type="number"
            min="0"
            max="100"
            value={item.score}
            onChange={(e) =>
              setCriteria((current) => current.map((row, i) => (i === index ? { ...row, score: e.target.value } : row)))
            }
          />
          <Input
            aria-label={`${item.criterion} remark`}
            placeholder="Panel note"
            value={item.remarks}
            onChange={(e) =>
              setCriteria((current) => current.map((row, i) => (i === index ? { ...row, remarks: e.target.value } : row)))
            }
          />
        </div>
      ))}
      <div className="flex justify-end">
        <Button data-save size="sm" onClick={save} loading={operations.interviewScores.isPending}>
          Save scores
        </Button>
      </div>
    </div>
  );
}

/** A-308 Interview calendar and schedule/scoring workflow. */
export default function AdmissionsInterviewsPage() {
  useDocumentTitle('Admission interviews');
  const [cycleId, setCycleId] = useState('');
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('calendar');
  const cycles = useCycles({ page: 1, pageSize: 100, sort: '-opens' });
  const lookups = useAdmissionsLookups();
  const query = useInterviews(cycleId ? { cycleId: Number(cycleId) } : {});
  const operations = useAdmissionsOperations();
  const rows = query.data ?? [];
  const days = useMemo(
    () =>
      Object.groupBy
        ? Object.groupBy(rows, (row) => String(row.scheduledAt).slice(0, 10))
        : rows.reduce((acc, row) => {
            const key = String(row.scheduledAt).slice(0, 10);
            (acc[key] ??= []).push(row);
            return acc;
          }, {}),
    [rows],
  );
  const schedule = async (body) => {
    try {
      await operations.createInterviews.mutateAsync(body);
      toast.success('Interview scheduled');
      setOpen(false);
    } catch (error) {
      toast.error(error.message);
    }
  };
  return (
    <div>
      <PageHeader
        title="Interviews"
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="size-4" />
            Schedule interview
          </Button>
        }
      />
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <label htmlFor="interview-cycle" className="text-sm font-semibold">
          Cycle
        </label>
        <Select id="interview-cycle" className="w-72" value={cycleId} onChange={(e) => setCycleId(e.target.value)}>
          <option value="">All cycles</option>
          {(cycles.data?.items ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} · {c.name}
            </option>
          ))}
        </Select>
        <div className="ml-auto flex gap-1">
          <Button size="sm" variant={view === 'calendar' ? 'secondary' : 'ghost'} onClick={() => setView('calendar')}>
            <CalendarDays className="size-4" />
            Calendar
          </Button>
          <Button size="sm" variant={view === 'list' ? 'secondary' : 'ghost'} onClick={() => setView('list')}>
            List
          </Button>
        </div>
      </div>
      {query.error ? (
        <p className="mt-5 text-danger-700">{query.error.message}</p>
      ) : view === 'list' ? (
        <div className="mt-5 space-y-3">
          {rows.map((item) => (
            <article key={item.id} className="rounded-xl border border-ink-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {item.applicantName} · {item.applicationNo}
                  </p>
                  <p className="mt-1 text-sm text-ink-500">
                    {item.programCode} · {formatDate(item.scheduledAt)} {formatTime(item.scheduledAt)} ·{' '}
                    {item.roomCode ?? 'Online'}
                  </p>
                  <p className="mt-1 text-xs text-ink-500">
                    Panel:{' '}
                    {item.panel
                      .map((id) => lookups.data?.staff.find((person) => person.id === id)?.fullName ?? `#${id}`)
                      .join(', ')}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </div>
              <ScoreEditor interview={item} operations={operations} />
            </article>
          ))}
          {!rows.length && (
            <EmptyState
              title="No interviews scheduled"
              description="Schedule one or more eligible applicants into a panel slot."
            />
          )}
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Object.entries(days)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([day, items]) => (
              <section key={day} className="rounded-xl border border-ink-200 bg-white p-4">
                <h2 className="flex items-center gap-2 font-display font-semibold">
                  <CalendarDays className="size-4 text-brand-600" />
                  {formatDate(day)}
                </h2>
                <ul className="mt-3 space-y-2">
                  {items.map((item) => (
                    <li key={item.id} className="rounded-lg bg-ink-50 p-3">
                      <p className="font-semibold">
                        {formatTime(item.scheduledAt)} · {item.applicantName}
                      </p>
                      <p className="text-xs text-ink-500">
                        {item.programCode} · {item.roomCode ?? 'Online'} · {item.status}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          {!rows.length && (
            <div className="rounded-xl border border-dashed border-ink-300 p-8 text-sm text-ink-500">
              Interview calendar is empty.
            </div>
          )}
        </div>
      )}
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title="Schedule interviews"
        width="wide"
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={requestClose}>
              Cancel
            </Button>
            <Button type="submit" form="interview-form" loading={operations.createInterviews.isPending}>
              Schedule
            </Button>
          </div>
        )}
      >
        {lookups.data && (
          <ScheduleForm
            cycles={cycles.data?.items ?? []}
            lookups={lookups.data}
            onSave={schedule}
            busy={operations.createInterviews.isPending}
          />
        )}
      </Drawer>
    </div>
  );
}
