import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, KeyRound, Link2 } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { plural } from '@/shared/lib/format';

const kindOf = (column) => (/^(enum|set)/.test(column.type) ? 'choice' : column.type.replace(/^varchar\((\d+)\)$/, 'text, $1').replace(/^(long|medium)?text$/, 'long text').replace(/^decimal.*/, 'money or figure').replace(/^(small|tiny)?int.*/, 'number').replace(/^datetime.*/, 'date and time').replace(/^json$/, 'details'));

/** One table with everything it is joined to: what it points to at the left, who uses it at the right, module by module. */
export function TableView({ data, table, back, onOpen, onBack }) {
  const { tables, links, groups } = data; const area = useRef(null); const [lines, setLines] = useState([]);
  const home = useMemo(() => new Map(tables.map((item) => [item.id, item.group])), [tables]);
  const points = useMemo(() => { const place = (link) => table.columns.findIndex((column) => column.name === link.column); return links.filter((link) => link.from === table.id).sort((a, b) => place(a) - place(b)); }, [links, table]);
  const users = useMemo(() => {
    const all = new Map();
    for (const link of links) if (link.to === table.id && link.from !== table.id) all.set(link.from, [...(all.get(link.from) ?? []), link.column]);
    return groups.map((group) => ({ group, items: [...all].filter(([id]) => home.get(id) === group) })).filter((entry) => entry.items.length).sort((a, b) => b.items.length - a.items.length);
  }, [links, table, groups, home]);
  const total = users.reduce((sum, entry) => sum + entry.items.length, 0);

  // The lines are measured from the boxes, so they are right at every size.
  const measure = useCallback(() => {
    const base = area.current?.getBoundingClientRect(); const card = area.current?.querySelector('.erd-card')?.getBoundingClientRect();
    if (!base || !card || !card.width) return;
    const at = (box) => ({ left: box.left - base.left, right: box.right - base.left, y: box.top - base.top + Math.min(box.height / 2, 60) });
    const middle = at(card); const top = card.top - base.top + 16; const room = card.height - 32;
    const ends = (selector) => [...area.current.querySelectorAll(selector)].map((node) => at(node.getBoundingClientRect()));
    const bow = (x1, y1, x2, y2) => `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`;
    // A red line ends at its own column; when that column is scrolled away, at the edge of the card.
    const rows = [...area.current.querySelectorAll('.erd-card li.is-link')].map((node) => { const box = node.getBoundingClientRect(); return Math.max(top + 24, Math.min(card.bottom - base.top - 8, box.top - base.top + box.height / 2)); });
    const left = ends('.erd-parent'); const right = ends('.erd-users');
    if ((left[0] && left[0].right > middle.left) || (right[0] && right[0].left < middle.right)) { setLines([]); return; } // stacked on a phone
    setLines([
      ...left.map((end, n) => ({ out: true, d: bow(end.right, end.y, middle.left, rows[n] ?? top) })),
      ...right.map((end, n) => ({ d: bow(middle.right, top + (room * (n + 0.5)) / right.length, end.left, end.y) })),
    ]);
  }, []);
  useLayoutEffect(measure, [measure, table]);
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return undefined;
    const eye = new ResizeObserver(measure); eye.observe(area.current);
    return () => eye.disconnect();
  }, [measure]);

  return (
    <div className="erd-view">
      <header>
        <button type="button" className="manual-back" onClick={onBack}><ArrowLeft className="size-4" aria-hidden="true" />{back}</button>
        <h2>{table.id}</h2><p>{table.text}</p>
      </header>
      <div className="erd-scroll" key={table.id} onScroll={measure}>
        <div ref={area} className="erd-area">
          <svg aria-hidden="true">{lines.map((line) => <path key={line.d} className={cn(line.out && 'is-out')} d={line.d} />)}</svg>
          <section className="erd-side">
            <h3>{points.length ? `Points to ${plural(points.length, 'table')}` : 'Points to no other table'}</h3>
            <ul>{points.map((link) => <li key={link.column} className="erd-parent"><button type="button" onClick={() => onOpen(link.to)} disabled={link.to === table.id}><b>{link.to === table.id ? 'itself' : link.to}</b><span>{link.column}{link.one && ', one each'}</span></button></li>)}</ul>
          </section>
          <section className="erd-card" aria-label="Columns">
            <h3>{table.id}</h3>
            <ul tabIndex={0} onScroll={measure} aria-label={plural(table.columns.length, 'column')}>
              {table.columns.map((column) => (
                <li key={column.name} className={cn(column.key === 'link' && 'is-link')}>
                  {column.key === 'primary' ? <KeyRound aria-label="Key" /> : column.key === 'link' ? <Link2 aria-label="Link" /> : <i />}
                  <b>{column.name}</b><span title={column.type}>{kindOf(column)}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="erd-side">
            <h3>{total ? `Used by ${plural(total, 'table')}` : 'Used by no other table'}</h3>
            {users.map(({ group, items }) => (
              <div key={group} className="erd-users"><h4>{group}</h4><ul>{items.map(([id, columns]) => <li key={id}><button type="button" title={columns.join(', ')} onClick={() => onOpen(id)}>{id}</button></li>)}</ul></div>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
