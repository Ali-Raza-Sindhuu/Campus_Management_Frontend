import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, GitBranch, Pencil, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Badge, Button, EmptyState, ErrorState, Skeleton } from '@/shared/ui';
import { Select } from '@/shared/ui/Field';
import { SearchInput } from '@/shared/ui/DataTable';
import { useLookupDepartments, usePrerequisiteMap } from '@/features/academic/queries';

/**
 * A-206 Prerequisite map (docs/13): courses laid out left → right by prerequisite depth, edges drawn
 * prerequisite → course. Selecting a course highlights everything it needs and everything it unlocks.
 * Edges in the same OR group (any one satisfies) are dashed.
 */
const CARD_W = 212;
const CARD_H = 58;
const COL_GAP = 76;
const ROW_GAP = 12;
const PAD = 16;
const CORE = 'Core catalogue';

/** Programme tracks are coded <DEPT>-<PROGRAMME><semester><slot> (e.g. CS-BSAI21); every other code is the core catalogue. */
const trackOf = (code) => /^[A-Z]+-([A-Z]{2,})\d\d$/.exec(code)?.[1] ?? CORE;

function layout(nodes, edges) {
  const incoming = new Map(nodes.map((node) => [node.id, []]));
  const outgoing = new Map(nodes.map((node) => [node.id, []]));
  for (const edge of edges) {
    incoming.get(edge.toId)?.push(edge);
    outgoing.get(edge.fromId)?.push(edge);
  }
  // Longest-path depth; a guard stops a bad cycle in data from looping forever.
  const depth = new Map();
  const visit = (id, trail = new Set()) => {
    if (depth.has(id)) return depth.get(id);
    if (trail.has(id)) return 0;
    trail.add(id);
    const parents = incoming.get(id) ?? [];
    const value = parents.length ? Math.max(...parents.map((edge) => visit(edge.fromId, trail) + 1)) : 0;
    trail.delete(id);
    depth.set(id, value);
    return value;
  };
  nodes.forEach((node) => visit(node.id));
  const columns = [];
  for (const node of nodes) (columns[depth.get(node.id)] ??= []).push(node);
  // Order each column by the average row of its prerequisites to keep lines short and uncrossed.
  const row = new Map();
  columns.forEach((column, index) => {
    if (index === 0) column.sort((a, b) => a.code.localeCompare(b.code));
    else {
      const score = (node) => {
        const parents = incoming.get(node.id);
        return parents.reduce((sum, edge) => sum + (row.get(edge.fromId) ?? 0), 0) / parents.length;
      };
      column.sort((a, b) => score(a) - score(b) || a.code.localeCompare(b.code));
    }
    column.forEach((node, position) => row.set(node.id, position));
  });
  const position = new Map(nodes.map((node) => [node.id, {
    x: PAD + depth.get(node.id) * (CARD_W + COL_GAP),
    y: PAD + 28 + row.get(node.id) * (CARD_H + ROW_GAP),
  }]));
  const width = PAD * 2 + columns.length * CARD_W + Math.max(0, columns.length - 1) * COL_GAP;
  const height = PAD * 2 + 28 + Math.max(...columns.map((column) => column.length)) * (CARD_H + ROW_GAP);
  return { position, columns, width, height, incoming, outgoing };
}

