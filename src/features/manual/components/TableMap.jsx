import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { ArrowLeft, KeyRound, Link2, RotateCcw, X } from 'lucide-react';
import { SegmentedControl } from '@/shared/ui/SegmentedControl';
import { cn } from '@/shared/lib/cn';
import { plural } from '@/shared/lib/format';
import { BOX, drawAll } from '../erd';
import { track } from '../tracks';
import { Art } from './Art';
import { Board } from './Board';

const EDGE = { left: 52, right: 0, bottom: 0 }; const FAR = 0.42;
const beside = (width) => (width >= 760 ? 316 : 0); // the panel stands at the right of a wide stage
const MARK = { primary: 'PK', link: 'FK', unique: 'UQ' };

/** From the column of one table to the head of another one, on the sides that face each other. */
function roadOf(from, row, to) {
  const right = from.x < to.x; const start = [from.x + (right ? BOX.w : 0), from.y + BOX.head + (Math.max(0, row) + 0.5) * BOX.row]; const end = [to.x + (right ? 0 : BOX.w), to.y + BOX.head / 2];
  if (Math.abs(from.x - to.x) < BOX.w) { const lane = Math.max(from.x, to.x) + BOX.w + 22; return [[from.x + BOX.w, start[1]], [lane, start[1]], [lane, end[1]], [to.x + BOX.w, end[1]]]; }
  const lane = (start[0] + end[0]) / 2; return [start, [lane, start[1]], [lane, end[1]], end];
}

const Box = memo(function Box({ box, x, y, state, links, onOpen, onGrab }) {
  return (
    <g className={cn('erd-table', state)} transform={`translate(${x} ${y})`} onPointerDown={(event) => onGrab(event, box.id)} onClick={() => onOpen(box.id)}>
      <rect className="erd-body" width={BOX.w} height={box.h} rx="4" />
      <path className="erd-head" d={`M0 ${BOX.head}V4A4 4 0 0 1 4 0H${BOX.w - 4}A4 4 0 0 1 ${BOX.w} 4V${BOX.head}Z`} />
      <g className="erd-words">
        <text className="erd-name" x="10" y="20" style={box.id.length > 27 ? { fontSize: (13 * 27) / box.id.length } : undefined}>{box.id}</text>
        {box.rows.map((row, n) => (
          <g key={row.column} className={cn('erd-column', links?.has(row.column) && 'is-used')} transform={`translate(0 ${BOX.head + n * BOX.row})`}>
            {row.key && <text className="erd-key" x="8" y="14">{MARK[row.key]}</text>}
            <text x="30" y="14">{row.column}</text>
          </g>
        ))}
      </g>
    </g>
  );
});

function Panel({ data, table, onTable }) {
  const points = data.links.filter((link) => link.from === table.id); const users = data.links.filter((link) => link.to === table.id && link.from !== table.id);
  const line = (link, id) => <li key={`${link.from}.${link.column}`}><button type="button" disabled={id === table.id} onClick={() => onTable(id)}><b>{id === table.id ? 'itself' : id}</b><span>{link.column}</span></button></li>;
  return (
    <aside className="erd-panel" aria-label={table.id}>
      <header><div><p>{table.group}</p><h2>{table.id}</h2></div><button type="button" className="manual-control" aria-label="Close" title="Close" onClick={() => onTable(null)}><X className="size-4" aria-hidden="true" /></button></header>
      <div tabIndex={0} aria-label="About this table" key={table.id}>
        <p>{table.text}</p>
        <h3>{points.length ? `Points to ${points.length}` : 'Points to no other table'}</h3>{points.length > 0 && <ul>{points.map((link) => line(link, link.to))}</ul>}
        <h3>{users.length ? `Used by ${users.length}` : 'Used by no other table'}</h3>{users.length > 0 && <ul>{users.map((link) => line(link, link.from))}</ul>}
        <h3>{plural(table.columns.length, 'column')}</h3>
        <ul className="erd-columns">{table.columns.map((column) => <li key={column.name}>{column.key === 'primary' ? <KeyRound aria-label="Key" /> : column.key === 'link' ? <Link2 aria-label="Link" /> : <i />}<b>{column.name}</b><span>{column.type}</span></li>)}</ul>
      </div>
    </aside>
  );
}

