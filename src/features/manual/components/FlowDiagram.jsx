import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Database, Pause, Play, RotateCcw, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { resolveMediaUrl } from '@/shared/lib/media';
import { LANE, planOf, TOP, wrap } from '../flowPlan';
import { track } from '../tracks';
import { usePrinting } from '../usePresent';
import { Board } from './Board';
import { ScreenPicture } from './ScreenPicture';
import { Traveller } from './Traveller';

const PAUSE = 4600; // time to read one step
const beside = (width) => (width >= 896 ? 336 : 0);
const EDGE = { left: 116, right: 44, bottom: 0 }; const BESIDE = { left: 104, right: 0, bottom: 0 }; // room for the lane names and the zoom buttons

function Shape({ shape, number, state, onOpen }) {
  const { x, y, halfW, halfH, kind, title } = shape; const lines = wrap(title, kind === 'check' ? 11 : 14); const size = kind === 'check' ? 14 : 15.5; const gap = kind === 'check' ? 15.5 : 18;
  return (
    <g className={cn('flow-step', `flow-${kind}`, state)} transform={`translate(${x} ${y})`} role={onOpen ? 'button' : undefined} tabIndex={onOpen ? 0 : undefined} aria-label={title} aria-pressed={onOpen ? state === 'is-here' : undefined}
      onClick={onOpen} onKeyDown={onOpen && ((event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen(); } })}>
      {kind === 'check' ? <path d={`M${-halfW} 0L0 ${-halfH}L${halfW} 0L0 ${halfH}Z`} /> : <rect x={-halfW} y={-halfH} width={halfW * 2} height={halfH * 2} rx={kind === 'step' ? 5 : halfH} />}
      <text className="flow-words" textAnchor="middle" fontSize={size}>{lines.map((line, n) => <tspan key={n} x="0" y={(n - (lines.length - 1) / 2) * gap + 5}>{line}</tspan>)}</text>
      {shape.short && <><text className="flow-number" textAnchor="middle" y="15">{number}</text><text className="flow-short" textAnchor="middle" y={halfH + 38}>{shape.short}</text></>}
    </g>
  );
}

