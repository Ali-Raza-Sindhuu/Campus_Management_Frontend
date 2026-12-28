import { Children, Suspense, forwardRef, isValidElement, lazy, useCallback, useEffect, useId, useRef, useState } from 'react';
import { Select as SelectPrimitive } from 'radix-ui';
import { AlertCircle, Check, ChevronDown, Upload } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

/** Label + control + helper/error — docs/10 §5.2. Pass `children` as a render function receiving { id, describedBy, invalid }. */
export function Field({ label, required, helper, error, className, children }) {
  const id = useId();
  const describedBy = error || helper ? `${id}-desc` : undefined;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={id} className="text-[13px] font-medium text-ink-700">
          {label}
          {required && <span className="ml-0.5 text-brand-600" aria-hidden="true">*</span>}
        </label>
      )}
      {children({ id, describedBy, invalid: Boolean(error) })}
      {error ? (
        <p id={describedBy} className="flex items-center gap-1.5 text-[13px] text-danger-700" role="alert">
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : helper ? (
        <p id={describedBy} className="text-[13px] text-ink-500">{helper}</p>
      ) : null}
    </div>
  );
}

const controlBase = 'w-full rounded-lg border bg-white px-3 text-sm text-ink-900 transition placeholder:text-ink-400 hover:border-ink-400 focus:border-brand-600 focus:shadow-focus focus:outline-none disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-500';
const controlState = (invalid) => (invalid ? 'border-danger-700 focus:border-danger-700 focus:shadow-[0_0_0_3px_rgb(180_35_24/0.15)]' : 'border-ink-300');

// The calendar is loaded with the first form that has a date in it.
const DATE_PICKERS = { date: lazy(() => import('./DateTimePicker').then((ui) => ({ default: ui.DatePicker }))), 'datetime-local': lazy(() => import('./DateTimePicker').then((ui) => ({ default: ui.DateTimePicker }))) };

/** A date is always picked and shown as "28 Dec 2026" (docs/10 §5.2): the browser's own box shows day and month in the order of the computer. */
export const Input = forwardRef(function Input({ invalid, describedBy, className, ...props }, ref) {
  const Picker = DATE_PICKERS[props.type];
  if (Picker) return <Suspense fallback={<div className={cn('h-9 w-full rounded-lg border border-ink-300 bg-white', className)} />}><Picker ref={ref} invalid={invalid} aria-describedby={describedBy} className={className} {...props} /></Suspense>;
  return <input ref={ref} aria-invalid={invalid || undefined} aria-describedby={describedBy} className={cn(controlBase, 'h-9', controlState(invalid), className)} {...props} />;
});

export const Textarea = forwardRef(function Textarea({ invalid, describedBy, className, rows = 4, ...props }, ref) {
  return <textarea ref={ref} rows={rows} aria-invalid={invalid || undefined} aria-describedby={describedBy} className={cn(controlBase, 'min-h-20 resize-y py-2 leading-6', controlState(invalid), className)} {...props} />;
});

const EMPTY_OPTION_VALUE = '__radix_select_empty__';

/** The words of an option, also when it is written as `{code} · {name}`. */
const optionText = (label) => Children.toArray(label).join('');

function extractSelectOptions(children) {
  const options = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === 'option') {
      const rawValue = child.props.value ?? (typeof child.props.children === 'string' ? child.props.children : '');
      options.push({
        value: String(rawValue),
        label: child.props.children,
        disabled: Boolean(child.props.disabled),
      });
      return;
    }
    if (child.props?.children) {
      options.push(...extractSelectOptions(child.props.children));
    } else if (typeof child.type === 'function' && import.meta.env.DEV) {
      // The list is read from the <option> elements; a component's own output is not seen here and the list stays empty.
      console.error(`Select: write the options as {${child.type.name || 'options'}(…)}, not as a component.`);
    }
  });
  return options;
}

