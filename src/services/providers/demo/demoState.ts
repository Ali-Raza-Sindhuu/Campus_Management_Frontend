import type { CurrentUser, CurrentUserResponse, Credentials, StudentRegistration } from '@/services/authService';
import type {
  AdmissionOption,
  ApplicationDocument,
  ApplicationDraftPayload,
  ApplicationPayment,
  StudentApplication,
} from '@/types/admission';
import type {
  ApplicationDetail,
  ApplicationFilters,
  ApplicationRow,
  DashboardData,
  ReviewCommand,
} from '@/admin/types/admin';
import type { ScholarshipApplication, ScholarshipReviewAction } from '@/types/scholarship';
import type { NotificationSettings } from '@/types/notifications';
import type { InternationalApplication, InternationalApplicationData } from '@/types/international';
import type {
  AdminAdmissionSession,
  PaymentConfiguration,
  AdmissionBankSettings,
  ProgramOfferingConfigurationUpdate,
  SessionConfigurationUpdate,
} from '@/admin/admissions/services/adminAdmissionService';

export const demoModeNotice = 'DEMO MODE — sample data only. No real account, document, payment, or application is created.';

export const demoLoginCredentials = {
  student: { email: 'student@example.com', password: 'student0129' },
  admission: { email: 'applicant@example.com', password: 'applicant0129' },
  teacher: { email: 'teacher@example.com', password: 'teacher0129' },
  administrator: { email: 'admin@northbridge-university.edu', password: 'AdminDemo2026!' },
} as const;

const storageKey = 'campus-management-demo-v1';
type DemoUser = CurrentUser & { role: 'STUDENT' | 'TEACHER' | 'ADMIN' };
interface DemoState {
  currentUser: DemoUser | null;
  /** Applicant credentials are intentionally kept separate from the student portal session. */
  admissionUser: DemoUser | null;
  registeredAdmissionUsers?: Array<{ id: number; name: string; email: string; phone: string; password?: string }>;
  nextApplicationId: number;
  applications: StudentApplication[];
  options: AdmissionOption[];
  paymentConfiguration: PaymentConfiguration;
  bankSettings: AdmissionBankSettings;
  directOffers: Array<{ id: number; applicationId: number; status: 'ISSUED' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'WITHDRAWN'; expiresAt: string; issuedAt: string }>;
  directEnrollments: Array<{ id: number; applicationId: number; offerId: number; status: string; enrollmentNumber?: string; rejectionReason?: string; rejectedAt?: string }>;
  scholarshipApplications: ScholarshipApplication[];
  notificationSettings: NotificationSettings;
  internationalApplications: InternationalApplication[];
  demoSeedVersion?: number;
}

const initialNotificationSettings: NotificationSettings = {
  REGISTRATION: true,
  APPLICATION_SUBMITTED: true,
  PAYMENT_RECEIVED: true,
  PAYMENT_VERIFICATION: true,
  DOCUMENT_VERIFICATION: true,
  APPLICATION_NEEDS_CORRECTION: true,
  APPLICATION_ACCEPTED: true,
  APPLICATION_REJECTED: true,
  APPLICATION_WAITLISTED: true,
  SCHOLARSHIP_DECISION: true,
};

const initialPaymentConfiguration: PaymentConfiguration = {
  currency: 'PKR',
  admissionProcessingFee: 5000,
  voucherValidityDays: 14,
  paymentInstructions: 'Use the listed dummy cards in checkout. No funds are transferred.',
  refundPolicy: 'Illustrative demo policy: no real payments are collected or refunded.',
  futureGatewayNote: 'Payment gateway configuration is not connected in this demo.',
};
const initialBankSettings: AdmissionBankSettings = {
  bankName: 'Demo University Bank', accountTitle: 'NorthBridge University (SIMULATED)', accountNumber: 'DEMO-ADMISSION-ACCOUNT', iban: null,
  instructions: 'Demo instructions only. Do not transfer real funds. Upload a simulated receipt for administrator verification.',
};

const initialOptions: AdmissionOption[] = [
  {
    id: 901,
    name: 'Fall 2026 (Illustrative)',
    academicYear: '2026-2027',
    sessionType: 'FALL',
    applicationStartDate: '2026-03-01',
    applicationEndDate: '2026-08-31',
    status: 'OPEN',
    isActive: true,
    programs: [
      {
        id: 9101,
        applicationFee: 5000,
        availableSeats: 120,
        minimumPercentage: 60,
        eligibilityDescription: 'Illustrative minimum of 60% in the required intermediate qualification.',
        requiredQualifications: ['INTERMEDIATE'],
        requiredDocuments: [{ documentType: 'INTERMEDIATE_TRANSCRIPT', required: true }, { documentType: 'CNIC', required: true }],
        isAvailable: true,
        paymentTiming: 'BEFORE_SUBMISSION',
        program: { name: 'BS Computer Science', department: { name: 'Computing' }, degree: { name: 'Bachelor of Science' } },
      },
      {
        id: 9102,
        applicationFee: 4500,
        availableSeats: 80,
        minimumPercentage: 55,
        eligibilityDescription: 'Illustrative minimum of 55% in the required intermediate qualification.',
        requiredQualifications: ['INTERMEDIATE'],
        requiredDocuments: [{ documentType: 'INTERMEDIATE_TRANSCRIPT', required: true }],
        isAvailable: true,
        paymentTiming: 'AFTER_SUBMISSION',
        program: { name: 'BS Software Engineering', department: { name: 'Computing' }, degree: { name: 'Bachelor of Science' } },
      },
      {
        id: 9103,
        applicationFee: 4000,
        availableSeats: 70,
        minimumPercentage: 50,
        eligibilityDescription: 'Illustrative minimum of 50% in an accepted higher-secondary qualification.',
        requiredQualifications: ['INTERMEDIATE', 'A_LEVELS'],
        requiredDocuments: [{ documentType: 'INTERMEDIATE_CERTIFICATE', required: true }],
        isAvailable: true,
        paymentTiming: 'AFTER_SUBMISSION',
        program: { name: 'BBA', department: { name: 'Business' }, degree: { name: 'Bachelor of Business Administration' } },
      },
    ],
  },
  {
    id: 902,
    name: 'Spring 2027 (Illustrative)',
    academicYear: '2026-2027',
    sessionType: 'SPRING',
    applicationStartDate: '2026-10-01',
    applicationEndDate: '2027-01-15',
    status: 'UPCOMING',
    isActive: false,
    programs: [{
      id: 9201,
      applicationFee: 5500,
      availableSeats: 35,
      minimumPercentage: 65,
      eligibilityDescription: 'Illustrative minimum of 65% in a relevant undergraduate degree.',
      requiredQualifications: ['BACHELORS'],
      requiredDocuments: [{ documentType: 'PREVIOUS_DEGREE', required: true }],
      isAvailable: true,
      program: { name: 'MS Computer Science', department: { name: 'Computing' }, degree: { name: 'Master of Science' } },
    }],
  },
];


