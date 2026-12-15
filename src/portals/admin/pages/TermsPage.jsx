import { useState } from 'react';
import { toast } from 'sonner';
import { CalendarDays, Plus } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { useAcademicYears, useAdminTerms, useTermMutations } from '@/features/academic/queries';
import { Button, PageHeader, StatusBadge } from '@/shared/ui';
import { DataTable, TableToolbar, SearchInput, FilterSelect, TablePagination } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { Field, Input, Select } from '@/shared/ui/Field';
import { filterChipLabel } from '@/shared/lib/format';

function YearForm({ onSave, loading }) {
  return (
    <form
      id="year-form"
      onSubmit={async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        try {
          await onSave(data);
        } catch (error) {
          toast.error(error.message);
        }
      }}
      className="space-y-4"
    >
      <Field label="Academic year code" required>
        {(props) => <Input {...props} name="code" required placeholder="2027-28" />}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Starts" required>
          {(props) => <Input {...props} type="date" name="startsOn" required />}
        </Field>
        <Field label="Ends" required>
          {(props) => <Input {...props} type="date" name="endsOn" required />}
        </Field>
      </div>
      <Button type="submit" className="sr-only" aria-hidden="true" tabIndex={-1} loading={loading}>
        Save year
      </Button>
    </form>
  );
}
function TermForm({ years, onSave, loading }) {
  return (
    <form
      id="term-form"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = Object.fromEntries(new FormData(event.currentTarget));
        const body = { ...form, academicYearId: Number(form.academicYearId) };
        for (const key of [
          'classesStartOn',
          'classesEndOn',
          'midtermStart',
          'midtermEnd',
          'finalStart',
          'finalEnd',
          'resultPublishOn',
        ])
          if (!body[key]) body[key] = null;
        try {
          await onSave(body);
        } catch (error) {
          toast.error(error.message);
        }
      }}
      className="space-y-4"
    >
      <Field label="Academic year" required>
        {(props) => (
          <Select {...props} name="academicYearId" required defaultValue="">
            <option value="">Select year…</option>
            {years.map((year) => (
              <option key={year.id} value={year.id}>
                {year.code}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Term code" required>
          {(props) => <Input {...props} name="code" required placeholder="FA27" />}
        </Field>
        <Field label="Name" required>
          {(props) => <Input {...props} name="name" required placeholder="Fall 2027" />}
        </Field>
      </div>
      <Field label="Term type" required>
        {(props) => (
          <Select {...props} name="termType">
            <option value="fall">Fall</option>
            <option value="spring">Spring</option>
            <option value="summer">Summer</option>
          </Select>
        )}
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          ['startsOn', 'Term starts'],
          ['endsOn', 'Term ends'],
          ['classesStartOn', 'Classes start'],
          ['classesEndOn', 'Classes end'],
          ['midtermStart', 'Midterm starts'],
          ['midtermEnd', 'Midterm ends'],
          ['finalStart', 'Finals start'],
          ['finalEnd', 'Finals end'],
          ['resultPublishOn', 'Results publish'],
        ].map(([name, label], index) => (
          <Field key={name} label={label} required={index < 2}>
            {(props) => <Input {...props} type="date" name={name} required={index < 2} />}
          </Field>
        ))}
      </div>
      <Button type="submit" className="sr-only" aria-hidden="true" tabIndex={-1} loading={loading}>
        Create term
      </Button>
    </form>
  );
}
export default function TermsPage() {
  useDocumentTitle('Academic years & terms — Admin');
  const [params, update, activeFilters] = useListParams({
    page: 1,
    pageSize: 10,
    search: '',
    sort: 'starts',
    'filter[status]': '',
    'filter[type]': '',
  });
  const terms = useAdminTerms(params);
  const chipDisplays = {};
  const yearsQuery = useAcademicYears();
  const years = yearsQuery.data ?? [];
  const mutations = useTermMutations();
  const [drawer, setDrawer] = useState(null);
  const saveYear = async (body) => {
    await mutations.createYear.mutateAsync(body);
    toast.success('Academic year created');
    setDrawer(null);
  };
  const saveTerm = async (body) => {
    await mutations.createTerm.mutateAsync(body);
    toast.success('Term created');
    setDrawer(null);
  };
  const action = async (row, verb) => {
    try {
      await mutations.transition.mutateAsync({ id: row.id, action: verb });
      toast.success(`${row.name} updated`);
    } catch (error) {
      toast.error(error.message);
    }
  };
  const nextAction = {
    planned: ['open-registration', 'Open registration'],
    registration: ['start-classes', 'Start classes'],
    in_progress: ['begin-exams', 'Begin exams'],
    exams: ['publish-results', 'Publish results'],
    result_pending: ['close', 'Close term'],
  };
  const columns = [
    { key: 'code', header: 'Code', sortKey: 'code', className: 'font-semibold tracking-wide text-ink-900 whitespace-nowrap' },
    { key: 'name', header: 'Term', sortKey: 'name' },
    { key: 'year', header: 'Academic year', cell: (row) => row.academicYearCode },
    { key: 'type', header: 'Type', sortKey: 'type', cell: (row) => row.termType },
    { key: 'dates', header: 'Term dates', sortKey: 'starts', cell: (row) => `${row.startsOn} – ${row.endsOn}` },
    {
      key: 'classes',
      header: 'Classes',
      cell: (row) => (row.classesStartOn ? `${row.classesStartOn} – ${row.classesEndOn ?? '—'}` : 'Not set'),
    },
    { key: 'status', header: 'Lifecycle', sortKey: 'status', cell: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'action',
      header: '',
      cell: (row) =>
        nextAction[row.status] && (
          <Button
            size="sm"
            variant="secondary"
            loading={mutations.transition.isPending}
            onClick={() => action(row, nextAction[row.status][0])}
          >
            {nextAction[row.status][1]}
          </Button>
        ),
    },
  ];
  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Term planning' }, { label: 'Years & terms' }]}
        title="Academic years & terms"
        description="Set term dates and advance each term through the teaching lifecycle."
        actions={
          <>
            <Button variant="secondary" onClick={() => setDrawer('year')}>
              <Plus className="size-4" />
              Add academic year
            </Button>
            <Button onClick={() => setDrawer('term')} disabled={!years.length}>
              <Plus className="size-4" />
              Add term
            </Button>
          </>
        }
      />
      <section className="mt-6 rounded-xl border border-ink-200 bg-white p-4">
        <h2 className="mb-3 font-semibold">Academic years</h2>
        {yearsQuery.isLoading ? (
          <p className="text-sm text-ink-500">Loading years…</p>
        ) : years.length === 0 ? (
          <p className="text-sm text-ink-500">Create an academic year to begin term planning.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {years.map((year) => (
              <article key={year.id} className="rounded-lg border border-ink-200 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{year.code}</h3>
                  <StatusBadge status={year.status} />
                </div>
                <p className="mt-1 text-xs text-ink-500">
                  {year.startsOn} – {year.endsOn}
                </p>
                <p className="mt-3 text-sm text-ink-600">
                  {year.terms.length} terms: {year.terms.map((item) => item.code).join(' · ') || 'none'}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
      <section className="mt-5 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-xs">
        <TableToolbar
          chips={activeFilters.map((key) => ({ key, label: filterChipLabel(key, params[key], chipDisplays), onRemove: () => update({ [key]: '' }) }))}
          onClearAll={() => update({ search: '', 'filter[status]': '', 'filter[type]': '' })}
        >
          <SearchInput value={params.search} onChange={(search) => update({ search })} placeholder="Search term or year…" />
          <FilterSelect
            label="Status"
            value={params['filter[status]']}
            onChange={(value) => update({ 'filter[status]': value })}
            options={['planned', 'registration', 'in_progress', 'exams', 'result_pending', 'closed'].map((value) => ({
              value,
              label: value,
            }))}
          />
          <FilterSelect
            label="Type"
            value={params['filter[type]']}
            onChange={(value) => update({ 'filter[type]': value })}
            options={['fall', 'spring', 'summer'].map((value) => ({ value, label: value }))}
          />
        </TableToolbar>
        <DataTable
          caption="Academic terms"
          columns={columns}
          rows={terms.data?.items}
          loading={terms.isLoading}
          error={terms.error}
          onRetry={terms.refetch}
          sort={params.sort}
          onSort={(sort) => update({ sort })}
        />
        <TablePagination
          meta={terms.data?.meta}
          onPageChange={(page) => update({ page })}
          onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })}
        />
      </section>
      <Drawer
        open={Boolean(drawer)}
        onOpenChange={(open) => !open && setDrawer(null)}
        title={drawer === 'year' ? 'Add academic year' : 'Add term'}
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={requestClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              form={drawer === 'year' ? 'year-form' : 'term-form'}
              loading={mutations.createYear.isPending || mutations.createTerm.isPending}
            >
              Save
            </Button>
          </div>
        )}
      >
        {drawer === 'year' ? (
          <YearForm onSave={saveYear} loading={mutations.createYear.isPending} />
        ) : (
          <TermForm years={years} onSave={saveTerm} loading={mutations.createTerm.isPending} />
        )}
      </Drawer>
    </div>
  );
}
