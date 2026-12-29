import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { blockOf, lift, roadOf } from '../sitePlan';
import { track } from '../tracks';
import { calm } from '../useManualUrl';
import { Traveller } from './Traveller';

const LEG = 1000; // the walker needs this long for one road
const REST = 2500; // and rests at a building, so its sentence can be read
const VIEW = { x: -560, y: -84, w: 1290, h: 566 };

function Block({ node, block, state, to, onPoint }) {
  const point = { onPointerEnter: () => onPoint(node.id), onPointerLeave: () => onPoint(null) }; const [x, y] = block.top; const wide = node.title.length * 8.6 + 22;
  const body = (
    <g className={cn('plan-block', state)} {...point}>
      <polygon className="plan-left" points={block.left} /><polygon className="plan-right" points={block.right} />
      {block.windows.map((points) => <polygon key={points} className="plan-window" points={points} />)}
      <polygon className="plan-roof" points={block.roof} />
      <g className="plan-name" transform={`translate(${x} ${y})`}><path d="M0 0V-20" /><rect x={-wide / 2} y="-43" width={wide} height="25" rx="4" /><text textAnchor="middle" y="-26">{node.title}</text></g>
    </g>
  );
  return to ? <Link to={to} aria-label={`${node.title}, ${node.note}`} onFocus={() => onPoint(node.id)} onBlur={() => onPoint(null)}>{body}</Link> : body;
}

/** A-982: the campus from above. Roads join the modules; pointing lights them and a story walks along them. */
export function SitePlan({ map, story, canNavigate, onStory }) {
  const [pointed, setPointed] = useState(null); const [step, setStep] = useState(0); const [playing, setPlaying] = useState(true);
  const paths = useRef({}); const drawing = useRef(null);
  const blocks = useMemo(() => Object.fromEntries(map.nodes.map((node) => [node.id, blockOf(node)])), [map]);
  const order = useMemo(() => [...map.nodes].sort((a, b) => a.column + a.row - b.column - b.row), [map]);
  const roads = useMemo(() => map.edges.map((edge) => { const road = roadOf(edge, map.nodes, map.edges); return { ...edge, key: `${edge.from}-${edge.to}`, d: track(road.points.map(([x, y]) => lift(x, y)), 9), spot: lift(...road.spot) }; }), [map]);
  const steps = story?.steps ?? []; const last = steps.length - 1; const storyId = story?.id;

  useEffect(() => { setStep(calm() ? Math.max(last, 0) : 0); setPlaying(true); }, [storyId, last]);
  useEffect(() => {
    if (!storyId || !playing || step >= last || calm()) return undefined;
    const timer = setTimeout(() => setStep(step + 1), REST + (step ? LEG : 0));
    return () => clearTimeout(timer);
  }, [storyId, step, last, playing]);

  const walked = steps.slice(0, step + 1).map((item) => item.node); const legs = walked.slice(1).map((id, i) => `${walked[i]}-${id}`);
  const lit = (road) => (pointed ? pointed === road.from || pointed === road.to : legs.includes(road.key));
  const near = new Set(roads.filter(lit).flatMap((road) => [road.from, road.to]));
  const stateOf = (id) => {
    if (pointed) return id === pointed ? 'is-here' : near.has(id) ? 'is-near' : 'is-far';
    if (!story) return '';
    return walked.at(-1) === id ? 'is-here' : walked.includes(id) ? 'is-near' : 'is-far';
  };
  const here = walked.at(-1); const middle = here ? (blocks[here].top[0] - VIEW.x) / VIEW.w : null;
  // On a small screen the plan is wider than the page: follow the story.
  useEffect(() => { const box = drawing.current; if (middle !== null) box.scrollTo?.({ left: middle * box.scrollWidth - box.clientWidth / 2, behavior: calm() ? 'auto' : 'smooth' }); }, [middle]);
  const shown = map.nodes.find((node) => node.id === pointed);

  return (
    <section className="manual-scene manual-plan" aria-label="Site plan">
      <div ref={drawing} className="manual-plan-drawing">
        <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} role="group" aria-label="How the modules connect">
          {order.map((node) => <polygon key={node.id} className="plan-lawn" points={blocks[node.id].lawn} />)}
          {roads.map((road) => <path key={road.key} className="plan-road" d={road.d} />)}
          {roads.map((road) => <path key={road.key} ref={(node) => { paths.current[road.key] = node; }} d={road.d} className={cn('plan-lane', road.dashed && 'plan-lane-dashed', lit(road) && 'is-lit')} />)}
          {order.map((node) => <Block key={node.id} node={node} block={blocks[node.id]} state={stateOf(node.id)} onPoint={setPointed} to={canNavigate ? `/admin/manual/modules-flows?${new URLSearchParams({ module: node.group })}` : null} />)}
          {roads.filter(lit).map((road) => { const wide = road.label.length * 6.8 + 16; return <g key={road.key} className="plan-sign" transform={`translate(${road.spot[0]} ${road.spot[1]})`}><rect x={-wide / 2} y="-11" width={wide} height="22" rx="4" /><text textAnchor="middle" y="4">{road.label}</text></g>; })}
          {here && !pointed && <Traveller key={storyId} path={paths.current[legs.at(-1)]} ms={LEG} at={blocks[here].door} className="plan-walker"><path d="M0 0C-4 -9 -11 -13 -11 -21A11 11 0 0 1 11 -21C11 -13 4 -9 0 0Z" /><circle cy="-21" r="4.5" /></Traveller>}
        </svg>
      </div>

      <div className="manual-tours manual-screen-only">
        <h2>Walk with</h2>
        {map.stories.map((item) => <button key={item.id} type="button" aria-pressed={item.id === storyId} onClick={() => onStory(item.id === storyId ? null : item.id)}>{item.title}</button>)}
      </div>
      {shown && !story && <p className="manual-caption"><b>{shown.title}</b>{shown.note}</p>}
      {story && (
        <div className="manual-tale manual-screen-only">
          <ol aria-live="polite">
            {steps.map((item, n) => (
              <li key={item.node} className={cn(n === step && 'is-here', n > step && 'is-far')}>
                <button type="button" onClick={() => { setPlaying(false); setStep(n); }}>{map.nodes.find((node) => node.id === item.node).title}</button>
                {n === step && <p>{item.text}</p>}
              </li>
            ))}
          </ol>
          {step === last && <button type="button" className="manual-again" onClick={() => { setPlaying(true); setStep(0); }}><RotateCcw className="size-3.5" aria-hidden="true" />Again</button>}
        </div>
      )}
      <div className="manual-print-only">
        <table className="manual-table"><thead><tr><th>From</th><th>To</th><th>What goes there</th></tr></thead><tbody>{map.edges.map((edge) => <tr key={`${edge.from}-${edge.to}`}><td>{map.nodes.find((node) => node.id === edge.from).title}</td><td>{map.nodes.find((node) => node.id === edge.to).title}</td><td>{edge.label}</td></tr>)}</tbody></table>
        {map.stories.map((item) => <section key={item.id}><h2>{item.title}</h2><ol className="list-decimal pl-5">{item.steps.map((stop) => <li key={stop.node}><b>{map.nodes.find((node) => node.id === stop.node).title}.</b> {stop.text}</li>)}</ol></section>)}
      </div>
    </section>
  );
}
