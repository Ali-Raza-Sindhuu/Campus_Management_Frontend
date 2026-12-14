import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

/** Inner-page hero with breadcrumbs — docs/12 building blocks. */
export function PageHero({ title, description, breadcrumbs = [], image, children, className }) {
  return (
    <header className={cn('relative isolate overflow-hidden bg-brand-900 text-white', className)}>
      {image ? <img src={image} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" /> : null}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgb(204_42_76/0.55),transparent_60%),linear-gradient(100deg,#4f0716_15%,rgb(79_7_22/0.85)_55%,rgb(79_7_22/0.55))]" aria-hidden="true" />
      <svg className="absolute right-0 top-0 -z-10 h-full w-1/2 opacity-[0.07]" aria-hidden="true"><defs><pattern id="hero-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0v40" fill="none" stroke="white" /></pattern></defs><rect width="100%" height="100%" fill="url(#hero-grid)" /></svg>
      <div className="container-page py-16 md:py-24">
        {breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-white/70">
              <li><Link to="/" className="hover:text-white">Home</Link></li>
              {breadcrumbs.map((crumb) => (
                <li key={crumb.label} className="flex items-center gap-1.5">
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                  {crumb.to ? <Link to={crumb.to} className="hover:text-white">{crumb.label}</Link> : <span aria-current="page" className="text-white">{crumb.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="max-w-4xl text-balance text-4xl font-extrabold leading-[1.1] text-white md:text-[56px]">{title}</h1>
        {description && <p className="mt-5 max-w-2xl text-lg leading-8 text-white/80 md:text-xl">{description}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </header>
  );
}
