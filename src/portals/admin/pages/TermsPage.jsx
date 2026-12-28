import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { CalendarRange, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useAcademicYears, useTermMutations } from '@/features/academic/queries';
import { TermForm } from '@/features/academic/components/TermForm';
import { Button, EmptyState, Field, Input, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';

/*
 * A-221 Years & terms (docs/13 §5.0). One card per academic year: its status and actions, a timeline of the year with
 * each term's teaching, midterm and final windows, and the term rows (open a term for its lifecycle and readiness).
 */

const DAY = 86_400_000;
const at = (iso) => new Date(`${iso}T00:00:00Z`).getTime();
const today = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The year as one bar: months along the top, a lane per term with classes, midterm and finals marked, and today. */
function YearTimeline({ year }) {
  const start = at(year.startsOn);
  const span = at(year.endsOn) - start + DAY;
  const pct = (iso) => Math.max(0, Math.min(100, ((at(iso) - start) / span) * 100));
  const width = (from, to) => Math.max(0.6, pct(to) - pct(from) + (DAY / span) * 100);
  const months = [];
  for (let cursor = new Date(start); cursor.getTime() < start + span; cursor.setUTCMonth(cursor.getUTCMonth() + 1, 1)) months.push(new Date(cursor));
  const now = today();
  const showToday = now >= year.startsOn && now <= year.endsOn;
  return (
    <div className="relative overflow-hidden rounded-xl border border-ink-200 bg-ink-50/60 px-3 pb-3 pt-2" aria-hidden="true">
      <div className="relative h-5 text-[11px] text-ink-500">
        {months.map((month) => <span key={month.toISOString()} className="absolute top-0" style={{ left: `${pct(month.toISOString().slice(0, 10))}%` }}>{MONTHS[month.getUTCMonth()]}</span>)}
      </div>
      <div className="relative space-y-1.5">
        {year.terms.map((term) => (
          <div key={term.id} className="relative h-7">
            <div className="absolute inset-y-0 flex items-center rounded-md border border-ink-300 bg-white px-1.5" style={{ left: `${pct(term.startsOn)}%`, width: `${width(term.startsOn, term.endsOn)}%` }}>
              {term.classesStartOn && term.classesEndOn && <span className="absolute inset-y-1.5 rounded bg-ink-200" style={{ left: `${((at(term.classesStartOn) - at(term.startsOn)) / (at(term.endsOn) - at(term.startsOn) + DAY)) * 100}%`, width: `${((at(term.classesEndOn) - at(term.classesStartOn) + DAY) / (at(term.endsOn) - at(term.startsOn) + DAY)) * 100}%` }} />}
              {[['midtermStart', 'midtermEnd', 'bg-warning-700'], ['finalStart', 'finalEnd', 'bg-brand-600']].map(([from, to, tone]) => term[from] && term[to] && (
                <span key={from} className={cn('absolute inset-y-1 rounded', tone)} style={{ left: `${((at(term[from]) - at(term.startsOn)) / (at(term.endsOn) - at(term.startsOn) + DAY)) * 100}%`, width: `${Math.max(1.5, ((at(term[to]) - at(term[from]) + DAY) / (at(term.endsOn) - at(term.startsOn) + DAY)) * 100)}%` }} />
              ))}
              <span className="relative z-10 truncate rounded bg-white/90 px-1 text-[11.5px] font-semibold text-ink-900">{term.code}</span>
            </div>
          </div>
        ))}
        {!year.terms.length && <p className="py-1.5 text-center text-xs text-ink-400">No terms yet</p>}
        {showToday && <div className="absolute -top-1 bottom-0 w-px bg-brand-600" style={{ left: `${pct(now)}%` }} />}
      </div>
    </div>
  );
}

function YearForm({ year, onSubmit, formId = 'year-form' }) {
  const [values, setValues] = useState({ startsOn: year?.startsOn ?? '', endsOn: year?.endsOn ?? '', code: year?.code ?? '' });
  const [errors, setErrors] = useState({});
  const set = (field, value) => setValues((current) => {
    const next = { ...current, [field]: value };
    if (next.startsOn && next.endsOn && (!current.code || current.code === `${current.startsOn?.slice(0, 4)}-${current.endsOn?.slice(2, 4)}`)) next.code = `${next.startsOn.slice(0, 4)}-${next.endsOn.slice(2, 4)}`;
    return next;
  });
  const submit = async (event) => {
    event.preventDefault();
    try { await onSubmit(values); } catch (error) {
      const map = Object.fromEntries((error.errors ?? []).map((item) => [item.path, item.message]));
      setErrors(map);
      if (!Object.keys(map).length) toast.error(error.message);
    }
  };
  return (
    <form id={formId} onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Year starts" required error={errors.startsOn}>{(props) => <Input {...props} type="date" value={values.startsOn} onChange={(event) => set('startsOn', event.target.value)} />}</Field>
        <Field label="Year ends" required error={errors.endsOn}>{(props) => <Input {...props} type="date" value={values.endsOn} onChange={(event) => set('endsOn', event.target.value)} />}</Field>
      </div>
      <Field label="Code" required error={errors.code} helper="Filled from the dates, e.g. 2027-28">{(props) => <Input {...props} value={values.code} onChange={(event) => setValues((current) => ({ ...current, code: event.target.value }))} />}</Field>
      <p className="rounded-xl bg-ink-50 px-4 py-3 text-[13px] text-ink-600">A year runs about twelve months (usually August to July) and may not overlap another. A new year starts as planned; make it current when the previous one closes.</p>
    </form>
  );
}

export default function TermsPage() {
  useDocumentTitle('Years & terms — Admin');
  const { data: years = [], isLoading } = useAcademicYears();
  const mutations = useTermMutations();
  const [form, setForm] = useState(null); // { kind: 'year' | 'term', record? }
  const [confirm, setConfirm] = useState(null);

  const saveYear = async (body) => {
    if (form.record) await mutations.updateYear.mutateAsync({ id: form.record.id, body });
    else await mutations.createYear.mutateAsync(body);
    toast.success(`Academic year ${body.code} saved`);
    setForm(null);
  };
  const saveTerm = async (body) => {
    const { data } = await mutations.createTerm.mutateAsync(body);
    toast.success(`${data.code} created — its key dates are on the calendar`);
    setForm(null);
  };
  const yearAction = async (year, action) => {
    try { await mutations.transitionYear.mutateAsync({ id: year.id, action }); toast.success(action === 'close' ? `${year.code} closed` : `${year.code} is now the current year`); } catch (error) { toast.error(error.message); }
  };
  const runConfirm = async () => {
    try {
      if (confirm.kind === 'close') await yearAction(confirm.year, 'close');
      else { await mutations.removeYear.mutateAsync(confirm.year.id); toast.success(`${confirm.year.code} deleted`); }
    } catch (error) { toast.error(error.message); }
    setConfirm(null);
  };

  return (
    <div>
      <PageHeader
        title="Years & terms"
        actions={(
          <>
            <Button can="academic.terms.create" variant="secondary" onClick={() => setForm({ kind: 'year' })}><Plus className="size-4" aria-hidden="true" />Add year</Button>
            <Button can="academic.terms.create" onClick={() => setForm({ kind: 'term' })} disabled={!years.some((year) => year.status !== 'closed')}><Plus className="size-4" aria-hidden="true" />Add term</Button>
          </>
        )}
      />

      <div className="flex flex-wrap items-center gap-4 text-xs text-ink-500" aria-label="Legend">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-5 rounded bg-ink-200" />Teaching weeks</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-5 rounded bg-warning-700" />Midterms</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-5 rounded bg-brand-600" />Finals</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-px bg-brand-600" />Today</span>
      </div>

      <div className="mt-4 space-y-5">
        {isLoading && <Skeleton className="h-64 rounded-2xl" />}
        {!isLoading && !years.length && <EmptyState icon={CalendarRange} title="No academic years yet" description="Add the first year, then its fall and spring terms." action={<Button can="academic.terms.create" onClick={() => setForm({ kind: 'year' })}><Plus className="size-4" aria-hidden="true" />Add year</Button>} />}
        {years.map((year) => (
          <section key={year.id} className="rounded-2xl border border-ink-200 bg-white p-5" aria-label={`Academic year ${year.code}`}>
            <header className="flex flex-wrap items-center gap-3">
              <h2 className="text-[17px] font-semibold text-ink-900">{year.code}</h2>
              <StatusBadge status={year.status} />
              <span className="text-[13px] text-ink-500">{formatDate(year.startsOn)} – {formatDate(year.endsOn)} · {year.terms.length} term{year.terms.length === 1 ? '' : 's'}</span>
              <div className="ml-auto flex flex-wrap gap-2">
                {year.status === 'planned' && <Button can="academic.terms.update" size="sm" variant="secondary" onClick={() => yearAction(year, 'make-current')}>Make current</Button>}
                {year.status === 'current' && <Button size="sm" variant="secondary" onClick={() => setConfirm({ kind: 'close', year })}>Close year</Button>}
                {year.status !== 'closed' && <Button can="academic.terms.update" size="sm" variant="ghost" aria-label={`Edit ${year.code}`} onClick={() => setForm({ kind: 'year', record: year })}><Pencil className="size-4" aria-hidden="true" /></Button>}
                {year.status === 'planned' && <Button can="academic.terms.delete" size="sm" variant="ghost" aria-label={`Delete ${year.code}`} onClick={() => setConfirm({ kind: 'delete', year })}><Trash2 className="size-4" aria-hidden="true" /></Button>}
              </div>
            </header>
            <div className="mt-4"><YearTimeline year={year} /></div>
            <ul className="mt-4 divide-y divide-ink-100 rounded-xl border border-ink-200">
              {year.terms.map((term) => (
                <li key={term.id}>
                  <Link to={`/admin/academic/terms/${term.id}`} className="grid items-center gap-x-6 gap-y-1 px-4 py-3 transition hover:bg-ink-50 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_minmax(0,1fr)_auto]">
                    <div className="min-w-0"><p className="text-[14px] font-semibold text-ink-900">{term.code} · {term.name}</p><p className="text-xs capitalize text-ink-500">{term.termType} term</p></div>
                    <div className="text-[13px] text-ink-700">{formatDate(term.startsOn)} – {formatDate(term.endsOn)}<p className="text-xs text-ink-500">{term.classesStartOn ? `Classes ${formatDate(term.classesStartOn)} – ${formatDate(term.classesEndOn)}` : 'Key dates not set'}</p></div>
                    <div className="text-xs text-ink-500">{term.offeringCount} offering{term.offeringCount === 1 ? '' : 's'} · {term.intakeBatchCount} intake batch{term.intakeBatchCount === 1 ? '' : 'es'}</div>
                    <div className="flex items-center gap-2"><StatusBadge status={term.status} /><ChevronRight className="size-4 text-ink-400" aria-hidden="true" /></div>
                  </Link>
                </li>
              ))}
              {!year.terms.length && <li className="px-4 py-6 text-center text-[13px] text-ink-500">No terms in {year.code} yet.</li>}
            </ul>
          </section>
        ))}
      </div>

      <Drawer open={form?.kind === 'year'} onOpenChange={(open) => !open && setForm(null)} title={form?.record ? `Edit ${form.record.code}` : 'Add academic year'} formTitle="Academic year"
        footer={({ requestClose }) => <div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={requestClose}>Cancel</Button><Button type="submit" form="year-form" loading={mutations.createYear.isPending || mutations.updateYear.isPending}>Save year</Button></div>}>
        {form?.kind === 'year' && <YearForm year={form.record} onSubmit={saveYear} />}
      </Drawer>
      <Drawer open={form?.kind === 'term'} onOpenChange={(open) => !open && setForm(null)} title="Add term" description="Its key dates go onto the academic calendar automatically." formTitle="Term" size="preview"
        footer={({ requestClose }) => <div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={requestClose}>Cancel</Button><Button type="submit" form="term-form" loading={mutations.createTerm.isPending}>Create term</Button></div>}>
        {form?.kind === 'term' && <TermForm years={years} onSubmit={saveTerm} />}
      </Drawer>
      <ConfirmDialog open={Boolean(confirm)} onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm?.kind === 'close' ? `Close ${confirm?.year.code}?` : `Delete ${confirm?.year.code}?`}
        description={confirm?.kind === 'close' ? 'All its terms must be closed. A closed year cannot be edited.' : 'The year has no terms; it will be removed.'}
        confirmLabel={confirm?.kind === 'close' ? 'Close year' : 'Delete year'} intent={confirm?.kind === 'close' ? 'warning' : 'danger'} onConfirm={runConfirm} />
    </div>
  );
}
