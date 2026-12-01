import { useEffect, useRef, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Input } from './input';
import { cn } from '@/lib/utils';
import type { FormControlFieldProps } from './field-control';

type DateInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> &
  FormControlFieldProps & {
    value: string;
    onChange: (value: string) => void;
    showCalendarIcon?: boolean;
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
  showCalendarIcon = false,
  className,
  ...props
}: DateInputProps) {
  const [displayValue, setDisplayValue] = useState(() => toDisplay(value));
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const wrapperRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    setDisplayValue(toDisplay(value));
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (match) setVisibleMonth(new Date(Number(match[1]), Number(match[2]) - 1, 1));
  }, [value]);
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
  const selectedDate = value.slice(0, 10);
  const monthLabel = visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const chooseDate = (day: number) => {
    const iso = `${visibleMonth.getFullYear()}-${String(visibleMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setDisplayValue(toDisplay(iso));
    onChange(iso);
    setCalendarOpen(false);
  };
  const input = (
    <Input
      {...props}
      className={cn(className, showCalendarIcon && 'pr-10')}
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
