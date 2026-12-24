import { useId } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { chartAxis, chartGrid } from '@/portals/admin/components/ModuleOverview';

/**
 * One value over time beside a quiet comparison line (class average, minimum) — docs/14 S-01 and T-01.
 * `control` sits beside the legend · `data`: [{ label, title?, own, other }] · `ticks` set the scale; the area is filled only when it starts at zero.
 */
export default function TrendChart({ data, ownLabel, otherLabel, ticks, format, control }) {
  const id = useId();
  const compared = data.some((row) => row.other !== null && row.other !== undefined);
  const domain = [ticks[0], ticks.at(-1)];
  return (
    <figure className="relative">
      <figcaption className="mb-3 flex min-h-9 flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-ink-600">
        <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 rounded bg-brand-600" />{ownLabel}</span>
        {compared && <span className="inline-flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-ink-400" />{otherLabel}</span>}
        {control && <span className="ml-auto">{control}</span>}
      </figcaption>
      <div className="h-64" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: -12 }}>
            <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--color-brand-600)" stopOpacity={0.18} /><stop offset="100%" stopColor="var(--color-brand-600)" stopOpacity={0.02} /></linearGradient></defs>
            <CartesianGrid {...chartGrid} />
            <XAxis dataKey="label" {...chartAxis} minTickGap={24} padding={{ left: 16, right: 16 }} />
            <YAxis domain={domain} ticks={ticks} tickFormatter={format} width={56} {...chartAxis} />
            <Tooltip content={<Tip format={format} />} cursor={{ stroke: 'var(--color-ink-300)', strokeWidth: 1 }} />
            <Area type="monotone" dataKey="own" name={ownLabel} stroke="var(--color-brand-600)" strokeWidth={2} fill={ticks[0] === 0 ? `url(#${id})` : 'none'} connectNulls isAnimationActive={false}
              dot={data.length <= 8 ? { r: 4, fill: 'var(--color-brand-600)', stroke: 'var(--color-white)', strokeWidth: 2 } : false} activeDot={{ r: 5, stroke: 'var(--color-white)', strokeWidth: 2 }} />
            {compared && <Line type="monotone" dataKey="other" name={otherLabel} stroke="var(--color-ink-400)" strokeWidth={2} strokeDasharray="5 5" dot={false} activeDot={false} connectNulls isAnimationActive={false} />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="sr-only"><table><thead><tr><th>Period</th><th>{ownLabel}</th>{compared && <th>{otherLabel}</th>}</tr></thead><tbody>{data.map((row) => <tr key={row.label}><td>{row.title ?? row.label}</td><td>{format(row.own)}</td>{compared && <td>{format(row.other)}</td>}</tr>)}</tbody></table></div>
    </figure>
  );
}

function Tip({ active, payload, format }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-ink-200 bg-white px-3 py-2 text-[12.5px] shadow-raised">
      <p className="mb-1 font-semibold text-ink-900">{row.title ?? row.label}</p>
      {payload.map((entry) => <p key={entry.dataKey} className="flex items-center justify-between gap-5 text-ink-600"><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: entry.stroke }} />{entry.name}</span><strong className="font-semibold tabular-nums text-ink-900">{format(entry.value)}</strong></p>)}
      {row.note && <p className="mt-1 text-ink-500">{row.note}</p>}
    </div>
  );
}
