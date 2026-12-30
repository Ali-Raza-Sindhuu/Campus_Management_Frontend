import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChevronDown, ChevronsDownUp, ChevronsUpDown, Play } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { FilterSelect, SearchInput } from '@/shared/ui/DataTable';
import { cn } from '@/shared/lib/cn';
import { plural } from '@/shared/lib/format';
import { guideHref } from '../useManualUrl';
import { Art } from './Art';
import { ScreenPicture } from './ScreenPicture';

/** The rows that fit the module and the words of the search. Also what Excel and the PDF get. */
export function findFeatures(data, { module, search }) {
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return data.features.filter((item) => {
    const text = `${item.name} ${item.group} ${item.description} ${(item.actions ?? []).join(' ')}`.toLowerCase();
    return (!module || item.group === module) && words.every((word) => text.includes(word));
  });
}

/** A-981: every function by module; the screen of the row under the pointer stands beside the list. */
export function FeaturesTable({ data, rows, search, onSearch, module, onModule, canRead, onShow }) {
  const [closed, setClosed] = useState(() => new Set()); const [pointed, setPointed] = useState(null);
  const groups = useMemo(() => data.modules.map((name) => ({ name, rows: rows.filter((item) => item.group === name) })).filter((group) => group.rows.length), [data.modules, rows]);
  const seen = rows.find((item) => item.id === pointed) ?? rows[0]; const all = groups.every((group) => closed.has(group.name));
  const toggle = (name) => setClosed((old) => { const next = new Set(old); if (!next.delete(name)) next.add(name); return next; });
  return (
    <section className="feature-index" aria-label="Software features">
      <div className="feature-tools">
        <SearchInput value={search} onChange={onSearch} placeholder="Search functions and actions" className="sm:w-72 lg:mr-0" />
        <FilterSelect label="Module" value={module} onChange={onModule} options={data.modules.map((name) => ({ value: name, label: name }))} allLabel="All modules" />
        <Button variant="ghost" onClick={() => setClosed(all ? new Set() : new Set(data.modules))}>{all ? <ChevronsUpDown aria-hidden="true" /> : <ChevronsDownUp aria-hidden="true" />}{all ? 'Open all' : 'Close all'}</Button>
        <p aria-live="polite">{plural(rows.length, 'function')}</p>
      </div>
      <div className="feature-body">
        <div className="feature-list">
          {groups.map((group) => {
            const shut = closed.has(group.name) && !search.trim();
            return (
              <section key={group.name}>
                <h3><button type="button" aria-expanded={!shut} onClick={() => toggle(group.name)}><Art name={group.name} className="feature-art" /><b>{group.name}</b><span>{group.rows.length}</span><ChevronDown className={cn('size-4', shut && '-rotate-90')} aria-hidden="true" /></button></h3>
                {!shut && (
                  <ul>
                    {group.rows.map((item) => (
                      <li key={item.id} className={cn(item.id === seen?.id && 'is-here')} onPointerEnter={() => setPointed(item.id)} onFocus={() => setPointed(item.id)}>
                        {canRead ? <Link to={guideHref(item)}>{item.name}</Link> : <b>{item.name}</b>}
                        <p>{item.description}</p>
                        <span>{item.actions?.length ? item.actions.map((action) => <i key={action}>{action}</i>) : <em>View and search</em>}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
          {!groups.length && <p className="feature-none">No function matches. Try another word or another module.</p>}
        </div>
        {seen && (
          <aside className="feature-look" aria-label={`The screen of ${seen.name}`}>
            <ScreenPicture key={seen.id} feature={seen} eager />
            <div>
              <h3>{seen.name}</h3>
              <div className="flex flex-wrap gap-2">
                {canRead && <Button asChild size="sm"><Link to={guideHref(seen)}><BookOpen aria-hidden="true" />Read the guide</Link></Button>}
                {onShow && <Button size="sm" variant="secondary" onClick={() => onShow(seen.id)}><Play aria-hidden="true" />Show me</Button>}
              </div>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