function initialApplications(): StudentApplication[] {
  const commonProfile = {
    dateOfBirth: '2005-03-14',
    cnic: 'DEMO-35202-0000000-0',
    address: 'Demo Street, Lahore',
    city: 'Lahore',
    country: 'Pakistan',
  };
  return [
    {
      id: 7001,
      applicationSource: 'ONLINE',
      applicationNumber: 'NB-2026-0001',
      applicationStatus: 'SUBMITTED',
      paymentStatus: 'PAID',
      submittedAt: '2026-07-12T09:30:00.000Z',
      updatedAt: '2026-07-12T09:30:00.000Z',
      admissionSessionId: 901,
      programAdmissionSessionId: 9101,
      admissionSession: { name: 'Fall 2026 (Illustrative)' },
      programAdmissionSession: { id: 9101, applicationFee: 5000, availableSeats: 120, program: { name: 'BS Computer Science', department: { name: 'Computing' }, degree: { name: 'Bachelor of Science' } } },
      student: { name: 'Ayesha Khan', email: 'ayesha.demo@example.com', phone: '+92 300 111 2233', studentProfile: commonProfile },
      applicantProfile: { firstName: 'Ayesha', lastName: 'Khan', email: 'ayesha.demo@example.com', phone: '+92 300 111 2233', ...commonProfile },
      applicantGuardian: { guardianName: 'Imran Khan', relationship: 'Father', phone: '+92 300 111 2244', address: 'Lahore, Pakistan' },
      academicRecords: [{ qualificationLevel: 'INTERMEDIATE', institutionName: 'City College Lahore', board: 'BISE Lahore', passingYear: 2025, obtainedMarks: 1010, totalMarks: 1100, grade: 'A+' }],
      documents: [{ id: 7101, documentType: 'CNIC', verificationStatus: 'VERIFIED', originalFilename: 'demo-cnic.pdf', mimeType: 'application/pdf', uploadedAt: '2026-07-11T08:00:00.000Z' }, { id: 7102, documentType: 'INTERMEDIATE_TRANSCRIPT', verificationStatus: 'VERIFIED', originalFilename: 'demo-transcript.pdf', mimeType: 'application/pdf', uploadedAt: '2026-07-11T08:05:00.000Z' }],
      payments: [{ id: 7201, amount: 5000, paymentMethod: 'BANK_TRANSFER', paymentStatus: 'PAID', transactionReference: 'DEMO-TXN-1001', verificationRemarks: 'Demo payment verified', createdAt: '2026-07-11T08:15:00.000Z' }],
      voucher: { voucherNumber: 'DEMO-VCH-7001', amount: 5000, currency: 'PKR', status: 'PAID', issueDate: '2026-07-10T08:00:00.000Z', dueDate: '2026-07-24T08:00:00.000Z' },
      statusHistory: [{ previousStatus: null, newStatus: 'SUBMITTED', remarks: 'Application submitted in demo mode.', changedAt: '2026-07-12T09:30:00.000Z' }],
    },
    {
      id: 7002,
      applicationSource: 'MANUAL',
      applicationNumber: 'NB-2026-0002',
      applicationStatus: 'UNDER_REVIEW',
      paymentStatus: 'PENDING_VERIFICATION',
      submittedAt: '2026-07-14T11:15:00.000Z',
      updatedAt: '2026-07-14T11:15:00.000Z',
      admissionSessionId: 901,
      programAdmissionSessionId: 9102,
      admissionSession: { name: 'Fall 2026 (Illustrative)' },
      programAdmissionSession: { id: 9102, applicationFee: 4500, availableSeats: 80, program: { name: 'BS Software Engineering', department: { name: 'Computing' }, degree: { name: 'Bachelor of Science' } } },
      student: { name: 'Hamza Ali', email: 'hamza.demo@example.com', phone: '+92 301 222 3344', studentProfile: { ...commonProfile, cnic: 'DEMO-35202-1111111-1' } },
      applicantProfile: { firstName: 'Hamza', lastName: 'Ali', email: 'hamza.demo@example.com', phone: '+92 301 222 3344', ...commonProfile },
      applicantGuardian: { guardianName: 'Tariq Ali', relationship: 'Father', phone: '+92 301 222 3355', address: 'Lahore, Pakistan' },
      academicRecords: [{ qualificationLevel: 'INTERMEDIATE', institutionName: 'Punjab College', board: 'BISE Lahore', passingYear: 2025, obtainedMarks: 920, totalMarks: 1100, grade: 'A' }],
      documents: [{ id: 7103, documentType: 'CNIC', verificationStatus: 'PENDING', originalFilename: 'hamza-cnic.pdf', mimeType: 'application/pdf', uploadedAt: '2026-07-13T10:00:00.000Z' }],
      payments: [{ id: 7202, amount: 4500, paymentMethod: 'BANK_TRANSFER', paymentStatus: 'PENDING_VERIFICATION', transactionReference: 'DEMO-TXN-1002', createdAt: '2026-07-14T10:00:00.000Z' }],
      voucher: { voucherNumber: 'DEMO-VCH-7002', amount: 4500, currency: 'PKR', status: 'PENDING_VERIFICATION', issueDate: '2026-07-13T10:00:00.000Z', dueDate: '2026-07-27T10:00:00.000Z' },
      statusHistory: [{ previousStatus: null, newStatus: 'SUBMITTED', remarks: 'Manual application submitted.', changedAt: '2026-07-14T11:15:00.000Z' }, { previousStatus: 'SUBMITTED', newStatus: 'UNDER_REVIEW', remarks: 'Initial review started.', changedAt: '2026-07-15T09:00:00.000Z' }],
    },
    {
      id: 7003,
      applicationSource: 'ONLINE',
      applicationNumber: 'NB-2026-0003',
      applicationStatus: 'ELIGIBLE',
      paymentStatus: 'PAID',
      submittedAt: '2026-07-10T08:00:00.000Z',
      updatedAt: '2026-07-16T12:00:00.000Z',
      admissionSessionId: 901,
      programAdmissionSessionId: 9103,
      admissionSession: { name: 'Fall 2026 (Illustrative)' },
      programAdmissionSession: { id: 9103, applicationFee: 4000, availableSeats: 70, program: { name: 'BBA', department: { name: 'Business' }, degree: { name: 'Bachelor of Business Administration' } } },
      student: { name: 'Sara Ahmed', email: 'sara.demo@example.com', phone: '+92 302 333 4455', studentProfile: { ...commonProfile, cnic: 'DEMO-35202-2222222-2' } },
      applicantProfile: { firstName: 'Sara', lastName: 'Ahmed', email: 'sara.demo@example.com', phone: '+92 302 333 4455', ...commonProfile },
      applicantGuardian: { guardianName: 'Nadeem Ahmed', relationship: 'Father', phone: '+92 302 333 4466', address: 'Lahore, Pakistan' },
      academicRecords: [{ qualificationLevel: 'INTERMEDIATE', institutionName: 'Lahore College', board: 'BISE Lahore', passingYear: 2025, obtainedMarks: 990, totalMarks: 1100, grade: 'A+' }],
      documents: [{ id: 7104, documentType: 'CNIC', verificationStatus: 'VERIFIED', originalFilename: 'sara-cnic.pdf', mimeType: 'application/pdf', uploadedAt: '2026-07-09T09:00:00.000Z' }],
      payments: [{ id: 7203, amount: 4000, paymentMethod: 'CARD_SIMULATION', paymentStatus: 'PAID', transactionReference: 'DEMO-CARD-1003', createdAt: '2026-07-09T09:30:00.000Z' }],
      voucher: { voucherNumber: 'DEMO-VCH-7003', amount: 4000, currency: 'PKR', status: 'PAID', issueDate: '2026-07-09T09:00:00.000Z', dueDate: '2026-07-23T09:00:00.000Z' },
      statusHistory: [{ previousStatus: null, newStatus: 'SUBMITTED', remarks: 'Application submitted.', changedAt: '2026-07-10T08:00:00.000Z' }, { previousStatus: 'SUBMITTED', newStatus: 'ELIGIBLE', remarks: 'Demo eligibility review completed.', changedAt: '2026-07-16T12:00:00.000Z' }],
    },
  ] as unknown as StudentApplication[];
}

function initialScholarshipApplications(): ScholarshipApplication[] {
  return [
    { id: 8101, scholarshipId: 'merit', scholarshipName: 'Merit-Based Scholarship', status: 'UNDER_REVIEW', academicSummary: 'Illustrative 91% intermediate result', guardianIncome: '90000', familyDependants: '5', householdExpenses: '65000', employmentInformation: 'Salaried household', assets: 'Family residence', documents: ['demo-transcript.pdf'], submittedAt: '2026-07-15T10:00:00.000Z', reviewRemarks: null, awardDetails: null },
    { id: 8102, scholarshipId: 'need', scholarshipName: 'Need-Based Scholarship', status: 'SUBMITTED', academicSummary: 'Illustrative 84% intermediate result', guardianIncome: '55000', familyDependants: '6', householdExpenses: '48000', employmentInformation: 'Small business', assets: 'No additional assets declared', documents: ['demo-income-statement.pdf'], submittedAt: '2026-07-16T11:00:00.000Z', reviewRemarks: null, awardDetails: null },
  ];
}

let state: DemoState | undefined;

function isDemoState(value: unknown): value is DemoState {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return Number.isInteger(record.nextApplicationId)
    && Array.isArray(record.applications)
    && Array.isArray(record.options)
    && (record.currentUser === null || (typeof record.currentUser === 'object' && record.currentUser !== null));
}

