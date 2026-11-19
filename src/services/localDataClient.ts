
type DemoRow = Record<string, unknown> & { id?: number | string };
type DemoStore = Record<string, DemoRow[]>;

const STORAGE_KEY = 'northbridge-static-demo-api-v1';

const seedData: DemoStore = {
  'admin/academic-units': [
    { id: 1, name: 'Faculty of Computing & Information Technology', code: 'FCIT', unitType: 'FACULTY', isActive: true, departments: [{ id: 1, name: 'Computer Science', code: 'CS', programmes: [{ id: 1, name: 'BS Computer Science' }, { id: 2, name: 'BS Artificial Intelligence' }] }, { id: 2, name: 'Software Engineering', code: 'SE', programmes: [{ id: 3, name: 'BS Software Engineering' }] }] },
    { id: 2, name: 'Faculty of Business & Management', code: 'FBM', unitType: 'FACULTY', isActive: true, departments: [{ id: 3, name: 'Business Administration', code: 'BA', programmes: [{ id: 4, name: 'BBA' }] }] },
  ],
  'admin/departments': [
    { id: 1, name: 'Computer Science', code: 'CS', academicUnitId: 1, isActive: true },
    { id: 2, name: 'Software Engineering', code: 'SE', academicUnitId: 1, isActive: true },
    { id: 3, name: 'Business Administration', code: 'BA', academicUnitId: 2, isActive: true },
  ],
  'admin/degree-types': [
    { id: 1, name: 'Bachelor', abbreviation: 'BS', awardLevel: 'BACHELOR', typicalDuration: '4 years', isActive: true },
    { id: 2, name: 'Master', abbreviation: 'MS', awardLevel: 'MASTER', typicalDuration: '2 years', isActive: true },
    { id: 3, name: 'Doctoral', abbreviation: 'PhD', awardLevel: 'DOCTORAL', typicalDuration: '3-5 years', isActive: true },
  ],
  'admin/degrees': [
    { id: 1, name: 'Bachelor of Science', abbreviation: 'BS', typicalDuration: '4 years', isActive: true },
    { id: 2, name: 'Master of Science', abbreviation: 'MS', typicalDuration: '2 years', isActive: true },
  ],
  'admin/programmes': [
    { id: 1, code: 'BSCS', name: 'BS Computer Science', departmentId: 1, degreeId: 1, duration: '4 years', creditHours: 132, totalSemesters: 8, isActive: true },
    { id: 2, code: 'BSAI', name: 'BS Artificial Intelligence', departmentId: 1, degreeId: 1, duration: '4 years', creditHours: 132, totalSemesters: 8, isActive: true },
  ],
  'admin/programme-structure-rules': [
    { id: 1, name: 'Undergraduate credit-hour range', awardLevel: 'BACHELOR', minimumCreditHours: 120, maximumCreditHours: 144, isActive: true },
  ],
  'admin/programs': [
    { id: 1, code: 'BSCS', name: 'BS Computer Science', departmentId: 1, degreeId: 1, duration: '4 years', creditHours: 132, totalSemesters: 8, isActive: true },
    { id: 2, code: 'BSAI', name: 'BS Artificial Intelligence', departmentId: 1, degreeId: 1, duration: '4 years', creditHours: 132, totalSemesters: 8, isActive: true },
    { id: 3, code: 'BSSE', name: 'BS Software Engineering', departmentId: 2, degreeId: 1, duration: '4 years', creditHours: 132, totalSemesters: 8, isActive: true },
    { id: 4, code: 'BBA', name: 'Bachelor of Business Administration', departmentId: 3, degreeId: 1, duration: '4 years', creditHours: 132, totalSemesters: 8, isActive: true },
  ],
  'admin/courses': [
    { id: 1, code: 'CS101', name: 'Introduction to Computing', creditHours: 3, level: 'UNDERGRADUATE', status: 'ACTIVE', isActive: true, category: { id: 1, name: 'Core Courses' } },
    { id: 2, code: 'CS201', name: 'Data Structures & Algorithms', creditHours: 4, level: 'UNDERGRADUATE', status: 'ACTIVE', isActive: true, category: { id: 1, name: 'Core Courses' } },
    { id: 3, code: 'CS301', name: 'Database Systems', creditHours: 3, level: 'UNDERGRADUATE', status: 'ACTIVE', isActive: true, category: { id: 1, name: 'Core Courses' } },
    { id: 4, code: 'AI301', name: 'Introduction to Machine Learning', creditHours: 3, level: 'UNDERGRADUATE', status: 'ACTIVE', isActive: true, category: { id: 2, name: 'Major Electives' } },
  ],
  'admin/academic-years': [{ id: 1, code: '2026-2027', name: 'Academic Year 2026-2027', startDate: '2026-09-01', endDate: '2027-08-31', status: 'ACTIVE', isActive: true, semesters: [] }],
  'admin/semesters': [{ id: 1, academicYearId: 1, code: 'FALL-26', name: 'Fall 2026', sequenceNumber: 1, termType: 'REGULAR', startDate: '2026-09-01', endDate: '2027-01-31', status: 'ACTIVE', isActive: true }],
  'admin/course-offerings': [{ id: 1, courseId: 1, semesterId: 1, offeringPurpose: 'REGULAR', status: 'OPEN', course: { id: 1, code: 'CS101', name: 'Introduction to Computing', creditHours: 3 }, sections: [{ id: 1, sectionCode: 'A', capacity: 40, status: 'OPEN', enrolledCount: 32, waitlistCount: 0, availableSeats: 8 }] }],
  'admin/programme-cohorts': [{ id: 1, programId: 1, curriculumVersionId: 1, entrySemesterId: 1, code: 'BSCS-26-A', name: 'BSCS Fall 2026 Cohort', entrySemesterNumber: 1, status: 'ACTIVE' }],
  'admin/grading-systems': [{ id: 1, name: 'Undergraduate Grading Scale', code: 'UG-2026', status: 'PUBLISHED', versions: [{ id: 1, versionNumber: 1, status: 'PUBLISHED' }] }],
  'admin/academic-policies': [{ id: 1, name: 'Undergraduate Academic Regulations', code: 'UG-REG-2026', status: 'PUBLISHED' }],
  'admin/admission-sessions': [{ id: 1, name: 'Fall 2026 Admissions', academicYear: '2026-2027', sessionType: 'FALL', applicationStartDate: '2026-04-01', applicationEndDate: '2026-08-15', status: 'ACTIVE', isActive: true, programs: [] }],
  'admin/admissions/applications': [
    { id: 1001, applicationNumber: 'NB-2026-1001', applicantName: 'Ayesha Khan', email: 'ayesha.demo@example.com', program: 'BS Computer Science', applicationStatus: 'UNDER_REVIEW', paymentStatus: 'PAID', submittedAt: '2026-07-12T09:30:00.000Z' },
    { id: 1002, applicationNumber: 'NB-2026-1002', applicantName: 'Hamza Ali', email: 'hamza.demo@example.com', program: 'BS Artificial Intelligence', applicationStatus: 'SUBMITTED', paymentStatus: 'PENDING_VERIFICATION', submittedAt: '2026-07-14T11:15:00.000Z' },
    { id: 1003, applicationNumber: 'NB-2026-1003', applicantName: 'Sara Ahmed', email: 'sara.demo@example.com', program: 'BS Software Engineering', applicationStatus: 'ACCEPTED', paymentStatus: 'PAID', submittedAt: '2026-07-10T08:00:00.000Z' },
  ],
  'student/registration/offerings': [{ id: 1, courseId: 1, semesterId: 1, offeringPurpose: 'REGULAR', status: 'OPEN', course: { id: 1, code: 'CS101', name: 'Introduction to Computing', creditHours: 3 }, sections: [{ id: 1, offeringId: 1, sectionCode: 'A', capacity: 40, status: 'OPEN', enrolledCount: 32, waitlistCount: 0, availableSeats: 8 }] }],
  'student/registrations': [{ id: 1, studentUserId: 1, semesterId: 1, courseId: 1, sectionId: 1, status: 'REGISTERED', registrationType: 'REGULAR', credits: 3, isPassing: true, course: { id: 1, code: 'CS101', name: 'Introduction to Computing', creditHours: 3 }, section: { id: 1, sectionCode: 'A' } }],
};

