import { get, patch, post, request } from '@/shared/api/httpClient';

// Public careers (P-11).
export const fetchVacancies = (params, signal) => get('public/careers/vacancies', params, signal);
export const fetchVacancy = (slug, signal) => get(`public/careers/vacancies/${encodeURIComponent(slug)}`, undefined, signal);
/** formData must contain the CV under the "cv" key. */
export const applyForVacancy = ({ slug, formData }) => request(`public/careers/vacancies/${encodeURIComponent(slug)}/applications`, { method: 'POST', body: formData });

/** Offer link of a candidate (HR22): the token goes in the body, never in the address of a request. */
export const fetchJobOffer = (token) => post('public/careers/offer', { token }).then((answer) => answer.data);
export const answerJobOffer = (token, body) => post('public/careers/offer/decision', { token, ...body }).then((answer) => answer.data);

// Admin HR v3 — backend docs/03 §5 "HR v3", frontend docs/13 §11.0.
const data = async (promise) => (await promise).data;
const put = (path, body) => request(path, { method: 'PUT', body });

export const fetchDashboard = (signal) => get('admin/hr/dashboard', undefined, signal);
export const fetchLookups = (signal) => get('admin/hr/lookups', undefined, signal);
export const listEmployees = (params, signal) => get('admin/hr/employees', params, signal);
export const getEmployee = (id, signal) => get(`admin/hr/employees/${id}`, undefined, signal);
export const createEmployee = (body) => data(post('admin/hr/employees', body));
export const updateEmployee = (id, body) => data(put(`admin/hr/employees/${id}`, body));
export const activateEmployee = (id) => data(post(`admin/hr/employees/${id}/activate`));
export const setEmployeeStatus = (id, status) => data(patch(`admin/hr/employees/${id}/status`, { status }));
export const appointHead = (id, body) => data(post(`admin/hr/employees/${id}/appoint`, body));
export const applyPayPackage = (id, body) => data(post(`admin/hr/employees/${id}/pay-package`, body));
export const saveDesignation = ({ id, ...body }) => data(id ? put(`admin/hr/designations/${id}`, body) : post('admin/hr/designations', body));
export const createLeaveType = (body) => data(post('admin/hr/leave-types', body));

export const fetchOnboarding = (signal) => get('admin/hr/onboarding', undefined, signal);
export const fetchOnboardingDetail = (employeeId, signal) => get(`admin/hr/onboarding/${employeeId}`, undefined, signal);
export const updateOnboardingTask = (taskId, body) => data(patch(`admin/hr/onboarding/tasks/${taskId}`, body));

export const listContracts = (params, signal) => get('admin/hr/contracts', params, signal);
export const createContract = (body) => data(post('admin/hr/contracts', body));
export const setContractStatus = (id, body) => data(patch(`admin/hr/contracts/${id}/status`, body));

export const listLeaveRequests = (params, signal) => get('admin/hr/leave-requests', params, signal);
export const getLeaveReview = (id, signal) => get(`admin/hr/leave-requests/${id}/review`, undefined, signal);
export const createLeaveRequest = (body) => data(post('admin/hr/leave-requests', body));
export const decideLeave = (id, decision, note) => data(post(`admin/hr/leave-requests/${id}/${decision}`, note ? { note } : {}));
export const fetchLeaveBalances = (year, signal) => get('admin/hr/leave-balances', { year }, signal);

export const fetchAttendance = (params, signal) => get('admin/hr/attendance', params, signal);
export const recordAttendance = (body) => data(post('admin/hr/attendance', body));
export const markDayPresent = (body) => data(post('admin/hr/attendance/mark-present', body));

export const listHrVacancies = (signal) => get('admin/hr/vacancies', undefined, signal);
export const saveVacancy = ({ id, ...body }) => data(id ? put(`admin/hr/vacancies/${id}`, body) : post('admin/hr/vacancies', body));
export const setVacancyStatus = (id, status) => data(post(`admin/hr/vacancies/${id}/status`, { status }));
export const createOfferLink = (id, body) => data(post(`admin/hr/applications/${id}/offer-link`, body));
export const fetchPipeline = (id, signal) => get(`admin/hr/vacancies/${id}/pipeline`, undefined, signal);
export const moveApplication = (id, body) => data(post(`admin/hr/applications/${id}/move`, body));
export const hireCandidate = (id, body) => data(post(`admin/hr/applications/${id}/hire`, body));

export const fetchPayrollSetup = (signal) => get('admin/hr/payroll/setup', undefined, signal);
export const savePayScale = ({ id, code, ...body }) => data(id ? put(`admin/hr/payroll/pay-scales/${id}`, body) : post('admin/hr/payroll/pay-scales', { code, ...body }));
export const createSalaryPart = (body) => data(post('admin/hr/payroll/salary-components', body));
export const updateSalaryPart = (id, body) => data(put(`admin/hr/payroll/salary-components/${id}`, body));
export const fetchEmployeeParts = (id, signal) => get(`admin/hr/employees/${id}/salary-parts`, undefined, signal);
export const giveSalaryPart = (body) => data(post('admin/hr/payroll/salary-structures', body));
export const endSalaryPart = ({ id, endsOn }) => data(post(`admin/hr/payroll/salary-structures/${id}/end`, { endsOn }));
export const createTaxSlab = (body) => data(post('admin/hr/payroll/tax-slabs', body));
export const createLoan = (body) => data(post('admin/hr/payroll/loans', body));
export const listPayrollRuns = (signal) => get('admin/hr/payroll-runs', undefined, signal);
export const getPayrollRun = (id, signal) => get(`admin/hr/payroll-runs/${id}`, undefined, signal);
export const createPayrollRun = (body) => data(post('admin/hr/payroll-runs', body));
export const payrollAction = (id, action, body) => data(post(`admin/hr/payroll-runs/${id}/${action}`, body));

export const fetchGrowth = (signal) => get('admin/hr/growth', undefined, signal);
export const createAppraisalCycle = (body) => data(post('admin/hr/appraisal-cycles', body));
export const closeAppraisalCycle = (id) => data(post(`admin/hr/appraisal-cycles/${id}/close`));
export const submitAppraisal = (body) => data(post('admin/hr/appraisals', body));
export const approveAppraisal = (id, version) => data(post(`admin/hr/appraisals/${id}/approve`, { version }));
export const createTrainingProgram = (body) => data(post('admin/hr/training-programs', body));
export const nominateEmployee = (body) => data(post('admin/hr/training-nominations', body));
export const setNominationStatus = (id, body) => data(post(`admin/hr/training-nominations/${id}/status`, body));

export const listSeparations = (signal) => get('admin/hr/separations', undefined, signal);
export const getSeparation = (id, signal) => get(`admin/hr/separations/${id}`, undefined, signal);
export const requestSeparation = (body) => data(post('admin/hr/separations', body));
export const reviewSeparation = (id, body) => data(post(`admin/hr/separations/${id}/review`, body));
export const updateClearance = (id, clearanceId, body) => data(patch(`admin/hr/separations/${id}/clearances/${clearanceId}`, body));
export const completeSeparation = (id, version) => data(post(`admin/hr/separations/${id}/complete`, { version }));
