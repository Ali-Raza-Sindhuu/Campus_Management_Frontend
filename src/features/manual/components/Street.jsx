import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ListOrdered, Play, Route, X } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/lib/cn';
import { plural } from '@/shared/lib/format';
import { streetOf } from '../city';
import { flowsHref } from '../useManualUrl';
import { Board } from './Board';
import { Facade } from './Facade';
import { ScreenPicture } from './ScreenPicture';

const NAMES = 74; // the pavement, with the names
const EDGE = { left: 0, right: 0, bottom: 0 };
const lobby = (width) => (width >= 896 ? width * 0.72 : 0);

/** The names on the wall of the entrance hall and the screen behind the chosen window. */
function Lobby({ module, features, feature, url, canFlows, turn }) {
  const [steps, setSteps] = useState(false); const here = useRef(null);
  useEffect(() => { here.current?.scrollIntoView?.({ block: 'nearest' }); }, [feature.id]);
  return (
    <section className="manual-panel manual-lobby manual-screen-only" aria-label={module}>
      <div className="manual-directory">
        <h2>{module}</h2>
        <ol>
          {features.map((item) => (
            <li key={item.id} ref={item === feature ? here : null}><Link to={url.href({ module, feature: item.id })} replace aria-current={item === feature ? 'page' : undefined}>{item.name}</Link></li>
          ))}
        </ol>
      </div>
      <article>
        <header>
          <div className="min-w-0 flex-1"><h3>{feature.name}</h3><p>{feature.description}</p></div>
          <button type="button" className="manual-control" aria-label="Previous screen" title="Previous screen" onClick={() => turn(-1)}><ChevronLeft className="size-4" aria-hidden="true" /></button>
          <button type="button" className="manual-control" aria-label="Next screen" title="Next screen" onClick={() => turn(1)}><ChevronRight className="size-4" aria-hidden="true" /></button>
          <Link to={url.href({ module: null, feature: null })} className="manual-control" aria-label="Back to the street" title="Back to the street"><X className="size-4" aria-hidden="true" /></Link>
        </header>
        <div className={cn('manual-view', steps && 'has-steps')}>
          <ScreenPicture key={feature.id} feature={feature} eager />
          {steps && <div className="manual-side-steps" tabIndex={0} aria-label="Steps"><ol className="manual-steps">{feature.steps.map((step) => <li key={step}>{step}</li>)}</ol><p>{feature.note}</p></div>}
        </div>
        <footer>
          {canFlows && <Button onClick={() => url.go({ module, feature: feature.id, form: feature.id })}><Play aria-hidden="true" />Show me</Button>}
          <button type="button" className="manual-control manual-control-wide" aria-pressed={steps} onClick={() => setSteps(!steps)}><ListOrdered className="size-4" aria-hidden="true" />Steps</button>
          {canFlows && <Link className="manual-control manual-control-wide" to={flowsHref(feature)}><Route className="size-4" aria-hidden="true" />Its flow</Link>}
        </footer>
      </article>
    </section>
  );
}

/** What hangs in the sky: the screen behind the pointed window, or the screens that match a search. */
function Sky({ pointed, found, url }) {
  if (found) {
    return (
      <ul className="manual-sky manual-sky-found" aria-label="Matching screens">
        {found.slice(0, 5).map((feature) => <li key={feature.id}><Link to={url.href({ module: feature.group, feature: feature.id })}><ScreenPicture feature={feature} /><b>{feature.name}</b></Link></li>)}
        {found.length > 5 && <li className="manual-sky-more">and {found.length - 5} more white windows</li>}
        {!found.length && <li className="manual-sky-more">No window matches. Try another word.</li>}
      </ul>
    );
  }
  if (!pointed) return null;
  return <div className="manual-sky" aria-hidden="true"><ScreenPicture key={pointed.id} feature={pointed} eager /><p><b>{pointed.name}</b>{pointed.description}</p></div>;
}

/** A-981: the university as a street, by day or (dark theme) at night. A building is a module, a window is a feature. */
export function Street({ data, found, module, feature, url, canFlows }) {
  const [pointed, setPointed] = useState(null);
  const byModule = useMemo(() => Object.fromEntries(data.modules.map((name) => [name, data.features.filter((item) => item.group === name)])), [data]);
  const street = useMemo(() => streetOf(data.modules, (name) => byModule[name].length), [data, byModule]);
  const site = street.sites.find((item) => item.module === module);
  const focus = useMemo(() => site && { x: site.middle - 95, y: street.height - site.h - 46, w: 190, h: site.h + 46 + NAMES }, [site, street]);
  const lit = useMemo(() => found && new Set(found.map((item) => item.id)), [found]);
  const ordered = useMemo(() => data.modules.flatMap((name) => byModule[name]), [data, byModule]);
  const turn = (by) => { const next = ordered[(ordered.indexOf(feature) + by + ordered.length) % ordered.length]; url.go({ module: next.group, feature: next.id }, { replace: true }); };
  const windowOf = (event, name) => { const n = event.target.dataset?.n; return n === undefined ? null : byModule[name][Number(n)]; };
  const onKeyDown = (event) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key]; if (by && module && !url.params.get('form')) { event.preventDefault(); turn(by); } };

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section className={cn('manual-scene manual-street manual-screen-only', module && 'has-panel')} aria-label="The street of modules" onKeyDown={onKeyDown}>
      <Board width={street.width} height={street.height + NAMES} focus={focus} inset={module ? lobby : undefined} edge={EDGE} stand most={1.9} far={0.2} phone={0.8} label="Fifteen buildings, one for each module"
        overlay={(view, size) => (
          <>
            {street.sites.map((item, n) => view.x + item.middle * view.k < size.w && (
              <span key={item.module} className={cn('manual-street-name', item.module === module && 'is-here')} style={{ left: module ? view.x + item.middle * view.k : Math.min(size.w - 56, view.x + item.middle * view.k), top: view.y + street.height * view.k + (view.k < 0.9 && n % 2 ? 25 : 8) }}>{item.module}</span>
            ))}
            {!module && <Sky pointed={pointed} found={found} url={url} />}
          </>
        )}>
        <g transform={`translate(0 ${street.height})`}>
          <circle className="city-sun" cx={street.width - 70} cy={-street.height - 105} r="22" />
          <rect className="city-ground" x="-3000" width={street.width + 6000} height="900" />
          {street.sites.map((item) => {
            const name = item.module;
            return (
              <Link key={name} to={url.href({ module: name, feature: null })} aria-label={`${name}, ${plural(item.windows.length, 'feature')}`} draggable={false}
                onPointerOver={(event) => setPointed(windowOf(event, name))} onPointerLeave={() => setPointed(null)}
                onClick={(event) => { const chosen = windowOf(event, name); if (chosen) { event.preventDefault(); setPointed(null); url.go({ module: name, feature: chosen.id }); } }}>
                <Facade site={item} className={cn(name === module && 'is-open', module && name !== module && 'is-dim')} paint={(n) => {
                  const own = byModule[name][n];
                  return cn(lit && !lit.has(own.id) && 'is-off', own === feature && 'is-here', own === pointed && 'is-pointed');
                }} />
              </Link>
            );
          })}
        </g>
      </Board>
      {!module && !found && !pointed && <p className="manual-caption"><b>{plural(data.features.length, 'screen')}</b> in {data.modules.length} buildings. Point at a window.</p>}
      {module && <Lobby key={module} module={module} features={byModule[module]} feature={feature} url={url} canFlows={canFlows} turn={turn} />}
    </section>
  );
}
