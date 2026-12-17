import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { CalendarDays, Plus, Trash2 } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { useAcademicYears, useAdminCalendarEvents, useCalendarEventMutations } from '@/features/academic/queries';
import { Button, PageHeader, StatusBadge } from '@/shared/ui';
import { DataTable, TableToolbar, SearchInput, FilterSelect, TablePagination } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Field, Input, Select, Textarea, Checkbox } from '@/shared/ui/Field';
import { filterChipLabel } from '@/shared/lib/format';

const CATEGORIES = ['holiday', 'exam', 'registration', 'event', 'deadline'];
function EventForm({ event, terms, onSave }) {
  return (
    <form
      id="event-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const raw = Object.fromEntries(new FormData(e.currentTarget));
        const body = {
          ...raw,
          termId: raw.termId ? Number(raw.termId) : null,
          isPublic: e.currentTarget.isPublic.checked,
          endsOn: raw.endsOn || null,
          description: raw.description || null,
        };
        try {
          await onSave(body);
        } catch (error) {
          toast.error(error.message);
        }
      }}
      className="space-y-4"
    >
      <Field label="Title" required>
        {(props) => <Input {...props} name="title" required defaultValue={event?.title} />}
      </Field>
      <Field label="Category" required>
        {(props) => (
          <Select {...props} name="category" defaultValue={event?.category ?? 'event'}>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Starts" required>
          {(props) => <Input {...props} type="date" name="startsOn" required defaultValue={event?.startsOn} />}
        </Field>
        <Field label="Ends">{(props) => <Input {...props} type="date" name="endsOn" defaultValue={event?.endsOn ?? ''} />}</Field>
      </div>
      <Field label="Term">
        {(props) => (
          <Select {...props} name="termId" defaultValue={event?.termId ?? ''}>
            <option value="">No term</option>
            {terms.map((term) => (
              <option key={term.id} value={term.id}>
                {term.code} · {term.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Description">
        {(props) => <Textarea {...props} name="description" rows={3} defaultValue={event?.description ?? ''} />}
      </Field>
      <Checkbox name="isPublic" defaultChecked={event?.isPublic ?? true} label="Publish on the public calendar" />
    </form>
  );
}
/** Local calendar day as YYYY-MM-DD. toISOString() would shift to UTC and show every event a day early in Pakistan (UTC+5). */
const localKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const CHIP_TONE = { holiday: 'bg-success-50 text-success-700', exam: 'bg-brand-50 text-brand-700', deadline: 'bg-warning-50 text-warning-700', registration: 'bg-ink-100 text-ink-700', event: 'bg-ink-100 text-ink-700' };

export default function AcademicCalendarAdminPage() {
  const navigate = useNavigate();
  // Term-owned dates (rule T8) open their term; everything else opens the event form.
  const openEvent = (event) => (event.termMilestone ? navigate(`/admin/academic/terms/${event.termId}`) : setDrawer(event));
  useDocumentTitle('Academic calendar — Admin');
  const [params, update, activeFilters] = useListParams({
    page: 1,
    pageSize: 100,
    search: '',
    sort: 'date',
    'filter[category]': '',
    'filter[term]': '',
  });
  const events = useAdminCalendarEvents(params);
  const years = useAcademicYears();
  const terms = (years.data ?? []).flatMap((year) => year.terms.map((term) => ({ ...term, yearCode: year.code })));
  const chipDisplays = { 'filter[termId]': terms.find((term) => String(term.id) === String(params['filter[termId]']))?.code };
  const mutations = useCalendarEventMutations();
  const [drawer, setDrawer] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [month, setMonth] = useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const rows = events.data?.items ?? [];
  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - ((first.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_value, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [month]);
  const monthName = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const save = async (body) => {
    if (drawer?.id) await mutations.update.mutateAsync({ id: drawer.id, body });
    else await mutations.create.mutateAsync(body);
    toast.success('Calendar event saved');
    setDrawer(null);
  };
  const remove = async () => {
    try {
      await mutations.remove.mutateAsync(deleting.id);
      toast.success('Calendar event deleted');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDeleting(null);
    }
  };
  const columns = [
    { key: 'date', header: 'Date', sortKey: 'date', cell: (row) => `${row.startsOn}${row.endsOn ? ` – ${row.endsOn}` : ''}` },
    { key: 'title', header: 'Event', sortKey: 'title', className: 'font-medium' },
    { key: 'category', header: 'Category', sortKey: 'category' },
    { key: 'term', header: 'Term', cell: (row) => row.termCode ?? '—' },
    { key: 'public', header: 'Website', cell: (row) => <StatusBadge status={row.isPublic ? 'active' : 'draft'} /> },
    {
      key: 'actions',
      header: '',
      cell: (row) => (
        row.termMilestone ? (
          <Button size="sm" variant="secondary" onClick={() => openEvent(row)} title="Set on the term — change it under Years & terms">
            From term {row.termCode}
          </Button>
        ) : (
        <div className="flex gap-1">
          <Button size="sm" variant="secondary" onClick={() => setDrawer(row)}>
            Edit
          </Button>
          {!row.isPublic && (
            <Button
              size="sm"
              variant="soft"
              loading={mutations.publish.isPending}
              onClick={async () => {
                try {
                  await mutations.publish.mutateAsync(row.id);
                  toast.success('Event published');
                } catch (e) {
                  toast.error(e.message);
                }
              }}
            >
              Publish
            </Button>
          )}
          <Button size="sm" variant="ghost" aria-label={`Delete ${row.title}`} onClick={() => setDeleting(row)}>
            <Trash2 className="size-4 text-danger-700" />
          </Button>
        </div>
        )
      ),
    },
  ];
  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Term planning' }, { label: 'Academic calendar' }]}
        title="Academic calendar"
        description="Plan and publish term dates, registration windows, exams, holidays and events."
        actions={
          <Button onClick={() => setDrawer({})}>
            <Plus className="size-4" />
            Add event
          </Button>
        }
      />
      <section className="mt-6 rounded-xl border border-ink-200 bg-white p-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold">{monthName}</h2>
            <p className="text-sm text-ink-500">Events for the selected month</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            >
              Previous
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setMonth(new Date())}>
              Today
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            >
              Next
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-7 border-l border-t border-ink-200">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label) => (
            <div
              key={label}
              className="border-b border-r border-ink-200 bg-ink-50 p-2 text-center text-xs font-semibold text-ink-500"
            >
              {label}
            </div>
          ))}
          {days.map((date) => {
            const key = localKey(date);
            const matches = rows.filter((event) => event.startsOn <= key && (event.endsOn ?? event.startsOn) >= key);
            const inMonth = date.getMonth() === month.getMonth();
            return (
              <div key={key} className={`min-h-24 border-b border-r border-ink-200 p-1.5 ${inMonth ? 'bg-white' : 'bg-ink-25'}`}>
                <span className={`text-xs ${inMonth ? 'text-ink-700' : 'text-ink-400'}`}>{date.getDate()}</span>
                <div className="mt-1 space-y-1">
                  {matches.slice(0, 2).map((event) => (
                    <button
                      key={event.id}
                      type="button"
                      onClick={() => openEvent(event)}
                      className={`block w-full truncate rounded px-1.5 py-1 text-left text-[11px] font-medium ${CHIP_TONE[event.category] ?? 'bg-ink-100 text-ink-700'}`}
                      title={event.title}
                    >
                      {event.title}
                    </button>
                  ))}
                  {matches.length > 2 && <span className="text-[10px] text-ink-500">+{matches.length - 2} more</span>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <section className="mt-5 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-xs">
        <TableToolbar
          chips={activeFilters.map((key) => ({ key, label: filterChipLabel(key, params[key], chipDisplays), onRemove: () => update({ [key]: '' }) }))}
          onClearAll={() => update({ search: '', 'filter[category]': '', 'filter[term]': '' })}
        >
          <SearchInput value={params.search} onChange={(search) => update({ search })} placeholder="Search events…" />
          <FilterSelect
            label="Category"
            value={params['filter[category]']}
            onChange={(value) => update({ 'filter[category]': value })}
            options={CATEGORIES.map((value) => ({ value, label: value }))}
          />
          <FilterSelect
            label="Term"
            value={params['filter[term]']}
            onChange={(value) => update({ 'filter[term]': value })}
            options={terms.map((term) => ({ value: term.code, label: term.code }))}
          />
        </TableToolbar>
        <DataTable
          caption="Calendar events"
          columns={columns}
          rows={rows}
          loading={events.isLoading}
          error={events.error}
          onRetry={events.refetch}
          sort={params.sort}
          onSort={(sort) => update({ sort })}
        />
        <TablePagination meta={events.data?.meta} onPageChange={(page) => update({ page })} />
      </section>
      <Drawer
        open={Boolean(drawer)}
        onOpenChange={(open) => !open && setDrawer(null)}
        title={drawer?.id ? `Edit ${drawer.title}` : 'Add calendar event'}
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={requestClose}>
              Cancel
            </Button>
            <Button type="submit" form="event-form" loading={mutations.create.isPending || mutations.update.isPending}>
              Save event
            </Button>
          </div>
        )}
      >
        {drawer && <EventForm key={drawer.id ?? 'new'} event={drawer.id ? drawer : null} terms={terms} onSave={save} />}
      </Drawer>
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.title}?`}
        description="This calendar event will be removed from the internal and public calendars."
        confirmLabel="Delete event"
        confirmText={deleting?.title}
        loading={mutations.remove.isPending}
        onConfirm={remove}
      />
    </div>
  );
}
