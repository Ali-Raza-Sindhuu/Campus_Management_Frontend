import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';
import { resolveMediaUrl } from '@/shared/lib/media';

/**
 * Inner-page hero — public site only (docs/12 building blocks, v3.0).
 * Without `image`: a light, Swiss-style header — breadcrumbs, large title left, description right, hairline below.
 * With `image`: the same grid over a full-bleed photo with a neutral (not red) shade; children render in white.
 */
export function PageHero({ title, description, breadcrumbs = [], image, children, className }) {
  const dark = Boolean(image);
  return (
    <header className={cn('relative isolate overflow-hidden', dark ? 'bg-night-950 text-white' : 'border-b border-ink-200 bg-white', className)}>
      {dark && (
        <>
          <img src={resolveMediaUrl(image)} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(11_12_15/0.92)_0%,rgb(11_12_15/0.62)_55%,rgb(11_12_15/0.38)_100%)]" aria-hidden="true" />
        </>
      )}
      <div className={cn('container-page', dark ? 'flex min-h-[420px] flex-col justify-end pb-14 pt-24 md:min-h-[460px]' : 'pb-12 pt-10 md:pb-16 md:pt-12')}>
        {breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className={cn(dark ? 'mb-auto pb-10' : 'mb-12 md:mb-16')}>
            <ol className={cn('flex flex-wrap items-center gap-2 text-[13px]', dark ? 'text-white/60' : 'text-ink-500')}>
              <li><Link to="/" className={dark ? 'hover:text-white' : 'hover:text-ink-900'}>Home</Link></li>
              {breadcrumbs.map((crumb) => (
                <li key={crumb.label} className="flex items-center gap-2">
                  <span aria-hidden="true" className={dark ? 'text-white/30' : 'text-ink-300'}>/</span>
                  {crumb.to
                    ? <Link to={crumb.to} className={dark ? 'hover:text-white' : 'hover:text-ink-900'}>{crumb.label}</Link>
                    : <span aria-current="page" className={dark ? 'text-white' : 'text-ink-900'}>{crumb.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16">
          <h1 className={cn('max-w-4xl text-balance text-[40px] font-medium leading-[1.02] md:text-[60px]', dark ? 'text-white' : 'text-ink-950')}>{title}</h1>
          {description && <p className={cn('max-w-xl text-[17px] leading-7 lg:pb-2', dark ? 'text-white/75' : 'text-ink-600')}>{description}</p>}
        </div>
        {children && <div className={cn('mt-10 border-t pt-8', dark ? 'border-white/15' : 'border-ink-200')}>{children}</div>}
      </div>
    </header>
  );
}
