import { Suspense } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { queryClient } from './queryClient';
import { router } from './router';

function PageLoader() {
  return <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Loading"><span className="size-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" /></div>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<PageLoader />}>
        <RouterProvider router={router} />
      </Suspense>
      <Toaster position="top-right" richColors closeButton />
    </QueryClientProvider>
  );
}
