/** Student-facing admission types (online application flow). */

export interface AdmissionProgramOption {
  id: number;
  applicationFee: number | string;
  currency?: string;
  availableSeats?: number;
  minimumPercentage?: number | string | null;
  eligibilityDescription?: string | null;
  requiredQualifications?: string[] | null;
  requiredDocuments?: AdmissionDocumentRequirement[] | null;
  isAvailable?: boolean;
  paymentTiming?: 'BEFORE_SUBMISSION' | 'AFTER_SUBMISSION';
  program?: { name: string; department?: { name: string }; degree?: { name: string } };
}

export interface AdmissionDocumentRequirement {
  documentType: string;
  required: boolean;
}

export interface AdmissionOption {
  id: number;
  name: string;
  academicYear?: string;
  sessionType?: string;
  applicationStartDate?: string;
  applicationEndDate?: string;
  status?: string;
  isActive?: boolean;
  programs: AdmissionProgramOption[];
}

export interface ApplicationNotification {
  id: number;
  event: string;
  title: string;
  message: string;
  createdAt: string;
  status: 'SIMULATED' | 'DISABLED';
}

export interface AcademicRecord {
  qualificationLevel: string;
  institutionName: string;
  board: string;
  rollNumber?: string;
  passingYear: string | number;
  obtainedMarks: string | number;
  totalMarks: string | number;
  grade?: string;
}

export interface ApplicationDocument {
  id: number;
  documentType: string;
  verificationStatus: string;
  uploadedAt?: string;
  originalFilename?: string;
  mimeType?: string;
  previewDataUrl?: string;
  fileUrl?: string;
}

export interface StudentApplication {
  id: number;
  applicantType?: 'DOMESTIC' | 'OVERSEAS_PAKISTANI' | 'INTERNATIONAL';
  applicationSource?: string;
  applicationNumber: string | null;
  applicationStatus: string;
  paymentStatus: string;
  submittedAt?: string | null;
  updatedAt?: string | null;
  admissionSessionId: number;
  programAdmissionSessionId: number;
  admissionSession?: { name: string };
  programAdmissionSession?: Partial<AdmissionProgramOption> & { program?: { name: string } };
  student?: {
    name?: string;
    email?: string | null;
    phone?: string | null;
    studentProfile?: Partial<ApplicantProfile>;
    guardians?: Array<{ guardianName?: string; relationship?: string; phone?: string; address?: string; occupation?: string }>;
  };
  academicRecords?: AcademicRecord[];
  documents?: ApplicationDocument[];
  payments?: ApplicationPayment[];
  voucher?: { voucherNumber: string; amount: string | number; currency?: string; status: string; issueDate?: string; dueDate?: string };
  statusHistory?: Array<{ previousStatus: string | null; newStatus: string; remarks?: string | null; changedAt?: string }>;
  notifications?: ApplicationNotification[];
  applicantProfile?: Record<string, string | null> | null;
  applicantGuardian?: Record<string, string | null> | null;
}

export interface ApplicationPayment {
  id: number;
  amount: string | number;
  paymentMethod: string;
  paymentStatus: string;
  transactionReference: string | null;
  verificationRemarks?: string | null;
  createdAt?: string;
}

export interface ApplicationVoucher {
  id: number;
  voucherNumber: string;
  amount: string | number;
  currency?: string;
  status: string;
  issueDate: string;
  dueDate: string;
}

export interface ApplicantProfile {
  firstName?: string;
  middleName?: string;
  lastName?: string;
  fatherName?: string;
  email?: string;
  phone?: string;
  dateOfBirth: string;
  cnic: string;
  gender?: string;
  nationality?: string;
  address: string;
  permanentAddress?: string;
  city?: string;
  stateProvince?: string;
  postalCode?: string;
  country?: string;
}

export interface Guardian {
  guardianName: string;
  relationship: string;
  phone: string;
  address: string;
}

export interface ApplicationDraftPayload {
  id?: number;
  admissionSessionId?: number;
  programAdmissionSessionId?: number;
  profile?: Partial<ApplicantProfile>;
  guardian?: Guardian;
  academics?: AcademicRecord[];
}
