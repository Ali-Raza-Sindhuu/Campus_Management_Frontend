import * as React from 'react';
import { Input as InputPrimitive } from '@base-ui/react/input';
import { cn } from '@/lib/utils';
import { FieldControl, fieldDescriptionIds, type FormControlFieldProps } from './field-control';

export type InputProps = React.ComponentProps<'input'> & FormControlFieldProps;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type,
      id,
      label,
      hint,
      error,
      fieldClassName,
      'aria-describedby': describedBy,
      'aria-invalid': ariaInvalid,
      ...props
    },
    ref
  ) => {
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
        <InputPrimitive
          ref={ref}
          id={controlId}
          type={type}
          data-slot="input"
          aria-describedby={ariaDescribedBy}
          aria-invalid={error ? true : ariaInvalid}
          className={cn(
            'h-10 w-full min-w-0 rounded-lg border border-input bg-white px-3 py-1 text-sm transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/20 dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-danger dark:aria-invalid:ring-danger/20',
            className
          )}
          {...props}
        />
      </FieldControl>
    );
  }
);

Input.displayName = 'Input';

export { Input };