function clone<T>(value: T): T {
  if (value === undefined || value === null) return value;
  return JSON.parse(JSON.stringify(value)) as T;
}

function getStore(): DemoStore {
  if (typeof window === 'undefined') return clone(seedData);
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) return { ...clone(seedData), ...(JSON.parse(saved) as DemoStore) };
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return clone(seedData);
}

function saveStore(store: DemoStore): void {
  if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function normalizePath(urlValue: string): string {
  const url = new URL(urlValue, 'http://static-demo.local');
  return url.pathname.replace(/^\/+|\/+$/g, '').replace(/^api\//, '').replace(/^v1\//, '');
}

function collectionPath(path: string): string {
  const parts = path.split('/');
  return /^\d+$/.test(parts.at(-1) ?? '') ? parts.slice(0, -1).join('/') : path;
}

function defaultPayload(path: string, store: DemoStore): unknown {
  if (path === 'admin/academic-structure/overview') {
    const units = store['admin/academic-units'] ?? [];
    const departments = store['admin/departments'] ?? [];
    const programmes = store['admin/programs'] ?? [];
    const courses = store['admin/courses'] ?? [];
    return {
      counts: { academicUnits: units.length, programmes: programmes.length, courses: courses.length, publishedCurriculumVersions: 3, cohorts: (store['admin/programme-cohorts'] ?? []).length, courseOfferings: (store['admin/course-offerings'] ?? []).length },
      academicUnits: units,
      unassignedDepartments: departments.filter((department) => !department.academicUnitId),
      currentTerm: { name: 'Fall 2026', status: 'ACTIVE' },
      needsAttention: [],
    };
  }
  if (path === 'admin/admissions/scholarship-dashboard') return { applications: { total: 12, submitted: 5, underReview: 3, approved: 3, rejected: 1 }, awards: { total: 3, active: 3 } };
  if (path === 'admin/admissions/settings') return { applicationWindowOpen: true, allowManualApplications: true, defaultApplicationFee: 2500, currency: 'PKR' };
  if (/\/gate$/.test(path)) return { ready: true, eligible: true, blockers: [], checks: [], payment: { status: 'PAID' }, strict: false };
  if (/\/seats$/.test(path)) return { totalSeats: 60, used: 34, allocatedSeats: 34, available: 26, availableSeats: 26, waitlisted: 2, quotas: [], open: { available: 26 } };
  if (/\/fees$/.test(path)) return { assessments: [], challans: [], credits: [], enrollmentPaymentStatus: 'PAID', total: 2500, paid: 2500, outstanding: 0, currency: 'PKR', status: 'PAID' };
  if (/refund-preview$/.test(path)) return { refundableAmount: 0, currency: 'PKR', policy: 'Demo refund preview' };
  if (/reports\//.test(path)) return { summary: {}, rows: [], totals: {}, total: 0 };
  if (/\/conditions$/.test(path)) return [];
  if (/\/letters$/.test(path)) return [];
  if (path === 'student/completion-check') return { eligible: false, completedCredits: 3, requiredCredits: 132, missingRequirements: ['129 credit hours remaining'] };
  if (path === 'student/progressions') return [];
  if (path === 'student/scholarships') return { applications: [], awards: [] };
  if (path === 'student/scholarships/available') return [];
  const exact = store[path];
  if (exact) return exact;
  const key = collectionPath(path);
  const collection = store[key] ?? [];
  const last = path.split('/').at(-1) ?? '';
  if (/^\d+$/.test(last)) return collection.find((row) => String(row.id) === last) ?? collection[0] ?? null;
  return collection;
}

async function localRequest<T>(method: string, url: string, requestBody?: unknown, requestConfig?: { params?: unknown }): Promise<{ data: T }> {
  const path = normalizePath(url);
  const store = getStore();
  const key = collectionPath(path);
  const lastSegment = path.split('/').at(-1) ?? '';
  let payload: unknown;
  const body = typeof requestBody === 'string' ? (() => { try { return JSON.parse(requestBody) as DemoRow; } catch { return {}; } })() : (requestBody ?? {}) as DemoRow;

  if (method === 'GET' || method === 'HEAD') {
    payload = defaultPayload(path, store);
    if (Array.isArray(payload) && requestConfig?.params && typeof requestConfig.params === 'object') {
      const params = requestConfig.params as Record<string, unknown>;
      const search = String(params.q ?? params.search ?? '').toLowerCase();
      if (search) payload = payload.filter((row) => JSON.stringify(row).toLowerCase().includes(search));
    }
  } else if (method === 'POST') {
    if (/\/validate$/.test(path) || /\/submit$/.test(path) || /\/approve$/.test(path) || /\/publish$/.test(path) || /\/clone$/.test(path)) {
      payload = { id: Date.now(), status: 'SUCCESS', message: 'Demo action completed.', ...(body as object) };
    } else {
      const rows = (store[path] ??= []);
      const row: DemoRow = { ...(body as DemoRow), id: Date.now() };
      rows.unshift(row);
      saveStore(store);
      payload = row;
    }
  } else if (method === 'PATCH' || method === 'PUT') {
    const id = lastSegment;
    const rows = (store[key] ??= []);
    const row = rows.find((item) => String(item.id) === id);
    if (row) Object.assign(row, body);
    else rows.unshift({ ...(body as DemoRow), id: /^\d+$/.test(id) ? Number(id) : Date.now() });
    saveStore(store);
    payload = rows.find((item) => String(item.id) === id) ?? rows[0];
  } else if (method === 'DELETE') {
    const id = lastSegment;
    store[key] = (store[key] ?? []).filter((item) => String(item.id) !== id);
    saveStore(store);
    payload = null;
  } else {
    payload = { success: true };
  }

  return { data: { success: true, data: clone(payload) } as T };
}

export interface LocalRequestConfig {
  params?: unknown;
  onUploadProgress?: (progressEvent: { loaded: number; total?: number }) => void;
  [key: string]: unknown;
}

/** Local browser-data facade. These methods never create HTTP requests. */
export const localDataClient = {
  defaults: { baseURL: '' },
  get<T = unknown>(url: string, config?: LocalRequestConfig) { return localRequest<T>('GET', url, undefined, config); },
  post<T = unknown>(url: string, data?: unknown, config?: LocalRequestConfig) { return localRequest<T>('POST', url, data, config); },
  put<T = unknown>(url: string, data?: unknown, config?: LocalRequestConfig) { return localRequest<T>('PUT', url, data, config); },
  patch<T = unknown>(url: string, data?: unknown, config?: LocalRequestConfig) { return localRequest<T>('PATCH', url, data, config); },
  delete<T = unknown>(url: string, config?: LocalRequestConfig) { return localRequest<T>('DELETE', url, undefined, config); },
};

export function resetStaticDemoData(): void {
  if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY);
}
