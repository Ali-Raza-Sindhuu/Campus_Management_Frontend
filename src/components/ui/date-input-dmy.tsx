import type { InputHTMLAttributes } from 'react';
import { DateInput, parseDisplayDateToIso } from './date-input';
import type { FormControlFieldProps } from './field-control';

export const DMY_DATE_ERROR = 'Enter a valid date in dd-mm-yyyy format (e.g. 09-08-2005).';

export function validateDmyDateInput(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;
  return parseDisplayDateToIso(trimmed, 'dd-mm-yyyy') ? null : DMY_DATE_ERROR;
}

export type DateInputDMYProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'onChange'
> &
  FormControlFieldProps & {
    value: string;
    onChange: (isoValue: string) => void;
    onValidityChange?: (errorMessage: string | null) => void;
    showCalendarIcon?: boolean;
  };

export function DateInputDMY({
  value,
  onChange,
  onValidityChange,
  onBlur,
  placeholder = 'dd-mm-yyyy',
  showCalendarIcon = true,
  ...props
}: DateInputDMYProps) {
  return (
    <DateInput
      {...props}
      value={value}
      dateFormat="dd-mm-yyyy"
      valueMode="iso"
      placeholder={placeholder}
      showCalendarIcon={showCalendarIcon}
      onRawChange={() => onValidityChange?.(null)}
      onChange={(iso) => {
        onValidityChange?.(null);
        onChange(iso);
      }}
      onBlur={(event) => {
        onValidityChange?.(validateDmyDateInput(event.target.value));
        onBlur?.(event);
      }}
    />
  );
}
