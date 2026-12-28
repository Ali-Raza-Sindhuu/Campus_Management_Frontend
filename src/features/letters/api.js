import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post, request } from '@/shared/api/httpClient';

/** Student letters — docs/13 §8.0 ST21–ST25: office `/admin/students/letters`, student `/student/letters`, public check. */
const key = ['letters'];
const enc = encodeURIComponent;
export const useLetters = (params) => useQuery({ queryKey: [...key, 'list', params], queryFn: ({ signal }) => get('admin/students/letters', params, signal), placeholderData: keepPreviousData });
export const useLetter = (id) => useQuery({ queryKey: [...key, 'detail', String(id)], queryFn: ({ signal }) => get(`admin/students/letters/${enc(id)}`, undefined, signal), enabled: Boolean(id) });
export const useLetterTypes = (enabled = true) => useQuery({ queryKey: [...key, 'types'], queryFn: ({ signal }) => get('admin/students/letter-types', undefined, signal), enabled });
export const useMyLetters = () => useQuery({ queryKey: [...key, 'own'], queryFn: ({ signal }) => get('student/letters', undefined, signal) });
export const useLetterPrint = (id, own) => useQuery({ queryKey: [...key, 'print', own, id], queryFn: ({ signal }) => get(`${own ? 'student/letters' : 'admin/students/letters'}/${enc(id)}/print`, undefined, signal), retry: false });

export const createLetter = (body) => post('admin/students/letters', body);
export const issueLetter = ({ id, version }) => post(`admin/students/letters/${id}/issue`, { version });
export const rejectLetter = ({ id, version, note }) => post(`admin/students/letters/${id}/reject`, { version, note });
export const saveLetterType = ({ id, ...body }) => (id ? request(`admin/students/letter-types/${id}`, { method: 'PUT', body }) : post('admin/students/letter-types', body));
export const requestLetter = (body) => post('student/letters', body);
export const cancelLetter = (publicId) => post(`student/letters/${enc(publicId)}/cancel`, {});
/** Letters change the money of a student too. */
export function useLetterMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSettled: () => { for (const queryKey of [key, ['admin', 'finance'], ['student']]) client.invalidateQueries({ queryKey }); } });
}
export const useLetterCheck = () => useMutation({ mutationFn: (body) => post('public/letters/verify', body).then(({ data }) => data) });
