import { Link } from 'react-router-dom';
import { tiltStyle, useTilt } from '@/shared/hooks/useTilt';

/**
 * The one sign-in and password layout of all three portals — docs/10 §7.3: a clear photograph with a floating
 * card that turns towards the pointer, and the form beside it with the same field sizes everywhere.
 */
export function AuthShell({ brand, portal, image, headline, points, footer, children }) {
  const tilt = useTilt();
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="relative isolate flex min-h-44 flex-col overflow-hidden bg-night-900 lg:min-h-screen" onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave}>
        <img src={image} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-[image:var(--gradient-photo)]" aria-hidden="true" />
        <Link to="/" className="m-5 flex w-fit items-center gap-3 rounded-2xl bg-night-950/55 py-2 pl-2 pr-5 backdrop-blur-md lg:m-8">
          {brand}
          <span className="leading-tight"><span className="block font-display text-[15px] font-semibold text-side-strong">Northbridge University</span><span className="block text-[12px] text-side-text">{portal}</span></span>
        </Link>
        <div className="mt-auto hidden p-8 lg:block xl:p-12">
          <div ref={tilt.ref} style={tiltStyle} className="max-w-xl rounded-3xl border border-side-line bg-night-950/50 p-8 shadow-overlay backdrop-blur-md">
            <span className="mb-4 block h-1 w-12 rounded-full bg-side-accent" aria-hidden="true" />
            <p className="text-balance font-display text-[32px] font-semibold leading-[1.15] text-side-strong [transform:translateZ(40px)]">{headline}</p>
            {points?.length > 0 && <ul className="mt-4 flex flex-wrap gap-2 [transform:translateZ(22px)]">{points.map((point) => <li key={point} className="rounded-full border border-side-line bg-side-hover px-3 py-1 text-[13px] text-side-text">{point}</li>)}</ul>}
          </div>
        </div>
      </div>
      <div className="flex flex-col px-6 py-10 sm:px-12">
        <div className="m-auto w-full max-w-[400px] animate-[form-in_420ms_var(--ease-out-soft)] [&_input:not([type=checkbox])]:h-12">{children}</div>
        {footer && <p className="mt-10 text-center text-xs text-ink-500">{footer}</p>}
      </div>
    </div>
  );
}
