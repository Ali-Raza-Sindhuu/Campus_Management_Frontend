import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { BOX, drawAll, drawModule } from '../erd';
import { track } from '../tracks';
import { usePrinting } from '../usePresent';
import { Board } from './Board';

const EDGE = { left: 44, right: 0, bottom: 52 }; const OPEN = { left: 46, right: 0, bottom: 0 };
const besideList = (width) => (width >= 896 ? 284 : 0); // the list of matches stands at the right of a wide stage
const cut = (row) => { const room = 32 - row.column.length; return row.to.length > room ? `${row.to.slice(0, Math.max(3, room - 1))}…` : row.to; };
const relationshipPath = (from, to) => {
  const right = from.x + BOX.w / 2 <= to.x + BOX.w / 2;
  const start = [from.x + (right ? BOX.w : 0), from.y + from.row * BOX.row + BOX.head + BOX.row / 2];
  const end = [to.x + (right ? 0 : BOX.w), to.y + to.row * BOX.row + BOX.head + BOX.row / 2];
  const middle = (start[0] + end[0]) / 2;
  return `M${start[0]} ${start[1]}H${middle}V${end[1]}H${end[0]}`;
};

/** One table: its name and the columns that point somewhere else. */
const Box = memo(function Box({ box, state, onOpen, onDragStart, onDragMove, onDragEnd }) {
  return (
    <g className={cn('erd-table', state)} transform={`translate(${box.x} ${box.y})`} onPointerDown={onDragStart ? (event) => onDragStart(event, box.id) : undefined} onPointerMove={onDragMove} onPointerUp={onDragEnd} onPointerCancel={onDragEnd} onClick={onOpen && (() => onOpen(box.id))}>
      <rect className="erd-body" width={BOX.w} height={box.h} rx="4" />
      <path className="erd-head" d={`M0 ${BOX.head}V4A4 4 0 0 1 4 0H${BOX.w - 4}A4 4 0 0 1 ${BOX.w} 4V${BOX.head}Z`} />
      <g className="erd-words">
        <text className="erd-name" x="10" y="20">{box.id}</text>
        {(Array.isArray(box.rows) ? box.rows : []).map((row, n) => <g key={row.column} className="erd-column" transform={`translate(0 ${BOX.head + n * BOX.row})`}>
          {row.key && <text className="erd-key" x="8" y="15">{row.key === 'primary' ? 'PK' : row.key === 'link' ? 'FK' : 'UQ'}</text>}
          <text x="28" y="15">{row.column}</text>
          <text className="erd-type" x={BOX.w - 8} y="15" textAnchor="end">{row.type}</text>
        </g>)}
      </g>
    </g>
  );
});

/** A bar at the one side and a crow's foot at the many side. */
function Line({ line, className, dx = 0, dy = 0 }) {
  const points = (Array.isArray(line?.points) ? line.points : []).map(([x, y]) => [x + dx, y + dy]);
  if (points.length < 2) return null;
  const [ax, ay] = points[0]; const [bx, by] = points.at(-1);
  const foot = line.one ? `M${bx - 7} ${by - 5}V${by + 5}` : `M${bx} ${by - 6}L${bx - 10} ${by}L${bx} ${by + 6}`;
  return <path className={cn('erd-line', className)} strokeDasharray={line.soft ? '5 4' : undefined} d={`${track(points, 7)} M${ax + 7} ${ay - 5}V${ay + 5} ${foot}`} />;
}

const Sheet = memo(function Sheet({ sheet, group, table, found, onOpen, onGroup, onPoint, positions, onDragStart, onDragMove, onDragEnd }) {
  const stateOf = (id) => {
    if (table) return id === table ? 'is-here' : '';
    return found ? (found.has(id) ? 'is-near' : 'is-far') : '';
  };
  return (Array.isArray(sheet?.plots) ? sheet.plots : []).map((plot) => (
    <g key={plot.group} className={cn('erd-plot', group === plot.group && 'is-open')} onPointerEnter={() => onPoint(plot.group)} onPointerLeave={() => onPoint(null)}>
      {(Array.isArray(plot.boxes) ? plot.boxes : []).map((box) => { const placed = positions.get(box.id) ?? sheet.at.get(box.id); return placed ? <Box key={box.id} box={placed} state={stateOf(box.id)} onOpen={group || found ? onOpen : () => onGroup(plot.group)} onDragStart={onDragStart} onDragMove={onDragMove} onDragEnd={onDragEnd} /> : null; })}
    </g>
  ));
});