export const Select = forwardRef(function Select(
  {
    invalid,
    className,
    children,
    value,
    defaultValue,
    onChange,
    onValueChange,
    onBlur,
    name,
    id,
    disabled,
    required,
    'aria-describedby': ariaDescribedByProp,
    describedBy,
    'aria-label': ariaLabel,
    align = 'start',
    searchable = true,
    searchPlaceholder = 'Search options…',
  },
  ref,
) {
  const ariaDescribedBy = ariaDescribedByProp ?? describedBy;
  const options = extractSelectOptions(children);
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(() =>
    defaultValue !== undefined ? String(defaultValue) : (options[0]?.value ?? ''),
  );
  const currentValue = isControlled ? String(value ?? '') : uncontrolledValue;
  const radixValue = currentValue === '' ? EMPTY_OPTION_VALUE : currentValue;
  const hasCurrentOption = options.some((option) => option.value === currentValue);
  const selectedOption = options.find((option) => option.value === currentValue);
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const visibleOptions = searchable && searchTerm.trim()
    ? options.filter((option) => optionText(option.label).toLowerCase().includes(searchTerm.trim().toLowerCase()))
    : options;

  // Radix puts the focus on the selected option when the list opens. The search box takes it back, so a name can be
  // typed at once; on a touch screen it does not, because the keyboard would cover the list.
  const searchRef = useRef(null);
  useEffect(() => {
    if (!open || !searchable || window.matchMedia?.('(pointer: coarse)').matches) return undefined;
    const timer = setTimeout(() => searchRef.current?.focus({ preventScroll: true }), 40);
    return () => clearTimeout(timer);
  }, [open, searchable]);
  /** Moving the pointer over an option gives it the focus: the next letter still belongs to the search box. */
  const typeIntoSearch = (event) => {
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey || event.target === searchRef.current) return;
    if (event.key === ' ' && !searchTerm) return; // the space bar still picks an option
    searchRef.current?.focus({ preventScroll: true });
    event.stopPropagation();
  };
  const onSearchKeyDown = (event) => {
    if (['ArrowDown', 'ArrowUp', 'Escape', 'Tab'].includes(event.key)) return; // into the list, or close it
    event.stopPropagation();
    const first = visibleOptions.find((option) => !option.disabled);
    if (event.key !== 'Enter') return;
    event.preventDefault();
    if (searchTerm.trim() && first) { handleValueChange(first.value === '' ? EMPTY_OPTION_VALUE : first.value); setOpen(false); setSearchTerm(''); }
  };

  // react-hook-form's register() gives no value prop: it writes the default / reset value to `ref.value`.
  // The ref is a hidden input whose value setter feeds the displayed selection, so edit forms show the saved value.
  const triggerRef = useRef(null);
  const hiddenRef = useRef(null);
  const nativeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  const bindInput = useCallback((node) => {
    hiddenRef.current = node;
    if (node && !node.dataset.bound) {
      node.dataset.bound = 'true';
      Object.defineProperty(node, 'value', {
        configurable: true,
        get() { return nativeValue.get.call(this); },
        set(next) { nativeValue.set.call(this, next ?? ''); setUncontrolledValue(next === null || next === undefined ? '' : String(next)); },
      });
      node.focus = () => triggerRef.current?.focus();
    }
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  }, [ref]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleValueChange = (nextRadixValue) => {
    const nextValue = nextRadixValue === EMPTY_OPTION_VALUE ? '' : nextRadixValue;
    // The hidden input carries `name`, so FormData reads the real value and never Radix's
    // internal empty-option sentinel. Written natively to skip the setter defined above.
    if (hiddenRef.current) nativeValue.set.call(hiddenRef.current, nextValue);
    if (!isControlled) {
      setUncontrolledValue(nextValue);
    }
    onValueChange?.(nextValue);
    onChange?.({
      target: { value: nextValue, name },
      currentTarget: { value: nextValue, name },
    });
  };

  return (
    <SelectPrimitive.Root
      value={hasCurrentOption ? radixValue : ''}
      onValueChange={handleValueChange}
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setSearchTerm('');
      }}
      disabled={disabled}
      required={required}
    >
      <input ref={bindInput} type="hidden" name={name} defaultValue={currentValue} aria-hidden="true" tabIndex={-1} />
      <SelectPrimitive.Trigger
        ref={triggerRef}
        id={id}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-invalid={invalid || undefined}
        onBlur={onBlur}
        className={cn(
          controlBase,
          'flex h-9 cursor-pointer items-center justify-between gap-2 text-left',
          controlState(invalid),
          className,
        )}
      >
        <span className="min-w-0 flex-1 truncate">
          <SelectPrimitive.Value placeholder={selectedOption?.label ?? 'Select…'}>
            {selectedOption?.label}
          </SelectPrimitive.Value>
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="size-4 shrink-0 text-ink-500" aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          side="bottom"
          align={align}
          sideOffset={4}
          avoidCollisions
          collisionPadding={{ top: 120, bottom: 12, left: 12, right: 12 }}
          onKeyDownCapture={searchable ? typeIntoSearch : undefined}
          className="z-50 max-h-[min(18rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] max-w-[min(28rem,calc(100vw-24px))] overflow-y-auto rounded-md border border-ink-200 bg-white text-ink-900 shadow-overlay data-[state=open]:animate-[fade-in_120ms_ease-out]"
        >
          {searchable && (
            <div className="sticky top-0 z-10 border-b border-ink-100 bg-white p-2">
              <input
                ref={searchRef}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                onKeyDown={onSearchKeyDown}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-9 w-full rounded-lg border border-ink-300 bg-white px-3 text-sm text-ink-900 shadow-xs outline-none placeholder:text-ink-400 focus:border-brand-600 focus:shadow-focus"
              />
            </div>
          )}
          <SelectPrimitive.Viewport className="p-1">
            {visibleOptions.length === 0 && <p className="px-2.5 py-3 text-sm text-ink-500">No matching options</p>}
            {visibleOptions.map((option) => {
              const itemValue = option.value === '' ? EMPTY_OPTION_VALUE : option.value;
              return (
                <SelectPrimitive.Item
                  key={itemValue}
                  value={itemValue}
                  disabled={option.disabled}
                  className="relative flex cursor-pointer select-none items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-sm text-ink-800 outline-none transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-ink-50 data-[state=checked]:bg-brand-50 data-[state=checked]:font-semibold data-[state=checked]:text-brand-700"
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator>
                    <Check className="size-4 shrink-0 text-brand-600" aria-hidden="true" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              );
            })}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
});

