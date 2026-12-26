import { useQuery } from '@tanstack/react-query';
import { get } from '@/shared/api/httpClient';

/** User Manual (docs/13 A-981 … A-983) — backend docs/03 §8. */
export const useManual = (slug) => useQuery({ queryKey: ['admin', 'manual', slug], queryFn: ({ signal }) => get(`admin/manual/${slug}`, undefined, signal), staleTime: 60_000 });
export const useManualForm = (id) => useQuery({
  queryKey: ['admin', 'manual', 'form', id],
  queryFn: ({ signal }) => get(`admin/manual/modules-flows/forms/${encodeURIComponent(id)}`, undefined, signal),
  enabled: Boolean(id),
  retry: false,
  staleTime: 60_000,
});
