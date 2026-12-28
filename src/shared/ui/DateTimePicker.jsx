import { forwardRef, useMemo, useRef, useState } from 'react';
import { format, isValid } from 'date-fns';
import { Calendar as CalendarIcon, Clock } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
import { Calendar } from './Calendar';
import { Select } from './Field';
import { Popover, PopoverContent, PopoverTrigger } from './Popover';

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const BASE_MINUTES = ['00', '15', '30', '45'];

function parseDateTimeValue(value) {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return isValid(parsed) ? parsed : null;
}

function toParts(dateObj) {
  if (!dateObj) {
    return { date: undefined, hour: '12', minute: '00', ampm: 'AM' };
  }
  const h24 = dateObj.getHours();
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return {
    date: dateObj,
    hour: String(h12).padStart(2, '0'),
    minute: String(dateObj.getMinutes()).padStart(2, '0'),
    ampm,
  };
}

function combineDateTime(date, hour, minute, ampm) {
  if (!date) return null;
  const next = new Date(date);
  let h = parseInt(hour, 10);
  if (ampm === 'PM' && h < 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  next.setHours(h, parseInt(minute, 10), 0, 0);
  return next;
}

function toLocalDateTimeString(dateObj) {
  return dateObj ? format(dateObj, "yyyy-MM-dd'T'HH:mm") : '';
}

/**
 * Carries the picked value in the form. When the date is required and empty the browser stops the form here and says so;
 * a `type="hidden"` input is never checked, so an empty date used to reach the page's own code.
 */
/** The calendar is not a real input: this tells the form around it that something was edited ("Unsaved changes" in the Drawer). */
const tellForm = (box) => box.current?.dispatchEvent(new Event('input', { bubbles: true }));
const outside = (min, max) => [...(min ? [{ before: new Date(`${String(min).slice(0, 10)}T00:00:00`) }] : []), ...(max ? [{ after: new Date(`${String(max).slice(0, 10)}T00:00:00`) }] : [])];

const FormValue = ({ name, value, required }) => (name || required ? (
  <input type="text" name={name} value={value ?? ''} required={required} onChange={() => {}} tabIndex={-1} aria-hidden="true" className="pointer-events-none absolute bottom-0 left-6 size-px opacity-0" />
) : null);

/**
 * Standard Date & Time picker (docs/10 §5.2).
 * Accepts and emits `YYYY-MM-DDTHH:mm` strings via `value` / `onChange` so it drops into
 * existing forms identically to `<Input type="datetime-local" />`.
 */
export const DateTimePicker = forwardRef(function DateTimePicker(
  {
    value,
    defaultValue,
    onChange,
    onValueChange,
    name,
    id,
    disabled,
    required,
    invalid,
    min,
    max,
    placeholder = 'Pick a date',
    showSummary = false,
    className,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
  },
  ref,
) {
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(() => defaultValue ?? '');
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  const rawValue = isControlled ? value : uncontrolledValue;
  const parsed = useMemo(() => parseDateTimeValue(rawValue), [rawValue]);
  const parts = useMemo(() => toParts(parsed), [parsed]);

  const [fallbackTime, setFallbackTime] = useState({ hour: '12', minute: '00', ampm: 'AM' });
  const hour = parsed ? parts.hour : fallbackTime.hour;
  const minute = parsed ? parts.minute : fallbackTime.minute;
  const ampm = parsed ? parts.ampm : fallbackTime.ampm;

  const minuteOptions = useMemo(
    () => (BASE_MINUTES.includes(minute) ? BASE_MINUTES : [...BASE_MINUTES, minute].sort()),
    [minute],
  );

  const emit = (nextDateObj) => {
    const nextString = toLocalDateTimeString(nextDateObj);
    tellForm(box);
    if (!isControlled) {
      setUncontrolledValue(nextString);
    }
    onValueChange?.(nextString);
    onChange?.({
      target: { value: nextString, name },
      currentTarget: { value: nextString, name },
    });
  };

  const handleDateSelect = (nextDate) => {
    if (!nextDate) {
      emit(null);
      return;
    }
    emit(combineDateTime(nextDate, hour, minute, ampm));
    setOpen(false);
  };

  const handleTimeChange = (nextHour, nextMinute, nextAmpm) => {
    setFallbackTime({ hour: nextHour, minute: nextMinute, ampm: nextAmpm });
    if (parts.date) {
      emit(combineDateTime(parts.date, nextHour, nextMinute, nextAmpm));
    }
  };

  return (
    <div ref={box} className={cn('relative flex flex-col gap-2', className)}>
      <FormValue name={name} value={rawValue} required={required} />
      <div className="flex flex-wrap items-center gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              ref={ref}
              id={id}
              type="button"
              disabled={disabled}
              aria-label={ariaLabel}
              aria-describedby={ariaDescribedBy}
              aria-invalid={invalid || undefined}
              className={cn(
                'flex h-9 min-w-[155px] flex-1 cursor-pointer items-center justify-start gap-2 rounded-lg border bg-white px-3 text-left text-sm text-ink-900 shadow-xs transition hover:border-ink-400 focus:border-brand-600 focus:shadow-focus focus:outline-none disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-500',
                invalid
                  ? 'border-danger-700 focus:border-danger-700 focus:shadow-[0_0_0_3px_rgb(180_35_24/0.15)]'
                  : 'border-ink-300',
                !parts.date && 'text-ink-400',
              )}
            >
              <CalendarIcon className="size-4 shrink-0 text-ink-500" aria-hidden="true" />
              <span className="truncate">
                {parts.date ? formatDate(parts.date) : placeholder}
              </span>
            </button>
          </PopoverTrigger>
          <PopoverContent className="max-h-(--radix-popover-content-available-height) w-fit overflow-y-auto p-2" align="start" collisionPadding={8}>
            <Calendar
              mode="single"
              selected={parts.date}
              onSelect={handleDateSelect}
              required={required}
              disabled={outside(min, max)}
              defaultMonth={parts.date ?? (min ? new Date(`${String(min).slice(0, 10)}T00:00:00`) : undefined)}
            />
          </PopoverContent>
        </Popover>

        <div className="flex shrink-0 items-center gap-1.5">
          <Clock className="size-4 shrink-0 text-ink-500" aria-hidden="true" />
          <Select
            aria-label="Hour"
            value={hour}
            disabled={disabled}
            onValueChange={(val) => handleTimeChange(val, minute, ampm)}
            className="w-[74px] shrink-0"
          >
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </Select>

          <span className="text-sm font-medium text-ink-500">:</span>

          <Select
            aria-label="Minute"
            value={minute}
            disabled={disabled}
            onValueChange={(val) => handleTimeChange(hour, val, ampm)}
            className="w-[74px] shrink-0"
          >
            {minuteOptions.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>

          <Select
            aria-label="AM or PM"
            value={ampm}
            disabled={disabled}
            onValueChange={(val) => handleTimeChange(hour, minute, val)}
            className="w-[76px] shrink-0"
          >
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </Select>
        </div>
      </div>

      {showSummary ? (
        <p className="text-xs text-ink-500">
          Selected: {parsed ? format(parsed, 'PPP p') : 'No date & time selected'}
        </p>
      ) : null}
    </div>
  );
});

/** Calendar-only picker for date fields that do not need a time value. */
export const DatePicker = forwardRef(function DatePicker(
  { value, defaultValue, onChange, onValueChange, name, id, disabled, required, invalid, min, max, placeholder = 'Pick a date', aroundYear, className, 'aria-label': ariaLabel, 'aria-describedby': ariaDescribedBy },
  ref,
) {
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(() => defaultValue ?? '');
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const rawValue = isControlled ? value : uncontrolledValue;
  const parsed = useMemo(() => {
    if (!rawValue) return undefined;
    const date = new Date(`${rawValue}T00:00:00`);
    return isValid(date) ? date : undefined;
  }, [rawValue]);

  const emit = (nextDate) => {
    const nextValue = nextDate ? format(nextDate, 'yyyy-MM-dd') : '';
    tellForm(box);
    if (!isControlled) setUncontrolledValue(nextValue);
    onValueChange?.(nextValue);
    onChange?.({ target: { value: nextValue, name }, currentTarget: { value: nextValue, name } });
  };

  return (
    <div ref={box} className={cn('relative h-9 w-full', className)}>
      <FormValue name={name} value={rawValue} required={required} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            ref={ref}
            id={id}
            type="button"
            disabled={disabled}
            aria-label={ariaLabel}
            aria-describedby={ariaDescribedBy}
            aria-invalid={invalid || undefined}
            className={cn(
              'flex h-full w-full cursor-pointer items-center justify-between gap-2 rounded-lg border bg-white px-3 text-left text-sm shadow-xs transition hover:border-ink-400 focus:border-brand-600 focus:shadow-focus focus:outline-none disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-500',
              invalid ? 'border-danger-700 focus:border-danger-700' : 'border-ink-300',
              !parsed && 'text-ink-400',
            )}
          >
            <span className="truncate">{parsed ? formatDate(parsed) : placeholder}</span>
            <CalendarIcon className="size-4 shrink-0 text-ink-500" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="max-h-(--radix-popover-content-available-height) w-fit overflow-y-auto p-2" align="start" collisionPadding={8}>
          <Calendar mode="single" selected={parsed} onSelect={(nextDate) => { emit(nextDate); setOpen(false); }} required={required} disabled={outside(min, max)} defaultMonth={parsed ?? (min && !aroundYear ? new Date(`${min}T00:00:00`) : undefined)} aroundYear={aroundYear} />
        </PopoverContent>
      </Popover>
    </div>
  );
});
