import { useId, type ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { FieldControl, fieldDescriptionIds, type FormControlFieldProps } from './field-control';

/** Native select styled to match Input. Native controls keep mobile and keyboard behaviour. */
export function Select({
  className,
  id,
  label,
  hint,
  error,
  fieldClassName,
  'aria-describedby': describedBy,
  'aria-invalid': ariaInvalid,
  ...props
}: ComponentProps<'select'> & FormControlFieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const fieldDescriptions = fieldDescriptionIds(controlId, hint, error);
  const ariaDescribedBy = [describedBy, fieldDescriptions].filter(Boolean).join(' ') || undefined;

  return (
    <FieldControl
      id={controlId}
      label={label}
      hint={hint}
      error={error}
      fieldClassName={fieldClassName}
    >
      <select
        id={controlId}
        data-slot="select"
        aria-describedby={ariaDescribedBy}
        aria-invalid={error ? true : ariaInvalid}
        className={cn(
          'h-10 w-full min-w-0 rounded-lg border border-input bg-white px-3 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger',
          className
        )}
        {...props}
      />
    </FieldControl>
  );
}