function getState(): DemoState {
  if (state) return state;
  if (typeof window === 'undefined') {
    state = {
      currentUser: null,
      admissionUser: null,
      registeredAdmissionUsers: [],
      nextApplicationId: 7004,
      applications: initialApplications(),
      options: structuredClone(initialOptions),
      paymentConfiguration: structuredClone(initialPaymentConfiguration),
      bankSettings: structuredClone(initialBankSettings),
      directOffers: [], directEnrollments: [],
      scholarshipApplications: initialScholarshipApplications(),
      notificationSettings: structuredClone(initialNotificationSettings),
      internationalApplications: [],
      demoSeedVersion: 1,
    };
    return state;
  }
  const saved = window.localStorage.getItem(storageKey);
  if (saved === null) {
    state = {
      currentUser: null,
      admissionUser: null,
      registeredAdmissionUsers: [],
      nextApplicationId: 7004,
      applications: initialApplications(),
      options: structuredClone(initialOptions),
      paymentConfiguration: structuredClone(initialPaymentConfiguration),
      bankSettings: structuredClone(initialBankSettings),
      directOffers: [], directEnrollments: [],
      scholarshipApplications: initialScholarshipApplications(),
      notificationSettings: structuredClone(initialNotificationSettings),
      internationalApplications: [],
      demoSeedVersion: 1,
    };
    return state;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(saved);
  } catch {
    parsed = null;
  }
  if (!isDemoState(parsed)) {
    state = {
      currentUser: null,
      admissionUser: null,
      registeredAdmissionUsers: [],
      nextApplicationId: 7004,
      applications: initialApplications(),
      options: structuredClone(initialOptions),
      paymentConfiguration: structuredClone(initialPaymentConfiguration),
      bankSettings: structuredClone(initialBankSettings),
      directOffers: [], directEnrollments: [],
      scholarshipApplications: initialScholarshipApplications(),
      notificationSettings: structuredClone(initialNotificationSettings),
      internationalApplications: [],
      demoSeedVersion: 1,
    };
    saveState();
    return state;
  }
  parsed.paymentConfiguration ??= structuredClone(initialPaymentConfiguration);
  parsed.bankSettings ??= structuredClone(initialBankSettings);
  parsed.directOffers ??= []; parsed.directEnrollments ??= [];
  parsed.admissionUser ??= null;
  parsed.registeredAdmissionUsers ??= [];
  parsed.scholarshipApplications ??= [];
  parsed.notificationSettings ??= structuredClone(initialNotificationSettings);
  parsed.internationalApplications ??= [];
  const needsSeedMigration = parsed.demoSeedVersion !== 1;
  if (needsSeedMigration) {
    if (parsed.applications.length === 0) parsed.applications = initialApplications();
    if (parsed.scholarshipApplications.length === 0) parsed.scholarshipApplications = initialScholarshipApplications();
    parsed.demoSeedVersion = 1;
  }
  state = parsed;
  if (needsSeedMigration) saveState();
  return state;
}

function saveState(): void {
  if (typeof window !== 'undefined') window.localStorage.setItem(storageKey, JSON.stringify(getState()));
}

function ensureStudent(): CurrentUserResponse {
  const user = getState().admissionUser;
  if (!user || user.role !== 'STUDENT') throw new Error('Demo student session required');
  return { user, profile: { dateOfBirth: '2002-04-15', cnic: 'DEMO-00000', address: 'Demonstration address' } };
}

function ensureAdmin(): void {
  if (getState().currentUser?.role !== 'ADMIN') throw new Error('Demo administrator session required');
}

function optionFor(application: StudentApplication) {
  const session = getState().options.find((item) => item.id === application.admissionSessionId);
  return { session, program: session?.programs.find((item) => item.id === application.programAdmissionSessionId) };
}

function demoDirectBlockers(application: StudentApplication): string[] {
  const { program } = optionFor(application); const blockers: string[] = [];
  if (!program) return ['PROGRAMME_OFFERING_MISSING'];
  if (!['PAID', 'WAIVED'].includes(application.paymentStatus)) blockers.push('PROCESSING_FEE_NOT_SATISFIED');
  if (!(program.requiredQualifications ?? []).length) blockers.push('ELIGIBILITY_REQUIREMENTS_NOT_CONFIGURED');
  for (const level of program.requiredQualifications ?? []) {
    const record = application.academicRecords?.find((item) => item.qualificationLevel === level);
    if (!record) blockers.push(`QUALIFICATION_MISSING:${level}`);
    else if (Number(record.totalMarks) <= 0 || Number(record.obtainedMarks) > Number(record.totalMarks) || Number(record.obtainedMarks) / Number(record.totalMarks) * 100 < Number(program.minimumPercentage ?? 0)) blockers.push(`QUALIFICATION_INELIGIBLE:${level}`);
  }
  for (const doc of program.requiredDocuments ?? []) if (doc.required && !application.documents?.some((item) => item.documentType === doc.documentType && item.verificationStatus === 'VERIFIED')) blockers.push(`DOCUMENT_NOT_VERIFIED:${doc.documentType}`);
  return blockers;
}

function notify(application: StudentApplication, event: string, title: string, message: string): void {
  const settings = getState().notificationSettings;
  application.notifications = [{
    id: Date.now(),
    event,
    title,
    message,
    createdAt: new Date().toISOString(),
    status: Object.prototype.hasOwnProperty.call(settings, event) && !settings[event as keyof NotificationSettings]
      ? 'DISABLED'
      : 'SIMULATED',
  }, ...(application.notifications ?? [])];
}

async function createPhotographPreview(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 320 / image.width, 400 / image.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('A photograph preview could not be created.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.72);
  } finally {
    image.close();
  }
}

function addHistory(application: StudentApplication, newStatus: string, remarks?: string): void {
  application.statusHistory = [{
    previousStatus: application.applicationStatus,
    newStatus,
    remarks: remarks ?? null,
    changedAt: new Date().toISOString(),
  }, ...(application.statusHistory ?? [])];
  application.applicationStatus = newStatus;
}

function listName(application: StudentApplication): string {
  const profile = application.student?.studentProfile;
  return [profile?.firstName, profile?.lastName].filter(Boolean).join(' ') || application.student?.name || 'Demo applicant';
}

export const demoAuth = {
  register(registration: StudentRegistration): void {
    getState().currentUser = { id: 1, name: registration.name, email: registration.email, phone: registration.phone, role: 'STUDENT' };
    saveState();
  },
  login(credentials: Credentials, role: 'STUDENT' | 'TEACHER' | 'ADMIN' = 'STUDENT'): void {
    const account = role === 'ADMIN' ? demoLoginCredentials.administrator : role === 'TEACHER' ? demoLoginCredentials.teacher : demoLoginCredentials.student;
    if (credentials.email.trim().toLowerCase() !== account.email || credentials.password !== account.password) {
      throw new Error('Invalid demo email or password.');
    }
    getState().currentUser = role === 'ADMIN'
      ? { id: 99, name: 'Demo Administrator', email: account.email, phone: null, role }
      : role === 'TEACHER'
      ? { id: 50, name: 'Demo Faculty', email: account.email, phone: '+00000000000', role }
      : { id: 1, name: 'Demo Student', email: account.email, phone: '+00000000000', role };
    saveState();
  },
  loginAdminAccount(account: { id: string; name: string; email: string }): void {
    getState().currentUser = { id: Number.parseInt(account.id.replace(/\D/g, '').slice(0, 8) || '100', 10), name: account.name, email: account.email, phone: null, role: 'ADMIN' };
    saveState();
  },
  registerAdmission(registration: StudentRegistration): void {
    const email = registration.email.trim().toLowerCase();
    
    // Check against default demo applicant account
    if (email === demoLoginCredentials.admission.email.toLowerCase()) {
      throw new Error('An account with this email already exists. Please log in.');
    }
    
    // Check against existing registered admission users
    const existingRegistered = getState().registeredAdmissionUsers ?? [];
    if (existingRegistered.some((u) => u.email.trim().toLowerCase() === email)) {
      throw new Error('An account with this email already exists. Please log in.');
    }
    
    // Check against existing applications (applicant profile or student email)
    const existingApps = getState().applications ?? [];
    if (existingApps.some((app) => 
      app.student?.email?.trim().toLowerCase() === email || 
      app.applicantProfile?.email?.trim().toLowerCase() === email
    )) {
      throw new Error('An account with this email already exists. Please log in.');
    }

    const newUser = {
      id: (existingRegistered.length + 2),
      name: registration.name,
      email: registration.email,
      phone: registration.phone,
      password: registration.password,
    };

    getState().registeredAdmissionUsers = [...existingRegistered, newUser];
    getState().admissionUser = { id: newUser.id, name: newUser.name, email: newUser.email, phone: newUser.phone, role: 'STUDENT' };
    saveState();
  },
  loginAdmission(credentials: Credentials): void {
    const email = credentials.email.trim().toLowerCase();
    const account = demoLoginCredentials.admission;
    const registeredUser = (getState().registeredAdmissionUsers ?? []).find(
      (u) => u.email.trim().toLowerCase() === email
    );

    if (email === account.email && credentials.password === account.password) {
      getState().admissionUser = { id: 1, name: 'Demo Applicant', email: account.email, phone: '+00000000000', role: 'STUDENT' };
      saveState();
      return;
    }

    if (registeredUser && registeredUser.password === credentials.password) {
      getState().admissionUser = { id: registeredUser.id, name: registeredUser.name, email: registeredUser.email, phone: registeredUser.phone, role: 'STUDENT' };
      saveState();
      return;
    }

    throw new Error('Invalid demo email or password.');
  },
  currentAdmission(): CurrentUserResponse {
    const user = getState().admissionUser;
    if (!user) throw new Error('Demo admission session required');
    return { user, profile: { dateOfBirth: '2002-04-15', cnic: 'DEMO-00000', address: 'Demonstration address' } };
  },
  hasAdmissionSession(): boolean {
    return getState().admissionUser !== null;
  },
  current(role: 'STUDENT' | 'TEACHER' | 'ADMIN' = 'STUDENT'): CurrentUserResponse {
    const user = getState().currentUser;
    if (!user || user.role !== role) throw new Error('Demo session required');
    return { user, profile: role === 'STUDENT' ? { dateOfBirth: '2002-04-15', cnic: 'DEMO-00000', address: 'Demonstration address' } : null };
  },
  getUser(): CurrentUser | null {
    return getState().currentUser;
  },
  logout(): void {
    getState().currentUser = null;
    saveState();
  },
};

