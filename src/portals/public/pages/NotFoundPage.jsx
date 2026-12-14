import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="font-display text-8xl font-extrabold text-brand-100">404</p>
      <h1 className="mt-2 text-3xl font-extrabold">We couldn’t find that page</h1>
      <p className="mt-3 max-w-md text-ink-600">It may have moved, or the link may be out of date.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild variant="public-cta" size="lg"><Link to="/">Back to home</Link></Button>
        <Button asChild variant="public-outline" size="lg"><Link to="/academics/programs">Browse programmes</Link></Button>
      </div>
    </div>
  );
}
