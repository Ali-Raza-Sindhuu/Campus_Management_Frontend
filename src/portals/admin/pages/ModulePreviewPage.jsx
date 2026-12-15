import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Columns3, Construction, FileSearch, LayoutTemplate, ListFilter, ShieldCheck } from 'lucide-react';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, EmptyState, PageHeader } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { findNavItem } from '../nav';

const phaseNames = { P1: 'Phase 1 — core spine', P2: 'Phase 2 — student lifecycle', P3: 'Phase 3 — money & people', P4: 'Phase 4 — results', P5: 'Phase 5 — services' };

/** Skeleton of the page's template (docs/13 §0) so each module shows its intended layout before it is built. */
function TemplateSketch({ template }) {
  const bar = 'rounded bg-ink-100';
  if (/board/i.test(template)) {
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {['New', 'In progress', 'Review', 'Done'].map((column, index) => (
          <div key={column} className="rounded-lg bg-ink-50 p-3">
            <p className="mb-3 text-xs font-semibold text-ink-500">{column}</p>
            {Array.from({ length: 3 - (index % 2) }, (_, card) => <div key={card} className="mb-2 h-16 rounded-md border border-ink-200 bg-white" />)}
          </div>
        ))}
      </div>
    );
  }
  if (/calendar|grid/i.test(template)) {
    return <div className="grid grid-cols-7 gap-1.5">{Array.from({ length: 35 }, (_, day) => <div key={day} className={`h-14 rounded-md ${day % 6 === 2 ? 'bg-brand-50 ring-1 ring-brand-100' : 'bg-ink-50'}`} />)}</div>;
  }
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[1, 2, 3, 4].map((card) => <div key={card} className="h-20 rounded-lg bg-ink-50" />)}</div>
      <div className="flex gap-2"><div className={`h-9 flex-1 ${bar}`} /><div className={`h-9 w-28 ${bar}`} /><div className={`h-9 w-28 ${bar}`} /></div>
      <div className="overflow-hidden rounded-lg border border-ink-200">
        <div className="h-10 bg-ink-50" />
        {[1, 2, 3, 4, 5].map((row) => <div key={row} className="flex items-center gap-4 border-t border-ink-100 px-4 py-3.5"><div className={`h-3 w-20 ${bar}`} /><div className={`h-3 flex-1 ${bar}`} /><div className={`h-3 w-24 ${bar}`} /><div className="h-5 w-16 rounded-full bg-success-50" /></div>)}
      </div>
    </div>
  );
}

/** Design preview for admin modules scheduled in later phases — docs/13 page spec + docs/01 §8 phase. */
export default function ModulePreviewPage() {
  const { pathname } = useLocation();
  const { data: me } = useMe();
  const item = findNavItem(pathname);
  useDocumentTitle(item ? `${item.label} · Admin` : 'Page not found · Admin');

  if (!item || item.status === 'live') {
    return <EmptyState icon={FileSearch} title="Page not found" description="This admin page does not exist. Use the sidebar or press Ctrl K to find a page." action={<Button asChild variant="secondary"><Link to="/admin"><ArrowLeft aria-hidden="true" />Back to dashboard</Link></Button>} className="mt-10" />;
  }
  if (!hasPermission(me, item.permission)) {
    return <EmptyState icon={ShieldCheck} title="You don’t have access to this page" description="Ask an administrator to grant your role the required permission." className="mt-10" />;
  }
  const Icon = item.icon;
  return (
    <>
      <PageHeader title={item.label} description={item.summary} breadcrumbs={[{ label: item.group }, { label: item.label }]} badge={<Badge intent="warning" dot>In design</Badge>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <section className="rounded-xl border border-ink-200 bg-white p-6 shadow-xs" aria-label="Layout preview">
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-ink-700"><LayoutTemplate className="size-4 text-ink-400" aria-hidden="true" />Layout preview · {item.template}</div>
          <div aria-hidden="true"><TemplateSketch template={item.template} /></div>
          {item.workflow && (
            <div className="mt-8 border-t border-ink-100 pt-6">
              <p className="mb-4 text-sm font-semibold text-ink-700">Workflow this page drives</p>
              <ol className="flex flex-wrap items-center gap-2">
                {item.workflow.map((step, index) => (
                  <li key={step} className="flex items-center gap-2">
                    <span className="flex items-center gap-2 rounded-full border border-ink-200 bg-ink-25 py-1 pl-1 pr-3 text-sm font-medium text-ink-800">
                      <span className="flex size-6 items-center justify-center rounded-full bg-[image:var(--gradient-indigo)] text-[11px] font-semibold text-white">{index + 1}</span>{step}
                    </span>
                    {index < item.workflow.length - 1 && <span className="h-px w-4 bg-ink-300" aria-hidden="true" />}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
        <aside className="space-y-4">
          <div className="rounded-xl border border-ink-200 bg-white p-5 shadow-xs">
            <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Icon className="size-5" aria-hidden="true" /></span>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-ink-500">Spec</dt><dd className="font-mono font-semibold">{item.id}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-ink-500">Template</dt><dd className="font-medium">{item.template}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-ink-500">Delivery</dt><dd className="text-right font-medium">{phaseNames[item.phase] ?? item.phase}</dd></div>
              {item.permission && <div><dt className="text-ink-500">Permission</dt><dd className="mt-1 break-all rounded bg-ink-50 px-2 py-1 font-mono text-xs text-ink-700">{item.permission}</dd></div>}
            </dl>
          </div>
          <div className="flex gap-3 rounded-xl border border-warning-200 bg-warning-50 p-4 text-sm text-warning-700">
            <Construction className="size-5 shrink-0" aria-hidden="true" />
            <p>This module is designed and specified but not built yet. Its tables and API arrive in {item.phase}; until then this page shows the planned layout.</p>
          </div>
          <div className="rounded-xl border border-ink-200 bg-white p-5 text-sm text-ink-600 shadow-xs">
            <p className="flex items-center gap-2 font-semibold text-ink-800"><ListFilter className="size-4" aria-hidden="true" />Every list page includes</p>
            <ul className="mt-2 space-y-1.5"><li>Search, filters and saved URL state</li><li>Sortable columns with a column picker</li><li>Bulk actions and CSV/Excel export</li><li>Audit trail on every change</li></ul>
            <p className="mt-3 flex items-center gap-2 text-xs text-ink-500"><Columns3 className="size-3.5" aria-hidden="true" />Specified in docs/13-PAGES_ADMIN.md</p>
          </div>
        </aside>
      </div>
    </>
  );
}
