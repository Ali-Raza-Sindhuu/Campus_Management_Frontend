import { Clock3 } from 'lucide-react';
import { useAdmissionCycle } from './cycleContext';

export function CycleStrip() {
  const { selectedCycle } = useAdmissionCycle();
  const { name, status, daysToDeadline, counts } = selectedCycle;

  const statusTone = status === 'Open'
    ? 'academic-status-success'
    : status === 'Upcoming'
      ? 'academic-status-info'
      : 'academic-status-neutral';

  const stats = [
    { label: 'Applications', value: counts.applications },
    { label: 'Verified', value: counts.verified },
    { label: 'Offers', value: counts.offers },
    { label: 'Accepted', value: counts.accepted },
    { label: 'Enrolled', value: counts.enrolled },
  ];

  return (
    <div
      className="flex min-h-12 max-h-14 flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white px-4 py-2"
      aria-label="Selected cycle summary"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="truncate text-sm font-semibold text-ink">{name}</span>
        <span className={`academic-status-tag ${statusTone}`}>
          <span>{status}</span>
        </span>
        <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
          <Clock3 className="size-3.5 shrink-0" aria-hidden="true" />
          {daysToDeadline > 0 ? `${daysToDeadline}d to deadline` : 'Deadline passed'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs">
        {stats.map((stat) => (
          <div key={stat.label} className="inline-flex items-baseline gap-1.5">
            <span className="text-ink-muted">{stat.label}</span>
            <strong className="font-semibold tabular-nums text-ink">{stat.value.toLocaleString()}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
