import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';

const root = ['applicant'];
const meKey = [...root, 'me'];
const applicationKey = (id) => [...root, 'application', id];

/** The signed-in applicant, or null. */
export const useApplicant = () => useQuery({ queryKey: meKey, queryFn: ({ signal }) => api.fetchApplicant(signal), staleTime: 60_000, retry: false });
export const useApplicantHome = (enabled = true) => useQuery({ queryKey: [...root, 'home'], queryFn: ({ signal }) => api.fetchHome(signal), enabled });
export const useMyApplication = (id) => useQuery({ queryKey: applicationKey(id), queryFn: ({ signal }) => api.fetchApplication(id, signal), enabled: Boolean(id), retry: false });

export function useApplicantSignIn() {
  const client = useQueryClient();
  return useMutation({ mutationFn: api.signIn, onSuccess: (me) => { client.removeQueries({ queryKey: root }); client.setQueryData(meKey, me); } });
}
export function useApplicantSignOut() {
  const client = useQueryClient();
  return useMutation({ mutationFn: api.signOut, onSettled: () => { client.removeQueries({ queryKey: root }); client.setQueryData(meKey, null); } });
}
/** Password and mobile number: both answer with the account. */
export function useAccountMutation(fn) {
  const client = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: (me) => client.setQueryData(meKey, me) });
}
/** Every write on an application answers with the fresh application. */
export function useApplicationMutation(fn) {
  const client = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: (application) => {
    client.setQueryData(applicationKey(application.publicId), application);
    client.invalidateQueries({ queryKey: [...root, 'home'] });
    client.invalidateQueries({ queryKey: meKey });
  } });
}
export const useResultLookup = () => useMutation({ mutationFn: api.fetchResults });
