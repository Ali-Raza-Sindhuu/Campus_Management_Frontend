import { useRouteError } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/shared/ui';

/** Last-resort error screen (e.g. a failed lazy chunk after a deploy). Reloading fetches the new build. */
export function RouteError() {
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="font-display text-6xl font-extrabold text-brand-100">Oops</p>
      <h1 className="mt-2 text-3xl font-extrabold">Something went wrong</h1>
      <p className="mt-3 max-w-md text-ink-600">Please reload the page. If it keeps happening, try again in a few minutes.</p>
      {import.meta.env.DEV && error instanceof Error && <pre className="mt-4 max-w-2xl overflow-auto rounded-lg bg-ink-50 p-3 text-left text-xs text-ink-600">{error.message}</pre>}
      <div className="mt-8 flex gap-3">
        <Button variant="public-cta" size="lg" onClick={() => window.location.reload()}><RotateCcw aria-hidden="true" />Reload</Button>
        <Button asChild variant="public-outline" size="lg"><a href="/">Home</a></Button>
      </div>
    </div>
  );
}
