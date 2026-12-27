import { cn } from '@/shared/lib/cn';

/**
 * Masthead — docs/10 §12.3. Opens the dashboard, the module overviews and the portal homes: a graphite panel with
 * the title, a real photograph cut along the diagonal of the N in the logo, and the page's own controls.
 * `photo` is a file name in public/images/portal. `facts`: [{ label, value }], two or three small figures.
 */
export function Masthead({ title, note, photo, facts = [], actions, className }) {
  return (
    <section className={cn('relative isolate flex min-h-[148px] overflow-hidden rounded-2xl bg-side-900 short:min-h-[124px]', className)}>
      {photo && (
        <>
          <span className="absolute inset-y-0 right-0 -z-10 hidden w-1/2 bg-side-active [clip-path:polygon(0_0,4%_0,22%_100%,18%_100%)] md:block" aria-hidden="true" />
          <img src={`/images/portal/${photo}.jpg`} alt="" className="absolute inset-y-0 right-0 -z-10 hidden h-full w-1/2 object-cover [clip-path:polygon(4%_0,100%_0,100%_100%,22%_100%)] md:block" />
        </>
      )}
      <div className={cn('flex w-full flex-col justify-center gap-4 px-6 py-5 short:gap-3 short:py-4 lg:px-7', photo && 'md:w-[54%]')}>
        <div>
          <h1 className="text-balance font-display text-[26px] font-semibold leading-tight tracking-tight text-side-strong">{title}</h1>
          {note && <p className="mt-1 text-[13.5px] text-side-muted">{note}</p>}
        </div>
        {facts.length > 0 && (
          <dl className="flex flex-wrap gap-x-8 gap-y-2">
            {facts.map((fact) => (
              <div key={fact.label} className="flex items-baseline gap-2">
                <dd className="font-display text-[19px] font-semibold tabular-nums text-side-strong">{fact.value}</dd>
                <dt className="text-[13px] text-side-muted">{fact.label}</dt>
              </div>
            ))}
          </dl>
        )}
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </section>
  );
}
