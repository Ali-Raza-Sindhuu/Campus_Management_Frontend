import { useId } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { StatCardData, Tone } from './types';
import { toneSoftBg, toneText } from './toneClasses';

function Sparkline({ data, tone }: { data: number[]; tone: Tone }) {
  const gid = `spark-${useId().replace(/:/g, '')}`;
  if (data.length < 2) return null;
  const w = 88;
  const h = 34;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => [
    (i / (data.length - 1)) * w,
    h - 3 - ((v - min) / span) * (h - 8),
  ]);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const area = `${line} L${w} ${h} L0 ${h} Z`;
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${w} ${h}`}
      className={cn('h-9 w-[88px] shrink-0', toneText[tone])}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** One connected row of KPI cells (label, big number, trend, sparkline/icon)
 * with hairline dividers, designed to sit at the top of the table card. */
export function StatStrip({ stats }: { stats: StatCardData[] }) {
  return (
    <div className="overflow-hidden border-b border-line">
      <div className="-mb-px -mr-px flex flex-wrap">
        {stats.map(({ id, label, value, icon: Icon, tone = 'primary', trend, spark }) => (
          <div
            key={id}
            className="min-w-[190px] flex-1 basis-[190px] border-b border-r border-line px-5 py-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink-muted">{label}</p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold leading-none tracking-tight text-ink">{value}</span>
                  {trend && (
                    <span
                      className={cn(
                        'inline-flex items-center text-xs font-semibold',
                        trend.direction === 'up' ? 'text-success' : 'text-danger'
                      )}
                    >
                      {trend.direction === 'up' ? (
                        <ArrowUpRight aria-hidden="true" className="size-3.5" />
                      ) : (
                        <ArrowDownRight aria-hidden="true" className="size-3.5" />
                      )}
                      {trend.value}
                    </span>
                  )}
                </div>
                {trend?.caption && <p className="mt-1 text-[11px] text-ink-subtle">{trend.caption}</p>}
              </div>
              {spark ? (
                <Sparkline data={spark} tone={tone} />
              ) : (
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-lg',
                    toneSoftBg[tone],
                    toneText[tone]
                  )}
                >
                  <Icon aria-hidden="true" className="size-4" />
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
