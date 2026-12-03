import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryFunction,
  type QueryKey,
  type UseMutationOptions,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { isVersionConflict, type ApiError } from './errors';

export function useApiQuery<TData, TKey extends QueryKey = QueryKey>(
  queryKey: TKey,
  queryFn: QueryFunction<TData, TKey>,
  options?: Omit<UseQueryOptions<TData, ApiError, TData, TKey>, 'queryKey' | 'queryFn'>,
) {
  return useQuery<TData, ApiError, TData, TKey>({ ...options, queryKey, queryFn });
}

export interface ApiMutationOptions<TData, TVariables, TContext = unknown>
  extends Omit<UseMutationOptions<TData, ApiError, TVariables, TContext>, 'mutationFn' | 'onSuccess' | 'onError'> {
  invalidateQueries?: QueryKey[];
  onConflict?: (error: ApiError) => void;
  onError?: UseMutationOptions<TData, ApiError, TVariables, TContext>['onError'];
  onSuccess?: UseMutationOptions<TData, ApiError, TVariables, TContext>['onSuccess'];
}

export function useApiMutation<TData, TVariables, TContext = unknown>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options: ApiMutationOptions<TData, TVariables, TContext> = {},
) {
  const queryClient = useQueryClient();
  const { invalidateQueries = [], onConflict, onError, onSuccess, ...mutationOptions } = options;

  return useMutation<TData, ApiError, TVariables, TContext>({
    ...mutationOptions,
    mutationFn,
    onSuccess: async (...args) => {
      await Promise.all(invalidateQueries.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      await onSuccess?.(...args);
    },
    onError: async (...args) => {
      const [error] = args;
      if (isVersionConflict(error)) onConflict?.(error);
      await onError?.(...args);
    },
  });
}

export async function handleVersionConflict(
  error: unknown,
  reload: () => void | Promise<unknown>,
  notify: (message: string) => void,
): Promise<boolean> {
  if (!isVersionConflict(error)) return false;
  notify(error.message);
  await reload();
  return true;
}
