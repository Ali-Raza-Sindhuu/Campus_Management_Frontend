import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';

export const meKey = ['auth', 'me'];

export const useMe = () => useQuery({ queryKey: meKey, queryFn: ({ signal }) => api.fetchMe(signal), retry: false, staleTime: 60_000 });

export function useLogin() {
  const client = useQueryClient();
  return useMutation({ mutationFn: api.login, onSuccess: (me) => client.setQueryData(meKey, me) });
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({ mutationFn: api.logout, onSettled: () => client.clear() });
}

export function useChangePassword() {
  const client = useQueryClient();
  return useMutation({ mutationFn: api.changePassword, onSuccess: (me) => { client.setQueryData(meKey, me); client.invalidateQueries({ queryKey: ['auth', 'sessions'] }); } });
}

export const useTwoStep = () => useQuery({ queryKey: ['auth', 'two-step'], queryFn: ({ signal }) => api.fetchTwoStep(signal) });
/** `start` does not refresh the state: its answer holds the key that is shown while the window is open. */
export function useTwoStepActions() {
  const client = useQueryClient(); const refresh = () => { client.invalidateQueries({ queryKey: ['auth', 'two-step'] }); client.invalidateQueries({ queryKey: ['auth', 'sessions'] }); };
  return { start: useMutation({ mutationFn: api.startTwoStep, gcTime: 0 }), confirm: useMutation({ mutationFn: api.confirmTwoStep, onSuccess: refresh, gcTime: 0 }), renew: useMutation({ mutationFn: api.renewSpareCodes, onSuccess: refresh, gcTime: 0 }), stop: useMutation({ mutationFn: api.stopTwoStep, onSuccess: refresh }) };
}

export const useSessions = () => useQuery({ queryKey: ['auth', 'sessions'], queryFn: ({ signal }) => api.fetchSessions(signal) });

export function useRevokeSession() {
  const client = useQueryClient();
  return useMutation({ mutationFn: api.revokeSession, onSuccess: () => client.invalidateQueries({ queryKey: ['auth', 'sessions'] }) });
}

/** Permission check used by nav, buttons and widgets — same codes as the backend (docs/03 §6). */
export const hasPermission = (me, code) => Boolean(me && (me.isSuperAdmin || !code || me.permissions.includes(code)));

/* Security center (A-960) */
const securityKey = ['admin', 'security'];
export const useSecurityOverview = () => useQuery({ queryKey: securityKey, queryFn: ({ signal }) => api.fetchSecurityOverview(signal), refetchInterval: 60_000 });
export function useSecurityActions() {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: securityKey });
  return {
    revoke: useMutation({ mutationFn: api.revokeAnySession, onSuccess: refresh }),
    unlock: useMutation({ mutationFn: api.unlockAccount, onSuccess: refresh }),
  };
}
