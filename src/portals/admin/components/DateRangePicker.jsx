import { useEffect, useMemo, useState } from 'react';
import { Popover } from 'radix-ui';
import { motion } from 'motion/react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIso(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatShort(iso) {
  const date = parseIso(iso);
  if (!date) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function startOfWeek(date) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (copy.getDay() + 6) % 7; // Monday = 0
  copy.setDate(copy.getDate() - day);
  return copy;
}

function buildPresets() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const thisWeekStart = startOfWeek(today);
  const lastWeekStart = new Date(thisWeekStart);
  lastWeekStart.setDate(thisWeekStart.getDate() - 7);
  const lastWeekEnd = new Date(thisWeekStart);
  lastWeekEnd.setDate(thisWeekStart.getDate() - 1);

  const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);

  const thisYearStart = new Date(today.getFullYear(), 0, 1);
  const lastYearStart = new Date(today.getFullYear() - 1, 0, 1);
  const lastYearEnd = new Date(today.getFullYear() - 1, 11, 31);

  return [
    { id: 'today', label: 'Today', from: toIsoDate(today), to: toIsoDate(today) },
    { id: 'yesterday', label: 'Yesterday', from: toIsoDate(yesterday), to: toIsoDate(yesterday) },
    { id: 'this_week', label: 'This week', from: toIsoDate(thisWeekStart), to: toIsoDate(today) },
    { id: 'last_week', label: 'Last week', from: toIsoDate(lastWeekStart), to: toIsoDate(lastWeekEnd) },
    { id: 'this_month', label: 'This month', from: toIsoDate(thisMonthStart), to: toIsoDate(today) },
    { id: 'last_month', label: 'Last month', from: toIsoDate(lastMonthStart), to: toIsoDate(lastMonthEnd) },
    { id: 'this_year', label: 'This year', from: toIsoDate(thisYearStart), to: toIsoDate(today) },
    { id: 'last_year', label: 'Last year', from: toIsoDate(lastYearStart), to: toIsoDate(lastYearEnd) },
    { id: 'all_time', label: 'All time', from: '', to: '' },
  ];
}

function getMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() + 6) % 7; // Monday-first
  const gridStart = new Date(year, month, 1 - offset);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index);
    return {
      date,
      iso: toIsoDate(date),
      outside: date.getMonth() !== month,
    };
  });
}