export const Checkbox = forwardRef(function Checkbox({ label, className, ...props }, ref) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3 text-sm text-ink-700', className)}>
      <input ref={ref} type="checkbox" className="mt-0.5 size-4 shrink-0 cursor-pointer rounded-sm border-ink-300 accent-brand-600" {...props} />
      <span>{label}</span>
    </label>
  );
});

/**
 * Dropzone file input — click to browse OR drag & drop a file onto it. Dropped files are put on the
 * real <input type="file"> and a native `change` event is fired, so callers' onChange handlers work unchanged.
 */
export const FileInput = forwardRef(function FileInput({ invalid, describedBy: _describedBy, accept, hint, fileName, className, ...props }, ref) {
  const [dragging, setDragging] = useState(false);
  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    const input = event.currentTarget.querySelector('input[type="file"]');
    if (!input || !event.dataTransfer?.files?.length) return;
    input.files = event.dataTransfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  return (
    <label
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cn('flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-7 text-center transition focus-within:shadow-focus',
        dragging ? 'border-brand-500 bg-brand-50' : 'bg-ink-25 hover:border-ink-400 hover:bg-ink-50',
        invalid ? 'border-danger-700' : !dragging && 'border-ink-300', className)}>
      <span className="flex size-10 items-center justify-center rounded-full bg-white text-brand-600 shadow-xs"><Upload className="size-5" aria-hidden="true" /></span>
      <span className="text-sm font-medium text-ink-800">{dragging ? 'Drop the file to upload' : fileName ?? <><span className="text-brand-600">Choose a file</span> or drag it here</>}</span>
      {hint && <span className="text-xs text-ink-500">{hint}</span>}
      <input ref={ref} type="file" accept={accept} className="sr-only" {...props} />
    </label>
  );
});
