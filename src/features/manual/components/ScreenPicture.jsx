import { cn } from '@/shared/lib/cn';
import { screenUrl } from '../api';

/** A drawing of a list screen with the sample rows, for screens that are empty in the demo data. */
function DrawnScreen({ feature }) {
  const { columns = [], rows = [], action } = feature.sample ?? {};
  return (
    <span className="manual-drawn" aria-hidden="true">
      <span className="manual-drawn-head"><b>{feature.name}</b>{action && <i>{action}</i>}</span>
      <span className="manual-drawn-table">
        <span className="manual-drawn-row manual-drawn-columns">{columns.slice(0, 6).map((column, n) => <span key={n}>{column}</span>)}</span>
        {rows.map((row, r) => <span key={r} className="manual-drawn-row">{row.slice(0, 6).map((cell, n) => <span key={n}>{cell || '—'}</span>)}</span>)}
      </span>
    </span>
  );
}

/** The picture of a real screen, or its drawing. `crop` shows the top-left part larger, for small places. */
export function ScreenPicture({ feature, crop = false, className, eager = false }) {
  return (
    <span className={cn('manual-picture', crop && 'manual-picture-crop', className)}>
      {feature.picture
        ? <img src={screenUrl(feature.id)} alt={`The ${feature.name} screen`} width="1124" height="640" loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />
        : <DrawnScreen feature={feature} />}
    </span>
  );
}