/** Lanes, phases, lines and shapes. Kept apart, so moving the camera does not draw it again. */
const Drawing = memo(function Drawing({ plan, lanes, numbers, stateOf, lineOf, onOpen, refs, id = 'flow' }) {
  return (
    <>
      {lanes.map((lane, n) => <rect key={lane.id} className={cn('flow-lane', n % 2 && 'is-odd')} x="0" y={TOP + n * LANE} width={plan.width} height={LANE} />)}
      {plan.bands.map((band) => <g key={band.id} className="flow-band"><path d={`M${band.x} 0V${plan.height}`} /><text x={band.x + 14} y="36">{band.title}</text></g>)}
      {plan.lines.map((line) => <path key={line.key} ref={refs && ((node) => { refs.current[line.key] = node; })} d={track(line.points, 12)} className={cn('flow-line', line.side && 'is-side', lineOf?.(line))} markerEnd={`url(#${id}-tip${lineOf?.(line) ? '-lit' : ''})`} />)}
      {Object.values(plan.shapes).map((shape) => <Shape key={shape.id} shape={shape} number={numbers[shape.id]} state={stateOf?.(shape.id)} onOpen={onOpen && (() => onOpen(shape.id))} />)}
      {plan.lines.filter((line) => line.label).map((line) => <text key={line.key} className={cn('flow-answer', line.side && 'is-side')} x={line.sign[0]} y={line.sign[1]} textAnchor={line.back ? 'end' : undefined}>{line.label}</text>)}
    </>
  );
});
const Tips = ({ id = 'flow' }) => <defs>{['', '-lit'].map((name) => <marker key={name} id={`${id}-tip${name}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10Z" className={`flow-tip${name}`} /></marker>)}</defs>;

function StepCard({ step, number, total, student, answers, features, onShow, onGo, onClose, canData }) {
  return (
    <aside key={step.id} className="manual-panel manual-card manual-screen-only" aria-live="polite" aria-label={step.title}>
      {step.photo && <img src={resolveMediaUrl(step.photo)} alt="" />}
      <button type="button" className="manual-control manual-card-close" aria-label="Show the whole flow" title="Show the whole flow" onClick={onClose}><X className="size-4" aria-hidden="true" /></button>
      <div>
        <p className="manual-who">{step.who ?? 'The beginning'}{number && `, step ${number} of ${total}`}</p>
        <h2>{step.title}</h2>
        <p>{step.text}</p>
        {answers.length > 1 && <ul className="manual-answers">{answers.map((line) => <li key={line.to}><button type="button" onClick={() => onGo(line.to)}><b>{line.label.split(',')[0]}</b>{line.title}</button></li>)}</ul>}
        {step.entry && <p className="manual-stamp"><span>{student.name}, {step.entry[0]}</span><b>{step.entry[1]}</b></p>}
        {step.screens.length > 0 && (
          <ul className="manual-thumbs">{step.screens.map((id) => {
            const feature = features.find((item) => item.id === id); const body = <><ScreenPicture feature={feature} crop /><span>{feature.name}</span></>;
            return <li key={id}>{onShow ? <button type="button" aria-label={`Show me: ${feature.name}`} onClick={() => onShow(id)}>{body}</button> : body}</li>;
          })}</ul>
        )}
        {step.writes.length > 0 && <p className="manual-writes"><Database className="size-3.5" aria-label="Saved in" />{step.writes.map((table) => (canData ? <Link key={table} to={`/admin/manual/database?table=${table}`}>{table}</Link> : <span key={table}>{table}</span>))}</p>}
      </div>
    </aside>
  );
}

/** A-984: the production flow. Six offices, four phases, every question with both answers; one student's case travels through it. */
export function FlowDiagram({ data, stepId, phaseId, onStep, onPhase, onShow, canData }) {
  const { production, features } = data; const { steps, lanes, phases, student } = production;
  const plan = useMemo(() => planOf(production), [production]);
  const road = useMemo(() => steps.filter((step) => step.id !== 'refused'), [steps]); // the way of the example student
  const numbers = useMemo(() => Object.fromEntries(steps.filter((step) => step.kind === 'step' || step.kind === 'check').map((step, n) => [step.id, n + 1])), [steps]);
  const total = Object.keys(numbers).length;
  const [playing, setPlaying] = useState(false); const refs = useRef({}); const printing = usePrinting();
  const step = steps.find((item) => item.id === stepId); const at = step ? road.indexOf(step) : -1; const last = road.length - 1;
  const before = useRef(null); const came = before.current; useEffect(() => { before.current = stepId ?? null; }, [stepId]);
  const go = useCallback((id) => { setPlaying(false); onStep(id); }, [onStep]);

  useEffect(() => {
    if (!playing) return undefined;
    if (at >= last) { setPlaying(false); return undefined; }
    const timer = setTimeout(() => onStep(road[at + 1].id), at < 0 ? 0 : PAUSE);
    return () => clearTimeout(timer);
  }, [playing, at, last, road, onStep]);

  const passed = useMemo(() => new Set(at < 0 ? [] : road.slice(0, at).map((item) => item.id)), [road, at]);
  const stateOf = useCallback((id) => (id === step?.id ? 'is-here' : passed.has(id) ? 'is-done' : ''), [passed, step]);
  const lineOf = useCallback((line) => (!line.side && (passed.has(line.from) && (passed.has(line.to) || line.to === step?.id)) ? 'is-lit' : ''), [passed, step]);
  const shape = step && plan.shapes[step.id]; const band = plan.bands.find((item) => item.id === phaseId);
  const focus = useMemo(() => {
    if (shape) return { x: shape.x - 235, y: Math.max(0, Math.min(plan.height - 340, shape.y - 170)), w: 470, h: 340 };
    return band ? { x: band.x, y: 0, w: band.w, h: plan.height } : null;
  }, [shape, band, plan]);
  const answers = step ? plan.lines.filter((line) => line.from === step.id && step.kind === 'check').map((line) => ({ ...line, title: plan.shapes[line.to].title })) : [];
  const onKeyDown = (event) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key]; const next = by && road[at + by]; if (next) { event.preventDefault(); go(next.id); } };
  const PlayIcon = playing ? Pause : at === last ? RotateCcw : Play;
  const phase = step?.phase ?? phaseId;

  return (
    <>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <section className={cn('manual-scene manual-flowchart manual-screen-only', step && 'has-panel')} aria-label="Production flow" onKeyDown={onKeyDown}>
        <Board width={plan.width} height={plan.height} focus={focus} inset={step ? beside : undefined} edge={step ? BESIDE : EDGE} most={1.2} far={0.52} phone={0.36} label="Production flow from the first setup to the degree"
          overlay={(view) => lanes.map((lane, n) => <span key={lane.id} className="flow-office" style={{ top: view.y + (TOP + (n + 0.5) * LANE) * view.k }}>{lane.title}</span>)}>
          <Tips />
          <Drawing plan={plan} lanes={lanes} numbers={numbers} stateOf={stateOf} lineOf={lineOf} onOpen={go} refs={refs} />
          {shape && step.id !== 'refused' && <Traveller path={refs.current[`${came}-${step.id}`]} at={[shape.x - shape.halfW, shape.y]} className="flow-case"><rect x="-13" y="-16" width="26" height="32" rx="3" /><path d="M-7 -7H7M-7 0H7M-7 7H2" /></Traveller>}
        </Board>
        {step && <StepCard step={step} number={numbers[step.id]} total={total} student={student} answers={answers} features={features} onShow={onShow} onGo={go} onClose={() => { setPlaying(false); onPhase(null); }} canData={canData} />}
        <div className="manual-deck">
          <button type="button" className="manual-control" aria-label="Previous step" title="Previous step" disabled={at <= 0} onClick={() => go(road[at - 1].id)}><ChevronLeft className="size-4" aria-hidden="true" /></button>
          <button type="button" className="manual-control manual-control-main" aria-label={playing ? 'Pause' : 'Follow one student'} title={playing ? 'Pause' : 'Follow one student'} onClick={() => { if (at === last) onStep(road[0].id); setPlaying(!playing); }}><PlayIcon className="size-5" aria-hidden="true" /></button>
          <button type="button" className="manual-control" aria-label="Next step" title="Next step" disabled={at === last} onClick={() => go(road[at + 1].id)}><ChevronRight className="size-4" aria-hidden="true" /></button>
          <div className="manual-phases">
            {phases.map((item) => {
              const own = road.filter((entry) => entry.phase === item.id); const done = at < 0 ? 0 : Math.max(0, Math.min(1, (at - road.indexOf(own[0]) + 1) / own.length));
              return <button key={item.id} type="button" style={{ flexGrow: own.length }} aria-pressed={phase === item.id} onClick={() => { setPlaying(false); onPhase(phaseId === item.id && !step ? null : item.id); }}><i style={{ transform: `scaleX(${done})` }} />{item.title}</button>;
            })}
          </div>
        </div>
      </section>

      {printing && (
        <div className="manual-print-only">
          {plan.bands.map((item) => (
            <section key={item.id} className="manual-sheet">
              <svg viewBox={`${item.x - 96} 0 ${item.w + 104} ${plan.height}`} className="manual-print-drawing">
                <Tips id="print" /><Drawing id="print" plan={plan} lanes={lanes} numbers={numbers} />
                <rect className="flow-margin" x={item.x - 4096} y="0" width="4096" height={plan.height} /><rect className="flow-margin" x={item.x + item.w} y="0" width="4000" height={plan.height} />
                {lanes.map((lane, n) => <text key={lane.id} className="flow-lane-name" x={item.x - 92} y={TOP + (n + 0.5) * LANE + 5}>{wrap(lane.title, 12).map((line, l) => <tspan key={line} x={item.x - 92} dy={l ? 16 : 0}>{line}</tspan>)}</text>)}
              </svg>
              <table className="manual-table">
                <thead><tr><th>Step</th><th>Who</th><th>What happens</th><th>Saved in</th></tr></thead>
                <tbody>{steps.filter((entry) => entry.phase === item.id && entry.kind !== 'start').map((entry) => <tr key={entry.id}><td>{numbers[entry.id] && `${numbers[entry.id]}. `}{entry.title}</td><td>{entry.who}</td><td>{entry.text}</td><td>{entry.writes.join(', ')}</td></tr>)}</tbody>
              </table>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
