import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { SegmentedControl } from '@/shared/ui/SegmentedControl';
import { cn } from '@/shared/lib/cn';
import { plural } from '@/shared/lib/format';
import { controlsOf, flowOf, PARTS, plain, rulesOf } from '../guide';
import { Art } from './Art';
import { ScreenPicture } from './ScreenPicture';

function Controls({ feature, form }) {
  const rows = controlsOf(form); const helps = rows.some((row) => row.help); const parts = form.sections.length > 1;
  return (
    <>
      <div className="manual-scroll"><table className="manual-table guide-controls">
        <thead><tr>{parts && <th>Part</th>}<th>Field</th><th>What to do</th><th>Example</th>{helps && <th>Meaning</th>}</tr></thead>
        <tbody>{rows.map((row, n) => <tr key={n}>{parts && <td>{row.section !== rows[n - 1]?.section && row.section}</td>}<td><b>{row.name}</b>{row.required && <small>required</small>}</td><td>{row.kind}</td><td>{row.value || '–'}</td>{helps && <td>{row.help}</td>}</tr>)}</tbody>
      </table></div>
      {feature.actions?.length > 0 && <p className="guide-buttons"><b>Buttons</b>{feature.actions.map((action) => <i key={action}>{action}</i>)}</p>}
    </>
  );
}

function Workflow({ form, flow, byId, onOpen }) {
  return (
    <div className="guide-work">
      <section><h3>Before you start</h3>{flow.needs.map((item) => (byId[item.form] ? <button key={item.title} type="button" onClick={() => onOpen(item.form)}><b>{item.title}</b>{item.note}</button> : <div key={item.title}><b>{item.title}</b>{item.note}</div>))}</section>
      <section><h3>What to do</h3><ol>{form.instructions.map((step) => <li key={step}>{step}</li>)}</ol></section>
      {flow.next.length > 0 && <section className="guide-next"><h3>Goes on in</h3>{flow.next.map((item) => <button key={item.id} type="button" onClick={() => onOpen(item.id)}>{item.title}<ChevronRight className="size-4" aria-hidden="true" /></button>)}</section>}
    </div>
  );
}

function Practice({ feature, form, flow }) {
  const filled = form.sections.flatMap((section) => section.fields).filter((item) => item.value).slice(0, 10); const action = feature.actions?.at(-1); const { columns, rows } = form.data;
  return (
    <div className="guide-practice">
      {filled.length > 0 && <><h3>A worked example</h3><dl>{filled.map((item, n) => <div key={n}><dt>{plain(item.label)}</dt><dd>{item.value}</dd></div>)}</dl></>}
      <h3>{action ? `Click ${action}. The list then shows` : 'The list shows'}</h3>
      <div className="manual-scroll"><table className="manual-table"><thead><tr>{columns.map((name) => <th key={name}>{name}</th>)}</tr></thead><tbody>{rows.slice(0, 2).map((row, n) => <tr key={n}>{row.map((cell, i) => <td key={i}>{cell || '–'}</td>)}</tr>)}</tbody></table></div>
      <div className="guide-rules"><section><h3>Rules to remember</h3><ul>{rulesOf(form).map((rule) => <li key={rule}>{rule}</li>)}</ul></section><section><h3>To change something</h3><p>{flow.back}</p></section></div>
    </div>
  );
}

/** A-984, the cover: what the guide holds, and the way into it. */
export function GuideCover({ data, pages, hrefOf }) {
  const first = data.features[0];
  return (
    <div className="guide-cover">
      <section>
        <h2>Every screen, explained in four pages</h2>
        <p>What it shows, its controls, its workflow and a worked example.</p>
        <dl>{[['Modules', data.modules.length], ['Functions', data.features.length], ['Screens', data.features.filter((item) => item.picture).length], ['PDF pages', pages]].map(([name, value]) => <div key={name}><dd>{value}</dd><dt>{name}</dt></div>)}</dl>
        <Button asChild size="lg"><Link to={hrefOf({ feature: first.id })}>Start reading<ChevronRight aria-hidden="true" /></Link></Button>
      </section>
      <nav aria-label="Modules">
        {data.modules.map((name) => { const mine = data.features.filter((item) => item.group === name); return <Link key={name} to={hrefOf({ feature: mine[0].id })}><Art name={name} /><b>{name}</b><span>{plural(mine.length, 'function')}</span></Link>; })}
      </nav>
    </div>
  );
}

