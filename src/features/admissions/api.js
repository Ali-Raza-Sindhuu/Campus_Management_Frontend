import { API_BASE_URL, del, get, getPage, patch, post, request } from '@/shared/api/httpClient';

export const fetchOpenCycles = (signal) => get('public/admissions/open-cycles', undefined, signal);
export const fetchEligibility = (signal) => get('public/admissions/eligibility', undefined, signal);
export const submitInquiry = (body) => post('public/admissions/leads', body);

export const fetchAdmissionsDashboard = (cycleId, period, signal) => get('admin/admissions/dashboard', { cycleId, period }, signal);
export const fetchAdmissionsLookups = (signal) => get('admin/admissions/lookups', undefined, signal);
export const listCycles = (params, signal) => getPage('admin/admissions/cycles', params, signal);
export const getCycle = (id, signal) => get(`admin/admissions/cycles/${id}`, undefined, signal);
export const createCycle = (body) => post('admin/admissions/cycles', body);
export const saveCyclePrograms = (id, programs) => request(`admin/admissions/cycles/${id}/programs`, { method: 'PUT', body: { programs } });
export const transitionCycle = (id, action) => post(`admin/admissions/cycles/${id}/${action}`);
export const listSetup = (resource, signal) => get(`admin/admissions/${resource}`, undefined, signal);
export const saveSetup = (body) => body.id ? patch('admin/admissions/setup', body) : post('admin/admissions/setup', body);
export const deleteSetup = (resource, id) => del(`admin/admissions/setup/${resource}/${id}`);
export const listLeads = (params, signal) => getPage('admin/admissions/leads', params, signal);
export const createLead = (body) => post('admin/admissions/leads', body);
export const updateLead = (id, body) => patch(`admin/admissions/leads/${id}`, body);
export const listApplications = (params, signal) => getPage('admin/admissions/applications', params, signal);
export const listScrutinyQueue = (params, signal) => getPage('admin/admissions/scrutiny', params, signal);
export const getApplication = (id, signal) => get(`admin/admissions/applications/${id}`, undefined, signal);
export const applicationAction = (id, action, body = {}) => post(`admin/admissions/applications/${id}/${action}`, body);
export const payChallan = (id, body) => post(`admin/admissions/challans/${id}/pay`, body);
export const verifyApplicationDocument = (id, docId, body) => post(`admin/admissions/applications/${id}/documents/${docId}/verify`, body);
export const applicationDocumentUrl = (id, document) => `${API_BASE_URL}/admin/admissions/applications/${id}/documents/${document.id}/file?v=${document.version}`;
export const createPortalPassword = (id) => post(`admin/admissions/applications/${id}/portal-password`).then((response) => response.data);
export const listTestSessions = (params, signal) => get('admin/admissions/test-sessions',params,signal);
export const getTestSession = (id,signal) => get(`admin/admissions/test-sessions/${id}`,undefined,signal);
export const createTestSession = (body) => post('admin/admissions/test-sessions',body);
export const allocateTestCandidates = (id) => post(`admin/admissions/test-sessions/${id}/allocate`);
export const publishRollSlips = (id) => post(`admin/admissions/test-sessions/${id}/publish-roll-slips`);
export const saveTestMarks = (id,rows) => request(`admin/admissions/test-sessions/${id}/marks`,{method:'PUT',body:{rows}});
export const verifyTestMarks = (id) => post(`admin/admissions/test-sessions/${id}/verify-marks`);
export const publishTestResults = (id) => post(`admin/admissions/test-sessions/${id}/publish-results`);
export const listInterviews = (params,signal) => get('admin/admissions/interviews',params,signal);
export const createInterviews = (body) => post('admin/admissions/interviews',body);
export const saveInterviewScores = (id,criteria) => request(`admin/admissions/interviews/${id}/scores`,{method:'PUT',body:{criteria}});
export const listMeritRuns = (params,signal) => get('admin/admissions/merit-runs',params,signal);
export const getMeritRun = (id,signal) => get(`admin/admissions/merit-runs/${id}`,undefined,signal);
export const runMerit = (body) => post('admin/admissions/merit-runs/run',body);
export const publishMeritRun = (id) => post(`admin/admissions/merit-runs/${id}/publish`);
export const listOffers = (params,signal) => get('admin/admissions/offers',params,signal);
export const issueOffers = (body) => post('admin/admissions/offers/issue',body);
export const fetchSeatLedger = (id,signal) => get(`admin/admissions/cycle-programs/${id}/seat-ledger`,undefined,signal);
export const updateOffer = (id,action,body={}) => post(`admin/admissions/offers/${id}/${action}`,body);
export const listGrievances = (params,signal) => get('admin/admissions/grievances',params,signal);
export const recordGrievance = (body) => post('admin/admissions/grievances', body);
export const respondGrievance = (id,body) => patch(`admin/admissions/grievances/${id}`,body);

// Intake — one form, two channels (docs/12 P-04 online, docs/13 A-305 walk-in).
export const fetchApplyOptions = (signal) => get('public/admissions/apply-options', undefined, signal);
export const submitOnlineApplication = async (body) => (await post('public/admissions/applications', body)).data;
// POST: the CNIC must not appear in an address (AD14).
export const trackApplication = (body, signal) => request('public/admissions/applications/track', { method: 'POST', body, signal }).then((response) => response.data);
export const raiseComplaint = (body) => post('public/admissions/applications/complaints', body);
export const createWalkInApplication = async (body) => (await post('admin/admissions/applications/walk-in', body)).data;
