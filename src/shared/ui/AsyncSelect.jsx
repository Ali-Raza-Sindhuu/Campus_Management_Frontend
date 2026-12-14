import { useEffect, useRef, useState } from 'react';
import { Popover } from 'radix-ui';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronsUpDown, Loader2, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';

/**
 * AsyncSelect — docs/10 §5.2: searches a `/admin/lookups/*` endpoint (debounced 250 ms) and shows `code · label`.
 * `load(search, signal)` returns [{ id, label, code? }]. `valueLabel` shows the current choice before any search.
 */
export function AsyncSelect({ id, value, valueLabel, onChange, load, queryKey, placeholder = 'Choose…', searchPlaceholder = 'Type to search…', invalid, clearable = true, describedBy, disabled }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(0);
  const [label, setLabel] = useState(valueLabel);
  const listRef = useRef(null);
  const debounced = useDebouncedValue(search);
  const { data: options = [], isFetching } = useQuery({ queryKey: [...queryKey, debounced], queryFn: ({ signal }) => load(debounced, signal), enabled: open, staleTime: 60_000 });

  useEffect(() => { setLabel(valueLabel); }, [valueLabel]);
  useEffect(() => { setActive(0); }, [debounced, open]);
  useEffect(() => { if (!open) setSearch(''); }, [open]);
  useEffect(() => { listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' }); }, [active]);

  const choose = (option) => { setLabel(option?.label ?? null); onChange(option ? option.id : null, option); setOpen(false); };
  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); setActive((index) => Math.min(index + 1, options.length - 1)); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setActive((index) => Math.max(index - 1, 0)); }
    if (event.key === 'Enter' && options[active]) { event.preventDefault(); choose(options[active]); }
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <div className="relative">
        <Popover.Trigger id={id} disabled={disabled} aria-invalid={invalid || undefined} aria-describedby={describedBy}
          className={cn('flex h-11 w-full items-center gap-2 rounded-md border bg-white pl-3 pr-9 text-left text-[15px] shadow-xs transition hover:border-ink-400 focus:border-brand-600 focus:shadow-focus focus:outline-none disabled:cursor-not-allowed disabled:bg-ink-50',
            invalid ? 'border-danger-700' : 'border-ink-300', !value && 'text-ink-400')}>
          <span className="truncate">{value ? label ?? `#${value}` : placeholder}</span>
          <ChevronsUpDown className="absolute right-3 size-4 text-ink-400" aria-hidden="true" />
        </Popover.Trigger>
        {clearable && value && !disabled && (
          <button type="button" onClick={() => choose(null)} className="absolute right-8 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded text-ink-400 hover:bg-ink-100 hover:text-ink-700" aria-label="Clear selection">
            <X className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={6} onKeyDown={onKeyDown} className="z-[60] w-[var(--radix-popover-trigger-width)] min-w-64 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-overlay data-[state=open]:animate-[fade-in_120ms_ease-out]">
          <div className="relative border-b border-ink-100">
            <input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder={searchPlaceholder} aria-label={searchPlaceholder}
              role="combobox" aria-expanded="true" aria-controls={`${id}-options`} aria-activedescendant={options[active] ? `${id}-option-${options[active].id}` : undefined}
              className="h-11 w-full px-3 text-sm focus:outline-none" />
            {isFetching && <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-ink-400" aria-hidden="true" />}
          </div>
          <ul id={`${id}-options`} ref={listRef} role="listbox" className="max-h-64 overflow-y-auto p-1">
            {!isFetching && options.length === 0 && <li className="px-3 py-6 text-center text-sm text-ink-500">No matches</li>}
            {options.map((option, index) => (
              <li key={option.id} id={`${id}-option-${option.id}`} role="option" aria-selected={option.id === value} data-active={index === active}
                onMouseMove={() => setActive(index)} onClick={() => choose(option)}
                className={cn('flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm', index === active ? 'bg-ink-100 text-ink-900' : 'text-ink-700')}>
                <span className="flex-1 truncate">{option.label}</span>
                {option.id === value && <Check className="size-4 text-brand-600" aria-hidden="true" />}
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
