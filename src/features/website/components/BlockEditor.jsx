import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Copy, Images, LayoutGrid, List, Milestone, Plus, Rows3, Table2, Trash2, TrendingUp, Type } from 'lucide-react';
import { Button, Checkbox, Field, Input, Textarea } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { PhotoField } from './WebsiteUi';

/** The blocks a page is made of — same types as the public `CmsSections`. */
export const BLOCKS = {
  text: { label: 'Heading and text', hint: 'A heading with a paragraph', icon: Type, start: () => ({ type: 'text', title: '', text: '' }) },
  feature: { label: 'Photo and text', hint: 'A photo beside text and key points', icon: Rows3, start: () => ({ type: 'feature', title: '', text: '', image: '', imageAlt: '', points: [], reverse: false }) },
  cards: { label: 'Cards', hint: 'Three in a row, with or without photos', icon: LayoutGrid, start: () => ({ type: 'cards', title: '', items: [card(), card(), card()] }) },
  gallery: { label: 'Photos', hint: 'A grid of photos', icon: Images, start: () => ({ type: 'gallery', title: '', items: [{ image: '', caption: '' }] }) },
  list: { label: 'List', hint: 'Lines with check marks', icon: List, start: () => ({ type: 'list', title: '', items: [''] }) },
  table: { label: 'Table', hint: 'Columns and rows', icon: Table2, start: () => ({ type: 'table', title: '', columns: ['', ''], rows: [['', '']] }) },
  stats: { label: 'Numbers', hint: 'Up to four big numbers', icon: TrendingUp, start: () => ({ type: 'stats', items: [{ value: '', label: '' }] }) },
  timeline: { label: 'Timeline', hint: 'Years and what happened', icon: Milestone, start: () => ({ type: 'timeline', items: [{ year: '', title: '', text: '' }] }) },
};
function card() { return { title: '', text: '', image: '' }; }
export const blockTitle = (block) => block.title || (block.type === 'stats' ? block.items.map((item) => item.value).filter(Boolean).join(', ') : block.type === 'timeline' ? block.items.map((item) => item.year).filter(Boolean).join(', ') : '') || 'Nothing written yet';
export const moveItem = (list, from, to) => { if (to < 0 || to >= list.length) return list; const next = [...list]; next.splice(to, 0, ...next.splice(from, 1)); return next; };

const Mini = ({ label, onClick, disabled, danger, children }) => <Button type="button" size="icon-sm" variant="ghost" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={danger ? 'text-danger-700' : undefined}>{children}</Button>;

/** Repeating lines of a block. `render(item, set, index)` draws one line. */
function Lines({ items, onChange, start, addLabel, max = 40, render, label }) {
  return (
    <div>
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li key={index} className="flex items-start gap-1.5">
            <div className="min-w-0 flex-1">{render(item, (value) => onChange(items.map((old, at) => (at === index ? value : old))), index)}</div>
            <div className="flex shrink-0 max-sm:flex-col"><Mini label={`Move ${label} ${index + 1} up`} disabled={!index} onClick={() => onChange(moveItem(items, index, index - 1))}><ArrowUp /></Mini><Mini label={`Remove ${label} ${index + 1}`} danger disabled={items.length === 1} onClick={() => onChange(items.filter((_, at) => at !== index))}><Trash2 /></Mini></div>
          </li>
        ))}
      </ul>
      {items.length < max && <Button type="button" size="sm" variant="ghost" className="-ml-2 mt-2" onClick={() => onChange([...items, start()])}><Plus className="size-4" />{addLabel}</Button>}
    </div>
  );
}

