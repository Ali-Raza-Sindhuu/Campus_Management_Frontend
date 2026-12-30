import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Play, Undo2 } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/lib/cn';
import { flowOf } from '../guide';
import { track } from '../tracks';
import { guideHref } from '../useManualUrl';
import { Art } from './Art';

const STAGES = ['Prepare', 'Take action', 'Review', 'Continue'];

/** Which module and function the address asks for. Shared with the choices of the PDF. */
export function chosenFlow(data, params) {
  const asked = data.features.find((item) => item.id === params.get('feature'));
  const module = asked?.group ?? (data.modules.includes(params.get('module')) ? params.get('module') : data.modules[0]);
  const features = data.features.filter((item) => item.group === module);
  return { module, features, feature: asked ?? features[0] };
}

/** The lines are measured from the cards, so they are right at every size. On a phone the cards stand below each other without lines. */
function useLines(area, key) {
  const [lines, setLines] = useState([]);
  const measure = useCallback(() => {
    const base = area.current?.getBoundingClientRect(); if (!base?.width) return;
    const find = (name) => [...area.current.querySelectorAll(`[data-flow='${name}']`)].map((node) => { const box = node.getBoundingClientRect(); return { l: box.left - base.left, r: box.right - base.left, t: box.top - base.top, b: box.bottom - base.top, y: box.top - base.top + box.height / 2, x: box.left - base.left + box.width / 2 }; });
    const needs = find('need'); const [first, second] = find('work'); const [check] = find('check'); const next = find('next');
    if (!first || !check || first.l < (needs[0]?.r ?? 0) || check.l < first.r) { setLines([]); return; }
    const bend = (from, to, lane) => (Math.abs(from[1] - to[1]) < 1 ? [from, to] : [from, [lane, from[1]], [lane, to[1]], to]);
    const low = Math.max(second.b, check.b) + 26;
    setLines([
      ...needs.map((box) => ({ points: bend([box.r, box.y], [first.l, first.y], first.l - 18) })),
      { points: [[first.x, first.b], [first.x, second.t]] },
      { points: bend([second.r, second.y], [check.l, check.y], check.l - 18) },
      ...next.map((box) => ({ points: bend([check.r, check.y], [box.l, box.y], check.r + 18) })),
      { back: true, points: [[check.x, check.b], [check.x, low], [second.x, low], [second.x, second.b]] },
    ]);
  }, [area]);
  useLayoutEffect(measure, [measure, key]);
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return undefined;
    const eye = new ResizeObserver(measure); eye.observe(area.current); return () => eye.disconnect();
  }, [measure, area]);
  return lines;
}

/** A-983: the way of one function in four columns, with real links to what it needs and to what comes next. */
export function ModulesFlowView({ data, params, go, can }) {
  const area = useRef(null); const strip = useRef(null); const { module, features, feature } = chosenFlow(data, params);
  const flow = flowOf(data, feature); const lines = useLines(area, feature.id); const byId = Object.fromEntries(data.features.map((item) => [item.id, item]));
  const open = (id) => go({ module: byId[id].group, feature: id });
  useEffect(() => { strip.current?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }, [module]);
  const card = (item, kind, name) => {
    const body = <><b>{item.title}</b>{item.note && <span>{item.note}</span>}</>; const link = item.form && item.form !== feature.id && byId[item.form];
    return link ? <button key={item.title} type="button" data-flow={name} className={cn('flow-box', kind)} title={`Open ${link.name}`} onClick={() => open(item.form)}>{body}</button> : <div key={item.title} data-flow={name} className={cn('flow-box', kind)}>{body}</div>;
  };
  return (
    <div className="flow-page">
      <nav ref={strip} className="flow-modules" aria-label="Modules">
        {data.modules.map((name) => <button key={name} type="button" aria-current={name === module ? 'true' : undefined} onClick={() => go({ module: name, feature: null }, { replace: true })}><Art name={name} />{name}</button>)}
      </nav>
      <nav className="flow-functions" aria-label={`Functions of ${module}`}>
        {features.map((item) => <button key={item.id} type="button" aria-current={item.id === feature.id ? 'true' : undefined} onClick={() => go({ module, feature: item.id }, { replace: true })}>{item.name}</button>)}
      </nav>
      <section className="flow-sheet" aria-label={`The flow of ${feature.name}`}>
        <header>
          <div><h2>{feature.name}</h2><p>{feature.description}</p></div>
          <div className="flex flex-wrap gap-2">
            {can.live(feature) && <Button asChild variant="secondary"><Link to={feature.path}>Open page<ArrowUpRight aria-hidden="true" /></Link></Button>}
            {can.guide && <Button asChild variant="secondary"><Link to={guideHref(feature)}><BookOpen aria-hidden="true" />Guide</Link></Button>}
            <Button onClick={() => go({ form: feature.id })}><Play aria-hidden="true" />Show me</Button>
          </div>
        </header>
        <div ref={area} key={feature.id} className="flow-area">
          <svg aria-hidden="true">
            <defs>{['', '-back'].map((kind) => <marker key={kind} id={`flow-tip${kind}`} className={`flow-tip${kind}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10Z" /></marker>)}</defs>
            {lines.map((line, n) => <path key={n} className={cn(line.back && 'is-back')} d={track(line.points, 6)} markerEnd={`url(#flow-tip${line.back ? '-back' : ''})`} />)}
          </svg>
          {STAGES.map((title, n) => (
            <section key={title}>
              <h3 className={cn(n === 1 && 'is-work')}><i>{n + 1}</i>{title}</h3>
              {n === 0 && flow.needs.map((item) => card(item, 'is-need', 'need'))}
              {n === 1 && <>{card(flow.work[0], 'is-work', 'work')}<em>{flow.arrows[0]}</em>{card(flow.work[1], 'is-work', 'work')}</>}
              {n === 2 && <>{card(flow.check, 'is-check', 'check')}<p>{flow.arrows[1]}</p></>}
              {n === 3 && flow.next.map((item) => card({ title: item.title, note: item.group, form: item.id }, 'is-next', 'next'))}
            </section>
          ))}
        </div>
        <footer>
          <p><Undo2 className="size-4" aria-hidden="true" /><b>To change something</b> {flow.back}</p>
          <p><b>On this screen</b>{feature.actions?.length ? feature.actions.map((action) => <i key={action}>{action}</i>) : <i>View and search</i>}</p>
        </footer>
      </section>
    </div>
  );
}
