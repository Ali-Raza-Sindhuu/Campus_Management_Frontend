import { BrandLoader } from '@/shared/ui/Loader';
import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { usePortalIdentity } from '@/shared/hooks/usePortalIdentity';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);
  return null;
}

export function PublicShell() {
  usePortalIdentity('public');
  return (
    <div className="site-public flex min-h-screen flex-col">
      <a href="#main" className="sr-only z-50 rounded-md bg-brand-600 px-4 py-2 text-night-0 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <ScrollToTop />
      <SiteHeader />
      <main id="main" className="flex-1">
        <Suspense fallback={<BrandLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
