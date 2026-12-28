import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { DayPicker } from 'react-day-picker';
import { addMonths, format, isValid, setMonth, setYear, subMonths } from 'date-fns';
import { useMemo, useState } from 'react';
import { cn } from '@/shared/lib/cn';

const MONTHS = Array.from({ length: 12 }, (_, month) => ({ value: month, label: format(new Date(2020, month, 1), 'MMMM') }));

/** Calendar built on react-day-picker v10, styled with Northbridge Crimson tokens. `aroundYear` opens it on the years near that one: for a date of birth. */
export function Calendar({ className, classNames, showOutsideDays = true, month: controlledMonth, defaultMonth, onMonthChange, aroundYear, ...props }) {
  const initialMonth = controlledMonth ?? defaultMonth ?? (aroundYear ? new Date(aroundYear, 0, 1) : new Date());
  const yearsFirst = Boolean(aroundYear) && !controlledMonth && !defaultMonth;
  const [internalMonth, setInternalMonth] = useState(() => (isValid(initialMonth) ? initialMonth : new Date()));
  const [pickerMode, setPickerMode] = useState(yearsFirst ? 'years' : 'calendar');
  const [yearStart, setYearStart] = useState(() => (isValid(initialMonth) ? initialMonth.getFullYear() - 5 : new Date().getFullYear() - 5));
  const displayMonth = controlledMonth ?? internalMonth;
  const years = useMemo(() => {
    return Array.from({ length: 12 }, (_, index) => yearStart + index);
  }, [yearStart]);
  const changeMonth = (nextMonth) => {
    if (!controlledMonth) setInternalMonth(nextMonth);
    onMonthChange?.(nextMonth);
  };
  const selectYear = (year) => {
    changeMonth(setYear(displayMonth, year));
    setPickerMode('months');
  };
  const selectMonth = (month) => {
    changeMonth(setMonth(displayMonth, month));
    setPickerMode('calendar');
  };

  return (
    <div className={cn('p-1 text-ink-900', className)}>
      <div className="mb-1 flex h-9 items-center justify-between gap-2 px-1">
        {pickerMode === 'calendar' ? (
          <>
            <button type="button" onClick={() => changeMonth(subMonths(displayMonth, 1))} className="inline-flex size-8 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-700 transition hover:bg-ink-50 hover:text-ink-900 focus-visible:outline-none focus-visible:shadow-focus" aria-label="Previous month"><ChevronLeft className="size-4" /></button>
            <button type="button" onClick={() => { setYearStart(displayMonth.getFullYear() - 5); setPickerMode('years'); }} className="rounded-md px-2 text-sm font-semibold text-ink-900 transition hover:bg-ink-50 focus-visible:outline-none focus-visible:shadow-focus" aria-label="Choose month and year"><span className="inline-flex h-8 items-center gap-1">{format(displayMonth, 'MMMM yyyy')}<ChevronDown className="size-4 text-ink-500" aria-hidden="true" /></span></button>
            <button type="button" onClick={() => changeMonth(addMonths(displayMonth, 1))} className="inline-flex size-8 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-700 transition hover:bg-ink-50 hover:text-ink-900 focus-visible:outline-none focus-visible:shadow-focus" aria-label="Next month"><ChevronRight className="size-4" /></button>
          </>
        ) : (
          <>
            {pickerMode === 'years' ? (
              <>
                <button type="button" onClick={() => setYearStart((start) => start - 12)} className="inline-flex size-8 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-700 transition hover:bg-ink-50 hover:text-ink-900 focus-visible:outline-none focus-visible:shadow-focus" aria-label="Previous years"><ChevronLeft className="size-4" /></button>
                <button type="button" onClick={() => setPickerMode('calendar')} className="rounded-md px-2 text-sm font-semibold text-ink-900 transition hover:bg-ink-50 focus-visible:outline-none focus-visible:shadow-focus">Choose year</button>
                <button type="button" onClick={() => setYearStart((start) => start + 12)} className="inline-flex size-8 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-700 transition hover:bg-ink-50 hover:text-ink-900 focus-visible:outline-none focus-visible:shadow-focus" aria-label="Next years"><ChevronRight className="size-4" /></button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => setPickerMode('calendar')} className="text-sm font-medium text-ink-500 hover:text-ink-900">Back to calendar</button>
                <span className="text-sm font-semibold text-ink-900">Choose month · {displayMonth.getFullYear()}</span>
                <span className="size-8" aria-hidden="true" />
              </>
            )}
          </>
        )}
      </div>
      {pickerMode === 'years' && (
        <div className="grid grid-cols-3 gap-1 p-1" role="listbox" aria-label="Years">
          {years.map((year) => <button type="button" key={year} onClick={() => selectYear(year)} className={cn('h-9 rounded-md text-sm transition hover:bg-ink-100', year === displayMonth.getFullYear() ? 'bg-brand-50 font-semibold text-brand-700' : 'text-ink-800')} aria-selected={year === displayMonth.getFullYear()}>{year}</button>)}
        </div>
      )}
      {pickerMode === 'months' && (
        <div className="grid grid-cols-3 gap-1 p-1" role="listbox" aria-label="Months">
          {MONTHS.map((month) => <button type="button" key={month.value} onClick={() => selectMonth(month.value)} className={cn('h-9 rounded-md text-sm transition hover:bg-ink-100', month.value === displayMonth.getMonth() ? 'bg-brand-50 font-semibold text-brand-700' : 'text-ink-800')} aria-selected={month.value === displayMonth.getMonth()}>{month.label.slice(0, 3)}</button>)}
        </div>
      )}
      {pickerMode === 'calendar' && <DayPicker
      {...props}
      month={displayMonth}
      onMonthChange={changeMonth}
      showOutsideDays={showOutsideDays}
      className="p-0"
      classNames={{
        months: 'relative flex flex-col gap-4 sm:flex-row',
        month: 'space-y-1',
        month_caption: 'hidden',
        caption_label: 'hidden',
        nav: 'hidden',
        button_previous:
          'inline-flex size-8 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-700 transition hover:bg-ink-50 hover:text-ink-900 focus-visible:outline-none focus-visible:shadow-focus',
        button_next:
          'inline-flex size-8 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-700 transition hover:bg-ink-50 hover:text-ink-900 focus-visible:outline-none focus-visible:shadow-focus',
        month_grid: 'w-full border-collapse',
        weekdays: 'flex',
        weekday: 'w-9 pb-1 text-center text-xs font-medium text-ink-500',
        weeks: 'space-y-0.5',
        week: 'flex w-full',
        day: 'relative h-8 w-9 p-0 text-center text-sm',
        day_button:
          'inline-flex h-8 w-9 cursor-pointer items-center justify-center rounded-md font-normal text-ink-800 transition hover:bg-ink-100 hover:text-ink-900 focus-visible:outline-none focus-visible:shadow-focus',
        selected:
          '[&>button]:bg-brand-600 [&>button]:font-semibold [&>button]:text-night-0 [&>button]:hover:bg-brand-700 [&>button]:hover:text-night-0',
        today: '[&>button]:bg-brand-50 [&>button]:font-semibold [&>button]:text-brand-700',
        outside: '[&>button]:text-ink-400 [&>button]:opacity-60',
        disabled: '[&>button]:pointer-events-none [&>button]:text-ink-300 [&>button]:opacity-50',
        range_middle: '[&>button]:bg-brand-50 [&>button]:text-brand-700',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: iconClassName, ...iconProps }) =>
          orientation === 'left' ? (
            <ChevronLeft className={cn('size-4', iconClassName)} {...iconProps} />
          ) : (
            <ChevronRight className={cn('size-4', iconClassName)} {...iconProps} />
          ),
      }}
      />}
    </div>
  );
}
