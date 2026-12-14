import { forwardRef, useId } from 'react';
import { AlertCircle, Upload } from 'lucide-react';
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

const controlBase = 'w-full rounded-md border bg-white px-3 text-[15px] text-ink-900 shadow-xs transition placeholder:text-ink-400 hover:border-ink-400 focus:border-brand-600 focus:shadow-focus focus:outline-none disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-500';
const controlState = (invalid) => (invalid ? 'border-danger-700 focus:border-danger-700 focus:shadow-[0_0_0_3px_rgb(180_35_24/0.15)]' : 'border-ink-300');

export const Input = forwardRef(function Input({ invalid, className, ...props }, ref) {
  return <input ref={ref} aria-invalid={invalid || undefined} className={cn(controlBase, 'h-11', controlState(invalid), className)} {...props} />;
});

export const Textarea = forwardRef(function Textarea({ invalid, className, rows = 5, ...props }, ref) {
  return <textarea ref={ref} rows={rows} aria-invalid={invalid || undefined} className={cn(controlBase, 'min-h-28 resize-y py-2.5 leading-6', controlState(invalid), className)} {...props} />;
});

export const Select = forwardRef(function Select({ invalid, className, children, ...props }, ref) {
  return (
    <select ref={ref} aria-invalid={invalid || undefined} className={cn(controlBase, 'h-11 cursor-pointer appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 20 20%27 fill=%27%236B7385%27%3E%3Cpath d=%27M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z%27/%3E%3C/svg%3E")] bg-[length:20px] bg-[right_10px_center] bg-no-repeat pr-10', controlState(invalid), className)} {...props}>
      {children}
    </select>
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
