import { tiltStyle, useTilt } from '@/shared/hooks/useTilt';
import { usePortalIdentity } from '@/shared/hooks/usePortalIdentity';

const Name = ({ brand, label, className }) => (
  <p className={className}><span className="flex items-center gap-3">{brand}<span className="leading-tight"><span className="block font-display text-[15px] font-semibold text-side-strong">Northbridge University</span><span className="block text-[12.5px] text-side-muted">{label}</span></span></span></p>
);

/** The form side: the same field sizes in every portal. */
const FormArea = ({ footer, className = '', children }) => (
  <div className={`flex flex-col px-6 py-8 sm:px-12 ${className}`}>
    <div className="m-auto w-full max-w-[380px] animate-[form-in_420ms_var(--ease-out-soft)] [&_input:not([type=checkbox])]:h-11">{children}</div>
    {footer && <p className="mt-8 text-center text-xs text-ink-500">{footer}</p>}
  </div>
);

/**
 * Sign-in and password pages — docs/10 §7.3 and §12.6. One set of parts, a different room for each portal:
 * admin has a photograph with a graphite card that turns towards the pointer and the form on the right; students get
 * the campus edge to edge with the form on a card; teachers get the form on the left beside a navy panel.
 */
export function AuthShell({ portal, label, ...props }) {
  usePortalIdentity(portal);
  const Room = { student: StudentRoom, teacher: TeacherRoom }[portal] ?? AdminRoom;
  return <Room label={label} {...props} />;
}

function AdminRoom({ brand, label, image, headline, footer, children }) {
  const tilt = useTilt();
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="relative isolate flex min-h-40 flex-col overflow-hidden bg-side-900 lg:min-h-screen" onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave}>
        <img src={image} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
        <div className="mt-auto p-5 lg:p-8">
          <div ref={tilt.ref} style={tiltStyle} className="w-fit max-w-md rounded-2xl bg-side-900 p-4 shadow-overlay lg:p-7">
            <Name brand={brand} label={label} className="[transform:translateZ(24px)]" />
            <p className="mt-6 hidden text-balance font-display text-[28px] font-semibold leading-[1.15] text-side-strong [transform:translateZ(44px)] lg:block">{headline}</p>
          </div>
        </div>
      </div>
      <FormArea footer={footer}>{children}</FormArea>
    </div>
  );
}

function StudentRoom({ brand, label, image, headline, footer, children }) {
  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-side-900 px-4 py-8 short:py-3 lg:justify-end lg:px-[8vw]">
      <img src={image} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
      <div className="w-full max-w-[430px] overflow-hidden rounded-2xl bg-white shadow-overlay">
        <div className="bg-side-900 px-6 py-5 sm:px-8 short:py-4"><Name brand={brand} label={label} /><p className="mt-4 short:mt-3 text-balance font-display text-[21px] font-semibold leading-tight text-side-strong">{headline}</p></div>
        <FormArea footer={footer} className="!px-6 !py-7 sm:!px-8 short:!py-5">{children}</FormArea>
      </div>
    </div>
  );
}

function TeacherRoom({ brand, label, image, headline, footer, children }) {
  return (
    <div className="grid min-h-screen grid-rows-[auto_1fr] bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-1">
      <FormArea footer={footer} className="order-2 lg:order-1">{children}</FormArea>
      <div className="order-1 flex flex-col bg-side-900 lg:order-2 lg:min-h-screen">
        <Name brand={brand} label={label} className="px-6 py-4 lg:px-10 lg:py-7" />
        <div className="relative hidden min-h-0 flex-1 lg:block"><img src={image} alt="" className="absolute inset-0 size-full object-cover" /></div>
        <p className="hidden text-balance px-10 py-9 font-display text-[28px] short:py-6 short:text-[24px] font-semibold leading-[1.15] text-side-strong lg:block">{headline}</p>
      </div>
    </div>
  );
}
