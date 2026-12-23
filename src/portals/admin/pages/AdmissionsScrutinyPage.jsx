import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Check, ChevronDown, ChevronUp, CornerUpLeft } from 'lucide-react';
import { useApplicationMutations, useScrutinyQueue } from '@/features/admissions/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, EmptyState, PageHeader, StatusBadge } from '@/shared/ui';
import { formatDate } from '@/shared/lib/format';

/** A-306 Scrutiny queue. Keyboard: J/K moves, V advances eligible review, R requests correction. */
export default function AdmissionsScrutinyPage() {
  useDocumentTitle('Scrutiny queue');
  const query = useScrutinyQueue({ page: 1, pageSize: 100, sort: 'submitted' });
  const mutation = useApplicationMutations();
  const [index, setIndex] = useState(0);
  const rows = query.data?.items ?? [];
  const current = rows[Math.min(index, Math.max(0, rows.length - 1))];

  const run = async (action) => {
    if (!current) return;
    try {
      const body = action === 'request-correction' ? { note: 'Please update the requested information.', isPublic: true } : {};
      await mutation.action.mutateAsync({ id: current.id, action, body });
      toast.success(action === 'mark-eligible' ? 'Application marked eligible' : 'Correction requested');
      setIndex((value) => Math.max(0, Math.min(value, rows.length - 2)));
    } catch (error) {
      toast.error(error.message);
    }
  };

  useEffect(() => {
    const onKey = (event) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (event.key.toLowerCase() === 'j') { event.preventDefault(); setIndex((value) => Math.min(value + 1, rows.length - 1)); }
      if (event.key.toLowerCase() === 'k') { event.preventDefault(); setIndex((value) => Math.max(0, value - 1)); }
      if (event.key.toLowerCase() === 'v') { event.preventDefault(); run('mark-eligible'); }
      if (event.key.toLowerCase() === 'r') { event.preventDefault(); run('request-correction'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rows, current]);

  return (
    <div>
      <PageHeader title="Scrutiny queue" description="Review submitted applications in order. Keyboard shortcuts: J/K move · V mark eligible · R request correction." breadcrumbs={[{ label: 'Admissions', to: '/admin/admissions' }, { label: 'Scrutiny queue' }]} actions={<span className="rounded-full bg-ink-100 px-3 py-1.5 text-sm font-semibold text-ink-600">{rows.length ? `${index + 1} of ${rows.length}` : '0 waiting'}</span>} />
      {query.error ? (
        <div className="mt-6 rounded-xl border border-danger-200 bg-danger-50 p-5 text-danger-700">{query.error.message}</div>
      ) : query.isLoading ? (
        <div className="mt-6 p-8 text-center text-ink-500">Loading scrutiny queue…</div>
      ) : !current ? (
        <div className="mt-6"><EmptyState icon={Check} title="Queue is clear" description="There are no applications waiting for scrutiny." /></div>
      ) : (
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
          <section className="max-h-[70vh] overflow-y-auto rounded-xl border border-ink-200 bg-white">
            <h2 className="sticky top-0 border-b border-ink-200 bg-white p-4 font-display font-semibold">Next applications</h2>
            <ul className="divide-y divide-ink-100">
              {rows.map((row, rowIndex) => (
                <li key={row.id}>
                  <button type="button" onClick={() => setIndex(rowIndex)} className={`w-full p-4 text-left ${index === rowIndex ? 'bg-brand-50' : 'hover:bg-ink-25'}`}>
                    <span className="font-mono text-xs text-ink-500">{row.applicationNo}</span>
                    <span className="mt-1 block font-semibold text-ink-900">{row.applicantName}</span>
                    <span className="mt-1 block text-xs text-ink-500">{row.firstProgramCode ?? 'No programme'} · {row.totalDocuments - row.verifiedDocuments} docs pending</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-xl border border-ink-200 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><p className="font-mono text-sm text-ink-500">{current.applicationNo}</p><h2 className="mt-1 font-display text-[22px] font-semibold">{current.applicantName}</h2><p className="mt-1 text-ink-600">{current.firstProgramCode} · {current.firstProgramName}</p></div>
              <StatusBadge status={current.status} />
            </div>
            <dl className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
              <div><dt className="text-xs font-semibold uppercase text-ink-500">Submitted</dt><dd className="mt-1">{current.submittedAt ? formatDate(current.submittedAt) : '—'}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-ink-500">Fee status</dt><dd className="mt-1"><StatusBadge status={current.feeStatus} /></dd></div>
              <div><dt className="text-xs font-semibold uppercase text-ink-500">Documents verified</dt><dd className="mt-1">{current.verifiedDocuments} of {current.totalDocuments}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-ink-500">Quota</dt><dd className="mt-1">{current.quotaName ?? '—'}</dd></div>
            </dl>
            <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-ink-100 pt-5">
              <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => setIndex((value) => Math.max(0, value - 1))}><ChevronUp className="size-4" />Previous (K)</Button><Button variant="secondary" onClick={() => setIndex((value) => Math.min(rows.length - 1, value + 1))}>Next (J)<ChevronDown className="size-4" /></Button></div>
              <div className="flex flex-wrap gap-2">
                <Link to={`/admin/admissions/applications/${current.id}`}><Button variant="secondary">Open full review</Button></Link>
                <Button variant="secondary" onClick={() => run('request-correction')} loading={mutation.action.isPending}><CornerUpLeft className="size-4" />Request correction (R)</Button>
                <Button onClick={() => run('mark-eligible')} loading={mutation.action.isPending}><Check className="size-4" />Mark eligible (V)</Button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