function BlockFields({ block, onChange, error }) {
  const set = (change) => onChange({ ...block, ...change });
  const title = (required) => <Field label="Heading" required={required} error={error('title')}>{(field) => <Input {...field} value={block.title ?? ''} onChange={(event) => set({ title: event.target.value })} maxLength={160} />}</Field>;
  const line = (value, change, name, message) => <Input aria-label={name} placeholder={name} invalid={Boolean(message)} title={message} value={value ?? ''} onChange={(event) => change(event.target.value)} />;
  const lines = (props) => <Lines items={block.items} onChange={(items) => set({ items })} {...props} />;
  switch (block.type) {
    case 'text': return <>{title(true)}<Field label="Text" required error={error('text')}>{(field) => <Textarea {...field} rows={5} value={block.text} onChange={(event) => set({ text: event.target.value })} maxLength={6000} />}</Field></>;
    case 'feature': return (
      <>
        {title(true)}
        <Field label="Text" required error={error('text')}>{(field) => <Textarea {...field} rows={4} value={block.text} onChange={(event) => set({ text: event.target.value })} maxLength={4000} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2"><PhotoField value={block.image} onChange={(image) => set({ image })} error={error('image')} ratio="aspect-[4/3]" /><div className="space-y-4"><Field label="What the photo shows" helper="Read aloud to people who cannot see it.">{(field) => <Input {...field} value={block.imageAlt ?? ''} onChange={(event) => set({ imageAlt: event.target.value })} maxLength={200} />}</Field><Checkbox label="Photo on the right" checked={Boolean(block.reverse)} onChange={(event) => set({ reverse: event.target.checked })} /></div></div>
        <div><p className="mb-2 text-[13px] font-medium text-ink-700">Key points</p>{block.points?.length ? <Lines items={block.points} onChange={(points) => set({ points })} start={() => ''} addLabel="Add point" max={10} label="point" render={(item, change, index) => line(item, change, 'Point', error(`points.${index}`))} /> : <Button type="button" size="sm" variant="ghost" className="-ml-2" onClick={() => set({ points: [''] })}><Plus className="size-4" />Add point</Button>}{block.points?.length === 1 && <Button type="button" size="sm" variant="ghost" onClick={() => set({ points: [] })}>No points</Button>}</div>
      </>
    );
    case 'cards': return <>{title()}{lines({ start: card, addLabel: 'Add card', label: 'card', render: (item, change, index) => <div className="grid gap-3 rounded-lg border border-ink-200 p-3 sm:grid-cols-[110px_minmax(0,1fr)]"><PhotoField label="Photo" value={item.image} onChange={(image) => change({ ...item, image })} ratio="aspect-[4/3]" /><div className="space-y-2">{line(item.title, (value) => change({ ...item, title: value }), 'Title', error(`items.${index}.title`))}<Textarea aria-label="Text" placeholder="Text" rows={3} value={item.text ?? ''} onChange={(event) => change({ ...item, text: event.target.value })} maxLength={800} /></div></div> })}</>;
    case 'gallery': return <>{title()}{lines({ start: () => ({ image: '', caption: '' }), addLabel: 'Add photo', label: 'photo', render: (item, change, index) => <div className="grid items-end gap-3 sm:grid-cols-[130px_minmax(0,1fr)]"><PhotoField label="Photo" required value={item.image} onChange={(image) => change({ ...item, image })} error={error(`items.${index}.image`)} ratio="aspect-[4/3]" />{line(item.caption, (caption) => change({ ...item, caption }), 'Caption')}</div> })}</>;
    case 'list': return <>{title()}{lines({ start: () => '', addLabel: 'Add line', label: 'line', render: (item, change, index) => line(item, change, 'Line', error(`items.${index}`)) })}</>;
    case 'stats': return lines({ start: () => ({ value: '', label: '' }), addLabel: 'Add number', max: 8, label: 'number', render: (item, change, index) => <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2">{line(item.value, (value) => change({ ...item, value }), 'Number', error(`items.${index}.value`))}{line(item.label, (label) => change({ ...item, label }), 'What it counts', error(`items.${index}.label`))}</div> });
    case 'timeline': return lines({ start: () => ({ year: '', title: '', text: '' }), addLabel: 'Add year', label: 'year', render: (item, change, index) => <div className="grid gap-2 sm:grid-cols-[90px_minmax(0,1fr)]">{line(item.year, (year) => change({ ...item, year }), 'Year', error(`items.${index}.year`))}{line(item.title, (value) => change({ ...item, title: value }), 'Title', error(`items.${index}.title`))}<Textarea aria-label="Text" placeholder="Text" rows={2} className="sm:col-start-2" value={item.text ?? ''} onChange={(event) => change({ ...item, text: event.target.value })} maxLength={600} /></div> });
    case 'table': {
      const columns = (next) => set({ columns: next(block.columns, ''), rows: block.rows.map((row) => next(row, '')) });
      return (
        <>
          {title()}
          <div className="overflow-x-auto"><table className="w-full min-w-[420px] border-separate border-spacing-1.5"><thead><tr>{block.columns.map((column, index) => <th key={index} className="p-0">{line(column, (value) => set({ columns: block.columns.map((old, at) => (at === index ? value : old)) }), `Column ${index + 1}`, error(`columns.${index}`))}</th>)}<th className="w-8" /></tr></thead>
            <tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, index) => <td key={index} className="p-0">{line(cell, (value) => set({ rows: block.rows.map((old, at) => (at === rowIndex ? old.map((item, cellAt) => (cellAt === index ? value : item)) : old)) }), `Row ${rowIndex + 1}, column ${index + 1}`)}</td>)}<td className="w-8 p-0"><Mini label={`Remove row ${rowIndex + 1}`} danger disabled={block.rows.length === 1} onClick={() => set({ rows: block.rows.filter((_, at) => at !== rowIndex) })}><Trash2 /></Mini></td></tr>)}</tbody></table></div>
          <div className="flex flex-wrap gap-1"><Button type="button" size="sm" variant="ghost" onClick={() => set({ rows: [...block.rows, block.columns.map(() => '')] })}><Plus className="size-4" />Add row</Button>{block.columns.length < 8 && <Button type="button" size="sm" variant="ghost" onClick={() => columns((list, empty) => [...list, empty])}><Plus className="size-4" />Add column</Button>}{block.columns.length > 1 && <Button type="button" size="sm" variant="ghost" onClick={() => columns((list) => list.slice(0, -1))}>Remove last column</Button>}</div>
        </>
      );
    }
    default: return null;
  }
}

