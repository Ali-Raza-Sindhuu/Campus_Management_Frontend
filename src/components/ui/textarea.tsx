import * as React from 'react';
import { cn } from '@/lib/utils';
import { FieldControl, fieldDescriptionIds, type FormControlFieldProps } from './field-control';

type TextareaProps = React.ComponentProps<'textarea'> & FormControlFieldProps;

function Textarea({
  className,
  id,
  label,
  hint,
  error,
  fieldClassName,
  'aria-describedby': describedBy,
  'aria-invalid': ariaInvalid,
  ...props
}: TextareaProps) {
  const generatedId = React.useId();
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
      <textarea
        id={controlId}
        data-slot="textarea"
        aria-describedby={ariaDescribedBy}
        aria-invalid={error ? true : ariaInvalid}
        className={cn(
          'h-10 min-h-10 w-full resize-y rounded-lg border border-input bg-white px-3 py-2 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/20',
          className
        )}
        {...props}
      />
    </FieldControl>
  );
}

export { Textarea };
