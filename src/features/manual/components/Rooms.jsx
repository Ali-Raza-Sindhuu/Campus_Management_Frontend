import { Fragment, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Play } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/lib/cn';
import { frontOf, linesOf, ROOF, streetOf } from '../city';
import { Facade } from './Facade';
import { ScreenPicture } from './ScreenPicture';

/** The whole street, small: a click on a building opens it. Arrow keys walk along the street. */
export function Skyline({ modules, countOf, value, href, onChange }) {
  const box = useRef(null);
  const street = useMemo(() => streetOf(modules, countOf), [modules, countOf]);
  useEffect(() => { const here = box.current.querySelector('[aria-current]'); box.current.scrollTo?.({ left: here.offsetLeft - (box.current.clientWidth - here.clientWidth) / 2 }); if (box.current.contains(document.activeElement)) here.focus({ preventScroll: true }); }, [value]);
  const onKeyDown = (event) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key]; if (!by) return;
    event.preventDefault(); onChange(modules[(modules.indexOf(value) + by + modules.length) % modules.length]);
  };
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <nav ref={box} className="manual-skyline manual-screen-only" aria-label="Modules" onKeyDown={onKeyDown}>
      <ul>
        {street.sites.map((site) => (
          <li key={site.module}>
            <Link to={href(site.module)} aria-current={site.module === value ? 'true' : undefined} tabIndex={site.module === value ? 0 : -1}>
              <svg viewBox={`-8 ${-street.height} ${site.w + 16} ${street.height}`} style={{ aspectRatio: `${site.w + 16} / ${street.height}` }} aria-hidden="true"><Facade site={{ ...site, x: 0 }} className={cn(site.module === value && 'is-open')} /></svg>
              <span>{linesOf(site.module).map((line) => <span key={line}>{line}</span>)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The chosen building. Every floor is a feature; the open floor leads into its rooms. */
export function Floors({ module, features, current, href }) {
  const still = useReducedMotion(); const here = useRef(null); const front = frontOf(module, features.length);
  useEffect(() => { here.current?.scrollIntoView?.({ block: 'nearest' }); }, [current.id]);
  return (
    <nav key={module} aria-label={`${module} features`} className="manual-floors" style={{ '--floors': features.length }}>
      <svg viewBox={`-8 ${-ROOF} ${front.w + 16} ${ROOF + 2}`} className="manual-roof" aria-hidden="true"><g className="city-house is-open"><Facade site={{ ...front, x: 0, h: 0 }} bare /></g></svg>
      <ol>
        {features.map((feature) => {
          const open = feature.id === current.id;
          return (
            <li key={feature.id} ref={open ? here : null}>
              <Link to={href(feature)} replace aria-current={open ? 'page' : undefined}>
                {open && <motion.i layoutId="manual-lift" transition={still ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 36 }} aria-hidden="true" />}
                <span>{feature.name}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** The open floor: what must exist waits at the door, then three rooms with the real screens on the wall, and the way back below. */
export function Rooms({ feature, flow, byId, linkTo, onShow }) {
  return (
    <article className="manual-rooms" key={feature.id}>
      <header>
        <div className="min-w-0 flex-1"><h2>{feature.name}</h2><p>{feature.description}</p></div>
        <Button className="manual-screen-only" onClick={() => onShow(feature.id)}><Play aria-hidden="true" />Show me</Button>
      </header>
      {flow && (
        <div className="manual-storey">
          <div className="manual-porch">
            <h3>Needed first</h3>
            <ul>{flow.needs.map((need) => <li key={need.title}><Link to={linkTo(byId[need.form])} title={need.note}><b>{need.title}</b><span>{need.note}</span></Link></li>)}</ul>
          </div>
          <ol className="manual-suite" aria-label="Stages">
            {flow.stages.map((stage, i) => (
              <Fragment key={stage.title}>
                <li className="manual-doorway" aria-hidden="true"><ChevronRight />{i > 0 && <span>{flow.arrows[i - 1]}</span>}</li>
                <li className="manual-room" style={{ '--turn': i }}>
                  <button type="button" onClick={() => onShow(stage.form)} aria-label={`Show me: ${stage.title}`}><ScreenPicture feature={byId[stage.form]} crop /><span className="manual-play" aria-hidden="true"><Play className="size-3.5" /></span></button>
                  <h3>{i + 1}. {stage.title}</h3>
                  <p>{stage.note}</p>
                  {(stage.links ?? []).map((item) => <Link key={item.title} to={linkTo(byId[item.form])}>{item.title}</Link>)}
                </li>
              </Fragment>
            ))}
          </ol>
          {flow.returnLabel && <p className="manual-cellar"><span>{flow.returnLabel}</span></p>}
        </div>
      )}
      <div className="manual-print-only"><h3>Steps</h3><ol className="list-decimal pl-5">{feature.steps.map((step) => <li key={step}>{step}</li>)}</ol><p>{feature.note}</p></div>
    </article>
  );
}
