import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DayPicker } from 'react-day-picker';
import { cn } from '@/shared/lib/cn';

/** Calendar built on react-day-picker v10, styled with Northbridge Crimson tokens. */
export function Calendar({ className, classNames, showOutsideDays = true, ...props }) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('p-1 text-ink-900', className)}
      classNames={{
        months: 'relative flex flex-col gap-4 sm:flex-row',
        month: 'space-y-3',
        month_caption: 'pointer-events-none relative flex h-9 items-center justify-center',
        caption_label: 'text-sm font-semibold text-ink-900',
        nav: 'absolute inset-x-0 top-0 z-10 flex h-9 items-center justify-between px-1',
        button_previous:
          'inline-flex size-8 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-700 transition hover:bg-ink-50 hover:text-ink-900 focus-visible:outline-none focus-visible:shadow-focus',
        button_next:
          'inline-flex size-8 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-700 transition hover:bg-ink-50 hover:text-ink-900 focus-visible:outline-none focus-visible:shadow-focus',
        month_grid: 'w-full border-collapse',
        weekdays: 'flex',
        weekday: 'w-9 pb-1 text-center text-xs font-medium text-ink-500',
        weeks: 'space-y-1',
        week: 'flex w-full',
        day: 'relative size-9 p-0 text-center text-sm',
        day_button:
          'inline-flex size-9 cursor-pointer items-center justify-center rounded-md font-normal text-ink-800 transition hover:bg-ink-100 hover:text-ink-900 focus-visible:outline-none focus-visible:shadow-focus',
        selected:
          '[&>button]:bg-brand-600 [&>button]:font-semibold [&>button]:text-white [&>button]:hover:bg-brand-700 [&>button]:hover:text-white',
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
      {...props}
    />
  );
}
