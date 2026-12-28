import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { MODULE_ICONS } from '../moduleIcons';
import { NODE, place, routeOf, track } from '../mapRoutes';
import { calm } from '../useManualUrl';

const LEG = 900; // the marker travels one connection
const REST = 2400; // and rests at a module, so its sentence can be read

/** The marker of a story: glides along the connection that leads to the current module. */
function Marker({ path, at }) {
  const dot = useRef(null);
  useEffect(() => {
    const put = (x, y) => dot.current?.setAttribute('transform', `translate(${x} ${y})`);
    if (!path || calm() || !path.getTotalLength) { put(at.x, at.y); return undefined; }
    const length = path.getTotalLength();
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const part = Math.min(1, (now - start) / LEG);
      const eased = part < 0.5 ? 2 * part * part : 1 - ((-2 * part + 2) ** 2) / 2;
      const point = path.getPointAtLength(length * eased);
      put(point.x, point.y);
      if (part < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [path, at.x, at.y]);
  return <g ref={dot} className="map-marker"><circle r="10" /><circle r="4" /></g>;
}

function Node({ node, state, to, onPoint }) {
  const { x, y } = place(node);
  const Icon = MODULE_ICONS[node.group];
  const body = (
    <g className={cn('map-node', state)} transform={`translate(${x} ${y})`} onPointerEnter={() => onPoint(node.id)} onPointerLeave={() => onPoint(null)}>
      <rect width={NODE.w} height={NODE.h} rx="12" />
      <Icon x="14" y="13" width="18" height="18" aria-hidden="true" />
      <text x="41" y="27.5" className="map-title">{node.title}</text>
      <text x="14" y="51" className="map-note">{node.note}</text>
    </g>
  );
  return to ? <Link to={to} aria-label={`${node.title}: open its line`} onFocus={() => onPoint(node.id)} onBlur={() => onPoint(null)}>{body}</Link> : body;
}

/** A-982: the 14 modules on one dark map. Pointing lights the connections; a story walks along them. */
export function SystemMap({ map, story, canNavigate, onStory }) {
  const [pointed, setPointed] = useState(null);
  const [step, setStep] = useState(0);
  const paths = useRef({});
  const drawing = useRef(null);
  const routes = useMemo(() => map.edges.map((edge) => ({ ...edge, key: `${edge.from}-${edge.to}`, ...routeOf(edge, map.nodes, map.edges) })), [map]);
  const steps = story?.steps ?? [];
  const last = steps.length - 1;
  const storyId = story?.id;

  useEffect(() => { setStep(calm() ? Math.max(last, 0) : 0); }, [storyId, last]);
  useEffect(() => {
    if (!storyId || step >= last || calm()) return undefined;
    const timer = setTimeout(() => setStep(step + 1), REST + (step ? LEG : 0));
    return () => clearTimeout(timer);
  }, [storyId, step, last]);

  const walked = steps.slice(0, step + 1).map((item) => item.node);
  const legs = walked.slice(1).map((id, i) => `${walked[i]}-${id}`);
  const lit = (edge) => (story && !pointed ? legs.includes(edge.key) : pointed === edge.from || pointed === edge.to);
  const near = new Set(routes.filter(lit).flatMap((edge) => [edge.from, edge.to]));
  const stateOf = (id) => {
    if (pointed) return id === pointed ? 'is-here' : near.has(id) ? 'is-near' : 'is-far';
    if (!story) return '';
    return walked.at(-1) === id ? 'is-here' : walked.includes(id) ? 'is-near' : 'is-far';
  };
  const here = map.nodes.find((node) => node.id === walked.at(-1));
  const spot = here && place(here);
  const middle = spot ? (spot.x + NODE.w / 2) / 1200 : null;

  // On a small screen the map is wider than the page: follow the story.
  useEffect(() => {
    const box = drawing.current;
    if (middle !== null) box.scrollTo?.({ left: middle * box.scrollWidth - box.clientWidth / 2, behavior: calm() ? 'auto' : 'smooth' });
  }, [middle]);

  return (
    <div className="manual-map">
      <div ref={drawing} className="manual-map-drawing">
        <svg viewBox="-14 -14 1228 496" role="group" aria-label="How the modules connect">
          {[...routes].sort((a, b) => lit(a) - lit(b)).map((edge) => (
            <path key={edge.key} ref={(node) => { paths.current[edge.key] = node; }} d={track(edge.points)} className={cn('map-edge', edge.dashed && 'map-edge-dashed', lit(edge) && 'is-lit')} />
          ))}
          {map.nodes.map((node) => <Node key={node.id} node={node} state={stateOf(node.id)} onPoint={setPointed} to={canNavigate ? `/admin/manual/modules-flows?${new URLSearchParams({ module: node.group })}` : null} />)}
          {routes.filter(lit).map((edge) => {
            const wide = edge.label.length * 6.6 + 14;
            return <g key={edge.key} className="map-label" transform={`translate(${edge.spot[0]} ${edge.spot[1]})`}><rect x={-wide / 2} y="-11" width={wide} height="22" rx="11" /><text textAnchor="middle" y="4">{edge.label}</text></g>;
          })}
          {story && !pointed && spot && <Marker key={storyId} path={paths.current[legs.at(-1)]} at={{ x: spot.x + NODE.w / 2, y: spot.y }} />}
        </svg>
      </div>

      <div className="manual-stories manual-screen-only">
        <h2>Follow</h2>
        {map.stories.map((item) => (
          <button key={item.id} type="button" aria-pressed={item.id === storyId} onClick={() => onStory(item.id === storyId ? null : item.id)}>{item.title}</button>
        ))}
      </div>
      {story && (
        <div className="manual-tale manual-screen-only">
          <ol aria-live="polite">
            {steps.map((item, n) => (
              <li key={item.node} className={cn(n === step && 'is-here', n > step && 'is-far')}>
                <button type="button" onClick={() => setStep(n)}>{map.nodes.find((node) => node.id === item.node).title}</button>
                {n === step && <p>{item.text}</p>}
              </li>
            ))}
          </ol>
          {step === last && <button type="button" className="manual-again" onClick={() => setStep(0)}><RotateCcw className="size-3.5" aria-hidden="true" />Again</button>}
        </div>
      )}
    </div>
  );
}
