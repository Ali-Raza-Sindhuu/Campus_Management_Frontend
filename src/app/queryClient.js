import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

const AUTH_CODES = new Set(['AUTHENTICATION_REQUIRED', 'SESSION_EXPIRED', 'PASSWORD_CHANGE_REQUIRED']);

/** Portal shells listen for this event and send the user to sign in / change password (docs/03 §4). */
const announceAuthError = (error) => {
  if (AUTH_CODES.has(error?.code)) window.dispatchEvent(new CustomEvent('cms:auth-error', { detail: { code: error.code } }));
};

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: announceAuthError }),
  mutationCache: new MutationCache({ onError: announceAuthError }),
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: (count, error) => error?.status >= 500 && count < 2,
    },
  },
});