/** A-984, the reader: contents at the left, one function at the right in the four parts of the PDF. */
export function GuideReader({ data, feature, part, onOpen, onPart, hrefOf, can }) {
  const [open, setOpen] = useState(feature.group); const list = useRef(null); const page = useRef(null);
  const form = data.forms[feature.id]; const flow = flowOf(data, feature); const byId = Object.fromEntries(data.features.map((item) => [item.id, item]));
  const at = data.features.findIndex((item) => item.id === feature.id); const before = data.features[at - 1]; const after = data.features[at + 1];
  useEffect(() => { setOpen(feature.group); }, [feature.group]);
  // Only the list itself scrolls to the open line, never the page.
  useEffect(() => { const box = list.current; const line = box?.querySelector('[aria-current]'); if (line) { const top = line.offsetTop - box.offsetTop; if (top < box.scrollTop + 40 || top > box.scrollTop + box.clientHeight - 60) box.scrollTop = top - box.clientHeight / 3; } page.current?.scrollTo?.(0, 0); }, [feature.id, open]);
  return (
    <div className="guide">
      <nav ref={list} className="guide-contents" aria-label="Contents">
        {data.modules.map((name) => (
          <section key={name}>
            <button type="button" aria-expanded={open === name} onClick={() => setOpen(open === name ? null : name)}><Art name={name} />{name}<ChevronDown className={cn('size-4', open !== name && '-rotate-90')} aria-hidden="true" /></button>
            {open === name && <ul>{data.features.filter((item) => item.group === name).map((item) => <li key={item.id}><Link to={hrefOf({ feature: item.id })} aria-current={item.id === feature.id ? 'page' : undefined}>{item.name}</Link></li>)}</ul>}
          </section>
        ))}
      </nav>
      <article className="guide-page" aria-label={feature.name}>
        <header>
          <Art name={feature.group} />
          <div><p>{feature.group}</p><h2>{feature.name}</h2></div>
          <SegmentedControl label="Part" items={PARTS.map((item) => ({ value: item.id, label: item.title }))} value={part} onChange={onPart} />
        </header>
        <div ref={page} className="guide-body" tabIndex={0} aria-label={PARTS.find((item) => item.id === part).title}>
          {part === 'screen' && <><p className="guide-lead">{feature.description}</p><ScreenPicture key={feature.id} feature={feature} eager className="guide-shot" /></>}
          {part === 'controls' && <Controls feature={feature} form={form} />}
          {part === 'workflow' && <Workflow form={form} flow={flow} byId={byId} onOpen={onOpen} />}
          {part === 'practice' && <Practice feature={feature} form={form} flow={flow} />}
        </div>
        <footer>
          <Button variant="ghost" disabled={!before} onClick={() => onOpen(before.id)}><ChevronLeft aria-hidden="true" />{before?.name ?? 'Start'}</Button>
          <span className="flex gap-2">
            {can.show && <Button variant="secondary" size="sm" onClick={can.show}><Play aria-hidden="true" />Show me</Button>}
            {can.live && <Button asChild variant="secondary" size="sm"><Link to={feature.path}>Open page<ArrowUpRight aria-hidden="true" /></Link></Button>}
          </span>
          <Button variant="ghost" disabled={!after} onClick={() => onOpen(after.id)}>{after?.name ?? 'End'}<ChevronRight aria-hidden="true" /></Button>
        </footer>
      </article>
    </div>
  );
}
