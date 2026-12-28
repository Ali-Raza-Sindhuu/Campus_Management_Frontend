import { API_BASE_URL, del, get, getPage, patch as patchRaw, post as postRaw, request } from '@/shared/api/httpClient';

/** Mutations resolve to the envelope's `data` (the created / updated record). */
const post = (path, body) => postRaw(path, body).then((response) => response.data);
const put = (path, body) => request(path, { method: 'PUT', body }).then((response) => response.data);
const patch = (path, body) => patchRaw(path, body).then((response) => response.data);

/** Students (SIS) API — backend docs/03 §Students v3.2; rules docs/13 §8.0 (ST1–ST18). */

// Records
export const listStudents = (params, signal) => getPage('admin/students', params, signal);
export const studentSummary = (signal) => get('admin/students/summary', undefined, signal);
export const studentLookups = (signal) => get('admin/students/lookups', undefined, signal);
export const getStudent = (id, signal) => get(`admin/students/${id}`, undefined, signal);
export const createStudent = (body) => post('admin/students', body);
export const updateStudent = ({ id, ...body }) => patch(`admin/students/${id}`, body);
export const changeStatus = ({ id, ...body }) => post(`admin/students/${id}/status`, body);
export const overrideStanding = ({ id, ...body }) => post(`admin/students/${id}/standing`, body);

// Photo (ST19) — private; the URL is only usable with a session cookie. `version` busts the browser cache after a change.
export const studentPhotoUrl = (id, version) => new URL(`${API_BASE_URL}/admin/students/${id}/photo?v=${version ?? ''}`, window.location.origin).href;
export const ownPhotoUrl = (version) => new URL(`${API_BASE_URL}/student/photo?v=${version ?? ''}`, window.location.origin).href;
export const uploadPhoto = async ({ id, file }) => { const body = new FormData(); body.append('photo', file); return (await request(`admin/students/${id}/photo`, { method: 'POST', body })).data; };
export const removePhoto = ({ id }) => del(`admin/students/${id}/photo`).then((response) => response.data);

// Holds
export const listHolds = (params, signal) => get('admin/students/holds', params, signal);
// A-413 final projects (ST19)
export const listProjects = (params, signal) => get('admin/students/projects', params, signal);
export const listProjectSupervisors = (signal) => get('admin/students/projects/supervisors', undefined, signal);
export const saveProject = ({ id, ...body }) => (id ? put(`admin/students/projects/${id}`, { ...body, studentId: undefined }) : post('admin/students/projects', body));
export const moveProject = ({ id, action }) => post(`admin/students/projects/${id}/${action}`);
export const fetchOwnProject = (signal) => get('student/project', undefined, signal);
export const placeHold = ({ id, ...body }) => post(`admin/students/${id}/holds`, body);
export const releaseHold = ({ id, ...body }) => post(`admin/students/holds/${id}/release`, body);

// Requests and transfers
export const listStatusRequests = (params, signal) => get('admin/students/status-requests', params, signal);
export const reviewStatusRequest = ({ id, ...body }) => post(`admin/students/status-requests/${id}/review`, body);
export const listTransfers = (params, signal) => get('admin/students/transfers', params, signal);
export const reviewTransfer = ({ id, ...body }) => post(`admin/students/transfers/${id}/review`, body);

// Term activation
export const previewActivation = (params, signal) => get('admin/students/term-activation', params, signal);
export const activateTerm = (body) => post('admin/students/term-activation', body);

// Discipline
export const listDiscipline = (signal) => get('admin/students/discipline-cases', undefined, signal);
export const openCase = (body) => post('admin/students/discipline-cases', body);
export const decideCase = ({ id, ...body }) => post(`admin/students/discipline-cases/${id}/decide`, body);
export const reinstateCase = ({ id, ...body }) => post(`admin/students/discipline-cases/${id}/reinstate`, body);
export const closeCase = ({ id }) => post(`admin/students/discipline-cases/${id}/close`, {});

// ID cards
export const listCards = (signal) => get('admin/students/id-cards', undefined, signal);
export const issueCard = ({ id, reason }) => post(`admin/students/${id}/id-card`, reason ? { reason } : {});
export const cardPrintData = (id, signal) => get(`admin/students/${id}/id-card/print`, undefined, signal);

// Clearance
export const listClearance = (signal) => get('admin/students/clearance', undefined, signal);
export const getClearance = (id, signal) => get(`admin/students/clearance/${id}`, undefined, signal);
export const startClearance = ({ id, purpose }) => post(`admin/students/${id}/clearance`, { purpose });
export const updateClearanceItem = ({ id, ...body }) => patch(`admin/students/clearance/items/${id}`, body);

// Import
export const validateImport = (rows) => post('admin/students/imports/validate', { rows });
export const runImport = (rows) => post('admin/students/imports', { rows });

// Student portal (identity from the session)
export const fetchStudentDashboard = (signal) => get('student/dashboard', undefined, signal);
export const fetchStudentProfile = (signal) => get('student/profile', undefined, signal);
export const updateOwnContact = (body) => patch('student/profile/contact', body);
export const fetchMyRequests = (signal) => get('student/requests', undefined, signal);
export const submitStatusRequest = (body) => post('student/status-requests', body);
export const submitTransfer = (body) => post('student/transfers', body);
export const fetchMyClearance = (signal) => get('student/clearance', undefined, signal);
export const startMyClearance = () => post('student/clearance', {});

/** Student lookup for pickers: [{ id, label, ... }] — registration no · name. */
export const lookupStudents = async (search, signal) => {
  const page = await getPage('admin/students', { search, pageSize: 20, page: 1 }, signal);
  return (page.items ?? []).map((student) => ({ ...student, id: student.id, label: `${student.registrationNo} · ${student.fullName}` }));
};