/** A-985: every table of the real database on one sheet, a plot for each module. A chosen table opens with all its neighbours. */
export function TableMap({ data, needle, group, table: tableId, onGroup, onTable }) {
  const schema = useMemo(() => ({ ...data, groups: Array.isArray(data?.groups) ? data.groups : [], tables: Array.isArray(data?.tables) ? data.tables.map((item) => ({ ...item, columns: Array.isArray(item.columns) ? item.columns : [] })) : [], links: Array.isArray(data?.links) ? data.links : [] }), [data]);
  const { tables, links } = schema; const [pointed, setPointed] = useState(null); const [positions, setPositions] = useState(new Map()); const printing = usePrinting();
  const drag = useRef(null); const suppressClick = useRef(false);
  const sheet = useMemo(() => drawAll(schema), [schema]);
  const placed = useMemo(() => positions.size ? positions : new Map([...sheet.at].map(([id, box]) => [id, { x: box.x, y: box.y }])), [positions, sheet]);
  const table = tables.find((item) => item.id === tableId);
  const found = useMemo(() => (needle ? new Set(tables.filter((item) => `${item.id} ${item.id.replaceAll('_', ' ')} ${item.text} ${item.columns.map((column) => column.name).join(' ')}`.toLowerCase().includes(needle)).map((item) => item.id)) : null), [tables, needle]);
  const plot = sheet.plots.find((item) => item.group === group);
  const focus = useMemo(() => (plot ? { x: plot.x, y: plot.y, w: plot.w, h: plot.h } : null), [plot]);
  const open = useCallback((id) => { if (!suppressClick.current) onTable(id); }, [onTable]);
  const crossLinks = useMemo(() => {
    const boxes = new Map([...sheet.at].map(([id, box]) => [id, { ...box, ...(placed.get(id) ?? {}) }]));
    return links.map((link) => {
      const from = boxes.get(link.from); const to = boxes.get(link.to);
      if (!from || !to) return null;
      const row = from.rows.findIndex((item) => item.column === link.column);
      const targetRow = { ...to, row: Math.max(0, to.rows.findIndex((item) => item.key === 'primary')) };
      return { ...link, path: relationshipPath({ ...from, row }, targetRow) };
    }).filter(Boolean);
  }, [links, placed, sheet]);

  const onDragStart = useCallback((event, id) => {
    event.stopPropagation();
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = { id, x: event.clientX, y: event.clientY, origin: placed.get(id) ?? sheet.at.get(id), moved: false };
  }, [placed, sheet]);
  const onDragMove = useCallback((event) => {
    const active = drag.current;
    if (!active) return;
    event.stopPropagation();
    const dx = event.clientX - active.x; const dy = event.clientY - active.y;
    if (!active.moved && Math.hypot(dx, dy) < 4) return;
    active.moved = true; suppressClick.current = true;
    const scale = event.currentTarget.closest('svg')?.getScreenCTM()?.a || 1;
    setPositions((current) => new Map(current).set(active.id, { x: active.origin.x + dx / scale, y: active.origin.y + dy / scale }));
  }, []);
  const onDragEnd = useCallback((event) => {
    event.stopPropagation();
    if (drag.current?.moved) setTimeout(() => { suppressClick.current = false; }, 0);
    drag.current = null;
  }, []);

  const overlay = (view) => {
    if (view.k >= 0.42 || group || found) return null;
    return (Array.isArray(sheet?.plots) ? sheet.plots : []).map((item) => (
      <button key={item.group} type="button" className={cn('erd-sign', item.group === pointed && 'is-here')} style={{ left: view.x + (item.x + 24) * view.k, top: view.y + item.y * view.k + 3 }} onClick={() => onGroup(item.group)} onPointerEnter={() => setPointed(item.group)}><b>{item.group}</b> {item.boxes.length}</button>
    ));
  };

  return (
    <>
      <section className="manual-scene manual-database manual-screen-only" aria-label="Database relationships">
        <Board width={sheet.width} height={sheet.height} focus={focus} inset={found && !table ? besideList : undefined} edge={group ? OPEN : EDGE} far={0.42} least={0.8} most={1.1} phone={0.19} label="All tables of the database, a plot for each module" overlay={overlay}>
          <Sheet sheet={sheet} group={group} table={tableId} found={found} onOpen={open} onGroup={onGroup} onPoint={setPointed} positions={placed} onDragStart={onDragStart} onDragMove={onDragMove} onDragEnd={onDragEnd} />
          <g className="erd-cross-links" aria-hidden="true">
            {crossLinks.map((link) => <path key={`${link.from}.${link.column}.${link.to}`} className={cn((tableId === link.from || tableId === link.to || found?.has(link.from) || found?.has(link.to)) ? 'is-active' : '')} d={link.path} />)}
          </g>
        </Board>
        <div className="manual-database-legend"><span><b className="is-pk">PK</b> Primary key</span><span><b className="is-fk">FK</b> Foreign key</span><span><i className="is-solid" /> Database link</span><span><i className="is-dashed" /> Application join</span></div>
        {group && !table && <button type="button" className="manual-back" onClick={() => onGroup(null)}><ArrowLeft className="size-4" aria-hidden="true" />All modules</button>}
        {found && !table && (
          <ul className="manual-found" aria-label="Matching tables">
            {[...found].slice(0, 9).map((id) => <li key={id}><button type="button" onClick={() => open(id)}><b>{id}</b><span>{tables.find((item) => item.id === id).text}</span></button></li>)}
            {found.size > 9 && <li>and {found.size - 9} more</li>}{!found.size && <li>No table matches. Try another word.</li>}
          </ul>
        )}
      </section>

      {printing && (
        <div className="manual-print-only">
          {schema.groups.filter((name) => !group || name === group).map((name) => {
            const mine = tables.filter((item) => item.group === name); const drawing = drawModule(mine, links, 1);
            return (
              <section key={name} className="manual-sheet">
                <h2>{name}</h2>
                <svg viewBox={`-14 -6 ${drawing.width + 28} ${drawing.height + 12}`} className="manual-print-drawing" style={{ maxWidth: drawing.width * 0.9 }}>{(drawing.lines ?? []).map((line) => <Line key={line.key} line={line} />)}{(drawing.boxes ?? []).map((box) => <Box key={box.id} box={box} />)}</svg>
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
