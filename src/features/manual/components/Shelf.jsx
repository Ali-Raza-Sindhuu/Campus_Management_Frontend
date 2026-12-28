import { Link } from 'react-router-dom';
import { resolveMediaUrl } from '@/shared/lib/media';
import { plural } from '@/shared/lib/format';
import { ScreenPicture } from './ScreenPicture';

/** One handbook. Under the pointer the cover turns on its left edge and shows the contents page. */
function Handbook({ module, photo, features, to }) {
  return (
    <li className="manual-handbook">
      <Link to={to} aria-label={`${module}, ${plural(features.length, 'feature')}`}>
        <span className="manual-inside" aria-hidden="true">
          <b>{module}</b>
          {features.slice(0, 7).map((feature) => <span key={feature.id}>{feature.name}</span>)}
          {features.length > 7 && <span>and {features.length - 7} more</span>}
        </span>
        <span className="manual-cover">
          <img src={resolveMediaUrl(photo)} alt="" loading="lazy" decoding="async" draggable={false} />
          <span className="manual-plate"><b>{module}</b><span>{plural(features.length, 'feature')}</span></span>
        </span>
      </Link>
    </li>
  );
}

/** A-981: one handbook per module, standing on shelves. */
export function Shelf({ data, href }) {
  return (
    <ul className="manual-shelf manual-screen-only" aria-label="Handbooks">
      {data.modules.map((module) => (
        <Handbook key={module} module={module} photo={data.covers[module]} features={data.features.filter((feature) => feature.group === module)} to={href({ module, feature: null })} />
      ))}
    </ul>
  );
}

/** Search result: pictures of the matching screens. */
export function ScreenWall({ features, href }) {
  return (
    <ul className="manual-screen-only grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
      {features.map((feature) => (
        <li key={feature.id}>
          <Link to={href({ module: feature.group, feature: feature.id })} className="group block rounded-xl focus-visible:shadow-focus focus-visible:outline-none">
            <ScreenPicture feature={feature} className="rounded-xl border border-ink-200 transition-colors group-hover:border-brand-600" />
            <span className="mt-2 block text-[13.5px] font-medium text-ink-900 group-hover:text-brand-700">{feature.name}</span>
            <span className="block text-[12.5px] text-ink-500">{feature.group}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
