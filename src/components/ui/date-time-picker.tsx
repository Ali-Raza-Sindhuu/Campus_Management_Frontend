"use client";

import * as React from "react";
import { Calendar as CalendarIcon, Clock } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { buttonVariants } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { UniversalDropdown } from "@/components/ui/accordion-2";
import { cn } from "@/lib/utils";

export interface DateTimePickerProps {
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  showTime?: boolean;
  showSummary?: boolean;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  buttonClassName?: string;
}

function formatDateLabel(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatDateTimeLabel(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

const HOUR_ITEMS = Array.from({ length: 12 }, (_, i) => {
  const h = String(i + 1).padStart(2, "0");
  return { id: h, label: h };
});

const MINUTE_ITEMS = ["00", "15", "30", "45"].map((m) => ({ id: m, label: m }));

const AMPM_ITEMS = [
  { id: "AM", label: "AM" },
  { id: "PM", label: "PM" },
];

export default function DateTimePicker({
  value,
  onChange,
  showTime = true,
  showSummary = true,
  placeholder = "Pick a date",
  disabled = false,
  className,
  buttonClassName,
}: DateTimePickerProps) {
  const [internalDate, setInternalDate] = React.useState<Date | undefined>(() => value ?? undefined);
  const [open, setOpen] = React.useState(false);
  const [hour, setHour] = React.useState("12");
  const [minute, setMinute] = React.useState("00");
  const [ampm, setAmpm] = React.useState("AM");

  const activeDate = value !== undefined ? (value ?? undefined) : internalDate;

  const selectedDateTime = React.useMemo(() => {
    if (!activeDate) return null;
    const d = new Date(activeDate);
    if (!showTime) return d;
    let h = parseInt(hour, 10);
    if (ampm === "PM" && h < 12) h += 12;
    if (ampm === "AM" && h === 12) h = 0;
    d.setHours(h, parseInt(minute, 10), 0, 0);
    return d;
  }, [activeDate, hour, minute, ampm, showTime]);

  const handleSelectDate = (nextDate: Date | undefined) => {
    setInternalDate(nextDate);
    if (!nextDate) {
      onChange?.(null);
      return;
    }
    const combined = new Date(nextDate);
    if (showTime) {
      let h = parseInt(hour, 10);
      if (ampm === "PM" && h < 12) h += 12;
      if (ampm === "AM" && h === 12) h = 0;
      combined.setHours(h, parseInt(minute, 10), 0, 0);
    }
    onChange?.(combined);
    if (!showTime) setOpen(false);
  };

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          type="button"
          disabled={disabled}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "w-[250px] justify-start text-left font-normal",
            !activeDate && "text-muted-foreground",
            buttonClassName
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
          {activeDate ? formatDateLabel(activeDate) : <span>{placeholder}</span>}
        </PopoverTrigger>
        <PopoverContent className="w-fit p-0" align="start">
          <Calendar mode="single" selected={activeDate} onSelect={handleSelectDate} initialFocus />
        </PopoverContent>
      </Popover>

      {showTime ? (
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <UniversalDropdown
            label="HH"
            items={HOUR_ITEMS}
            value={hour}
            disabled={disabled}
            onChange={(item) => setHour(String(item.id))}
            className="w-[78px]"
            buttonClassName="h-9 px-2.5 text-sm"
            buttonAriaLabel="Hour"
          />
          <span>:</span>
          <UniversalDropdown
            label="MM"
            items={MINUTE_ITEMS}
            value={minute}
            disabled={disabled}
            onChange={(item) => setMinute(String(item.id))}
            className="w-[78px]"
            buttonClassName="h-9 px-2.5 text-sm"
            buttonAriaLabel="Minute"
          />
          <UniversalDropdown
            label="AM/PM"
            items={AMPM_ITEMS}
            value={ampm}
            disabled={disabled}
            onChange={(item) => setAmpm(String(item.id))}
            className="w-[82px]"
            buttonClassName="h-9 px-2.5 text-sm"
            buttonAriaLabel="AM or PM"
          />
        </div>
      ) : null}

      {showSummary ? (
        <p className="text-sm text-muted-foreground">
          Selected:{" "}
          {selectedDateTime
            ? showTime
              ? formatDateTimeLabel(selectedDateTime)
              : formatDateLabel(selectedDateTime)
            : showTime
              ? "No date & time selected"
              : "No date selected"}
        </p>
      ) : null}
    </div>
  );
}

export { DateTimePicker };
