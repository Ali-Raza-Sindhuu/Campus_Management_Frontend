import { code128 } from '@/shared/lib/code128';

function Bars({ value }) {
  const code = code128(value);
  if (!code) return null;
  // 10 modules of white on each side: a scanner needs them.
  return <svg viewBox={`-10 0 ${code.width + 20} 30`} preserveAspectRatio="none" shapeRendering="crispEdges" className="h-[12mm] w-full" role="img" aria-label={`Barcode ${value}`}><rect x="-10" width={code.width + 20} height="30" fill="white" />{code.bars.map(([x, width]) => <rect key={x} x={x} width={width} height="30" fill="black" />)}</svg>;
}

/** CA10 — the same label for things of the register: room, name and tag. */
export function AssetLabels({ rows }) {
  return rows.map((row) => (
    <div key={row.id} className="flex flex-col justify-between overflow-hidden px-[5mm] py-[3.5mm] text-black">
      <div className="flex items-start justify-between gap-2"><p className="truncate text-[10pt] font-semibold leading-tight">{row.name}</p><p className="shrink-0 font-mono text-[8pt] leading-tight">{row.roomCode ?? ''}</p></div>
      <div><Bars value={row.assetTag} /><p className="mt-0.5 text-center font-mono text-[8pt] leading-none tracking-widest">{row.assetTag}</p></div>
    </div>
  ));
}

/** LB10 — labels of 70 × 37 mm: the call number for the shelf, the barcode for the desk. */
export function LabelSheet({ title, copies }) {
  return copies.map((copy) => (
    <div key={copy.id} className="flex flex-col justify-between overflow-hidden px-[5mm] py-[3.5mm] text-black">
      <div className="flex items-start justify-between gap-2"><p className="text-[13pt] font-semibold leading-none">{copy.shelf || title.callNumber || ''}</p><p className="font-mono text-[8pt] leading-none">{copy.accessionNo}</p></div>
      <p className="truncate text-[7.5pt] leading-tight">{title.title}</p>
      <div><Bars value={copy.barcode} /><p className="mt-0.5 text-center font-mono text-[8pt] leading-none tracking-widest">{copy.barcode}</p></div>
    </div>
  ));
}
