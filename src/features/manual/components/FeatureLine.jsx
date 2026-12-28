import { Fragment, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Play } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { ScreenPicture } from './ScreenPicture';

/** A-983: the features of the chosen module as the stops of one line. */
export function FeatureLine({ module, features, current, href }) {
  const still = useReducedMotion();
  const stop = useRef(null);
  useEffect(() => { stop.current?.scrollIntoView?.({ block: 'nearest' }); }, [current.id]);
  return (
    <nav key={module} aria-label={`${module} features`} className="manual-line">
      <ol style={{ '--stops': features.length }}>
        {features.map((feature) => {
          const here = feature.id === current.id;
          return (
            <li key={feature.id} ref={here ? stop : null}>
              <Link to={href(feature)} replace aria-current={here ? 'page' : undefined}>
                <span className="manual-stop" aria-hidden="true">{here && <motion.i layoutId="manual-train" transition={still ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }} />}</span>
                {feature.name}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** What must exist first, then three stages as pictures of the real screens. */
export function StageFlow({ feature, flow, byId, linkTo, onShow }) {
  return (
    <article className="manual-flow" key={feature.id}>
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight text-ink-900">{feature.name}</h2>
          <p className="mt-0.5 text-[13.5px] text-ink-600">{feature.description}</p>
        </div>
        <Button className="manual-screen-only" onClick={() => onShow(feature.id)}><Play aria-hidden="true" />Show me</Button>
      </header>
      {flow && (
        <>
          <div className="manual-needs">
            <h3>Needed first</h3>
            <ul style={{ '--needs': Math.max(2, flow.needs.length) }}>{flow.needs.map((need) => <li key={need.title}><Link to={linkTo(byId[need.form])} title={need.note}><b>{need.title}</b><span>{need.note}</span></Link></li>)}</ul>
          </div>
          <ol className="manual-stages" aria-label="Stages">
            {flow.stages.map((stage, i) => (
              <Fragment key={stage.title}>
                {i > 0 && <li className="manual-join" aria-hidden="true"><span>{flow.arrows[i - 1]}</span><i style={{ '--turn': i - 1 }} /><ArrowRight className="size-4" /></li>}
                <li className="manual-stage-card">
                  <button type="button" onClick={() => onShow(stage.form)} aria-label={`Show me: ${stage.title}`}>
                    <ScreenPicture feature={byId[stage.form]} crop />
                    <span className="manual-play" aria-hidden="true"><Play className="size-3.5" /></span>
                  </button>
                  <h3>{i + 1}. {stage.title}</h3>
                  <p>{stage.note}</p>
                  {(stage.links ?? []).map((item) => <Link key={item.title} to={linkTo(byId[item.form])}>{item.title}</Link>)}
                </li>
              </Fragment>
            ))}
          </ol>
          {flow.returnLabel && <p className="manual-return"><span>{flow.returnLabel}</span></p>}
        </>
      )}
      <div className="manual-print-only">
        <h3>Steps</h3>
        <ol className="list-decimal pl-5">{feature.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        <p>{feature.note}</p>
      </div>
    </article>
  );
}
