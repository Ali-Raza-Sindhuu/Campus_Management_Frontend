import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Folder, Search, X } from 'lucide-react';
import { FilterSelect } from '@/shared/ui/DataTable';

/** Reference-style software-features index. It uses the existing portal tokens and manual data. */
export function FeaturesTable({ data, search, onSearch, module, onModule, feature, onFeature }) {
  const [closed, setClosed] = useState(() => new Set());
  const needle = search.trim().toLowerCase();

  const visible = useMemo(() => data.features.filter((item) => {
    const matchesModule = !module || item.group === module;
    const matchesFeature = !feature || item.id === feature;
    const text = `${item.name} ${item.group} ${item.description} ${(item.steps ?? []).join(' ')}`.toLowerCase();
    return matchesModule && matchesFeature && (!needle || text.includes(needle));
  }), [data.features, feature, module, needle]);

  const groups = data.modules.map((name) => ({
    name,
    rows: visible.filter((item) => item.group === name),
    total: data.features.filter((item) => item.group === name).length,
  })).filter((group) => group.rows.length > 0);

  const toggle = (name) => setClosed((old) => {
    const next = new Set(old);
    if (next.has(name)) next.delete(name); else next.add(name);
    return next;
  });

  return (
    <section className="manual-reference-card" aria-label="Software features index">
      <div className="manual-reference-toolbar">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <FilterSelect label="Module" value={module} onChange={onModule} options={data.modules.map((name) => ({ value: name, label: name }))} allLabel="All modules" />
          <FilterSelect label="Functionality" value={feature} onChange={onFeature} options={data.features.map((item) => ({ value: item.id, label: item.name }))} allLabel="All functionalities" />
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
            <input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search name or description" aria-label="Search name or description"
              className="h-9 w-full rounded-lg border border-ink-300 bg-white pl-9 pr-9 text-sm text-ink-900 shadow-xs transition placeholder:text-ink-400 hover:border-ink-400 focus:border-brand-600 focus:shadow-focus focus:outline-none" />
            {search && <button type="button" onClick={() => onSearch('')} className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded text-ink-400 hover:bg-ink-100 hover:text-ink-700" aria-label="Clear search"><X className="size-3.5" /></button>}
          </div>
        </div>
        <p className="manual-reference-count">{visible.length} functionalities</p>
      </div>

      <div className="manual-reference-table-wrap">
        <table className="manual-table manual-reference-table">
          <thead><tr><th>Menu / sub menu / functionality</th><th>Description</th></tr></thead>
          <tbody>
            {groups.map((group) => {
              const isClosed = closed.has(group.name) && !needle;
              return (
                <FragmentGroup key={group.name} group={group} closed={isClosed} onToggle={() => toggle(group.name)} />
              );
            })}
            {!groups.length && <tr><td colSpan="2" className="py-12 text-center text-ink-500">No functionalities match your filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FragmentGroup({ group, closed, onToggle }) {
  return (
    <>
      <tr className="manual-reference-group">
        <td colSpan="2"><button type="button" onClick={onToggle} aria-expanded={!closed}><span className="inline-flex items-center gap-2">{closed ? <ChevronRight className="size-4" /> : <ChevronDown className="size-4" />}<Folder className="size-4" /> <strong>{group.name}</strong> <span>({group.total})</span></span></button></td>
      </tr>
      {!closed && group.rows.map((item) => (
        <tr key={item.id} className="manual-reference-feature">
          <td><span className="manual-reference-bullet">•</span><span className="font-medium text-brand-700">{item.name}</span></td>
          <td><p>{item.description || '—'}</p>{item.steps?.length > 0 && <small>Actions&nbsp;&nbsp; {item.steps.join(' · ')}</small>}</td>
        </tr>
      ))}
    </>
  );
}
