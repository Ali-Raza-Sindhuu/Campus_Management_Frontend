import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { CARD, systemPlan } from '../systemPlan';
import { track } from '../tracks';
import { Art, ArtShapes } from './Art';

const flowsOf = (node) => `/admin/manual/modules-flows?module=${encodeURIComponent(node.group)}`;

/** A-982: the modules as cards and what moves between them. A journey lights its road; a card under the pointer lights its own. */
export function SystemFlow({ map, story, onStory, canNavigate }) {
  const plan = useMemo(() => systemPlan(map), [map]); const [pointed, setPointed] = useState(null); const [at, setAt] = useState(0);
  useEffect(() => { setAt(0); }, [story?.id]);
  const order = story?.steps.map((step) => step.node) ?? []; const step = story?.steps[Math.min(at, order.length - 1)];
  const road = new Set(order.slice(1).map((id, n) => `${order[n]}-${id}`));
  const lit = (edge) => (story ? road.has(edge.key) : pointed && (edge.from === pointed || edge.to === pointed));
  const near = new Set(story ? order : pointed ? [pointed, ...plan.edges.filter(lit).flatMap((edge) => [edge.from, edge.to])] : []);
  const quiet = Boolean(story || pointed); const name = (id) => plan.boxes[id]?.title;
  const card = (box) => {
    const n = order.indexOf(box.id);
    return (
      <g className={cn('system-card', quiet && !near.has(box.id) && 'is-quiet', near.has(box.id) && 'is-near', step?.node === box.id && 'is-here')} transform={`translate(${box.x} ${box.y})`} onPointerEnter={() => setPointed(box.id)} onPointerLeave={() => setPointed(null)} onFocus={() => setPointed(box.id)} onBlur={() => setPointed(null)}>
        <rect width={CARD.w} height={CARD.h} rx="10" />
        <svg x={(CARD.w - 98) / 2} y="8" width="98" height={98 * (80 / 120)} viewBox="0 0 120 80"><ArtShapes name={box.group} /></svg>
        <text className="system-title" x={CARD.w / 2} y="92" textAnchor="middle">{box.title}</text>
        <text className="system-note" x={CARD.w / 2} y="109" textAnchor="middle">{box.note}</text>
        {n >= 0 && <><circle r="13" /><text className="system-number" y="4.5" textAnchor="middle">{n + 1}</text></>}
      </g>
    );
  };
  return (
    <div className="system-flow">
      <div className="system-journeys" role="group" aria-label="Journeys">
        <button type="button" aria-pressed={!story} onClick={() => onStory(null)}>Whole map</button>
        {map.stories.map((item) => <button key={item.id} type="button" aria-pressed={item.id === story?.id} onClick={() => onStory(item.id)}>{item.title}</button>)}
      </div>
      {story && (
        <div className="system-step">
          <button type="button" className="manual-control" aria-label="Previous step" title="Previous step" disabled={at === 0} onClick={() => setAt(at - 1)}><ChevronLeft className="size-4" aria-hidden="true" /></button>
          <p aria-live="polite"><i>{at + 1}</i><b>{name(step.node)}</b> {step.text}</p>
          <button type="button" className="manual-control" aria-label="Next step" title="Next step" disabled={at >= order.length - 1} onClick={() => setAt(at + 1)}><ChevronRight className="size-4" aria-hidden="true" /></button>
        </div>
      )}
      <div className="system-map">
        <svg viewBox={`-10 -10 ${plan.width + 20} ${plan.height + 20}`} role="group" aria-label="The modules and what moves between them">
          <defs>{['', '-lit'].map((kind) => <marker key={kind} id={`system-arrow${kind}`} className={`system-arrow${kind}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10Z" /></marker>)}</defs>
          {[...plan.edges].sort((a, b) => Boolean(lit(a)) - Boolean(lit(b))).map((edge) => (
            <g key={edge.key} className={cn('system-road', lit(edge) ? 'is-lit' : quiet && 'is-quiet')}>
              <path className="system-gap" d={track(edge.points, 7)} /><path d={track(edge.points, 7)} markerEnd={`url(#system-arrow${lit(edge) ? '-lit' : ''})`} />
              <text x={edge.spot.x} y={edge.spot.y} textAnchor={edge.spot.align}>{edge.label}</text>
            </g>
          ))}
          {Object.values(plan.boxes).map((box) => (canNavigate
            ? <Link key={box.id} to={flowsOf(box)} aria-label={`${box.title}: open its flows`}>{card(box)}</Link>
            : <g key={box.id}>{card(box)}</g>))}
        </svg>
      </div>
      <div className="system-support">
        {plan.support.map((node) => { const body = <><Art name={node.group} /><span><b>{node.title}</b>{node.note}</span></>; return canNavigate ? <Link key={node.id} to={flowsOf(node)}>{body}</Link> : <div key={node.id}>{body}</div>; })}
      </div>
    </div>
  );
}
