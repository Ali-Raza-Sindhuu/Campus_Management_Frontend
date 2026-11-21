export const dataMode = 'demo' as const;
export const isDemoMode = true;

export const isAdmissionApiEnabled = import.meta.env.VITE_ADMISSION_API_ENABLED !== 'false';
export const isAdmissionDemoMode = !isAdmissionApiEnabled;
export const isAcademicApiEnabled = import.meta.env.VITE_ACADEMIC_API_ENABLED !== 'false';
export const isSisApiEnabled = import.meta.env.VITE_SIS_API_ENABLED !== 'false';
export const isHrmsApiEnabled = import.meta.env.VITE_HRMS_API_ENABLED !== 'false';