/** The whole sheet small, with the part on the stage. A click moves the stage there. */
function MiniMap({ sheet, view, size, move }) {
  const go = (event) => { const box = event.currentTarget.getBoundingClientRect(); move(((event.clientX - box.left) / box.width) * sheet.width, ((event.clientY - box.top) / box.height) * sheet.height); };
  return (
    <svg className="erd-mini" viewBox={`0 0 ${sheet.width} ${sheet.height}`} style={{ aspectRatio: `${sheet.width} / ${sheet.height}` }} aria-hidden="true" onPointerDown={(event) => { event.currentTarget.setPointerCapture?.(event.pointerId); go(event); }} onPointerMove={(event) => { if (event.buttons) go(event); }}>
      {sheet.plots.map((plot) => <rect key={plot.group} x={plot.x} y={plot.y} width={plot.w} height={plot.h} />)}
      <rect className="erd-mini-view" x={-view.x / view.k} y={-view.y / view.k} width={size.w / view.k} height={size.h / view.k} />
    </svg>
  );
}

/** A-985: every table of the real database on one sheet, a field for each module. A chosen table lights its links and tells about itself. */
export function TableMap({ data, needle, group, table: tableId, onGroup, onTable }) {
  const [every, setEvery] = useState(false); const [moved, setMoved] = useState(() => new Map()); const [pointed, setPointed] = useState(null); const drag = useRef(null); const dragged = useRef(false);
  const shown = useMemo(() => (every ? data : { ...data, tables: data.tables.map((table) => ({ ...table, columns: table.columns.filter((column) => column.key === 'primary' || column.key === 'link') })) }), [data, every]);
  const sheet = useMemo(() => drawAll(shown), [shown]);
  const table = data.tables.find((item) => item.id === tableId);
  const found = useMemo(() => (needle ? data.tables.filter((item) => `${item.id} ${item.id.replaceAll('_', ' ')} ${item.text} ${item.columns.map((column) => column.name).join(' ')}`.toLowerCase().includes(needle)) : null), [data, needle]);
  const hits = useMemo(() => found && new Set(found.map((item) => item.id)), [found]);
  const placeOf = useCallback((id) => { const box = sheet.at.get(id); return box && { ...box, ...moved.get(id) }; }, [sheet, moved]);

  const mine = useMemo(() => (table ? data.links.filter((link) => link.from === table.id || link.to === table.id) : []), [data, table]);
  const near = useMemo(() => new Set(mine.flatMap((link) => [link.from, link.to])), [mine]);
  const used = useMemo(() => { const all = new Map(); for (const link of mine) all.set(link.from, new Set([...(all.get(link.from) ?? []), link.column])); return all; }, [mine]);
  const inner = useMemo(() => sheet.plots.flatMap((plot) => plot.lines.map((line) => ({ ...line, points: line.points.map(([x, y]) => [x + plot.x + (sheet.at.get(plot.boxes[0].id).x - plot.x - plot.boxes[0].x), y + sheet.at.get(plot.boxes[0].id).y - plot.boxes[0].y]) }))), [sheet]);
  const free = (link) => { const from = placeOf(link.from); const to = placeOf(link.to); return from && to ? roadOf(from, from.rows.findIndex((row) => row.column === link.column), to) : null; };

  const area = table ? sheet.at.get(table.id) : null; const plot = sheet.plots.find((item) => item.group === (table?.group ?? group));
  const focus = useMemo(() => (area ? { x: area.x - 150, y: area.y - 90, w: BOX.w + 300, h: Math.max(area.h, 160) + 180 } : plot ? { x: plot.x, y: plot.y, w: plot.w, h: plot.h } : null), [area, plot]);
  const open = useCallback((id) => { if (!dragged.current) onTable(id); }, [onTable]);
  const onGrab = useCallback((event, id) => {
    if (event.button !== 0) return;
    event.stopPropagation(); const from = placeOf(id); const scale = event.currentTarget.getScreenCTM()?.a || 1; const start = { x: event.clientX, y: event.clientY }; dragged.current = false;
    const go = (at) => { const dx = at.clientX - start.x; const dy = at.clientY - start.y; if (!dragged.current && Math.hypot(dx, dy) < 5) return; dragged.current = true; setMoved((old) => new Map(old).set(id, { x: from.x + dx / scale, y: from.y + dy / scale })); };
    const end = () => { window.removeEventListener('pointermove', go); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); drag.current = null; setTimeout(() => { dragged.current = false; }, 0); };
    drag.current?.(); drag.current = end; window.addEventListener('pointermove', go); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  }, [placeOf]);

  const stateOf = (id) => { if (table) return id === table.id ? 'is-here' : near.has(id) ? 'is-near' : 'is-quiet'; return hits ? (hits.has(id) ? 'is-near' : 'is-quiet') : ''; };
  const quietLines = Boolean(table || hits);
  const overlay = (view, size, move) => (
    <>
      {view.k < FAR && !table && !hits && sheet.plots.map((item) => (
        <button key={item.group} type="button" className={cn('erd-sign', item.w * view.k < 175 && 'is-small')} style={{ left: view.x + (item.x + item.w / 2) * view.k, top: view.y + (item.y + item.h / 2) * view.k }} onClick={() => onGroup(item.group)} onPointerEnter={() => setPointed(item.group)} onPointerLeave={() => setPointed(null)}>
          <Art name={item.group} /><b>{item.group}</b><span>{item.boxes.length}</span>
        </button>
      ))}
      {size.w > 700 && (sheet.width * view.k > size.w * 1.1 || sheet.height * view.k > size.h * 1.1) && <MiniMap sheet={sheet} view={view} size={size} move={move} />}
    </>
  );
  const panel = Boolean(table || found);
  return (
    <section className={cn('manual-scene erd-stage', panel && 'has-panel')} aria-label="Database tables">
      <Board width={sheet.width} height={sheet.height} focus={focus} inset={panel ? beside : undefined} edge={EDGE} far={FAR} least={table ? 0.85 : 0.5} most={table ? 1 : 1.1} phone={0.19} label="All tables of the database, a field for each module" overlay={overlay}>
        {sheet.plots.map((item) => (
          <g key={item.group} className={cn('erd-plot', item.group === pointed && 'is-here')} onClick={() => { if (!table && !group) onGroup(item.group); }}>
            <rect className="erd-ground" x={item.x} y={item.y} width={item.w} height={item.h} rx="18" /><text className="erd-title" x={item.x + 44} y={item.y + 96}>{item.group}</text>
          </g>
        ))}
        <g className={cn('erd-lines', quietLines && 'is-quiet')} aria-hidden="true">
          {inner.map((line) => { const points = moved.has(line.from) || moved.has(line.to) ? free(line) : line.points; return <path key={line.key} strokeDasharray={line.soft ? '6 5' : undefined} d={track(points, 7)} />; })}
        </g>
        {mine.map((link) => { const points = link.from === link.to ? null : free(link); return points && <path key={`${link.from}.${link.column}`} className={cn('erd-lit', link.from === table.id && 'is-out')} strokeDasharray={link.soft ? '6 5' : undefined} d={track(points, 7)} aria-hidden="true" />; })}
        {[...sheet.at.keys()].map((id) => { const box = sheet.at.get(id); const at = moved.get(id) ?? box; return <Box key={id} box={box} x={at.x} y={at.y} state={stateOf(id)} links={used.get(id)} onOpen={open} onGrab={onGrab} />; })}
      </Board>
      {(group || table) && !found && <button type="button" className="manual-back erd-back" onClick={() => onGroup(null)}><ArrowLeft className="size-4" aria-hidden="true" />All modules</button>}
      {table && <Panel data={data} table={table} onTable={onTable} />}
      {found && !table && (
        <aside className="erd-panel" aria-label="Matching tables"><header><h2>{found.length ? plural(found.length, 'table') : 'No table matches'}</h2></header>
          <div tabIndex={0} aria-label="Results"><ul>{found.slice(0, 40).map((item) => <li key={item.id}><button type="button" onClick={() => onTable(item.id)}><b>{item.id}</b><span>{item.text}</span></button></li>)}</ul>{found.length > 40 && <p>and {found.length - 40} more</p>}</div>
        </aside>
      )}
      <div className="erd-bar">
        <SegmentedControl size="sm" label="Columns" items={[{ value: 'keys', label: 'Keys' }, { value: 'all', label: 'All columns' }]} value={every ? 'all' : 'keys'} onChange={(value) => { setEvery(value === 'all'); setMoved(new Map()); }} />
        <span><i />Link</span><span><i className="is-soft" />Kept by the program</span>{table && <><span><i className="is-out" />Points to</span><span><i className="is-in" />Used by</span></>}
        {moved.size > 0 && <button type="button" onClick={() => setMoved(new Map())}><RotateCcw className="size-3.5" aria-hidden="true" />Put tables back</button>}
      </div>
    </section>
  );
}