export const demoAdmission = {
  bankInstructions(): AdmissionBankSettings { return structuredClone(getState().bankSettings); },
  offers() { ensureStudent(); return structuredClone(getState().directOffers.filter((offer) => getState().applications.find((app) => app.id === offer.applicationId)?.student?.email === getState().admissionUser?.email)); },
  respondToOffer(id: number, action: 'ACCEPT' | 'DECLINE') {
    ensureStudent(); const state = getState(); const offer = state.directOffers.find((item) => item.id === id);
    if (!offer || state.applications.find((app) => app.id === offer.applicationId)?.student?.email !== state.admissionUser?.email) throw new Error('Offer not found');
    if (offer.status !== 'ISSUED') throw new Error('Offer is no longer awaiting a response');
    if (new Date(offer.expiresAt) <= new Date()) { offer.status = 'EXPIRED'; saveState(); throw new Error('Offer has expired'); }
    offer.status = action === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED';
    const app = state.applications.find((item) => item.id === offer.applicationId); if (app && action === 'ACCEPT') { app.applicationStatus = 'ACCEPTED'; notify(app, 'APPLICATION_ACCEPTED', 'Admission offer accepted', 'Your accepted offer is ready for enrollment review.'); } saveState(); return structuredClone(offer);
  },
  requestEnrollment(offerId: number) {
    ensureStudent(); const state = getState(); const offer = state.directOffers.find((item) => item.id === offerId && item.status === 'ACCEPTED');
    if (!offer) throw new Error('Accepted offer not found');
    let row = state.directEnrollments.find((item) => item.applicationId === offer.applicationId);
    if (!row) { row = { id: Date.now(), applicationId: offer.applicationId, offerId, status: 'PENDING_APPROVAL' }; state.directEnrollments.push(row); saveState(); }
    return structuredClone(row);
  },
  enrollment() { ensureStudent(); const app = getState().applications.find((item) => item.student?.email === getState().admissionUser?.email); return structuredClone(getState().directEnrollments.find((row) => row.applicationId === app?.id) ?? null); },
  activateStudentAccount(password: string) {
    ensureStudent(); if (password.length < 10) throw new Error('Use a password with at least 10 characters');
    const row = getState().directEnrollments.find((item) => item.status === 'PENDING_ACTIVATION'); if (!row) throw new Error('No student account is awaiting activation');
    row.status = 'PROVISIONED'; saveState(); return { enrollmentNumber: row.enrollmentNumber ?? `DEMO-ENR-${row.id}`, studentNumber: `DEMO-STU-${row.id}` };
  },
  options(): AdmissionOption[] {
    const currentState = getState();
    return currentState.options.map((session) => ({
      ...structuredClone(session),
      programs: session.programs.map((program) => ({ ...structuredClone(program), currency: currentState.paymentConfiguration.currency })),
    }));
  },
  availableOptions(): AdmissionOption[] {
    return this.options()
      .filter((session) => session.status === 'OPEN' && session.isActive !== false)
      .map((session) => ({ ...session, programs: session.programs.filter((program) => program.isAvailable !== false) }));
  },
  applications(): StudentApplication[] {
    ensureStudent();
    return structuredClone(getState().applications);
  },
  application(id: number): StudentApplication {
    ensureStudent();
    const item = getState().applications.find((application) => application.id === id);
    if (!item) throw new Error('Application not found');
    return structuredClone(item);
  },
  payments(id: number): ApplicationPayment[] {
    return this.application(id).payments ?? [];
  },
  progress(id: number): Record<string, unknown> {
    const item = this.application(id);
    const documentsVerified = Boolean(item.documents?.length) && item.documents?.every((document) => document.verificationStatus === 'VERIFIED');
    const profile = item.student?.studentProfile;
    const uploadedTypes = new Set((item.documents ?? []).map((document) => document.documentType));
    return {
      applicationId: id,
      applicationStatus: item.applicationStatus,
      paymentStatus: item.paymentStatus,
      draftSteps: {
        personalInformation: Boolean(profile?.firstName && profile.lastName && profile.dateOfBirth && profile.address),
        photoSignature: uploadedTypes.has('PHOTOGRAPH') && uploadedTypes.has('SIGNATURE'),
        academicRecords: Boolean(item.academicRecords?.length),
        programmeSelected: Boolean(item.admissionSessionId && item.programAdmissionSessionId),
        documents: Boolean(item.documents?.length),
        review: Boolean(profile?.firstName && item.academicRecords?.length && item.documents?.length),
        submitted: item.applicationStatus !== 'DRAFT' && item.applicationStatus !== 'NEEDS_CORRECTION',
      },
      steps: {
        applicationSubmitted: item.applicationStatus !== 'DRAFT',
        paymentVerified: item.paymentStatus === 'PAID',
        documentsVerified,
        eligibilityReview: ['ELIGIBLE', 'ACCEPTED', 'REJECTED', 'WAITLISTED', 'ENROLLED'].includes(item.applicationStatus),
        admissionDecision: ['ACCEPTED', 'REJECTED', 'WAITLISTED', 'ENROLLED'].includes(item.applicationStatus),
      },
    };
  },
  save(payload: ApplicationDraftPayload): StudentApplication {
    const sessionUser = ensureStudent().user;
    const currentState = getState();
    let item = payload.id ? currentState.applications.find((application) => application.id === payload.id) : undefined;
    if (!item) {
      item = {
        id: currentState.nextApplicationId++,
        applicationNumber: null,
        applicationStatus: 'DRAFT',
        paymentStatus: 'UNPAID',
        admissionSessionId: payload.admissionSessionId ?? 901,
        programAdmissionSessionId: payload.programAdmissionSessionId ?? 9101,
        academicRecords: [],
        documents: [],
        student: { name: sessionUser.name, email: sessionUser.email, phone: sessionUser.phone, studentProfile: {}, guardians: [] },
      };
      currentState.applications.unshift(item);
    }
    if (payload.admissionSessionId) item.admissionSessionId = payload.admissionSessionId;
    if (payload.programAdmissionSessionId) item.programAdmissionSessionId = payload.programAdmissionSessionId;
    if (payload.profile) item.student = { ...item.student, studentProfile: { ...item.student?.studentProfile, ...payload.profile } };
    if (payload.guardian) item.student = { ...item.student, guardians: [payload.guardian] };
    if (payload.academics) item.academicRecords = payload.academics;
    item.updatedAt = new Date().toISOString();
    const selected = optionFor(item);
    item.admissionSession = selected.session ? { name: selected.session.name } : undefined;
    item.programAdmissionSession = selected.program ? {
      ...selected.program,
      program: selected.program.program ? { ...selected.program.program } : undefined,
    } : undefined;
    if (selected.program?.paymentTiming === 'BEFORE_SUBMISSION' && !item.voucher) {
      const issued = new Date();
      const due = new Date(issued);
      due.setDate(due.getDate() + getState().paymentConfiguration.voucherValidityDays);
      item.voucher = { voucherNumber: `DEMO-VCH-${item.id}`, amount: selected.program.applicationFee, currency: getState().paymentConfiguration.currency, status: 'UNPAID', issueDate: issued.toISOString(), dueDate: due.toISOString() };
    }
    saveState();
    return structuredClone(item);
  },
  async upload(id: number, file: File, documentType: string): Promise<ApplicationDocument> {
    this.application(id);
    const target = getState().applications.find((application) => application.id === id);
    if (!target) throw new Error('Application not found');
    const document: ApplicationDocument = {
      id: Date.now(),
      documentType,
      verificationStatus: 'PENDING',
      uploadedAt: new Date().toISOString(),
      originalFilename: file.name,
      mimeType: file.type,
      ...(documentType === 'PHOTOGRAPH' ? { previewDataUrl: await createPhotographPreview(file) } : {}),
    };
    target.documents = [...(target.documents ?? []), document];
    saveState();
    return structuredClone(document);
  },
  submit(id: number): StudentApplication {
    ensureStudent();
    const target = getState().applications.find((application) => application.id === id);
    if (!target) throw new Error('Application not found');
    if (!['DRAFT', 'NEEDS_CORRECTION'].includes(target.applicationStatus)) throw new Error('This application has already been submitted.');
    const { program } = optionFor(target);
    if (program?.paymentTiming === 'BEFORE_SUBMISSION' && !['PAID', 'WAIVED'].includes(target.paymentStatus)) throw new Error('Pay the admission processing fee before submitting this application.');
    const submittedAt = new Date().toISOString();
    target.applicationNumber ??= `DEMO-2026-${String(id).slice(-4)}`;
    target.submittedAt = submittedAt;
    target.updatedAt = submittedAt;
    const issueDate = new Date();
    const dueDate = new Date(issueDate);
    dueDate.setDate(dueDate.getDate() + getState().paymentConfiguration.voucherValidityDays);
    target.voucher ??= {
      voucherNumber: `DEMO-VCH-${id}`,
      amount: program?.applicationFee ?? getState().paymentConfiguration.admissionProcessingFee,
      currency: getState().paymentConfiguration.currency,
      status: 'UNPAID',
      issueDate: submittedAt,
      dueDate: dueDate.toISOString(),
    };
    addHistory(target, 'SUBMITTED', 'Application submitted in demo mode.');
    notify(target, 'APPLICATION_SUBMITTED', 'Application submitted', `Your application ${target.applicationNumber} was submitted. Your voucher is ${target.voucher.voucherNumber}.`);
    saveState();
    return structuredClone(target);
  },
  simulateCardPayment(id: number, input: { cardNumber: string; expiry: string; cvv: string }): ApplicationPayment {
    ensureStudent();
    const cards = [{ cardNumber: '4242424242424242', expiry: '12/34', cvv: '123' }, { cardNumber: '5555555555554444', expiry: '11/33', cvv: '456' }, { cardNumber: '378282246310005', expiry: '10/32', cvv: '1234' }];
    if (!cards.some((card) => card.cardNumber === input.cardNumber && card.expiry === input.expiry && card.cvv === input.cvv)) throw new Error('Simulated card declined. Choose one of the listed dummy cards.');
    const target = getState().applications.find((application) => application.id === id);
    if (!target || !['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'NEEDS_CORRECTION'].includes(target.applicationStatus)) {
      throw new Error('This application is not available for simulated payment.');
    }
    if (target.paymentStatus === 'PAID') {
      const existingPayment = target.payments?.find((payment) => payment.paymentStatus === 'PAID');
      if (existingPayment) return structuredClone(existingPayment);
      throw new Error('The application is marked paid but its payment record is missing.');
    }
    if (target.paymentStatus !== 'UNPAID' || (target.voucher && target.voucher.status !== 'UNPAID')) {
      throw new Error('This application payment is not available for simulation.');
    }
    const { program } = optionFor(target);
    if (program?.paymentTiming === 'AFTER_SUBMISSION' && target.applicationStatus === 'DRAFT') throw new Error('This programme requires payment after application submission.');

    const now = new Date();
    const issueDate = now.toISOString();
    const dueDate = new Date(now);
    dueDate.setDate(dueDate.getDate() + getState().paymentConfiguration.voucherValidityDays);
    target.voucher ??= {
      voucherNumber: `DEMO-VCH-${id}`,
      amount: program?.applicationFee ?? getState().paymentConfiguration.admissionProcessingFee,
      currency: getState().paymentConfiguration.currency,
      status: 'UNPAID',
      issueDate,
      dueDate: dueDate.toISOString(),
    };
    const payment: ApplicationPayment = {
      id: Date.now(),
      amount: target.voucher.amount,
      paymentMethod: 'CARD_SIMULATION',
      paymentStatus: 'PAID',
      transactionReference: `DEMO-CARD-${Date.now()}`,
      verificationRemarks: 'Demo simulation only; no funds were transferred.',
      createdAt: issueDate,
    };
    target.voucher.status = 'PAID';
    target.paymentStatus = 'PAID';
    target.payments = [payment, ...(target.payments ?? [])];
    notify(target, 'PAYMENT_RECEIVED', 'Simulated payment paid', 'The demo card payment is marked PAID. No funds were transferred.');
    saveState();
    return structuredClone(payment);
  },
  submitBankEvidence(id: number, file: File, bankReference: string): { paymentId: number; paymentStatus: string } {
    ensureStudent();
    const target = getState().applications.find((application) => application.id === id);
    if (!target) throw new Error('Application not found');
    const { program } = optionFor(target);
    if (program?.paymentTiming === 'AFTER_SUBMISSION' && ['DRAFT', 'NEEDS_CORRECTION'].includes(target.applicationStatus)) throw new Error('Submit the application before making this payment.');
    if (program?.paymentTiming === 'BEFORE_SUBMISSION' && !['DRAFT', 'NEEDS_CORRECTION'].includes(target.applicationStatus)) throw new Error('This voucher is available before application submission.');
    if (target.paymentStatus === 'PAID' || target.paymentStatus === 'WAIVED') throw new Error('This application fee is already satisfied.');
    if (target.paymentStatus === 'PENDING_VERIFICATION') throw new Error('Payment evidence is already awaiting verification.');
    if (!bankReference.trim() || bankReference.trim().length > 120) throw new Error('Enter a valid bank transaction reference.');
    if (!file.size || !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) throw new Error('Upload a PDF, JPEG, or PNG bank receipt.');
    const issued = new Date().toISOString();
    target.voucher ??= { voucherNumber: `DEMO-VCH-${id}`, amount: program?.applicationFee ?? getState().paymentConfiguration.admissionProcessingFee, currency: getState().paymentConfiguration.currency, status: 'UNPAID', issueDate: issued, dueDate: issued };
    target.voucher.status = 'PENDING_VERIFICATION';
    target.paymentStatus = 'PENDING_VERIFICATION';
    const documentId = Date.now();
    target.documents = [...(target.documents ?? []), { id: documentId, documentType: 'BANK_PAYMENT_PROOF', verificationStatus: 'PENDING', originalFilename: file.name, mimeType: file.type, uploadedAt: issued }];
    const payment: ApplicationPayment = { id: documentId + 1, amount: target.voucher.amount, paymentMethod: 'BANK_TRANSFER', paymentStatus: 'PENDING_VERIFICATION', transactionReference: bankReference.trim(), createdAt: issued };
    target.payments = [payment, ...(target.payments ?? [])];
    saveState();
    return { paymentId: payment.id, paymentStatus: payment.paymentStatus };
  },
};

function matchesFilters(application: StudentApplication, filters: ApplicationFilters): boolean {
  const term = (filters.search ?? '').trim().toLowerCase();
  const submittedDate = application.submittedAt?.slice(0, 10) ?? '';
  return (!term || [application.applicationNumber, listName(application), application.student?.email].some((value) => value?.toLowerCase().includes(term)))
    && (!filters.applicationStatus || application.applicationStatus === filters.applicationStatus)
    && (!filters.paymentStatus || application.paymentStatus === filters.paymentStatus)
    && (!filters.programId || String(application.programAdmissionSessionId) === filters.programId)
    && (!filters.sessionId || String(application.admissionSessionId) === filters.sessionId)
    && (!filters.dateFrom || submittedDate >= filters.dateFrom)
    && (!filters.dateTo || submittedDate <= filters.dateTo);
}

export const demoScholarships = {
  applications(): ScholarshipApplication[] {
    ensureStudent();
    return structuredClone(getState().scholarshipApplications);
  },
  save(input: Omit<ScholarshipApplication, 'id' | 'status' | 'submittedAt' | 'reviewRemarks' | 'awardDetails'> & { id?: number }): ScholarshipApplication {
    ensureStudent();
    const records = getState().scholarshipApplications;
    let application = input.id ? records.find((item) => item.id === input.id) : undefined;
    if (application && application.status !== 'DRAFT' && application.status !== 'DOCUMENTS_REQUIRED') {
      throw new Error('Only draft or correction-requested scholarship applications can be edited.');
    }
    if (!application) {
      application = {
        ...input,
        id: Math.max(0, ...records.map((item) => item.id)) + 1,
        status: 'DRAFT',
        submittedAt: null,
        reviewRemarks: null,
        awardDetails: null,
      };
      records.unshift(application);
    } else {
      Object.assign(application, input);
    }
    saveState();
    return structuredClone(application);
  },
  submit(id: number): ScholarshipApplication {
    ensureStudent();
    const application = getState().scholarshipApplications.find((item) => item.id === id);
    if (!application) throw new Error('Scholarship application not found.');
    if (!['DRAFT', 'DOCUMENTS_REQUIRED'].includes(application.status)) throw new Error('This scholarship application cannot be submitted again.');
    application.status = 'SUBMITTED';
    application.submittedAt = new Date().toISOString();
    saveState();
    return structuredClone(application);
  },
  withdraw(id: number): ScholarshipApplication {
    ensureStudent();
    const application = getState().scholarshipApplications.find((item) => item.id === id);
    if (!application) throw new Error('Scholarship application not found.');
    if (['AWARDED', 'REJECTED', 'WITHDRAWN'].includes(application.status)) {
      throw new Error('This scholarship application can no longer be withdrawn.');
    }
    application.status = 'WITHDRAWN';
    saveState();
    return structuredClone(application);
  },
  review(id: number, action: ScholarshipReviewAction, remarks: string, awardDetails: string): void {
    ensureAdmin();
    const application = getState().scholarshipApplications.find((item) => item.id === id);
    if (!application) throw new Error('Scholarship application not found.');
    const statuses: Record<ScholarshipReviewAction, ScholarshipApplication['status']> = {
      under_review: 'UNDER_REVIEW',
      documents_required: 'DOCUMENTS_REQUIRED',
      shortlisted: 'SHORTLISTED',
      approve: 'APPROVED',
      reject: 'REJECTED',
      waitlist: 'WAITLISTED',
      award: 'AWARDED',
    };
    application.status = statuses[action];
    application.reviewRemarks = remarks || null;
    application.awardDetails = action === 'award' ? awardDetails : application.awardDetails;
    if (['approve', 'reject', 'waitlist', 'award'].includes(action)) {
      application.notificationStatus = getState().notificationSettings.SCHOLARSHIP_DECISION ? 'SIMULATED' : 'DISABLED';
      application.notificationCreatedAt = new Date().toISOString();
    }
    saveState();
  },
};

export const demoInternationalAdmissions = {
  applications(): InternationalApplication[] {
    ensureStudent();
    return structuredClone(getState().internationalApplications);
  },
  save(data: InternationalApplicationData, id?: number): InternationalApplication {
    ensureStudent();
    const records = getState().internationalApplications;
    let application = id ? records.find((item) => item.id === id) : records.find((item) => item.status === 'DRAFT');
    if (application && application.status !== 'DRAFT') throw new Error('Only a draft international application can be edited.');
    if (!application) {
      application = {
        id: Math.max(0, ...records.map((item) => item.id)) + 1,
        applicationNumber: null,
        status: 'DRAFT',
        submittedAt: null,
        updatedAt: new Date().toISOString(),
        data: structuredClone(data),
        equivalenceStatus: 'Pending university review',
        externalVisaStatus: 'Not tracked by the university application system',
      };
      records.unshift(application);
    } else {
      application.data = structuredClone(data);
      application.updatedAt = new Date().toISOString();
    }
    saveState();
    return structuredClone(application);
  },
  submit(id: number): InternationalApplication {
    ensureStudent();
    const application = getState().internationalApplications.find((item) => item.id === id);
    if (!application || application.status !== 'DRAFT') throw new Error('A draft international application could not be found.');
    application.status = 'SUBMITTED';
    application.applicationNumber = `DEMO-INT-2026-${String(id).padStart(4, '0')}`;
    application.submittedAt = new Date().toISOString();
    application.updatedAt = application.submittedAt;
    saveState();
    return structuredClone(application);
  },
};

export const demoAdmin = {
  bankSettings(): AdmissionBankSettings { ensureAdmin(); return structuredClone(getState().bankSettings); },
  updateBankSettings(input: AdmissionBankSettings): AdmissionBankSettings {
    ensureAdmin();
    if (!input.bankName.trim() || !input.accountTitle.trim() || !input.accountNumber.trim() || !input.instructions.trim()) throw new Error('Complete all required bank payment details.');
    getState().bankSettings = structuredClone(input);
    saveState();
    return structuredClone(getState().bankSettings);
  },
  saveManualApplication(input: { admissionSessionId: number; programAdmissionSessionId: number; profile: Record<string, string>; guardian: Record<string, string>; academics: Array<Record<string, string | number>> }): ApplicationDetail {
    ensureAdmin();
    const current = getState();
    const id = current.nextApplicationId++;
    const session = current.options.find((item) => item.id === input.admissionSessionId);
    const offering = session?.programs.find((item) => item.id === input.programAdmissionSessionId);
    const application = { id, applicationNumber: null, applicationSource: 'MANUAL', applicationStatus: 'DRAFT', paymentStatus: 'UNPAID', submittedAt: null, updatedAt: new Date().toISOString(), admissionSessionId: input.admissionSessionId, programAdmissionSessionId: input.programAdmissionSessionId, applicantProfile: input.profile, applicantGuardian: input.guardian, academicRecords: input.academics, documents: [], payments: [], ...(offering?.paymentTiming === 'BEFORE_SUBMISSION' ? { voucher: { voucherNumber: `DEMO-VCH-${id}`, amount: offering.applicationFee, currency: getState().paymentConfiguration.currency, status: 'UNPAID', issueDate: new Date().toISOString(), dueDate: new Date(Date.now() + 14 * 86400000).toISOString() } } : {}), admissionSession: session ? { name: session.name } : undefined, programAdmissionSession: offering } as unknown as StudentApplication;
    current.applications.unshift(application); saveState(); return structuredClone(application) as unknown as ApplicationDetail;
  },
  submitManualApplication(id: number): ApplicationDetail {
    ensureAdmin(); const application = getState().applications.find((item) => item.id === id); if (!application) throw new Error('Manual application not found.'); application.applicationStatus = 'SUBMITTED'; application.applicationNumber = `DEMO-MAN-${String(id).padStart(4, '0')}`; application.submittedAt = new Date().toISOString(); saveState(); return structuredClone(application) as unknown as ApplicationDetail;
  },
  submitBankEvidence(id: number, file: File, bankReference: string): { paymentId: number; paymentStatus: string } {
    ensureAdmin();
    const application = getState().applications.find((item) => item.id === id);
    if (!application) throw new Error('Manual application not found.');
    const offering = application.programAdmissionSession ?? getState().options.flatMap((session) => session.programs).find((item) => item.id === application.programAdmissionSessionId);
    if (!bankReference.trim() || bankReference.trim().length > 120) throw new Error('Enter a valid bank transaction reference.');
    if (!file.size || !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) throw new Error('Upload a PDF, JPEG, or PNG bank receipt.');
    const issued = new Date().toISOString();
    const payment = {
      id: Date.now(),
      amount: Number(offering?.applicationFee ?? getState().paymentConfiguration.admissionProcessingFee),
      paymentMethod: 'BANK_TRANSFER',
      paymentStatus: 'PENDING_VERIFICATION',
      transactionReference: bankReference.trim(),
      createdAt: issued,
    } as ApplicationPayment;
    application.voucher ??= {
      voucherNumber: `DEMO-VCH-${id}`,
      amount: Number(offering?.applicationFee ?? getState().paymentConfiguration.admissionProcessingFee),
      currency: getState().paymentConfiguration.currency,
      status: 'PENDING_VERIFICATION',
      issueDate: issued,
      dueDate: issued,
    };
    application.voucher.status = 'PENDING_VERIFICATION';
    application.paymentStatus = 'PENDING_VERIFICATION';
    application.documents = [...(application.documents ?? []), { id: Date.now() + 1, documentType: 'BANK_PAYMENT_PROOF', verificationStatus: 'PENDING', originalFilename: file.name, mimeType: file.type, uploadedAt: issued }];
    application.payments = [payment, ...(application.payments ?? [])];
    saveState();
    return { paymentId: payment.id, paymentStatus: payment.paymentStatus };
  },
  uploadManualDocument(id: number, documentType: string, file: File): { id: number; documentType: string; verificationStatus: string } {
    ensureAdmin(); const application = getState().applications.find((item) => item.id === id); if (!application) throw new Error('Manual application not found.');
    const document = { id: Date.now(), documentType, verificationStatus: 'PENDING', originalFilename: file.name, previewDataUrl: URL.createObjectURL(file) };
    application.documents = [...(application.documents ?? []).filter((item) => documentType !== 'PHOTOGRAPH' && documentType !== 'SIGNATURE' || item.documentType !== documentType), document]; saveState(); return document;
  },
  dashboard(): DashboardData {
    ensureAdmin();
    const applications = getState().applications;
    return {
      metrics: {
        totalApplications: applications.length,
        onlineApplications: applications.filter((item) => item.applicationSource === 'ONLINE').length,
        physicalApplications: applications.filter((item) => item.applicationSource === 'MANUAL').length,
        paidApplications: applications.filter((item) => ['PAID', 'WAIVED'].includes(item.paymentStatus)).length,
        pendingPayments: applications.filter((item) => ['UNPAID', 'PENDING_VERIFICATION'].includes(item.paymentStatus)).length,
        underReview: applications.filter((item) => ['SUBMITTED', 'UNDER_REVIEW'].includes(item.applicationStatus)).length,
        pendingOnlineApplications: applications.filter((item) => item.applicationSource === 'ONLINE' && item.applicationStatus === 'SUBMITTED').length,
        eligibleApplicants: applications.filter((item) => item.applicationStatus === 'ELIGIBLE').length,
        selectedApplicants: applications.filter((item) => item.applicationStatus === 'ACCEPTED').length,
        rejectedApplicants: applications.filter((item) => item.applicationStatus === 'REJECTED').length,
        enrolledStudents: applications.filter((item) => item.applicationStatus === 'ENROLLED').length,
      },
      recentApplications: applications.slice(0, 10).map((item) => ({
        id: item.id,
        applicationNumber: item.applicationNumber,
        applicationSource: item.applicationSource ?? 'ONLINE',
        applicationStatus: item.applicationStatus,
        student: { name: listName(item) },
        programAdmissionSession: item.programAdmissionSession,
      })),
      byProgram: [...new Set(applications.map((item) => item.programAdmissionSession?.program?.name ?? 'Unspecified programme'))]
        .map((name) => ({ name, count: applications.filter((item) => (item.programAdmissionSession?.program?.name ?? 'Unspecified programme') === name).length })),
      bySession: [...new Set(applications.map((item) => item.admissionSession?.name ?? 'Unspecified session'))]
        .map((name) => ({ name, count: applications.filter((item) => (item.admissionSession?.name ?? 'Unspecified session') === name).length })),
      pendingTasks: {
        documents: applications.reduce((count, item) => count + (item.documents ?? []).filter((document) => document.verificationStatus === 'PENDING').length, 0),
        payments: applications.reduce((count, item) => count + (item.payments ?? []).filter((payment) => payment.paymentStatus === 'PENDING_VERIFICATION').length, 0),
      },
    };
  },
  list(filters: ApplicationFilters): { items: ApplicationRow[]; total: number; page: number; pageSize: number } {
    ensureAdmin();
    const pageSize = filters.pageSize || 20;
    const page = filters.page || 1;
    const filtered = getState().applications.filter((item) => matchesFilters(item, filters));
    const items: ApplicationRow[] = filtered.slice((page - 1) * pageSize, page * pageSize).map((item) => ({
      ...structuredClone(item),
      applicationSource: item.applicationSource ?? 'ONLINE',
      submittedAt: item.submittedAt ?? null,
      student: {
        name: listName(item),
        email: item.student?.email ?? null,
      },
    }));
    return { items, total: filtered.length, page, pageSize };
  },
  detail(id: number): ApplicationDetail {
    const item = this.application(id);
    return {
      ...item,
      applicationSource: item.applicationSource ?? 'ONLINE',
      applicationStatus: item.applicationStatus,
      paymentStatus: item.paymentStatus,
      submittedAt: item.submittedAt ?? null,
      student: {
        name: listName(item),
        email: item.student?.email ?? null,
        phone: item.student?.phone ?? null,
        studentProfile: item.student?.studentProfile,
        guardians: item.student?.guardians?.map((guardian) => ({ ...guardian, guardianName: guardian.guardianName ?? '', relationship: guardian.relationship ?? '', phone: guardian.phone ?? '', address: guardian.address ?? null })),
      },
      academicRecords: item.academicRecords?.map((record) => ({
        qualificationLevel: record.qualificationLevel,
        institutionName: record.institutionName,
        board: record.board || null,
        passingYear: Number(record.passingYear),
        obtainedMarks: Number(record.obtainedMarks),
        totalMarks: Number(record.totalMarks),
        percentage: Number(record.totalMarks) ? Number(record.obtainedMarks) / Number(record.totalMarks) * 100 : 0,
      })),
      documents: item.documents,
      payments: item.payments?.map((payment) => ({ ...payment, amount: Number(payment.amount) })),
    };
  },
  application(id: number): StudentApplication {
    ensureAdmin();
    const item = getState().applications.find((application) => application.id === id);
    if (!item) throw new Error('Application not found');
    return structuredClone(item);
  },
  programs(): Array<{ id: number; name: string }> {
    ensureAdmin();
    return getState().options.flatMap((session) => session.programs.map((program) => ({ id: program.id, name: program.program?.name ?? '' })));
  },
  sessions(): Array<{ id: number; name: string }> {
    ensureAdmin();
    return getState().options.map((session) => ({ id: session.id, name: session.name }));
  },
  configuration(): AdminAdmissionSession[] {
    ensureAdmin();
    return getState().options.map((session) => ({
      id: session.id,
      name: session.name,
      academicYear: session.academicYear ?? '',
      sessionType: session.sessionType ?? 'OTHER',
      applicationStartDate: session.applicationStartDate ?? '',
      applicationEndDate: session.applicationEndDate ?? '',
      status: session.status ?? 'DRAFT',
      isActive: session.isActive ?? false,
      programs: session.programs.map((program) => ({
        id: program.id,
        programId: program.id,
        admissionSessionId: session.id,
        applicationFee: program.applicationFee,
        availableSeats: program.availableSeats ?? 0,
        minimumPercentage: program.minimumPercentage ?? null,
        eligibilityDescription: program.eligibilityDescription ?? null,
        requiredQualifications: program.requiredQualifications ?? [],
        requiredDocuments: program.requiredDocuments ?? [],
        isAvailable: program.isAvailable ?? true,
        paymentTiming: program.paymentTiming ?? 'AFTER_SUBMISSION',
        program: program.program,
      })),
    }));
  },
  updateSession(id: number, input: SessionConfigurationUpdate): void {
    ensureAdmin();
    const session = getState().options.find((item) => item.id === id);
    if (!session) throw new Error('Admission session not found');
    Object.assign(session, input);
    saveState();
  },
  createSession(input: SessionConfigurationUpdate): void {
    ensureAdmin();
    const options = getState().options;
    const id = Math.max(900, ...options.map((session) => session.id)) + 1;
    options.push({
      id,
      name: input.name,
      academicYear: input.academicYear,
      sessionType: input.sessionType,
      applicationStartDate: input.applicationStartDate,
      applicationEndDate: input.applicationEndDate,
      status: input.status,
      isActive: input.isActive,
      programs: [],
    });
    saveState();
  },
  updateOffering(sessionId: number, offeringId: number, input: ProgramOfferingConfigurationUpdate): void {
    ensureAdmin();
    const session = getState().options.find((item) => item.id === sessionId);
    const offering = session?.programs.find((item) => item.id === offeringId);
    if (!offering) throw new Error('Programme offering not found');
    Object.assign(offering, input);
    saveState();
  },
  paymentConfiguration(): PaymentConfiguration {
    ensureAdmin();
    return structuredClone(getState().paymentConfiguration);
  },
  updatePaymentConfiguration(input: PaymentConfiguration): void {
    ensureAdmin();
    getState().paymentConfiguration = structuredClone(input);
    saveState();
  },
  notificationSettings(): NotificationSettings {
    ensureAdmin();
    return structuredClone(getState().notificationSettings);
  },
  updateNotificationSettings(input: NotificationSettings): void {
    ensureAdmin();
    getState().notificationSettings = structuredClone(input);
    saveState();
  },
  scholarshipApplications(): ScholarshipApplication[] {
    ensureAdmin();
    return structuredClone(getState().scholarshipApplications);
  },
  internationalApplications(): InternationalApplication[] {
    ensureAdmin();
    return structuredClone(getState().internationalApplications);
  },
  reviewInternationalApplication(
    id: number,
    status: Exclude<InternationalApplication['status'], 'DRAFT'>,
    remarks: string,
    equivalenceStatus: string,
  ): void {
    ensureAdmin();
    const application = getState().internationalApplications.find((item) => item.id === id);
    if (!application) throw new Error('International application not found.');
    application.status = status;
    application.reviewRemarks = remarks || null;
    application.equivalenceStatus = equivalenceStatus || application.equivalenceStatus;
    application.updatedAt = new Date().toISOString();
    saveState();
  },
  reviewScholarshipApplication(id: number, action: ScholarshipReviewAction, remarks: string, awardDetails: string): void {
    demoScholarships.review(id, action, remarks, awardDetails);
  },
  review(command: ReviewCommand): void {
    ensureAdmin();
    const currentState = getState();
    if (command.kind === 'application') {
      const application = currentState.applications.find((item) => item.id === command.id);
      if (!application) throw new Error('Application not found');
      const statuses: Record<string, string> = {
        under_review: 'UNDER_REVIEW',
        needs_correction: 'NEEDS_CORRECTION',
        verified: 'VERIFIED',
        eligible: 'ELIGIBLE',
        ineligible: 'INELIGIBLE',
        accepted: 'ACCEPTED',
        rejected: 'REJECTED',
        waitlisted: 'WAITLISTED',
      };
      const newStatus = statuses[command.action];
      if (!newStatus) throw new Error('Unsupported application review action.');
      addHistory(application, newStatus, command.reason);
      notify(application, `APPLICATION_${newStatus}`, `Application ${newStatus.toLowerCase().replaceAll('_', ' ')}`, command.reason ?? `Your application status is now ${newStatus.toLowerCase().replaceAll('_', ' ')}.`);
    } else {
      const application = currentState.applications.find((item) => item.payments?.some((payment) => payment.id === command.id)
        || item.documents?.some((document) => document.id === command.id));
      if (!application) throw new Error('Application review item not found');
      if (command.kind === 'document') {
        const document = application.documents?.find((item) => item.id === command.id);
        if (!document) throw new Error('Application document not found');
        document.verificationStatus = command.action === 'verify' ? 'VERIFIED' : 'REJECTED';
        if (command.action === 'reject' && ['SUBMITTED', 'UNDER_REVIEW'].includes(application.applicationStatus)) {
          addHistory(application, 'NEEDS_CORRECTION', command.reason);
        }
        notify(application, 'DOCUMENT_VERIFICATION', 'Document review updated', command.reason ?? `A document was ${document.verificationStatus.toLowerCase()}.`);
      } else {
        const payment = application.payments?.find((item) => item.id === command.id);
        if (!payment) throw new Error('Application payment not found');
        payment.paymentStatus = command.action === 'verify' ? 'PAID' : 'FAILED';
        payment.verificationRemarks = command.reason ?? null;
        application.paymentStatus = payment.paymentStatus;
        if (application.voucher) application.voucher.status = payment.paymentStatus;
        if (payment.paymentMethod === 'BANK_TRANSFER') {
          const evidence = application.documents?.find((document) => document.documentType === 'BANK_PAYMENT_PROOF' && document.verificationStatus === 'PENDING');
          if (evidence) evidence.verificationStatus = command.action === 'verify' ? 'VERIFIED' : 'REJECTED';
        }
        notify(application, 'PAYMENT_VERIFICATION', 'Payment review updated', command.reason ?? `Your simulated payment was ${payment.paymentStatus.toLowerCase()}.`);
      }
    }
    saveState();
  },
  recordDirectDecision(id: number, decision: 'APPROVED' | 'REJECTED', remarks: string) {
    ensureAdmin(); const app = getState().applications.find((item) => item.id === id); if (!app) throw new Error('Application not found');
    if (!['VERIFIED', 'ELIGIBLE'].includes(app.applicationStatus)) throw new Error('Verify application documents before deciding');
    if (decision === 'REJECTED' && !remarks.trim()) throw new Error('A rejection reason is required');
    if (decision === 'APPROVED') { const blockers = demoDirectBlockers(app); if (blockers.length) throw new Error(`Application is not ready: ${blockers.join(', ')}`); }
    const result = { decision, remarks, decidedAt: new Date().toISOString() }; (app as StudentApplication & { directAdmissionDecision?: typeof result }).directAdmissionDecision = result; notify(app, decision === 'APPROVED' ? 'APPLICATION_ACCEPTED' : 'APPLICATION_REJECTED', `Direct admission ${decision.toLowerCase()}`, remarks || 'Your application decision has been recorded.'); saveState(); return structuredClone(result);
  },
  issueDirectOffer(id: number, expiresAt: string) {
    ensureAdmin(); const app = getState().applications.find((item) => item.id === id); if (!app || (app as StudentApplication & { directAdmissionDecision?: { decision: string } }).directAdmissionDecision?.decision !== 'APPROVED') throw new Error('Approved direct-admission decision required');
    const blockers = demoDirectBlockers(app); if (blockers.length) throw new Error(`Application is not ready for an offer: ${blockers.join(', ')}`);
    if (new Date(expiresAt) <= new Date()) throw new Error('Offer expiry must be in the future');
    if (getState().directOffers.some((offer) => offer.applicationId === id && ['ISSUED', 'ACCEPTED'].includes(offer.status))) throw new Error('An active offer already exists');
    const offer = { id: Date.now(), applicationId: id, status: 'ISSUED' as const, expiresAt, issuedAt: new Date().toISOString() }; getState().directOffers.push(offer); notify(app, 'APPLICATION_ACCEPTED', 'Admission offer issued', `Respond to your offer by ${new Date(expiresAt).toLocaleDateString()}.`); saveState(); return structuredClone(offer);
  },
  directOffers() { ensureAdmin(); return structuredClone(getState().directOffers); },
  withdrawDirectOffer(id: number, reason: string) { ensureAdmin(); if (!reason.trim()) throw new Error('A withdrawal reason is required'); const offer = getState().directOffers.find((item) => item.id === id); if (!offer || !['ISSUED', 'ACCEPTED'].includes(offer.status)) throw new Error('Offer cannot be withdrawn'); offer.status = 'WITHDRAWN'; const app = getState().applications.find((item) => item.id === offer.applicationId); if (app) notify(app, 'APPLICATION_REJECTED', 'Admission offer withdrawn', reason); saveState(); return structuredClone(offer); },
  directEnrollments() { ensureAdmin(); return structuredClone(getState().directEnrollments); },
  approveDirectEnrollment(id: number) {
    ensureAdmin(); const row = getState().directEnrollments.find((item) => item.id === id); if (!row || row.status !== 'PENDING_APPROVAL') throw new Error('Enrollment is not pending approval');
    const app = getState().applications.find((item) => item.id === row.applicationId); if (!app || demoDirectBlockers(app).length || !getState().directOffers.some((offer) => offer.id === row.offerId && offer.status === 'ACCEPTED')) throw new Error('Accepted offer, eligibility, verified documents, and payment are required');
    row.status = 'PENDING_ACTIVATION'; row.enrollmentNumber = `DEMO-ENR-${row.id}`; saveState(); return structuredClone(row);
  },
  rejectDirectEnrollment(id: number, reason: string) {
    ensureAdmin(); if (!reason.trim()) throw new Error('A rejection reason is required'); const row = getState().directEnrollments.find((item) => item.id === id); if (!row || row.status !== 'PENDING_APPROVAL') throw new Error('Enrollment is not pending approval');
    row.status = 'REJECTED'; row.rejectionReason = reason.trim(); row.rejectedAt = new Date().toISOString(); const app = getState().applications.find((item) => item.id === row.applicationId); if (app) { app.applicationStatus = 'REJECTED'; notify(app, 'ENROLLMENT_REJECTED', 'Enrollment rejected', reason.trim()); }
    saveState(); return structuredClone(row);
  },
};
