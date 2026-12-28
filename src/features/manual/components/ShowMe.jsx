import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Image, Pause, Play, Printer, RotateCcw, SkipBack, SkipForward, Sparkles } from 'lucide-react';
import { Dialog } from '@/shared/ui/Dialog';
import { Button } from '@/shared/ui/Button';
import { SegmentedControl } from '@/shared/ui/SegmentedControl';
import { ErrorState, Skeleton } from '@/shared/ui/States';
import { hasPermission, useMe } from '@/features/identity/queries';
import { useManualForm } from '../api';
import { buildDemo, plainLabel } from '../demoScript';
import { calm } from '../useManualUrl';
import { DemoScreen, SampleTable, Specimen } from './DemoScreen';
import { ScreenPicture } from './ScreenPicture';

const Control = ({ label, icon: Icon, ...props }) => (
  <button type="button" aria-label={label} title={label} className="manual-control" {...props}><Icon className="size-4" aria-hidden="true" /></button>
);

/** Steps, rules and the meaning of the fields, beside the drawing. */
function Notes({ form }) {
  const [tab, setTab] = useState('steps');
  const fields = form.sections.flatMap((section) => section.fields).filter((item) => item.help);
  const tabs = [{ value: 'steps', label: 'Steps' }, { value: 'rules', label: 'Rules' }, ...(fields.length ? [{ value: 'fields', label: 'Fields' }] : [])];
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SegmentedControl size="sm" label="Notes" items={tabs} value={tab} onChange={setTab} className="self-start" />
      <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1 text-[13px] leading-relaxed text-ink-700" tabIndex={0} aria-label="Notes text">
        {tab === 'steps' && <ol className="manual-steps">{form.instructions.map((step) => <li key={step}>{step}</li>)}</ol>}
        {tab === 'rules' && <ul className="space-y-2">{form.rule.split(/(?<=\.)\s+/).map((rule) => <li key={rule}>{rule}</li>)}</ul>}
        {tab === 'fields' && <dl className="space-y-2.5">{fields.map((item) => <div key={item.label}><dt className="font-medium text-ink-900">{plainLabel(item.label)}</dt><dd>{item.help}</dd></div>)}</dl>}
      </div>
    </div>
  );
}

function Player({ form }) {
  const demo = useMemo(() => buildDemo(form), [form]);
  const last = demo.steps.length - 1;
  const [still] = useState(calm);
  const [index, setIndex] = useState(still ? last : 0);
  const [playing, setPlaying] = useState(!still);
  const [real, setReal] = useState(false);
  const step = demo.steps[index];
  const go = (to) => { setPlaying(false); setIndex(Math.max(0, Math.min(last, to))); };

  useEffect(() => {
    if (!playing || real) return undefined;
    if (index >= last) { setPlaying(false); return undefined; }
    const timer = setTimeout(() => setIndex(index + 1), step.ms);
    return () => clearTimeout(timer);
  }, [playing, real, index, last, step]);

  return (
    <div className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-ink-200">
      {real ? <div className="manual-demo"><ScreenPicture feature={{ id: form.id, name: form.title, picture: true }} eager /></div>
        : <DemoScreen form={form} demo={demo} index={index} animate={!still} />}
      <div className="manual-bar">
        <span className="manual-bar-line" style={{ transform: `scaleX(${real ? 0 : index / last})` }} aria-hidden="true" />
        {!real && (
          <span className="flex shrink-0 gap-1">
            <Control label="Previous step" icon={SkipBack} onClick={() => go(index - 1)} disabled={index === 0} />
            {index === last
              ? <Control label="Play again" icon={RotateCcw} onClick={() => { setIndex(0); setPlaying(true); }} />
              : <Control label={playing ? 'Pause' : 'Play'} icon={playing ? Pause : Play} onClick={() => setPlaying(!playing)} />}
            <Control label="Next step" icon={SkipForward} onClick={() => go(index + 1)} disabled={index === last} />
          </span>
        )}
        <p className="min-w-0 truncate" aria-live="polite">
          {real ? 'The real screen, with demo data' : <>{step.verb} <b>{step.name}</b>{step.help && <span className="manual-bar-help"> {step.help}</span>}</>}
        </p>
        {form.picture && <button type="button" onClick={() => setReal(!real)} className="manual-control manual-control-wide">{real ? <Sparkles className="size-4" aria-hidden="true" /> : <Image className="size-4" aria-hidden="true" />}{real ? 'Example' : 'Real screen'}</button>}
      </div>
    </div>
  );
}

/** What is printed: the filled form, then every note. */
function PrintSheet({ form }) {
  return (
    <div className="manual-print-only">
      <p>{form.where}</p>
      <p>{form.purpose}</p>
      {form.sections.map((section) => (
        <section key={section.title}><h3>{section.title}</h3><div className="grid grid-cols-2 gap-3">{section.fields.map((item, n) => <Specimen key={n} item={item} />)}</div></section>
      ))}
      <h3>Steps</h3>
      <ol className="list-decimal pl-5">{form.instructions.map((step) => <li key={step}>{step}</li>)}</ol>
      <h3>Rules</h3>
      <p>{form.rule}</p>
      <h3>Example list</h3>
      <SampleTable {...form.data} />
    </div>
  );
}

/** "Show me" (docs/13 §15): the example form fills itself in, with the notes beside it. Nothing can be edited or saved. */
export function ShowMe({ id, onClose }) {
  const query = useManualForm(id);
  const { data: me } = useMe();
  const form = query.data;
  return (
    <Dialog open={Boolean(id)} onOpenChange={(open) => { if (!open) onClose(); }} title={form?.title ?? 'Show me'} className="manual-dialog max-w-[1080px] sm:p-5">
      {query.isPending && <Skeleton className="h-80" />}
      {query.isError && <ErrorState error={query.error} onRetry={() => query.refetch()} />}
      {form && (
        <>
          <div className="manual-player manual-screen-only">
            <Player key={form.id} form={form} />
            <aside className="flex min-h-0 flex-col gap-3">
              <Notes key={form.id} form={form} />
              <div className="flex flex-wrap gap-2">
                {hasPermission(me, form.permission) && <Button asChild className="flex-1"><Link to={form.path}>Open live screen<ArrowUpRight aria-hidden="true" /></Link></Button>}
                <Button variant="secondary" size="icon-md" aria-label="Print this example" title="Print" onClick={() => window.print()}><Printer aria-hidden="true" /></Button>
              </div>
            </aside>
          </div>
          <PrintSheet form={form} />
        </>
      )}
    </Dialog>
  );
}
