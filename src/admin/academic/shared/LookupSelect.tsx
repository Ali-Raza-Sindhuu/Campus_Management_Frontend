import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronsUpDown, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getAcademicLookup, type AcademicLookupOption } from '@/services/academicModuleService';

interface LookupSelectProps {
  resource: string;
  value: string | number | null;
  onChange: (value: string) => void;
  onSelectOption?: (option: AcademicLookupOption | null) => void;
  loadOptions?: () => Promise<AcademicLookupOption[]>;
  placeholder?: string;
  disabled?: boolean;
  allowClear?: boolean;
  className?: string;
}

export function LookupSelect({
  resource,
  value,
  onChange,
  onSelectOption,
  loadOptions,
  placeholder = 'Select a record',
  disabled = false,
  allowClear = false,
  className,
}: LookupSelectProps) {
  const [options, setOptions] = useState<AcademicLookupOption[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const load = loadOptions ?? (() => getAcademicLookup(resource));
    void load().then((rows) => {
      if (active) setOptions(rows);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Unable to load lookup options.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [loadOptions, resource, attempt]);

  const visibleOptions = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return term ? options.filter((option) => option.label.toLocaleLowerCase().includes(term)) : options;
  }, [options, search]);
  const selected = options.find((option) => String(option.id) === String(value ?? ''));

  return (
    <div className={cn('relative', className)}>
      <Button
        type="button"
        variant="outline"
        disabled={disabled || loading || Boolean(error)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="academic-form-control w-full justify-between font-normal"
        onClick={() => { setOpen((current) => !current); setSearch(''); }}
      >
        <span className="truncate">{selected?.label ?? (loading ? 'Loading options…' : placeholder)}</span>
        <ChevronsUpDown className="size-4 shrink-0 text-ink-muted" />
      </Button>
      {error && (
        <div className="mt-1 flex items-center justify-between gap-2 text-xs text-danger">
          <span>{error}</span>
          <button type="button" className="font-semibold underline" onClick={() => setAttempt((current) => current + 1)}>Retry</button>
        </div>
      )}
      {open && !disabled && (
        <div className="absolute z-30 mt-1 w-full min-w-[220px] rounded-lg border border-line bg-surface shadow-lg">
          <label className="flex items-center gap-2 border-b border-line px-3 py-2">
            <Search className="size-4 text-ink-muted" aria-hidden="true" />
            <input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search options" className="w-full bg-transparent text-sm outline-none" />
          </label>
          <div role="listbox" className="max-h-56 overflow-y-auto p-1">
            {allowClear && (
              <button
                type="button"
                role="option"
                aria-selected={!value}
                onClick={() => { onChange(''); onSelectOption?.(null); setOpen(false); }}
                className="w-full rounded-md px-3 py-2 text-left text-sm text-ink-muted hover:bg-neutral-soft"
              >
                {placeholder}
              </button>
            )}
            {visibleOptions.length === 0
              ? <p className="px-3 py-4 text-center text-sm text-ink-muted">{options.length ? 'No matching options.' : 'No options available.'}</p>
              : visibleOptions.map((option) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={String(option.id) === String(value ?? '')}
                  key={option.id}
                  onClick={() => { onChange(String(option.id)); onSelectOption?.(option); setOpen(false); }}
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm hover:bg-neutral-soft"
                >
                  {option.label}
                  {String(option.id) === String(value ?? '') && <Check className="size-4 text-primary" aria-hidden="true" />}
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
