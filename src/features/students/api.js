import { get, getPage, post, patch } from '@/shared/api/httpClient';

export const listStudents=(params,signal)=>getPage('admin/students',params,signal);
export const getStudent=(id,signal)=>get(`admin/students/${id}`,undefined,signal);
export const placeHold=(id,body)=>post(`admin/students/${id}/holds`,body);
export const releaseHold=(id)=>post(`admin/students/holds/${id}/release`);
export const listHolds=(signal)=>get('admin/students/holds',undefined,signal);
export const listStatusRequests=(params,signal)=>get('admin/students/status-requests',params,signal);
export const reviewStatusRequest=(id,body)=>post(`admin/students/status-requests/${id}/review`,body);
export const listTransfers=(signal)=>get('admin/students/transfers',undefined,signal);
export const reviewTransfer=(id,body)=>post(`admin/students/transfers/${id}/review`,body);
export const listDiscipline=(signal)=>get('admin/students/discipline-cases',undefined,signal);
export const createDiscipline=(body)=>post('admin/students/discipline-cases',body);
export const listCards=(signal)=>get('admin/students/id-cards',undefined,signal);
export const issueCard=(id)=>post(`admin/students/${id}/id-card`);
export const listClearance=(signal)=>get('admin/students/clearance',undefined,signal);
export const getClearance=(id,signal)=>get(`admin/students/clearance/${id}`,undefined,signal);
export const updateClearanceItem=(id,body)=>patch(`admin/students/clearance/items/${id}`,body);
export const fetchStudentDashboard=(signal)=>get('student/dashboard',undefined,signal);
export const fetchStudentProfile=(signal)=>get('student/profile',undefined,signal);
export const fetchStudentPrograms=(signal)=>get('student/programs',undefined,signal);
export const submitStudentTransfer=(body)=>post('student/transfers',body);
export const submitStudentStatusRequest=(body)=>post('student/status-requests',body);
export const startStudentClearance=(body)=>post('student/clearance',body);

/** Student lookup for AsyncSelect: [{ id, label }] — registration no · name. */
export const lookupStudents=async(search,signal)=>{const page=await getPage('admin/students',{search,pageSize:20,page:1},signal);return (page.items??[]).map((s)=>({id:s.id,label:`${s.registrationNo??'—'} · ${s.fullName}`}));};
