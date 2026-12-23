/** SGPA per term as bars with the CGPA as a line over them, on the 0–4 scale. The values are printed, so no axis is needed. */
export function GpaTrend({ terms }) {
  const W = 88; const H = 150; const width = Math.max(terms.length * W, 260);
  const y = (value) => H - (Math.max(0, Number(value)) / 4) * (H - 26);
  const x = (index) => index * W + W / 2;
  const line = terms.map((row, index) => `${index ? 'L' : 'M'}${x(index)},${y(row.cgpa)}`).join(' ');
  return (
    <figure>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${H + 26}`} width={width} height={H + 26} role="img" aria-label={terms.map((row) => `${row.termCode}: semester GPA ${Number(row.sgpa).toFixed(2)}, CGPA ${Number(row.cgpa).toFixed(2)}`).join('; ')}>
          <line x1="0" x2={width} y1={H} y2={H} stroke="var(--color-ink-200)" />
          <line x1="0" x2={width} y1={y(2)} y2={y(2)} stroke="var(--color-ink-300)" strokeDasharray="3 4" />
          {terms.map((row, index) => (
            <g key={row.termCode}>
              <rect x={x(index) - 18} y={y(row.sgpa)} width="36" height={H - y(row.sgpa)} rx="5" fill="var(--color-brand-200)" />
              <text x={x(index)} y={H - 8} textAnchor="middle" fontSize="12.5" fontWeight="600" fill="var(--color-brand-900)">{Number(row.sgpa).toFixed(2)}</text>
              <text x={x(index)} y={H + 18} textAnchor="middle" fontSize="12" fill="var(--color-ink-500)">{row.termCode}</text>
            </g>
          ))}
          <path d={line} fill="none" stroke="var(--color-ink-900)" strokeWidth="2" strokeLinejoin="round" />
          {terms.map((row, index) => <circle key={row.termCode} cx={x(index)} cy={y(row.cgpa)} r="4" fill="var(--color-ink-900)" stroke="var(--color-white, #fff)" strokeWidth="1.5"><title>{`CGPA ${Number(row.cgpa).toFixed(2)}`}</title></circle>)}
        </svg>
      </div>
      <figcaption className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-ink-500"><span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm bg-brand-200" />Semester GPA</span><span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 bg-ink-900" />CGPA</span><span className="inline-flex items-center gap-1.5"><span className="w-4 border-t border-dashed border-ink-400" />2.00 needed for good standing</span></figcaption>
    </figure>
  );
}
