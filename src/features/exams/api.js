import { API_BASE_URL, get, request } from '@/shared/api/httpClient';

/** Exams & results v3.4 — backend docs/03, rules docs/13 §9.0 (EX1–EX15). Writes return the envelope's `data`. */
const send = (path, method, body) => request(path, { method, body }).then((response) => response.data);
const post = (path, body) => send(path, 'POST', body);
const put = (path, body) => send(path, 'PUT', body);
const base = 'admin/exams';

// Lookups
export const examTerms = (signal) => get(`${base}/lookups/terms`, undefined, signal);
export const examSections = (termId, signal) => get(`${base}/lookups/sections`, { termId }, signal);
export const examRooms = (signal) => get(`${base}/lookups/rooms`, undefined, signal);
export const examBatches = (signal) => get(`${base}/lookups/batches`, undefined, signal);
export const examStudents = (search, signal) => get(`${base}/lookups/students`, { search }, signal);
export const examUsers = (search, signal) => get(`${base}/lookups/users`, { search }, signal);

// A-501 date sheet (EX1)
export const examSessions = (params, signal) => get(`${base}/sessions`, params, signal);
export const createExamSession = (body) => post(`${base}/sessions`, body);
export const generateDateSheet = (body) => post(`${base}/sessions/generate`, body);
export const publishDateSheet = (body) => post(`${base}/sessions/publish-all`, body);
export const transitionExamSession = ({ id, status }) => post(`${base}/sessions/${id}/${status}`);

// A-508 eligibility (EX2, EX3)
export const examEligibility = (params, signal) => get(`${base}/eligibility`, params, signal);
export const examSlips = (params, signal) => get(`${base}/slips`, params, signal);
export const examPhotoUrl = (id, version) => new URL(`${API_BASE_URL}/admin/exams/students/${id}/photo?v=${version ?? ''}`, window.location.origin).href;

// A-502 seating and invigilation (EX4)
export const examAllocations = (id, signal) => get(`${base}/sessions/${id}/rooms`, undefined, signal);
export const allocateExamRoom = ({ id, body }) => post(`${base}/sessions/${id}/rooms`, body);
export const examSeats = (id, signal) => get(`${base}/sessions/${id}/seats`, undefined, signal);
export const generateExamSeats = ({ id, allocationIds }) => post(`${base}/sessions/${id}/seats/generate`, { allocationIds });
export const examInvigilators = (id, signal) => get(`${base}/sessions/${id}/invigilation`, undefined, signal);
export const assignInvigilator = (body) => post(`${base}/invigilation`, body);
export const seatAllPapers = (body) => post(`${base}/seating/auto`, body);
export const releaseExamRoom = (id) => send(`${base}/allocations/${id}`, 'DELETE');
export const removeInvigilator = (id) => send(`${base}/invigilation/${id}`, 'DELETE');

// A-503 results (EX5–EX10)
export const sectionResults = (termId, signal) => get(`${base}/section-results`, { termId }, signal);
export const sectionResultDetail = (sectionId, signal) => get(`${base}/section-results/${sectionId}`, undefined, signal);
export const saveScheme = ({ sectionId, components }) => send(`${base}/sections/${sectionId}/assessment-scheme`, 'PUT', { components });
export const lockScheme = (sectionId) => post(`${base}/sections/${sectionId}/assessment-scheme/lock`);
export const componentMarks = (id, signal) => get(`${base}/assessment-components/${id}/marks`, undefined, signal);
export const saveMarks = ({ id, marks }) => send(`${base}/assessment-components/${id}/marks`, 'PUT', { marks });
export const publishMarks = (id) => post(`${base}/assessment-components/${id}/publish`);
export const submitResult = (sectionId) => post(`${base}/sections/${sectionId}/results/submit`);
export const transitionResult = ({ sectionId, action, note }) => post(`${base}/section-results/${sectionId}/${action}`, { note });

// A-504 grade changes (EX12)
export const gradeChanges = (params, signal) => get(`${base}/grade-changes`, params, signal);
export const resultsLookup = (search, signal) => get(`${base}/results/lookup`, { search }, signal);
export const requestGradeChange = (body) => post(`${base}/grade-changes`, body);
export const reviewGradeChange = ({ id, decision, note, version }) => post(`${base}/grade-changes/${id}/review`, { decision, note, version });
export const controllerApproveGradeChange = ({ id, note, version }) => post(`${base}/grade-changes/${id}/controller-approve`, { note, version });

// A-505 transcripts (EX13)
export const transcripts = (search, signal) => get(`${base}/transcripts`, { search }, signal);
export const transcriptPreview = (studentId, signal) => get(`${base}/transcripts/preview`, { studentId }, signal);
export const transcript = (id, signal) => get(`${base}/transcripts/${id}`, undefined, signal);
export const issueTranscript = (body) => post(`${base}/transcripts/issue`, body);

// A-506 degree audit (EX14) and A-507 convocation (EX15)
export const degreeAudits = (signal) => get(`${base}/degree-audits`, undefined, signal);
export const runDegreeAudit = (body) => post(`${base}/degree-audits/run`, body);
export const convocations = (signal) => get(`${base}/convocations`, undefined, signal);
export const saveConvocation = ({ id, ...body }) => (id ? put(`${base}/convocations/${id}`, body) : post(`${base}/convocations`, body));
export const closeConvocation = ({ id, action }) => post(`${base}/convocations/${id}/${action}`);
export const eligibleGraduates = (signal) => get(`${base}/eligible-graduates`, undefined, signal);
export const conferrals = (convocationId, signal) => get(`${base}/degree-conferrals`, convocationId ? { convocationId } : undefined, signal);
export const conferDegree = (body) => post(`${base}/degree-conferrals`, body);

// Student portal (S-06, S-07, S-19)
export const studentSlip = (termId, signal) => get('student/exams/slip', termId ? { termId } : undefined, signal);
export const studentAssessments = (sectionId, signal) => get(`student/assessments/${sectionId}`, undefined, signal);
export const studentResults = (signal) => get('student/results', undefined, signal);
export const studentGpaTrend = (signal) => get('student/results/trend', undefined, signal);
export const studentTranscript = (signal) => get('student/transcript', undefined, signal);