function CalendarMonth({ year, month, draftFrom, draftTo, onSelectDay }) {
  const cells = useMemo(() => getMonthGrid(year, month), [year, month]);
  const title = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(year, month, 1));

  return (
    <div className="w-[252px]">
      <p className="mb-3 text-center text-sm font-semibold text-ink-900">{title}</p>
      <div className="grid grid-cols-7 text-center text-xs font-medium text-ink-500">
        {WEEKDAYS.map((day) => (
          <span key={day} className="py-1.5">{day}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-y-0.5 text-center text-sm">
        {cells.map((cell) => {
          const isStart = Boolean(draftFrom && cell.iso === draftFrom);
          const isEnd = Boolean(draftTo && cell.iso === draftTo);
          const inRange = Boolean(draftFrom && draftTo && cell.iso > draftFrom && cell.iso < draftTo);
          const selected = isStart || isEnd;

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelectDay(cell.iso)}
              className={cn(
                'relative flex h-9 w-9 items-center justify-center text-xs font-medium transition',
                cell.outside ? 'text-ink-300' : 'text-ink-800',
                inRange && 'bg-brand-50 text-brand-900',
                isStart && draftTo && 'rounded-l-full bg-brand-50',
                isEnd && draftFrom && 'rounded-r-full bg-brand-50',
                !selected && !inRange && 'rounded-full hover:bg-ink-100',
              )}
            >
              <span
                className={cn(
                  'flex size-8 items-center justify-center rounded-full',
                  selected && 'bg-brand-600 font-semibold text-night-0',
                )}
              >
                {cell.date.getDate()}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DateRangePicker({ from, to, onApply }) {
  const [open, setOpen] = useState(false);
  const [draftFrom, setDraftFrom] = useState(from ?? '');
  const [draftTo, setDraftTo] = useState(to ?? '');
  const presets = useMemo(() => buildPresets(), []);

  const initialMonth = useMemo(() => {
    const base = parseIso(from) ?? new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  }, [from]);

  const [leftMonth, setLeftMonth] = useState(initialMonth);

  useEffect(() => {
    if (open) {
      setDraftFrom(from ?? '');
      setDraftTo(to ?? '');
      const base = parseIso(from) ?? new Date();
      setLeftMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    }
  }, [open, from, to]);

  const rightMonth = useMemo(
    () => new Date(leftMonth.getFullYear(), leftMonth.getMonth() + 1, 1),
    [leftMonth],
  );

  const handleSelectDay = (iso) => {
    if (!draftFrom || (draftFrom && draftTo)) {
      setDraftFrom(iso);
      setDraftTo('');
      return;
    }
    if (iso < draftFrom) {
      setDraftTo(draftFrom);
      setDraftFrom(iso);
    } else {
      setDraftTo(iso);
    }
  };

  const buttonLabel = from && to
    ? `${formatShort(from)} – ${formatShort(to)}`
    : from
      ? `From ${formatShort(from)}`
      : to
        ? `Until ${formatShort(to)}`
        : 'Select dates';

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={cn(
            'inline-flex h-9 items-center gap-2 rounded-md border border-ink-300 bg-white px-3 text-sm font-medium shadow-xs transition hover:border-ink-400 hover:bg-ink-25',
            from || to ? 'text-ink-900' : 'text-ink-600',
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-ink-500" aria-hidden="true" />
          <span className="whitespace-nowrap">{buttonLabel}</span>
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          asChild
        >
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="z-50 max-w-[calc(100vw-24px)] overflow-hidden rounded-xl border border-ink-200 bg-white shadow-overlay origin-top-right"
          >
          <div className="flex flex-col md:flex-row">
            <div className="flex flex-row flex-wrap gap-1 border-b border-ink-100 p-3 md:w-40 md:flex-col md:border-b-0 md:border-r">
              {presets.map((preset) => {
                const active = draftFrom === preset.from && draftTo === preset.to;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setDraftFrom(preset.from);
                      setDraftTo(preset.to);
                    }}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-left text-xs font-medium transition',
                      active
                        ? 'bg-brand-50 font-semibold text-brand-700'
                        : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900',
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col">
              <div className="relative p-4">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => setLeftMonth(new Date(leftMonth.getFullYear(), leftMonth.getMonth() - 1, 1))}
                  className="absolute left-4 top-3.5 flex size-7 items-center justify-center rounded-md text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => setLeftMonth(new Date(leftMonth.getFullYear(), leftMonth.getMonth() + 1, 1))}
                  className="absolute right-4 top-3.5 flex size-7 items-center justify-center rounded-md text-ink-500 hover:bg-ink-100 hover:text-ink-900"
                >
                  <ChevronRight className="size-4" />
                </button>

                <div className="flex flex-col gap-6 sm:flex-row">
                  <CalendarMonth
                    year={leftMonth.getFullYear()}
                    month={leftMonth.getMonth()}
                    draftFrom={draftFrom}
                    draftTo={draftTo}
                    onSelectDay={handleSelectDay}
                  />
                  <CalendarMonth
                    year={rightMonth.getFullYear()}
                    month={rightMonth.getMonth()}
                    draftFrom={draftFrom}
                    draftTo={draftTo}
                    onSelectDay={handleSelectDay}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 px-4 py-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex h-9 min-w-28 items-center rounded-md border border-ink-200 bg-ink-25 px-3 font-medium text-ink-800">
                    {draftFrom ? formatShort(draftFrom) : 'Start date'}
                  </span>
                  <span className="text-ink-400">–</span>
                  <span className="inline-flex h-9 min-w-28 items-center rounded-md border border-ink-200 bg-ink-25 px-3 font-medium text-ink-800">
                    {draftTo ? formatShort(draftTo) : 'End date'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      onApply({ from: draftFrom, to: draftTo || draftFrom });
                      setOpen(false);
                    }}
                  >
                    Apply
                  </Button>
                </div>
              </div>
            </div>
          </div>
          </motion.div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
