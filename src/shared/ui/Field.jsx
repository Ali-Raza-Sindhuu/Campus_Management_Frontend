import { Children, forwardRef, isValidElement, useId, useState } from 'react';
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
        <label htmlFor={id} className="text-sm font-medium text-ink-700">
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

const controlBase = 'w-full rounded-md border bg-white px-3 text-sm text-ink-900 shadow-xs transition placeholder:text-ink-400 hover:border-ink-400 focus:border-brand-600 focus:shadow-focus focus:outline-none disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-500';
const controlState = (invalid) => (invalid ? 'border-danger-700 focus:border-danger-700 focus:shadow-[0_0_0_3px_rgb(180_35_24/0.15)]' : 'border-ink-300');

export const Input = forwardRef(function Input({ invalid, className, ...props }, ref) {
  return <input ref={ref} aria-invalid={invalid || undefined} className={cn(controlBase, 'h-10', controlState(invalid), className)} {...props} />;
});

export const Textarea = forwardRef(function Textarea({ invalid, className, rows = 5, ...props }, ref) {
  return <textarea ref={ref} rows={rows} aria-invalid={invalid || undefined} className={cn(controlBase, 'min-h-28 resize-y py-2.5 leading-6', controlState(invalid), className)} {...props} />;
});

const EMPTY_OPTION_VALUE = '__radix_select_empty__';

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
    'aria-describedby': ariaDescribedBy,
    'aria-label': ariaLabel,
  },
  ref,
) {
  const options = extractSelectOptions(children);
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(() =>
    defaultValue !== undefined ? String(defaultValue) : (options[0]?.value ?? ''),
  );
  const currentValue = isControlled ? String(value ?? '') : uncontrolledValue;
  const radixValue = currentValue === '' ? EMPTY_OPTION_VALUE : currentValue;
  const hasCurrentOption = options.some((option) => option.value === currentValue);
  const selectedOption = options.find((option) => option.value === currentValue);

  const handleValueChange = (nextRadixValue) => {
    const nextValue = nextRadixValue === EMPTY_OPTION_VALUE ? '' : nextRadixValue;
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
      value={hasCurrentOption ? radixValue : undefined}
      onValueChange={handleValueChange}
      disabled={disabled}
      required={required}
      name={name}
    >
      <SelectPrimitive.Trigger
        ref={ref}
        id={id}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-invalid={invalid || undefined}
        onBlur={onBlur}
        className={cn(
          controlBase,
          'flex h-10 cursor-pointer items-center justify-between gap-2 text-left',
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
          sideOffset={4}
          className="z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border border-ink-200 bg-white text-ink-900 shadow-overlay data-[state=open]:animate-[fade-in_120ms_ease-out]"
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((option) => {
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

/** Dropzone-style file input showing the chosen file name. */
export const FileInput = forwardRef(function FileInput({ invalid, accept, hint, fileName, className, ...props }, ref) {
  return (
    <label className={cn('flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed bg-ink-25 px-6 py-7 text-center transition hover:border-brand-300 hover:bg-brand-50/40 focus-within:shadow-focus', invalid ? 'border-danger-700' : 'border-ink-300', className)}>
      <span className="flex size-10 items-center justify-center rounded-full bg-white text-brand-600 shadow-xs"><Upload className="size-5" aria-hidden="true" /></span>
      <span className="text-sm font-medium text-ink-800">{fileName ?? <><span className="text-brand-600">Choose a file</span> or drag it here</>}</span>
      {hint && <span className="text-xs text-ink-500">{hint}</span>}
      <input ref={ref} type="file" accept={accept} className="sr-only" {...props} />
    </label>
  );
});
