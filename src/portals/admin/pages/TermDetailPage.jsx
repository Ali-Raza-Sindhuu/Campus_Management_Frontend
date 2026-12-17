import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertTriangle, ArrowLeft, CheckCircle2, CircleAlert, Lock, Pencil, Trash2 } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useAcademicYears, useAdminTerm, useTermMutations } from '@/features/academic/queries';
import { TermForm } from '@/features/academic/components/TermForm';
import { Button, ErrorState, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';

/*
 * A-221 term detail (docs/13 §5.0): lifecycle stepper with the one next step, the readiness checklist behind it (T9),
 * the key dates the term owns (T8 — they are also its calendar entries), other calendar entries and intake batches.
 */

const STEPS = [
  ['planned', 'Planned'], ['registration', 'Registration'], ['in_progress', 'Teaching'], ['exams', 'Exams'], ['result_pending', 'Results'], ['closed', 'Closed'],
];
const NEXT = {
  'open-registration': { label: 'Open registration', note: 'Students can register for this term’s offerings.' },
  'start-classes': { label: 'Start classes', note: 'Registration ends and teaching begins.' },
  'begin-exams': { label: 'Begin final exams', note: 'Teaching ends; the final examination window starts.' },
  'publish-results': { label: 'Move to results', note: 'Marks are being finalised and approved.' },
  close: { label: 'Close term', note: 'Locks marks and attendance. Cannot be undone.' },
};
const KEY_DATES = [
  ['Term', 'startsOn', 'endsOn'], ['Classes', 'classesStartOn', 'classesEndOn'], ['Midterms', 'midtermStart', 'midtermEnd'],
  ['Finals', 'finalStart', 'finalEnd'], ['Results announced', 'resultPublishOn', null],
];
const CATEGORY_TONE = { holiday: 'bg-success-50 text-success-700', exam: 'bg-brand-50 text-brand-700', deadline: 'bg-warning-50 text-warning-700', registration: 'bg-ink-100 text-ink-700', event: 'bg-ink-100 text-ink-700' };

export default function TermDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: term, isLoading, error, refetch } = useAdminTerm(id);
  const { data: years = [] } = useAcademicYears();
  const mutations = useTermMutations();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(null);
  useDocumentTitle(term ? `${term.code} — Years & terms` : 'Term — Admin');

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-16 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /></div>;
  if (error || !term) return <ErrorState error={error ?? { message: 'Term not found' }} onRetry={refetch} />;

  const stepIndex = STEPS.findIndex(([key]) => key === term.status);
  const next = term.nextAction ? NEXT[term.nextAction] : null;
  const blockers = term.blockers ?? [];
  const advance = async () => {
    try { await mutations.transition.mutateAsync({ id: term.id, action: term.nextAction }); toast.success(`${term.code}: ${next.label.toLowerCase()} done`); } catch (err) { toast.error(err.message); }
    setConfirm(null);
  };
  const remove = async () => {
    try { await mutations.removeTerm.mutateAsync(term.id); toast.success(`${term.code} deleted`); navigate('/admin/academic/terms'); } catch (err) { toast.error(err.message); setConfirm(null); }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Years & terms', to: '/admin/academic/terms' }, { label: term.code }]}
        title={`${term.name}`}
        description={`${term.code} · ${term.academicYearCode} · ${term.termType} term · ${formatDate(term.startsOn)} – ${formatDate(term.endsOn)}`}
        badge={<StatusBadge status={term.status} />}
        actions={(
          <>
            <Link to="/admin/academic/terms"><Button variant="secondary"><ArrowLeft className="size-4" aria-hidden="true" />Years & terms</Button></Link>
            {term.editable.length > 0 && <Button variant="secondary" onClick={() => setEditing(true)}><Pencil className="size-4" aria-hidden="true" />Edit dates</Button>}
            {term.status === 'planned' && <Button variant="ghost" aria-label={`Delete ${term.code}`} onClick={() => setConfirm('delete')}><Trash2 className="size-4" aria-hidden="true" /></Button>}
          </>
        )}
      />

      <section className="grid gap-6 rounded-2xl border border-ink-200 bg-white p-5 shadow-xs lg:grid-cols-[1fr_340px]" aria-label="Lifecycle">
        <div>
          <h2 className="text-[15px] font-semibold text-ink-900">Lifecycle</h2>
          <ol className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {STEPS.map(([key, label], index) => (
              <li key={key} aria-current={index === stepIndex ? 'step' : undefined}
                className={cn('rounded-xl border px-3 py-2.5 text-center text-[12.5px] font-medium',
                  index === stepIndex ? 'border-brand-600 bg-brand-600 text-white' : index < stepIndex ? 'border-brand-100 bg-brand-50 text-brand-700' : 'border-ink-200 text-ink-500')}>
                {label}
              </li>
            ))}
          </ol>
          {next ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ink-50 px-4 py-3">
              <p className="text-[13.5px] text-ink-700"><b>Next:</b> {next.label}. {next.note}</p>
              <Button onClick={() => (term.nextAction === 'close' ? setConfirm('close') : advance())} disabled={blockers.length > 0} title={blockers.length ? blockers.join('; ') : undefined} loading={mutations.transition.isPending}>{next.label}</Button>
            </div>
          ) : <p className="mt-5 text-[13.5px] text-ink-500">This term is closed. Its marks and attendance are locked.</p>}
        </div>
        <div>
          <h2 className="text-[15px] font-semibold text-ink-900">Readiness</h2>
          <ul className="mt-3 space-y-2">
            {term.readiness.map((item) => (
              <li key={item.key} className="flex gap-2 text-[13px]">
                {item.done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success-700" aria-hidden="true" />
                  : item.level === 'error' ? <CircleAlert className="mt-0.5 size-4 shrink-0 text-danger-700" aria-hidden="true" />
                    : <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning-700" aria-hidden="true" />}
                <span className={item.done ? 'text-ink-700' : item.level === 'error' ? 'text-danger-700' : 'text-ink-700'}>{item.label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-500">{blockers.length ? `Blocking the next step: ${blockers.join('; ')}.` : 'Red items block the next step; amber items are advice.'}</p>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs">
          <div className="flex items-baseline justify-between"><h2 className="text-[15px] font-semibold text-ink-900">Key dates</h2><span className="text-xs text-ink-500">{term.teachingWeeks ?? '—'} teaching weeks · min {term.minTeachingWeeks}</span></div>
          <dl className="mt-3 divide-y divide-ink-100">
            {KEY_DATES.map(([label, from, to]) => {
              const locked = !term.editable.includes(from);
              return (
                <div key={label} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
                  <dt className="flex items-center gap-1.5 text-ink-600">{label}{locked && <Lock className="size-3 text-ink-400" aria-label="Locked at this stage" />}</dt>
                  <dd className="tabular-nums text-ink-900">{term[from] ? `${formatDate(term[from])}${to && term[to] ? ` – ${formatDate(term[to])}` : ''}` : <span className="text-danger-700">Not set</span>}</dd>
                </div>
              );
            })}
          </dl>
          <p className="mt-2 text-xs text-ink-500">These dates are also this term’s entries on the academic calendar; change them here, not on the calendar.</p>
        </section>

        <section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs">
          <div className="flex items-baseline justify-between"><h2 className="text-[15px] font-semibold text-ink-900">On the calendar</h2><Link to={`/admin/academic/calendar?filter%5Bterm%5D=${term.code}`} className="text-[13px] font-medium text-brand-700 hover:underline">Open calendar</Link></div>
          <ul className="mt-3 max-h-[300px] space-y-2 overflow-y-auto pr-1">
            {term.events.map((event) => (
              <li key={event.id} className="flex items-start gap-3 text-[13px]">
                <span className="w-28 shrink-0 tabular-nums text-ink-500">{formatDate(event.startsOn)}</span>
                <span className="min-w-0 flex-1 text-ink-800">{event.title}{event.termMilestone && <span className="ml-1.5 rounded bg-ink-100 px-1.5 text-[11px] text-ink-500">from term</span>}</span>
                <span className={cn('rounded px-1.5 text-[11px] font-medium capitalize', CATEGORY_TONE[event.category])}>{event.category}</span>
              </li>
            ))}
            {!term.events.length && <li className="text-[13px] text-ink-500">Nothing yet.</li>}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs">
        <h2 className="text-[15px] font-semibold text-ink-900">Batches starting this term</h2>
        {term.intakeBatches.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {term.intakeBatches.map((batch) => (
              <li key={batch.id}><Link to={`/admin/academic/batches/${batch.id}`} className="inline-flex items-center gap-2 rounded-lg border border-ink-200 px-3 py-1.5 text-[13px] hover:border-brand-600"><b>{batch.code}</b><span className="text-ink-500">{batch.programCode} · {batch.studentCount} students</span></Link></li>
            ))}
          </ul>
        ) : <p className="mt-2 text-[13px] text-ink-500">No intake in this term yet. Create one under Batches.</p>}
      </section>

      <Drawer open={editing} onOpenChange={setEditing} title={`Edit ${term.code}`} description="Dates this term’s stage has passed are locked." formTitle="Term" size="preview"
        footer={({ requestClose }) => <div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={requestClose}>Cancel</Button><Button type="submit" form="term-form" loading={mutations.update.isPending}>Save dates</Button></div>}>
        {editing && <TermForm term={term} years={years} onSubmit={async (body) => { await mutations.update.mutateAsync({ id: term.id, body }); toast.success(`${term.code} saved — calendar updated`); setEditing(false); }} />}
      </Drawer>
      <ConfirmDialog open={Boolean(confirm)} onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm === 'close' ? `Close ${term.code}?` : `Delete ${term.code}?`}
        description={confirm === 'close' ? 'Marks and attendance are locked for good.' : 'Only a planned term with no batches, offerings, admission cycles or own calendar entries can be deleted.'}
        confirmLabel={confirm === 'close' ? 'Close term' : 'Delete term'} confirmText={term.code} intent="danger"
        onConfirm={confirm === 'close' ? advance : remove} />
    </div>
  );
}
