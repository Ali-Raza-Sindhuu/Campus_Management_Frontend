import { useEffect, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { Input } from './input';
import type { FormControlFieldProps } from './field-control';

type DateInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> &
  FormControlFieldProps & {
    value: string;
    onChange: (value: string) => void;
  };

function toDisplay(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

function toIso(value: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
    ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    : null;
}

export function DateInput({
  value,
  onChange,
  placeholder = 'DD/MM/YYYY',
  onBlur,
  ...props
}: DateInputProps) {
  const [displayValue, setDisplayValue] = useState(() => toDisplay(value));
  useEffect(() => {
    setDisplayValue(toDisplay(value));
  }, [value]);
  return (
    <Input
      {...props}
      type="text"
      inputMode="numeric"
      placeholder={placeholder}
      value={displayValue}
      onChange={(event) => {
        const next = event.target.value.replace(/[^\d/]/g, '').slice(0, 10);
        setDisplayValue(next);
        const iso = toIso(next);
        if (iso || next === '') onChange(iso ?? '');
      }}
      onBlur={(event) => {
        const iso = toIso(event.target.value);
        if (iso) {
          setDisplayValue(toDisplay(iso));
          onChange(iso);
        }
        onBlur?.(event);
      }}
    />
  );
}
