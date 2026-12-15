import { Suspense } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { MorphToaster } from '@/shared/ui';
import { BrandLoader } from '@/shared/ui/Loader';
import { queryClient } from './queryClient';
import { router } from './router';

function PageLoader() {
  return <BrandLoader className="min-h-screen" label="Northbridge University" />;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<PageLoader />}>
        <RouterProvider router={router} />
      </Suspense>
      <MorphToaster />
    </QueryClientProvider>
  );
}
