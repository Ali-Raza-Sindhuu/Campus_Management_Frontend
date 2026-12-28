import { del, get, post, request } from '@/shared/api/httpClient';

/** Member authentication — backend docs/03 §1 (`/auth/*`). The session is an httpOnly cookie; JS never sees the token. */
export const fetchMe = (signal) => get('auth/me', undefined, signal);
export const login = async (body) => (await request('auth/login', { method: 'POST', body })).data;
export const logout = () => request('auth/logout', { method: 'POST' });
export const changePassword = async (body) => (await request('auth/change-password', { method: 'POST', body })).data;
export const fetchTwoStep = (signal) => get('auth/two-step', undefined, signal);
const twoStep = (path) => async (body) => (await request(`auth/two-step/${path}`, { method: 'POST', body })).data;
export const startTwoStep = (password) => twoStep('start')({ password });
export const confirmTwoStep = (code) => twoStep('confirm')({ code });
export const renewSpareCodes = (password) => twoStep('codes')({ password });
export const stopTwoStep = twoStep('stop');
export const fetchSessions = (signal) => get('auth/sessions', undefined, signal);
export const revokeSession = (id) => request(`auth/sessions/${id}`, { method: 'DELETE' });

/* Security center (A-960) — /admin/security/* */
export const fetchSecurityOverview = (signal) => get('admin/security/overview', undefined, signal);
export const revokeAnySession = (id) => del(`admin/security/sessions/${id}`);
export const unlockAccount = (id) => post(`admin/security/users/${id}/unlock`);