/** Every course reachable by walking edges in one direction from `start`. */
function reach(start, adjacency, key) {
  const seen = new Set();
  const queue = [start];
  while (queue.length) {
    const id = queue.shift();
    for (const edge of adjacency.get(id) ?? []) {
      const next = edge[key];
      if (!seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return seen;
}

function groupRequirements(edges, byId) {
  const groups = new Map();
  for (const edge of edges) (groups.get(edge.ruleGroup) ?? groups.set(edge.ruleGroup, []).get(edge.ruleGroup)).push(edge);
  return [...groups.entries()].sort(([a], [b]) => a - b).map(([group, items]) => ({ group, items: items.map((edge) => ({ ...edge, course: byId.get(edge.fromId) })) }));
}

function CoursePanel({ course, byId, graph, onSelect, onEdit, onClose }) {
  const requires = groupRequirements(graph.incoming.get(course.id) ?? [], byId);
  const unlocks = (graph.outgoing.get(course.id) ?? []).map((edge) => byId.get(edge.toId)).filter(Boolean);
  const chip = (item, extra) => (
    <button type="button" onClick={() => onSelect(item.id)} className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-ink-200 bg-white px-2 py-1 text-left text-xs transition hover:border-brand-300 hover:bg-brand-50">
      <span className="shrink-0 whitespace-nowrap font-semibold text-ink-900">{item.code}</span>
      <span className="truncate text-ink-600">{item.title}</span>
      {extra}
    </button>
  );
  return (
    <aside className="flex w-full shrink-0 flex-col gap-4 rounded-xl border border-ink-200 bg-white p-4 lg:w-80" aria-label={`${course.code} connections`}>
      <header className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-brand-700">{course.code} · {course.creditHours} cr · <span className="capitalize">{course.courseType}</span></p>
          <h3 className="text-[15px] font-semibold leading-snug text-ink-900">{course.title}</h3>
          {course.external && <p className="mt-0.5 text-xs text-ink-500">Owned by the {course.departmentCode} department</p>}
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close course panel"><X aria-hidden="true" /></Button>
      </header>
      <section>
        <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500"><ArrowLeft className="size-3.5" aria-hidden="true" />Requires</h4>
        {requires.length ? (
          <ol className="space-y-2">
            {requires.map(({ group, items }, index) => (
              <li key={group} className="space-y-1.5">
                {index > 0 && <p className="text-[11px] font-semibold uppercase text-ink-400">and</p>}
                {items.map((item, position) => (
                  <div key={item.fromId} className="space-y-1.5">
                    {position > 0 && <p className="text-[11px] font-semibold uppercase text-ink-400">or</p>}
                    {item.course && chip(item.course, item.minGrade ? <Badge className="ml-auto shrink-0">min {item.minGrade}</Badge> : null)}
                  </div>
                ))}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-[13px] text-ink-500">No prerequisites: open to any eligible student.</p>
        )}
      </section>
      <section>
        <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500"><ArrowRight className="size-3.5" aria-hidden="true" />Unlocks</h4>
        {unlocks.length ? <div className="flex flex-col gap-1.5">{unlocks.map((item) => <div key={item.id}>{chip(item)}</div>)}</div> : <p className="text-[13px] text-ink-500">Nothing depends on this course.</p>}
      </section>
      {!course.external && (
        <Button variant="secondary" size="sm" onClick={() => onEdit(course.id)} className="self-start"><Pencil aria-hidden="true" />Edit prerequisites</Button>
      )}
    </aside>
  );
}

export function PrerequisiteMap({ onEdit }) {
  const { data: departments = [] } = useLookupDepartments();
  const [department, setDepartment] = useState('CS');
  const [search, setSearch] = useState('');
  const [track, setTrack] = useState(CORE);
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const query = usePrerequisiteMap({ department, search: search || undefined });

  const tracks = useMemo(() => {
    const counts = new Map();
    for (const node of query.data?.nodes ?? []) if (!node.external) counts.set(trackOf(node.code), (counts.get(trackOf(node.code)) ?? 0) + 1);
    return [...counts.entries()].sort(([a], [b]) => (a === CORE ? -1 : b === CORE ? 1 : a.localeCompare(b)));
  }, [query.data]);
  const activeTrack = tracks.some(([name]) => name === track) ? track : tracks[0]?.[0];

  const view = useMemo(() => {
    const all = query.data ?? { nodes: [], edges: [] };
    const inTrack = new Set(all.nodes.filter((node) => !node.external && trackOf(node.code) === activeTrack).map((node) => node.id));
    // Keep prerequisites from other tracks / departments that this track's courses point to, so no chain is cut off.
    const edges = all.edges.filter((edge) => inTrack.has(edge.toId) || inTrack.has(edge.fromId));
    const linked = new Set(edges.flatMap((edge) => [edge.fromId, edge.toId]));
    const nodes = all.nodes.filter((node) => linked.has(node.id));
    const unlinked = all.nodes.filter((node) => inTrack.has(node.id) && !linked.has(node.id));
    return { nodes, edges, unlinked, byId: new Map(all.nodes.map((node) => [node.id, node])) };
  }, [query.data, activeTrack]);

  const graph = useMemo(() => layout(view.nodes, view.edges), [view]);
  const focus = hovered ?? selected;
  const lit = useMemo(() => {
    if (!focus || !graph.position.has(focus)) return null;
    return { up: reach(focus, graph.incoming, 'fromId'), down: reach(focus, graph.outgoing, 'toId') };
  }, [focus, graph]);
  const selectedCourse = selected ? view.byId.get(selected) : null;
  const stateOf = (id) => (!lit ? 'idle' : id === focus ? 'focus' : lit.up.has(id) ? 'up' : lit.down.has(id) ? 'down' : 'dim');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Department" value={department} onChange={(event) => { setDepartment(event.target.value); setSelected(null); setTrack(CORE); }} className="w-auto min-w-56">
          {departments.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
        </Select>
        <SearchInput value={search} onChange={setSearch} placeholder="Find a course…" />
        <div className="ml-auto flex flex-wrap items-center gap-3 text-xs text-ink-500" aria-hidden="true">
          <span className="flex items-center gap-1.5"><span className="h-0.5 w-5 rounded bg-ink-300" />Required</span>
          <span className="flex items-center gap-1.5"><span className="w-5 border-t-2 border-dashed border-ink-300" />Either one</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-dashed border-ink-400" />Other department</span>
        </div>
      </div>

      {tracks.length > 1 && (
        <div role="tablist" aria-label="Track" className="inline-flex flex-wrap gap-1 rounded-lg bg-ink-100 p-1">
          {tracks.map(([name, count]) => (
            <button key={name} type="button" role="tab" aria-selected={name === activeTrack} onClick={() => { setTrack(name); setSelected(null); }}
              className={cn('h-7 rounded-md px-3 text-[13px] font-medium transition', name === activeTrack ? 'bg-white text-ink-900 shadow-xs' : 'text-ink-600 hover:text-ink-900')}>
              {name} <span className="text-ink-400">{count}</span>
            </button>
          ))}
        </div>
      )}

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : query.isPending ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : !view.nodes.length ? (
        <EmptyState icon={GitBranch} title="No prerequisite links yet" description={view.unlinked.length ? `${view.unlinked.length} courses here have no prerequisites and unlock nothing. Edit a course to add one.` : 'No courses match this department and search.'} />
      ) : (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
          <div className={cn('relative min-w-0 flex-1 overflow-auto rounded-xl border border-ink-200 bg-ink-25 transition-opacity', query.isFetching && 'opacity-60')} style={{ maxHeight: 'min(72vh, 760px)' }}>
            <div className="relative" style={{ width: graph.width, height: graph.height }}>
              {graph.columns.map((column, index) => (
                <p key={index} className="absolute text-[11px] font-semibold uppercase tracking-wide text-ink-500" style={{ left: PAD + index * (CARD_W + COL_GAP), top: PAD }}>
                  {index === 0 ? 'Entry courses' : `Step ${index + 1}`} <span className="font-normal text-ink-400">· {column.length}</span>
                </p>
              ))}
              <svg className="pointer-events-none absolute inset-0" width={graph.width} height={graph.height} aria-hidden="true">
                {view.edges.map((edge) => {
                  const from = graph.position.get(edge.fromId);
                  const to = graph.position.get(edge.toId);
                  if (!from || !to) return null;
                  const x1 = from.x + CARD_W; const y1 = from.y + CARD_H / 2;
                  const x2 = to.x; const y2 = to.y + CARD_H / 2;
                  const bend = Math.max(30, (x2 - x1) / 2);
                  const onPath = lit && (edge.toId === focus || lit.up.has(edge.toId)) && (edge.fromId === focus || lit.up.has(edge.fromId))
                    || lit && (edge.fromId === focus || lit.down.has(edge.fromId)) && (edge.toId === focus || lit.down.has(edge.toId));
                  const alternative = (graph.incoming.get(edge.toId) ?? []).filter((other) => other.ruleGroup === edge.ruleGroup).length > 1;
                  return (
                    <path key={`${edge.fromId}-${edge.toId}`} d={`M${x1},${y1} C${x1 + bend},${y1} ${x2 - bend},${y2} ${x2},${y2}`} fill="none"
                      stroke={onPath ? 'var(--color-brand-600)' : 'var(--color-ink-300)'} strokeWidth={onPath ? 2 : 1.25} strokeDasharray={alternative ? '5 4' : undefined}
                      opacity={lit && !onPath ? 0.25 : 1} className="transition-[stroke,opacity] duration-200" />
                  );
                })}
              </svg>
              {view.nodes.map((node) => {
                const point = graph.position.get(node.id);
                const state = stateOf(node.id);
                return (
                  <button key={node.id} type="button" onClick={() => setSelected(node.id === selected ? null : node.id)} onMouseEnter={() => setHovered(node.id)} onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(node.id)} onBlur={() => setHovered(null)} aria-pressed={node.id === selected}
                    className={cn('absolute flex flex-col justify-center rounded-lg border bg-white px-3 text-left transition duration-200 focus-visible:shadow-focus focus-visible:outline-none',
                      node.external ? 'border-dashed border-ink-300' : 'border-ink-200',
                      state === 'focus' && 'border-brand-600 bg-brand-50 shadow-sm ring-1 ring-brand-600',
                      state === 'up' && 'border-brand-300 bg-brand-50/60',
                      state === 'down' && 'border-ink-400',
                      state === 'dim' && 'opacity-35',
                      state === 'idle' && 'hover:border-ink-300 hover:shadow-xs')}
                    style={{ left: point.x, top: point.y, width: CARD_W, height: CARD_H }}>
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-900">
                      {node.code}
                      {node.external && <span className="rounded bg-ink-100 px-1 text-[10px] font-medium text-ink-600">{node.departmentCode}</span>}
                      <span className="ml-auto font-normal text-ink-400">{node.creditHours} cr</span>
                    </span>
                    <span className="truncate text-[12.5px] text-ink-600">{node.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
          {selectedCourse ? (
            <CoursePanel course={selectedCourse} byId={view.byId} graph={graph} onSelect={setSelected} onEdit={onEdit} onClose={() => setSelected(null)} />
          ) : (
            <aside className="w-full shrink-0 rounded-xl border border-dashed border-ink-300 p-4 text-[13px] text-ink-500 lg:w-80">
              <p className="font-medium text-ink-700">How to read the map</p>
              <p className="mt-1">Courses on the left must be passed before the ones they connect to on the right. Hover a course to trace its chain; click it to see what it requires and unlocks.</p>
              <p className="mt-3">{view.nodes.length} linked courses · {view.edges.length} prerequisite links{view.unlinked.length ? ` · ${view.unlinked.length} standalone` : ''}</p>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
