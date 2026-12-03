import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/shared/api/errors';
import { handleVersionConflict, useApiMutation, useApiQuery } from '@/shared/api/hooks';

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return {
    client,
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  };
}

describe('shared API hooks', () => {
  it('moves from loading to data and exposes refetch', async () => {
    const queryFn = vi.fn().mockResolvedValue({ items: ['student'] });
    const { wrapper } = createWrapper();
    const { result } = renderHook(
      () => useApiQuery(['students'], queryFn),
      { wrapper },
    );

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.data).toEqual({ items: ['student'] }));
    await act(async () => result.current.refetch());
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  it('moves from loading to a typed API error', async () => {
    const queryFn = vi.fn().mockRejectedValue(new ApiError(403, 'Forbidden'));
    const { wrapper } = createWrapper();
    const { result } = renderHook(
      () => useApiQuery(['denied'], queryFn),
      { wrapper },
    );

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.error).toMatchObject({ status: 403 }));
  });

  it('invalidates queries after mutation and reloads their data', async () => {
    const { wrapper } = createWrapper();
    let revision = 0;
    const queryFn = vi.fn(async () => ({ revision }));
    const mutationFn = vi.fn(async () => {
      revision += 1;
      return revision;
    });
    const { result } = renderHook(() => ({
      query: useApiQuery(['revision'], queryFn),
      mutation: useApiMutation(mutationFn, { invalidateQueries: [['revision']] }),
    }), { wrapper });

    await waitFor(() => expect(result.current.query.data).toEqual({ revision: 0 }));
    await act(async () => result.current.mutation.mutateAsync(undefined));
    await waitFor(() => expect(result.current.query.data).toEqual({ revision: 1 }));
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  it('reloads and notifies only for version conflicts', async () => {
    const reload = vi.fn();
    const notify = vi.fn();
    await expect(handleVersionConflict(
      new ApiError(409, 'This record was changed by someone else. Reload and try again.', [], 'Version changed'),
      reload,
      notify,
    )).resolves.toBe(true);
    await expect(handleVersionConflict(new ApiError(409, 'Duplicate record', [], 'Duplicate record'), reload, notify)).resolves.toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith('This record was changed by someone else. Reload and try again.');
  });
});
