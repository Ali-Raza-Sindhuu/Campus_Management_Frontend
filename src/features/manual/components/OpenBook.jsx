import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ListOrdered, Play, Route, X } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { resolveMediaUrl } from '@/shared/lib/media';
import { cn } from '@/shared/lib/cn';
import { flowsHref } from '../useManualUrl';
import { ScreenPicture } from './ScreenPicture';

/** A-981: the open handbook. Contents on the left page, one screen on the right page; the arrow keys turn the page. */
export function OpenBook({ module, photo, features, feature, url, canFlows }) {
  const [steps, setSteps] = useState(false);
  const current = useRef(null);
  const at = features.indexOf(feature);
  const turn = (to) => { if (features[to]) url.go({ feature: features[to].id }, { replace: true }); };

  useEffect(() => { current.current?.scrollIntoView?.({ block: 'nearest' }); }, [feature.id]);
  const onKeyDown = (event) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.currentTarget.focus({ preventScroll: true }); // the turned page takes its buttons with it
    turn(at + by);
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section className="manual-book manual-screen-only" aria-label={`${module} handbook`} tabIndex={-1} onKeyDown={onKeyDown}>
      <div className="manual-left">
        <img src={resolveMediaUrl(photo)} alt="" className="h-20 w-full shrink-0 object-cover" />
        <div className="flex items-center justify-between gap-2 px-4 pb-1 pt-3">
          <h2 className="text-lg font-semibold tracking-tight text-ink-900">{module}</h2>
          <Link to={url.href({ module: null, feature: null })} aria-label="Close the book" title="Close the book" className="manual-round"><X className="size-4" aria-hidden="true" /></Link>
        </div>
        <ol className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {features.map((item) => (
            <li key={item.id} ref={item === feature ? current : null}>
              <Link to={url.href({ feature: item.id })} replace aria-current={item === feature ? 'page' : undefined}
                className={cn('block rounded-md px-2 py-1.5 text-[13.5px] transition-colors focus-visible:shadow-focus focus-visible:outline-none', item === feature ? 'bg-brand-600 font-medium text-night-0' : 'text-ink-700 hover:bg-ink-100 hover:text-ink-900')}>{item.name}</Link>
            </li>
          ))}
        </ol>
      </div>
      <div className="manual-right">
        <article key={feature.id} className="manual-leaf">
          <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
            <div className="min-w-0 flex-1 basis-72">
              <h3 className="text-xl font-semibold tracking-tight text-ink-900">{feature.name}</h3>
              <p className="mt-0.5 text-[13.5px] text-ink-600">{feature.description}</p>
            </div>
            <div className="flex gap-2">
              {canFlows && <Button onClick={() => url.go({ feature: feature.id, form: feature.id })}><Play aria-hidden="true" />Show me</Button>}
              <Button variant={steps ? 'soft' : 'secondary'} aria-pressed={steps} onClick={() => setSteps(!steps)}><ListOrdered aria-hidden="true" />Steps</Button>
              {canFlows && <Button variant="secondary" size="icon-md" asChild><Link to={flowsHref(feature)} aria-label="Open its flow" title="Open its flow"><Route aria-hidden="true" /></Link></Button>}
            </div>
          </header>
          <div className={cn('manual-spread', steps && 'manual-spread-steps')}>
            <ScreenPicture feature={feature} eager className="manual-peek" />
            {steps && (
              <div className="manual-side-steps" tabIndex={0} aria-label="Steps">
                <ol className="manual-steps">{feature.steps.map((step) => <li key={step}>{step}</li>)}</ol>
                <p className="mt-3 border-t border-ink-200 pt-3 text-ink-600">{feature.note}</p>
              </div>
            )}
          </div>
        </article>
        <button type="button" className="manual-turn left-3" aria-label="Previous page" disabled={at === 0} onClick={() => turn(at - 1)}><ChevronLeft className="size-5" aria-hidden="true" /></button>
        <button type="button" className="manual-turn right-3" aria-label="Next page" disabled={at === features.length - 1} onClick={() => turn(at + 1)}><ChevronRight className="size-5" aria-hidden="true" /></button>
      </div>
    </section>
  );
}

/** The written manual: printed only, so the screen stays pictures. */
export function PrintedFeatures({ modules, features }) {
  return (
    <div className="manual-print-only">
      {modules.filter((module) => features.some((feature) => feature.group === module)).map((module) => (
        <section key={module}>
          <h2>{module}</h2>
          <table className="manual-table manual-features">
            <thead><tr><th>Name</th><th>What it does</th><th>Steps</th><th>Note</th></tr></thead>
            <tbody>
              {features.filter((feature) => feature.group === module).map((feature) => (
                <tr key={feature.id}><td>{feature.name}</td><td>{feature.description}</td><td><ol className="list-decimal pl-4">{feature.steps.map((step) => <li key={step}>{step}</li>)}</ol></td><td>{feature.note}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
