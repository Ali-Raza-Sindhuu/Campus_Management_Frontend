import { useEffect, useRef, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Input } from './input';
import { cn } from '@/lib/utils';
import type { FormControlFieldProps } from './field-control';

export type DateDisplayFormat = 'dd/mm/yyyy' | 'dd-mm-yyyy';

type DateInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> &
  FormControlFieldProps & {
    value: string;
    onChange: (value: string) => void;
    onRawChange?: (rawValue: string) => void;
    showCalendarIcon?: boolean;
    dateFormat?: DateDisplayFormat;
    valueMode?: 'iso' | 'display';
  };

export function isRealCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function parseIsoDateParts(value: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return isRealCalendarDate(year, month, day) ? { year, month, day } : null;
}

export function formatIsoToDisplayDate(value: string, format: DateDisplayFormat = 'dd/mm/yyyy'): string {
  const parts = parseIsoDateParts(value);
  if (!parts) return value;
  const separator = format === 'dd-mm-yyyy' ? '-' : '/';
  return `${String(parts.day).padStart(2, '0')}${separator}${String(parts.month).padStart(2, '0')}${separator}${parts.year}`;
}

export function parseDisplayDateToIso(value: string, format: DateDisplayFormat = 'dd/mm/yyyy'): string | null {
  const pattern = format === 'dd-mm-yyyy'
    ? /^(\d{2})-(\d{2})-(\d{4})$/
    : /^(\d{2})\/(\d{2})\/(\d{4})$/;
  const match = pattern.exec(value.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (!isRealCalendarDate(year, month, day)) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function resolveIsoDate(value: string, format: DateDisplayFormat): string {
  if (!value) return '';
  if (parseIsoDateParts(value)) return value.slice(0, 10);
  return parseDisplayDateToIso(value, format) ?? '';
}

export function DateInput({
  value,
  onChange,
  onRawChange,
  placeholder,
  onBlur,
  showCalendarIcon = false,
  dateFormat = 'dd/mm/yyyy',
  valueMode = 'iso',
  className,
  ...props
}: DateInputProps) {
  const resolvedPlaceholder = placeholder ?? (dateFormat === 'dd-mm-yyyy' ? 'dd-mm-yyyy' : 'DD/MM/YYYY');
  const [displayValue, setDisplayValue] = useState(() => formatIsoToDisplayDate(value, dateFormat));
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const iso = resolveIsoDate(value, dateFormat);
    const parts = iso ? parseIsoDateParts(iso) : null;
    return parts ? new Date(parts.year, parts.month - 1, 1) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  });
  const wrapperRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    setDisplayValue(formatIsoToDisplayDate(value, dateFormat));
    const iso = resolveIsoDate(value, dateFormat);
    const parts = iso ? parseIsoDateParts(iso) : null;
    if (parts) setVisibleMonth(new Date(parts.year, parts.month - 1, 1));
  }, [value, dateFormat]);

  useEffect(() => {
    if (!calendarOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !wrapperRef.current?.contains(event.target)) setCalendarOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, [calendarOpen]);

  const daysInMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate();
  const firstWeekday = visibleMonth.getDay();
  const calendarDays = Array.from({ length: firstWeekday + daysInMonth }, (_, index) => index < firstWeekday ? null : index - firstWeekday + 1);
  const selectedDate = resolveIsoDate(value, dateFormat);
  const monthLabel = visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const chooseDate = (day: number) => {
    const iso = `${visibleMonth.getFullYear()}-${String(visibleMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const formatted = formatIsoToDisplayDate(iso, dateFormat);
    setDisplayValue(formatted);
    onRawChange?.(formatted);
    onChange(valueMode === 'display' ? formatted : iso);
    setCalendarOpen(false);
  };

  const allowedCharsRegex = dateFormat === 'dd-mm-yyyy' ? /[^\d-]/g : /[^\d/]/g;

  const input = (
    <Input
      {...props}
      className={cn(className, showCalendarIcon && 'pr-10')}
      type="text"
      inputMode="numeric"
      placeholder={resolvedPlaceholder}
      value={displayValue}
      onChange={(event) => {
        const next = event.target.value.replace(allowedCharsRegex, '').slice(0, 10);
        setDisplayValue(next);
        onRawChange?.(next);
        if (valueMode === 'display') {
          onChange(next);
          return;
        }
        const iso = parseDisplayDateToIso(next, dateFormat);
        if (iso || next === '') onChange(iso ?? '');
      }}
      onBlur={(event) => {
        const iso = parseDisplayDateToIso(event.target.value, dateFormat);
        if (iso) {
          const formatted = formatIsoToDisplayDate(iso, dateFormat);
          setDisplayValue(formatted);
          onChange(valueMode === 'display' ? formatted : iso);
        }
        onBlur?.(event);
      }}
    />
  );

  if (!showCalendarIcon) return input;
  return (
    <span ref={wrapperRef} className="relative block" onKeyDown={(event) => { if (event.key === 'Escape') setCalendarOpen(false); }}>
      {input}
      <button
        type="button"
        aria-label={calendarOpen ? 'Close calendar' : 'Open calendar'}
        aria-expanded={calendarOpen}
        disabled={props.disabled}
        onClick={() => setCalendarOpen((open) => !open)}
        className="absolute right-2 top-1/2 z-10 grid size-7 -translate-y-1/2 place-items-center rounded-md text-ink-muted hover:bg-neutral-soft hover:text-primary"
      >
        <CalendarDays className="size-4" />
      </button>
      {calendarOpen ? (
        <span role="dialog" aria-label="Choose a date" className="absolute right-0 top-full z-40 mt-1 block w-[280px] rounded-xl border border-line bg-popover p-3 text-popover-foreground shadow-lg">
          <span className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Previous month" className="rounded-md p-1.5 text-ink-muted hover:bg-neutral-soft" onClick={() => setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft className="size-4" /></button>
            <span className="text-sm font-semibold">{monthLabel}</span>
            <button type="button" aria-label="Next month" className="rounded-md p-1.5 text-ink-muted hover:bg-neutral-soft" onClick={() => setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight className="size-4" /></button>
          </span>
          <span className="grid grid-cols-7 gap-1 text-center text-[11px] text-ink-muted">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => <span key={day} className="py-1">{day}</span>)}
            {calendarDays.map((day, index) => {
              if (day === null) return <span key={`empty-${index}`} />;
              const dateValue = `${visibleMonth.getFullYear()}-${String(visibleMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              return <button key={dateValue} type="button" aria-pressed={selectedDate === dateValue} onClick={() => chooseDate(day)} className={`grid size-8 place-items-center rounded-md text-xs ${selectedDate === dateValue ? 'bg-primary text-primary-foreground' : 'text-ink hover:bg-primary-soft hover:text-primary'}`}>{day}</button>;
            })}
          </span>
        </span>
      ) : null}
    </span>
  );
}
