import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, FileDown, FileSpreadsheet, Printer } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { FilterSelect, SearchInput } from '@/shared/ui/DataTable';
import { EmptyState, QueryState, Skeleton } from '@/shared/ui/States';
import { hasPermission, useMe } from '@/features/identity/queries';
import { useManual } from '@/features/manual/api';
import { downloadXlsx } from '@/features/manual/xlsx';
import { SystemMap } from '@/features/manual/components/SystemMap';
import { FlowDiagram } from '@/features/manual/components/FlowDiagram';
import { FormExample } from '@/features/manual/components/FormExample';
import { cn } from '@/shared/lib/cn';
import '@/styles/manual.css';

const TITLES = { 'software-features': 'Software Features', 'system-flow': 'System Flow', 'modules-flows': 'Modules Flows' };

function Features({ data, canFlows }) {
  const [query, setQuery] = useState('');
  const [module, setModule] = useState('');
  const [closed, setClosed] = useState([]);
  const needle = query.trim().toLowerCase();
  const rows = data.features.filter((feature) => (!module || feature.group === module)
    && `${feature.name} ${feature.group} ${feature.description} ${feature.steps.join(' ')} ${feature.note}`.toLowerCase().includes(needle));
  const groups = data.modules.filter((group) => rows.some((feature) => feature.group === group));
  const modules = groups.filter((group) => group !== 'Overview').length;
  const excel = () => downloadXlsx('northbridge-software-features.xlsx', 'Software Features', ['Module', 'Feature', 'What it does', 'Steps', 'Note'],
    rows.map((feature) => [feature.group, feature.name, feature.description, feature.steps.map((step, i) => `${i + 1}. ${step}`).join('\n'), feature.note]), [20, 26, 60, 90, 60]);

  return (
    <>
      <div className="manual-screen-only mb-4 flex flex-wrap items-center gap-2">
        <SearchInput value={query} onChange={setQuery} placeholder="Search features" />
        <FilterSelect label="Module" value={module} onChange={setModule} allLabel="All modules" options={data.modules.map((value) => ({ value, label: value }))} />
        <Button variant="ghost" size="sm" onClick={() => setClosed([])}>Expand all</Button>
        <Button variant="ghost" size="sm" onClick={() => setClosed(data.modules)}>Collapse all</Button>
        <Button variant="secondary" onClick={excel} disabled={!rows.length}><FileSpreadsheet aria-hidden="true" />Excel</Button>
      </div>
      <p className="mb-3 text-[13px] text-ink-500">{rows.length} {rows.length === 1 ? 'feature' : 'features'} in {modules} {modules === 1 ? 'module' : 'modules'}</p>
      {!rows.length && <EmptyState title="No features match" description="Try another word or module." />}
      <div className="space-y-4">
        {groups.map((group) => {
          const open = !closed.includes(group);
          const list = rows.filter((feature) => feature.group === group);
          return (
            <Card key={group} className="manual-group overflow-hidden">
              <h2>
                <button type="button" aria-expanded={open} onClick={() => setClosed((value) => (open ? [...value, group] : value.filter((item) => item !== group)))} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                  <span className="h-5 w-1 rounded-full bg-brand-600" aria-hidden="true" />
                  <span className="flex-1 text-[15px] font-semibold text-ink-900">{group}</span>
                  <span className="rounded-md bg-ink-100 px-2 py-0.5 text-xs font-semibold text-ink-600">{list.length}</span>
                  <ChevronDown className={cn('manual-screen-only size-4 text-ink-400 transition-transform', !open && '-rotate-90')} aria-hidden="true" />
                </button>
              </h2>
              <div className={cn('manual-scroll border-t border-ink-200', !open && 'manual-closed')}>
                <table className="manual-table manual-features">
                  <thead><tr><th>Name</th><th>What it does</th><th>Steps</th><th>Note</th></tr></thead>
                  <tbody>
                    {list.map((feature) => (
                      <tr key={feature.id}>
                        <td className="font-semibold text-ink-900">{canFlows ? <Link className="hover:text-brand-700 hover:underline" to={`/admin/manual/modules-flows?module=${encodeURIComponent(group)}&feature=${feature.id}`}>{feature.name}</Link> : feature.name}</td>
                        <td>{feature.description}</td>
                        <td><ol className="list-decimal space-y-0.5 pl-4">{feature.steps.map((step) => <li key={step}>{step}</li>)}</ol></td>
                        <td>{feature.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}

function Flows({ data }) {
  const [params, setParams] = useSearchParams();
  const module = data.modules.includes(params.get('module')) ? params.get('module') : data.modules[0];
  const list = data.features.filter((feature) => feature.group === module);
  const feature = list.find((item) => item.id === params.get('feature')) ?? list[0];
  const flow = data.flows[feature.id];
  const search = (form) => new URLSearchParams({ module, feature: feature.id, ...(form ? { form } : {}) });

  return (
    <>
      <nav aria-label="Modules" className="manual-screen-only mb-3 flex flex-wrap gap-1 rounded-xl bg-ink-100 p-1">
        {data.modules.map((name) => (
          <Link key={name} to={`?${new URLSearchParams({ module: name })}`} aria-current={name === module ? 'page' : undefined}
            className={cn('rounded-lg px-3 py-1.5 text-[13px] font-medium', name === module ? 'bg-white text-ink-900 shadow-xs' : 'text-ink-500 hover:text-ink-900')}>{name}</Link>
        ))}
      </nav>
      <nav aria-label={`${module} features`} className="manual-screen-only mb-4 flex flex-wrap gap-2">
        {list.map((item) => (
          <Link key={item.id} to={`?${new URLSearchParams({ module, feature: item.id })}`} aria-current={item.id === feature.id ? 'page' : undefined}
            className={cn('rounded-full border px-3 py-1 text-[13px] font-medium', item.id === feature.id ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-200 bg-white text-ink-600 hover:border-ink-400')}>{item.name}</Link>
        ))}
      </nav>
      <Card className="p-4 sm:p-5">
        <h2 className="text-base font-semibold text-ink-900">{feature.name}</h2>
        <p className="mb-4 text-ink-500">{feature.description}</p>
        {flow ? <FlowDiagram flow={flow} onOpen={(form) => setParams(search(form))} hrefFor={(form) => `?${search(form)}`} />
          : <EmptyState title="No flow for this feature yet" />}
        <div className="manual-print-only">
          <h3>Steps</h3>
          <ol className="list-decimal pl-5">{feature.steps.map((step) => <li key={step}>{step}</li>)}</ol>
          <p>{feature.note}</p>
        </div>
      </Card>
      <FormExample id={params.get('form')} onClose={() => setParams(search())} />
    </>
  );
}

/** A-981 Software Features, A-982 System Flow and A-983 Modules Flows — docs/13 §15. */
export default function ManualPage({ slug }) {
  const query = useManual(slug);
  const { data: me } = useMe();
  const canFlows = hasPermission(me, 'manual.modules-flows.view');
  const printButtons = (
    <>
      <Button variant="secondary" disabled={!query.data} onClick={() => window.print()}><Printer aria-hidden="true" />Print</Button>
      <Button variant="secondary" disabled={!query.data} title="In the print window, choose Save as PDF" onClick={() => window.print()}><FileDown aria-hidden="true" />PDF</Button>
    </>
  );

  return (
    <div className="user-manual">
      <PageHeader title={TITLES[slug]} breadcrumbs={[{ label: 'User manual' }, { label: TITLES[slug] }]} actions={<div className="manual-screen-only flex gap-2">{printButtons}</div>} />
      <QueryState query={query} loading={<Skeleton className="h-96" />}>
        {(data) => (
          <>
            {slug === 'software-features' && <Features data={data} canFlows={canFlows} />}
            {slug === 'system-flow' && (
              <Card className="p-4 sm:p-5">
                <p className="mb-3 text-ink-600">{data.system.description}</p>
                <SystemMap map={data.system} canNavigate={canFlows} />
                <p className="mt-3 text-xs text-ink-500">Solid arrows carry records. The dashed arrow is access control.</p>
              </Card>
            )}
            {slug === 'modules-flows' && <Flows data={data} />}
            <p className="manual-print-only manual-footer">Northbridge University · User manual · {TITLES[slug]} · {data.revision}</p>
          </>
        )}
      </QueryState>
    </div>
  );
}