export function BlockEditor({ blocks, onChange, errors = {} }) {
  const [open, setOpen] = useState(null); const [adding, setAdding] = useState(false);
  const add = (type) => { onChange([...blocks, BLOCKS[type].start()]); setOpen(blocks.length); setAdding(false); };
  return (
    <div>
      <ol className="space-y-2.5">
        {blocks.map((block, index) => {
          const { label, icon: Icon } = BLOCKS[block.type] ?? { label: block.type, icon: Type };
          const prefix = `sections.${index}`; const wrong = Object.keys(errors).some((path) => path === prefix || path.startsWith(`${prefix}.`)); const shown = open === index;
          return (
            <li key={index} className={cn('rounded-xl border bg-white', wrong ? 'border-danger-700' : shown ? 'border-ink-400 shadow-raised' : 'border-ink-200')}>
              <div className="flex items-center gap-1 p-2 pl-3">
                <button type="button" aria-expanded={shown} onClick={() => setOpen(shown ? null : index)} className="flex min-w-0 flex-1 items-center gap-3 rounded-md text-left focus-visible:shadow-focus focus-visible:outline-none">
                  <Icon className="size-4 shrink-0 text-ink-500" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium text-ink-900">{blockTitle(block)}</span><span className={cn('block text-[12px]', wrong ? 'text-danger-700' : 'text-ink-500')}>{wrong ? errors[prefix] ?? 'Something is missing' : label}</span></span><ChevronDown className={cn('size-4 shrink-0 text-ink-400 transition', shown && 'rotate-180')} aria-hidden="true" />
                </button>
                <Mini label="Move up" disabled={!index} onClick={() => { onChange(moveItem(blocks, index, index - 1)); setOpen(null); }}><ArrowUp /></Mini><Mini label="Move down" disabled={index === blocks.length - 1} onClick={() => { onChange(moveItem(blocks, index, index + 1)); setOpen(null); }}><ArrowDown /></Mini>
              </div>
              {shown && <div className="space-y-4 border-t border-ink-100 p-4"><BlockFields block={block} error={(path) => errors[`${prefix}.${path}`]} onChange={(next) => onChange(blocks.map((old, at) => (at === index ? next : old)))} /><div className="flex justify-between border-t border-ink-100 pt-3"><Button type="button" size="sm" variant="ghost" onClick={() => { onChange([...blocks.slice(0, index + 1), structuredClone(block), ...blocks.slice(index + 1)]); setOpen(index + 1); }}><Copy className="size-4" />Copy block</Button><Button type="button" size="sm" variant="ghost" className="text-danger-700" onClick={() => { onChange(blocks.filter((_, at) => at !== index)); setOpen(null); }}><Trash2 className="size-4" />Remove block</Button></div></div>}
            </li>
          );
        })}
      </ol>
      {adding ? (
        <div className="mt-3 rounded-xl border border-ink-200 bg-white p-3"><div className="mb-2 flex items-center justify-between"><p className="px-1 text-[13.5px] font-semibold text-ink-900">Add a block</p><Button type="button" size="sm" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button></div><div className="grid gap-1.5 sm:grid-cols-2">{Object.entries(BLOCKS).map(([type, { label, hint, icon: Icon }]) => <button key={type} type="button" onClick={() => add(type)} className="flex items-start gap-3 rounded-lg p-2.5 text-left transition hover:bg-ink-50 focus-visible:shadow-focus focus-visible:outline-none"><Icon className="mt-0.5 size-4 text-brand-600" aria-hidden="true" /><span><span className="block text-[13.5px] font-medium text-ink-900">{label}</span><span className="block text-[12.5px] text-ink-500">{hint}</span></span></button>)}</div></div>
      ) : <Button type="button" variant="secondary" className="mt-3 w-full" onClick={() => setAdding(true)}><Plus className="size-4" />Add a block</Button>}
    </div>
  );
}
