import { useMemo, useState } from 'react';
import { Check, Minus, Search } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { COMMON_ACTIONS, actionName, groupPermissions, togglePermissions } from '../words';

/**
 * Role editor matrix (A-962). 546 codes are too many for one grid, so modules are a list on the left with how much is
 * given, and the chosen module opens as resource × action. A search looks through every module at once.
 */
export function PermissionMatrix({ catalogue, value, onChange, held, compareWith }) {
  const groups = useMemo(() => groupPermissions(catalogue), [catalogue]);
  const codes = useMemo(() => new Set((catalogue ?? []).map((row) => row.code)), [catalogue]);
  const [active, setActive] = useState(() => groups.find((group) => group.module !== 'dashboard' && group.resources.some((row) => row.codes.some((code) => value.has(code))))?.module ?? groups.find((group) => group.module !== 'dashboard')?.module);
  const [search, setSearch] = useState('');
  const readOnly = !onChange;
  const term = search.trim().toLowerCase();
  const shown = term
    ? groups.map((group) => ({ ...group, resources: group.name.toLowerCase().includes(term) ? group.resources : group.resources.filter((row) => row.name.toLowerCase().includes(term) || row.other.some((item) => actionName(item.action).toLowerCase().includes(term))) })).filter((group) => group.resources.length)
    : groups.filter((group) => group.module === active);
  const mayChange = (code) => !readOnly && (!held || held.has(code));
  const toggle = (list, on) => onChange(togglePermissions(value, list.filter(mayChange), on, codes));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xs lg:grid-cols-[248px_minmax(0,1fr)]">
      <div className="border-b border-ink-200 bg-ink-25 p-3 lg:border-b-0 lg:border-r">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
          <input type="search" value={search} onChange={(event) => { event.stopPropagation(); setSearch(event.target.value); }} placeholder="Find a permission" aria-label="Find a permission" className="h-9 w-full rounded-lg border border-ink-300 bg-white pl-9 pr-3 text-sm focus:border-brand-600 focus:shadow-focus focus:outline-none" />
        </label>
        <ul className="mt-2 flex gap-1 overflow-x-auto lg:block lg:space-y-0.5">
          {groups.map((group) => {
            const all = group.resources.flatMap((row) => row.codes); const given = all.filter((code) => value.has(code)).length;
            return (
              <li key={group.module} className="shrink-0">
                <button type="button" onClick={() => { setActive(group.module); setSearch(''); }} aria-current={!term && active === group.module ? 'true' : undefined}
                  className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[13.5px] transition', !term && active === group.module ? 'bg-white font-semibold text-brand-700 shadow-xs ring-1 ring-ink-200' : 'text-ink-700 hover:bg-ink-100')}>
                  <span className="flex-1 whitespace-nowrap">{group.name}</span>
                  <span className={cn('text-[12px] tabular-nums', given ? 'text-ink-700' : 'text-ink-400')}>{given === all.length ? 'All' : given ? `${given}/${all.length}` : 'None'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="min-w-0">
        {shown.map((group) => <ModuleGrid key={group.module} group={group} value={value} readOnly={readOnly} mayChange={mayChange} toggle={toggle} compareWith={compareWith} />)}
        {!shown.length && <p className="px-6 py-16 text-center text-sm text-ink-500">No permission matches “{search}”.</p>}
      </div>
    </div>
  );
}

function ModuleGrid({ group, value, readOnly, mayChange, toggle, compareWith }) {
  const all = group.resources.flatMap((row) => row.codes);
  const allowed = all.filter(mayChange);
  const full = allowed.length > 0 && allowed.every((code) => value.has(code));
  return (
    <section aria-label={group.name}>
      <header className="flex items-center justify-between gap-3 border-b border-ink-100 px-5 py-3.5">
        <h3 className="text-[15px] font-semibold text-ink-900">{group.name}</h3>
        {!readOnly && allowed.length > 0 && <button type="button" onClick={() => toggle(allowed, !full)} className="text-[13px] font-semibold text-brand-700 hover:text-brand-800">{full ? 'Clear all' : 'Give all'}</button>}
      </header>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-sm">
          <thead><tr className="border-b border-ink-100 text-[12px] text-ink-500"><th scope="col" className="px-5 py-2.5 text-left font-medium">Record</th>{COMMON_ACTIONS.map((action) => <th key={action} scope="col" className="w-16 px-1 py-2.5 text-center font-medium">{actionName(action)}</th>)}<th scope="col" className="px-4 py-2.5 text-left font-medium">Other</th></tr></thead>
          <tbody className="divide-y divide-ink-100">
            {group.resources.map((row) => (
              <tr key={row.resource} className="hover:bg-ink-25">
                <th scope="row" className="px-5 py-2.5 text-left font-medium text-ink-800">{row.name}</th>
                {COMMON_ACTIONS.map((action) => <td key={action} className="px-1 py-1.5 text-center">{row.actions[action] ? <Cell code={row.actions[action]} label={`${actionName(action)} ${row.name.toLowerCase()}`} on={value.has(row.actions[action])} was={compareWith?.has(row.actions[action])} disabled={!mayChange(row.actions[action])} readOnly={readOnly} onToggle={toggle} /> : <span className="text-ink-200" aria-hidden="true">·</span>}</td>)}
                <td className="px-4 py-1.5"><span className="flex flex-wrap gap-x-4 gap-y-1">{row.other.map(({ action, code }) => <span key={code} className="inline-flex items-center gap-1.5 text-[13px] text-ink-700"><Cell code={code} label={`${actionName(action)} ${row.name.toLowerCase()}`} on={value.has(code)} was={compareWith?.has(code)} disabled={!mayChange(code)} readOnly={readOnly} onToggle={toggle} />{actionName(action)}</span>)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Cell({ code, label, on, was, disabled, readOnly, onToggle }) {
  if (readOnly) return on ? <Check className="mx-auto inline size-4 text-success-700" strokeWidth={2.6} aria-label={`${label}: yes`} /> : <Minus className="mx-auto inline size-4 text-ink-300" aria-label={`${label}: no`} />;
  const changed = was !== undefined && was !== on;
  return (
    <button type="button" role="checkbox" aria-checked={on} aria-label={label} title={disabled ? 'You do not have this permission yourself' : code} disabled={disabled} onClick={() => onToggle([code], !on)}
      className={cn('inline-flex size-6 items-center justify-center rounded-md border transition focus-visible:shadow-focus focus-visible:outline-none', on ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-300 bg-white hover:border-brand-400', changed && 'ring-2 ring-gold-300 ring-offset-1', disabled && 'cursor-not-allowed opacity-40')}>
      {on && <Check className="size-4" strokeWidth={2.8} aria-hidden="true" />}
    </button>
  );
}
