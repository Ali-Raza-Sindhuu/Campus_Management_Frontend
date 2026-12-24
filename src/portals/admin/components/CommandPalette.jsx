import { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog as Primitive } from 'radix-ui';
import { useNavigate } from 'react-router-dom';
import { CornerDownLeft, Search } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

/** CommandPalette — docs/10 §5.5: Ctrl/⌘ + K jumps to any page the user can access. Fully keyboard driven. */
export function CommandPalette({ open, onOpenChange, items, placeholder = 'Search pages…' }) {
  const [term, setTerm] = useState('');
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const listRef = useRef(null);

  const results = useMemo(() => {
    const needle = term.trim().toLowerCase();
    return needle ? items.filter((item) => `${item.label} ${item.group} ${item.id}`.toLowerCase().includes(needle)) : items;
  }, [items, term]);

  useEffect(() => { setActive(0); }, [term, open]);
  useEffect(() => { if (!open) setTerm(''); }, [open]);
  useEffect(() => { listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' }); }, [active]);

  const go = (item) => { onOpenChange(false); navigate(item.to); };
  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); setActive((index) => Math.min(index + 1, results.length - 1)); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setActive((index) => Math.max(index - 1, 0)); }
    if (event.key === 'Enter' && results[active]) { event.preventDefault(); go(results[active]); }
  };

  return (
    <Primitive.Root open={open} onOpenChange={onOpenChange}>
      <Primitive.Portal>
        <Primitive.Overlay className="fixed inset-0 z-50 bg-ink-900/50 backdrop-blur-[2px] data-[state=open]:animate-[fade-in_150ms_ease-out]" />
        <Primitive.Content className="fixed left-1/2 top-[12vh] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl bg-white shadow-overlay ring-1 ring-ink-200 focus:outline-none data-[state=open]:animate-[palette-in_180ms_var(--ease-out-soft)]" onKeyDown={onKeyDown}>
          <Primitive.Title className="sr-only">Go to page</Primitive.Title>
          <Primitive.Description className="sr-only">Type to filter pages, use the arrow keys and press Enter to open.</Primitive.Description>
          <div className="flex items-center gap-3 border-b border-ink-200 px-4">
            <Search className="size-5 text-ink-400" aria-hidden="true" />
            <input autoFocus value={term} onChange={(event) => setTerm(event.target.value)} placeholder={placeholder} aria-label={placeholder.replace('…', '')}
              role="combobox" aria-expanded="true" aria-controls="command-results" aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
              className="h-14 flex-1 bg-transparent text-[15px] text-ink-900 placeholder:text-ink-400 focus:outline-none" />
            <kbd className="rounded border border-ink-200 px-1.5 py-0.5 text-[11px] font-medium text-ink-500">Esc</kbd>
          </div>
          <ul id="command-results" ref={listRef} role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
            {results.length === 0 && <li className="px-3 py-10 text-center text-sm text-ink-500">Nothing matches “{term}”.</li>}
            {results.map((item, index) => {
              const Icon = item.icon;
              return (
                <li key={item.id} id={`cmd-${item.id}`} role="option" aria-selected={index === active} data-active={index === active}
                  onMouseMove={() => setActive(index)} onClick={() => go(item)}
                  className={cn('flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5', index === active ? 'bg-brand-50 text-brand-700' : 'text-ink-700')}>
                  <span className={cn('flex size-8 items-center justify-center rounded-md', index === active ? 'bg-white text-brand-600 shadow-xs' : 'bg-ink-100 text-ink-500')}><Icon className="size-4" aria-hidden="true" /></span>
                  <span className="flex-1"><span className="block text-sm font-medium">{item.label}</span><span className="block text-xs text-ink-500">{item.group}</span></span>
                  {index === active && <CornerDownLeft className="size-4" aria-hidden="true" />}
                </li>
              );
            })}
          </ul>
          <div className="flex items-center gap-4 border-t border-ink-100 bg-ink-25 px-4 py-2 text-[11px] text-ink-500">
            <span><kbd className="font-sans font-semibold">↑↓</kbd> navigate</span><span><kbd className="font-sans font-semibold">Enter</kbd> open</span>
          </div>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
