import { API_BASE_URL, get, patch, post, request } from '@/shared/api/httpClient';

/** Applicant accounts — backend docs/03 §5.4. Their own cookie; nothing here opens another portal. */
const data = (promise) => promise.then((response) => response.data);
export const fetchApplicant = (signal) => data(request('applicant/me', { signal })); // null = nobody is signed in
export const signIn = (body) => data(post('applicant/auth/login', body));
export const signOut = () => post('applicant/auth/logout');
export const changePassword = (body) => data(post('applicant/auth/change-password', body));
export const saveProfile = (body) => data(patch('applicant/profile', body));
export const fetchHome = (signal) => get('applicant/dashboard', undefined, signal);
export const fetchApplication = (id, signal) => get(`applicant/applications/${id}`, undefined, signal);
export const submitApplication = (body) => data(post('applicant/applications', body));
export const correctApplication = ({ id, ...body }) => data(request(`applicant/applications/${id}`, { method: 'PUT', body }));
export const resubmitApplication = ({ id, note }) => data(post(`applicant/applications/${id}/resubmit`, { note }));
export const withdrawApplication = ({ id, reason }) => data(post(`applicant/applications/${id}/withdraw`, { reason }));
export const sendComplaint = ({ id, ...body }) => data(post(`applicant/applications/${id}/complaints`, body));
export const answerOffer = ({ offerId, action, reason }) => data(post(`applicant/offers/${offerId}/${action}`, { reason }));
export const uploadDocument = ({ id, documentId, file }) => { const body = new FormData(); body.append('file', file); return data(post(`applicant/applications/${id}/documents/${documentId}`, body)); };
/** The private scan; the version keeps a replaced one from showing again. */
export const documentUrl = (id, document) => `${API_BASE_URL}/applicant/applications/${id}/documents/${document.id}/file?v=${encodeURIComponent(document.uploadedAt ?? '')}`;
export const fetchResults = (body) => data(post('public/admissions/results', body));
