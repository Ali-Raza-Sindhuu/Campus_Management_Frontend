import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';
import { resolveMediaUrl } from '@/shared/lib/media';

/**
 * Inner-page header — public site only (docs/10 §13, docs/12 building blocks).
 * Always the flat crimson panel. With `image` the photograph stands beside it, uncovered, behind the slanted edge.
 * `children` (buttons, figures, a search box) sit under the title on the crimson.
 */
export function PageHero({ title, description, breadcrumbs = [], image, children }) {
  return (
    <header className="relative isolate overflow-hidden bg-brand-600 text-night-0">
      {image && (
        <>
          <img src={resolveMediaUrl(image)} alt="" className="h-48 w-full object-cover object-[50%_22%] sm:h-64 lg:absolute lg:inset-y-0 lg:right-0 lg:-z-10 lg:h-full lg:w-[54%]" />
          <div className="cut-panel absolute inset-y-0 left-0 -z-10 hidden w-[calc(54%+20px)] bg-white lg:block" aria-hidden="true" />
          <div className="cut-panel absolute inset-y-0 left-0 -z-10 hidden w-[54%] bg-brand-600 lg:block" aria-hidden="true" />
        </>
      )}
      <div className={cn('container-page flex flex-col py-8 md:py-10', image && 'lg:min-h-[300px]')}>
        {breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-white">
              <li><Link to="/" className="hover:text-white hover:underline">Home</Link></li>
              {breadcrumbs.map((crumb) => (
                <li key={crumb.label} className="flex items-center gap-2">
                  <span aria-hidden="true">/</span>
                  {crumb.to ? <Link to={crumb.to} className="hover:text-white hover:underline">{crumb.label}</Link> : <span aria-current="page" className="text-white">{crumb.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className={cn('my-auto', image ? 'lg:max-w-[43%]' : 'max-w-3xl')}>
          <h1 className="text-[36px] font-medium leading-[1.08] text-white md:text-[46px]">{title}</h1>
          {description && <p className="mt-3 max-w-xl text-[16px] leading-7 text-white/90">{description}</p>}
          {children && <div className="mt-6">{children}</div>}
        </div>
      </div>
    </header>
  );
}
