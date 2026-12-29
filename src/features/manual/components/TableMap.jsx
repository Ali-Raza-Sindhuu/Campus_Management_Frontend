import { memo, useCallback, useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { plural } from '@/shared/lib/format';
import { BOX, drawAll, drawModule, PLOT } from '../erd';
import { track } from '../tracks';
import { usePrinting } from '../usePresent';
import { Board } from './Board';
import { TableView } from './TableView';

const EDGE = { left: 44, right: 0, bottom: 52 }; const OPEN = { left: 46, right: 0, bottom: 0 };
const besideList = (width) => (width >= 896 ? 284 : 0); // the list of matches stands at the right of a wide stage
const cut = (row) => { const room = 32 - row.column.length; return row.to.length > room ? `${row.to.slice(0, Math.max(3, room - 1))}…` : row.to; };

/** One table: its name and the columns that point somewhere else. */
const Box = memo(function Box({ box, state, onOpen }) {
  return (
    <g className={cn('erd-table', state)} transform={`translate(${box.x} ${box.y})`} onClick={onOpen && (() => onOpen(box.id))}>
      <rect className="erd-body" width={BOX.w} height={box.h} rx="4" />
      <path className="erd-head" d={`M0 ${BOX.head}V4A4 4 0 0 1 4 0H${BOX.w - 4}A4 4 0 0 1 ${BOX.w} 4V${BOX.head}Z`} />
      <g className="erd-words">
        <text className="erd-name" x="10" y="20">{box.id}</text>
        {box.rows.map((row, n) => <text key={row.column} x="10" y={BOX.head + n * BOX.row + 15}>{row.column}{row.away && <tspan className="erd-away" x={BOX.w - 9} textAnchor="end">{cut(row)}</tspan>}</text>)}
      </g>
    </g>
  );
});

/** A bar at the one side and a crow's foot at the many side. */
function Line({ line, className, dx = 0, dy = 0 }) {
  const points = line.points.map(([x, y]) => [x + dx, y + dy]); const [ax, ay] = points[0]; const [bx, by] = points.at(-1);
  const foot = line.one ? `M${bx - 7} ${by - 5}V${by + 5}` : `M${bx} ${by - 6}L${bx - 10} ${by}L${bx} ${by + 6}`;
  return <path className={cn('erd-line', className)} strokeDasharray={line.soft ? '5 4' : undefined} d={`${track(points, 7)} M${ax + 7} ${ay - 5}V${ay + 5} ${foot}`} />;
}

const Sheet = memo(function Sheet({ sheet, group, found, onOpen, onGroup, onPoint }) {
  const stateOf = (id) => (found ? (found.has(id) ? 'is-near' : 'is-far') : '');
  return sheet.plots.map((plot) => (
    <g key={plot.group} className={cn('erd-plot', group === plot.group && 'is-open')} onPointerEnter={() => onPoint(plot.group)} onPointerLeave={() => onPoint(null)}>
      <rect className="erd-ground" x={plot.x} y={plot.y} width={plot.w} height={plot.h} rx="10" onClick={() => onGroup(plot.group)} />
      <text className="erd-title" x={plot.x + PLOT.pad} y={plot.y + 120}>{plot.group}</text>
      <g>{plot.lines.map((line) => <Line key={line.key} line={line} dx={plot.x + PLOT.pad} dy={plot.y + PLOT.title} />)}</g>
      {plot.boxes.map((box) => <Box key={box.id} box={sheet.at.get(box.id)} state={stateOf(box.id)} onOpen={group || found ? onOpen : () => onGroup(plot.group)} />)}
    </g>
  ));
});

const bend = ([ax, ay], [bx, by]) => { const reach = (bx - ax) / 2; return `M${ax} ${ay}C${ax + reach} ${ay} ${bx - reach} ${by} ${bx} ${by}`; };

/** A-985: every table of the real database on one sheet, a plot for each module. A chosen table opens with all its neighbours. */
export function TableMap({ data, needle, group, table: tableId, onGroup, onTable }) {
  const { tables, links } = data; const [pointed, setPointed] = useState(null); const printing = usePrinting();
  const sheet = useMemo(() => drawAll(data), [data]);
  const table = tables.find((item) => item.id === tableId);
  const found = useMemo(() => (needle ? new Set(tables.filter((item) => `${item.id} ${item.id.replaceAll('_', ' ')} ${item.text} ${item.columns.map((column) => column.name).join(' ')}`.toLowerCase().includes(needle)).map((item) => item.id)) : null), [tables, needle]);
  const busy = useMemo(() => { const by = {}; for (const link of links) if (link.from !== link.to) (by[link.to] ??= new Set()).add(link.from); return Object.entries(by).map(([id, set]) => [id, set.size]).sort((a, b) => b[1] - a[1]).slice(0, 5); }, [links]);
  const plot = sheet.plots.find((item) => item.group === group);
  const focus = useMemo(() => (plot ? { x: plot.x, y: plot.y, w: plot.w, h: plot.h } : null), [plot]);
  /** Between modules: who points at whom, seen from the pointed one. */
  const roads = useMemo(() => {
    if (!pointed || group || table || found) return [];
    const home = new Map(tables.map((item) => [item.id, item.group])); const sum = new Map();
    for (const link of links) { const a = home.get(link.from); const b = home.get(link.to); if (a !== b && (a === pointed || b === pointed)) { const other = a === pointed ? b : a; sum.set(other, (sum.get(other) ?? 0) + 1); } }
    return [...sum].map(([other, count]) => ({ other, count }));
  }, [pointed, group, table, found, tables, links]);
  const spot = useCallback((name) => { const item = sheet.plots.find((entry) => entry.group === name); return [item.x + item.w / 2, item.y + item.h / 2]; }, [sheet]);
  const open = useCallback((id) => onTable(id), [onTable]);

  const overlay = (view) => {
    if (view.k >= 0.42 || group || found) return null;
    return sheet.plots.map((item) => (
      <button key={item.group} type="button" className={cn('erd-sign', item.group === pointed && 'is-here')} style={{ left: view.x + (item.x + 24) * view.k, top: view.y + item.y * view.k + 3 }} onClick={() => onGroup(item.group)} onPointerEnter={() => setPointed(item.group)}><b>{item.group}</b> {item.boxes.length}</button>
    ));
  };

  return (
    <>
      <section className="manual-scene manual-database manual-screen-only" aria-label="Database relationships">
        <Board width={sheet.width} height={sheet.height} focus={focus} inset={found && !table ? besideList : undefined} edge={group ? OPEN : EDGE} far={0.42} least={0.8} most={1.1} phone={0.19} label="All tables of the database, a plot for each module" overlay={overlay}>
          <Sheet sheet={sheet} group={group} found={found} onOpen={open} onGroup={onGroup} onPoint={setPointed} />
          {roads.map(({ other, count }) => <path key={other} className="erd-road" strokeWidth={14 + Math.min(count, 30) * 2.4} d={bend(spot(pointed), spot(other))} />)}
        </Board>
        {group && !table && <button type="button" className="manual-back" onClick={() => onGroup(null)}><ArrowLeft className="size-4" aria-hidden="true" />All modules</button>}
        {!group && !table && !found && (
          <div className="manual-tours">
            <h2>{plural(tables.length, 'table')}, {plural(links.length, 'link')}. Most used:</h2>
            {busy.map(([id, count]) => <button key={id} type="button" onClick={() => open(id)}>{id}<span>{count}</span></button>)}
          </div>
        )}
        {found && !table && (
          <ul className="manual-found" aria-label="Matching tables">
            {[...found].slice(0, 9).map((id) => <li key={id}><button type="button" onClick={() => open(id)}><b>{id}</b><span>{tables.find((item) => item.id === id).text}</span></button></li>)}
            {found.size > 9 && <li>and {found.size - 9} more</li>}{!found.size && <li>No table matches. Try another word.</li>}
          </ul>
        )}
        {table && <TableView data={data} table={table} back={group ?? 'All modules'} onOpen={open} onBack={() => onTable(null)} />}
      </section>

      {printing && (
        <div className="manual-print-only">
          {data.groups.filter((name) => !group || name === group).map((name) => {
            const mine = tables.filter((item) => item.group === name); const drawing = drawModule(mine, links, 1);
            return (
              <section key={name} className="manual-sheet">
                <h2>{name}</h2>
                <svg viewBox={`-14 -6 ${drawing.width + 28} ${drawing.height + 12}`} className="manual-print-drawing" style={{ maxWidth: drawing.width * 0.9 }}>{drawing.lines.map((line) => <Line key={line.key} line={line} />)}{drawing.boxes.map((box) => <Box key={box.id} box={box} />)}</svg>
                <table className="manual-table">
                  <thead><tr><th>Table</th><th>What it holds</th><th>Points to</th></tr></thead>
                  <tbody>{mine.map((item) => <tr key={item.id}><td>{item.id}</td><td>{item.text}</td><td>{links.filter((link) => link.from === item.id).map((link) => `${link.to} (${link.column})`).join(', ')}</td></tr>)}</tbody>
                </table>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
