import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CalendarDays, Check, ChevronDown } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { isRequired, plainLabel } from '../demoScript';

/** The value appears letter by letter once the pointer has arrived. */
function Typed({ text }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const start = performance.now() + 420;
    const length = Math.min(text.length * 45, 1200);
    let frame;
    const tick = (now) => {
      const part = Math.max(0, Math.min(1, (now - start) / length));
      setCount(Math.ceil(part * text.length));
      if (part < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text]);
  return <>{text.slice(0, count)}<span className="manual-caret" /></>;
}

/** One control of the example. `state`: 'before' (empty) | 'now' (the pointer is on it) | 'after' (filled). */
export function Specimen({ item, state = 'after', animate = false, target }) {
  const label = plainLabel(item.label);
  const now = state === 'now';
  const filled = state !== 'before';
  if (item.kind === 'check') {
    const on = item.value === 'Yes' && filled;
    return (
      <div data-demo={target} className={cn('flex items-center gap-2 self-end rounded-md px-1 py-2', now && 'manual-now')}>
        <span className={cn('flex size-4 items-center justify-center rounded border transition-colors delay-300', on ? 'border-brand-600 bg-brand-600 text-night-0' : 'border-ink-300 bg-white')}>{on && <Check className="size-3" aria-hidden="true" />}</span>
        <span className="text-ink-800">{label}<span className="sr-only">: {item.value}</span></span>
      </div>
    );
  }
  const value = item.kind === 'readonly' || filled ? item.value || '—' : '';
  const typed = now && animate && ['text', 'area'].includes(item.kind) && item.value;
  return (
    <div data-demo={target} className={cn('relative flex min-w-0 flex-col gap-1', item.kind === 'area' && 'sm:col-span-2')}>
      <span className="truncate text-[12.5px] font-medium text-ink-700">{label}{isRequired(item.label) && <span className="ml-0.5 text-brand-600">*</span>}</span>
      <span className={cn('flex min-h-9 items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[13px] text-ink-900 transition-colors', item.kind === 'readonly' ? 'bg-ink-50' : 'bg-white', item.kind === 'area' && 'min-h-14 items-start', now ? 'border-brand-600' : 'border-ink-200')}>
        <span className="min-w-0 break-words">{typed ? <Typed text={item.value} /> : value}</span>
        {item.kind === 'select' && <ChevronDown className="size-4 shrink-0 text-ink-400" aria-hidden="true" />}
        {item.kind === 'date' && <CalendarDays className="size-4 shrink-0 text-ink-400" aria-hidden="true" />}
      </span>
      {now && animate && item.kind === 'select' && item.value && <span className="manual-option" aria-hidden="true">{item.value}<Check className="size-3.5" /></span>}
    </div>
  );
}

export function SampleTable({ columns, rows, fresh = false }) {
  return (
    <div className="manual-scroll rounded-xl border border-ink-200 bg-white">
      <table className="manual-table">
        <thead><tr>{columns.map((column, n) => <th key={n}>{column}</th>)}</tr></thead>
        <tbody>{rows.map((row, i) => <tr key={row.join()} className={cn(fresh && i === 0 && 'manual-fresh')}>{row.map((cell, n) => <td key={n}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** The drawing that fills itself in: form, buttons, list and the pointer. */
export function DemoScreen({ form, demo, index, animate }) {
  const scroller = useRef(null);
  const page = useRef(null);
  const [point, setPoint] = useState({ x: 40, y: 20 });
  const step = demo.steps[index];
  const order = Object.fromEntries(demo.steps.map((item, n) => [item.target, n]));
  const stateOf = (target) => (order[target] < index ? 'after' : order[target] === index ? 'now' : 'before');
  const done = step.kind === 'done';

  useLayoutEffect(() => {
    const target = page.current?.querySelector(`[data-demo="${step.target}"]`);
    if (!target) return;
    const box = target.getBoundingClientRect();
    const base = page.current.getBoundingClientRect();
    const top = box.top - base.top;
    setPoint({ x: box.left - base.left + Math.min(box.width * 0.5, step.kind === 'done' ? 40 : 150), y: top + Math.min(box.height * 0.72, 48) });
    scroller.current.scrollTo?.({ top: top + Math.min(box.height, 160) / 2 - scroller.current.clientHeight / 2, behavior: animate ? 'smooth' : 'auto' });
  }, [step, animate]);

  return (
    <div ref={scroller} className="manual-demo" role="img" aria-label={`Drawing of the ${form.title} screen with example data`}>
      <div ref={page} className="relative p-4">
        <div className="rounded-xl border border-ink-200 bg-white p-4">
          {form.sections.map((section, s) => (
            <section key={section.title} className="mb-4 last:mb-0">
              <h4 className="mb-2.5 text-[13px] font-semibold text-ink-900">{section.title}</h4>
              <div className="grid gap-x-3 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                {section.fields.map((item, f) => <Specimen key={f} item={item} target={`${s}-${f}`} state={stateOf(`${s}-${f}`)} animate={animate} />)}
              </div>
            </section>
          ))}
          {form.actions.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-ink-100 pt-3">
              {form.actions.map((action, i) => {
                const main = i === form.actions.length - 1;
                return <span key={action} data-demo={main ? 'action' : undefined} className={cn('rounded-md px-3 py-1.5 text-[13px] font-medium', main ? 'bg-brand-600 text-night-0' : 'border border-ink-300 bg-white text-ink-800', main && step.kind === 'press' && animate && 'manual-press')}>{action}</span>;
              })}
            </div>
          )}
        </div>
        <div data-demo="list" className="mt-3">
          <SampleTable columns={form.data.columns} rows={demo.adds && !done ? form.data.rows.slice(1) : form.data.rows} fresh={demo.adds && done} />
        </div>
        <span className={cn('manual-pointer', animate && 'manual-pointer-moves')} style={{ transform: `translate(${point.x}px, ${point.y}px)` }} aria-hidden="true">
          <i key={index} />
          <svg viewBox="0 0 24 24" width="24" height="24"><path d="M4 2l15 11.5-6.6 1 3.9 7-3 1.6-3.8-7.1L4 20.5z" /></svg>
        </span>
      </div>
    </div>
  );
}
