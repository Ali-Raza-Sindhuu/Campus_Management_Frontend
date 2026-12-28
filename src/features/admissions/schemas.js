import { z } from 'zod';

/** One application form, two channels — docs/12 P-04 (online) and docs/13 A-305 (walk-in). Mirrors the backend `applicationBody`. */
export const QUALIFICATION_LEVELS = [
  { value: 'matric', label: 'Matric / O-levels' },
  { value: 'intermediate', label: 'Intermediate / A-levels' },
  { value: 'bachelor', label: 'Bachelor’s (14–16 years)' },
  { value: 'master', label: 'Master’s / MS' },
];
export const RELATIONS = ['Father', 'Mother', 'Brother', 'Sister', 'Spouse', 'Guardian'];
export const GENDERS = [{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }, { value: 'other', label: 'Other' }];

const required = (label) => z.string({ required_error: `${label} is required` }).trim().min(1, `${label} is required`);
const phone = (label) => required(label).min(10, 'Enter a full phone number, e.g. 0300-1234567').max(40);
const id = (label) => z.coerce.number({ invalid_type_error: `Choose a ${label}` }).int().positive(`Choose a ${label}`);

const qualification = z.object({
  level: required('Level'),
  boardUniversity: required('Board / university').min(2).max(150),
  institution: required('Institution').min(2).max(190),
  passingYear: z.coerce.number({ invalid_type_error: 'Enter the year' }).int().min(1980, 'Enter a valid year').max(new Date().getFullYear() + 1, 'Enter a valid year'),
  rollNo: z.string().trim().max(50).optional().default(''),
  totalMarks: z.coerce.number({ invalid_type_error: 'Enter total marks' }).positive('Enter total marks'),
  obtainedMarks: z.coerce.number({ invalid_type_error: 'Enter obtained marks' }).nonnegative('Enter obtained marks'),
}).refine((row) => row.obtainedMarks <= row.totalMarks, { message: 'Cannot exceed total marks', path: ['obtainedMarks'] });

export const applicationSchema = z.object({
  cycleId: id('cycle'),
  personal: z.object({
    fullName: required('Full name').min(3, 'Enter the full name as on the CNIC / B-form').max(150),
    cnic: required('CNIC / B-form').regex(/^\d{5}-\d{7}-\d$/, 'Use the format 00000-0000000-0'),
    dateOfBirth: required('Date of birth').regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose the date of birth'),
    gender: z.enum(['male', 'female', 'other'], { errorMap: () => ({ message: 'Choose a gender' }) }),
    email: required('Email').email('Enter a valid email').max(190),
    phone: phone('Mobile number'),
    address: required('Address').min(5, 'Enter the full postal address').max(300),
    city: required('City').min(2).max(80),
  }),
  guardian: z.object({
    name: required('Guardian name').min(3).max(150),
    relation: required('Relation'),
    phone: phone('Guardian phone'),
    occupation: z.string().trim().max(80).optional().default(''),
  }),
  isInternational: z.boolean().default(false),
  qualifications: z.array(qualification).min(1, 'Add at least one qualification').max(4),
  preferences: z.array(z.object({ cycleProgramId: id('programme'), quotaTypeId: id('quota') })).min(1, 'Choose at least one programme').max(3)
    .refine((rows) => new Set(rows.map((row) => String(row.cycleProgramId))).size === rows.length, { message: 'Choose each programme only once' }),
});

export const onlineApplicationSchema = applicationSchema.extend({
  password: z.string().min(10, 'Use at least 10 characters').max(200)
    .regex(/[A-Z]/, 'Add an upper-case letter').regex(/[a-z]/, 'Add a lower-case letter').regex(/[0-9]/, 'Add a digit'),
  confirmPassword: z.string(),
  consent: z.literal(true, { errorMap: () => ({ message: 'Please confirm the declaration' }) }),
  website: z.string().optional(), // honeypot — real people never see or fill it
}).refine((values) => values.password === values.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

/** A signed-in applicant already has a password (AD16). */
export const signedInApplicationSchema = applicationSchema.extend({
  consent: z.literal(true, { errorMap: () => ({ message: 'Please confirm the declaration' }) }),
  website: z.string().optional(),
});

/** AD18 — the CNIC, the email and the programmes are fixed. */
export const correctionSchema = applicationSchema.omit({ cycleId: true, preferences: true });

export const walkInSchema = applicationSchema.extend({
  feeStatus: z.enum(['paid', 'unpaid']),
  feeReference: z.string().trim().max(80).optional().default(''),
  note: z.string().trim().max(500).optional().default(''),
  documentsSeen: z.array(z.coerce.number().int().positive()).default([]),
}).refine((values) => values.feeStatus !== 'paid' || values.feeReference.length > 0, { message: 'Enter the receipt or challan number', path: ['feeReference'] });

const blankQualification = (level) => ({ level, boardUniversity: '', institution: '', passingYear: '', rollNo: '', totalMarks: '', obtainedMarks: '' });

export const emptyApplication = (cycleId = '') => ({
  cycleId,
  personal: { fullName: '', cnic: '', dateOfBirth: '', gender: '', email: '', phone: '', address: '', city: '' },
  guardian: { name: '', relation: '', phone: '', occupation: '' },
  isInternational: false,
  qualifications: [blankQualification('matric'), blankQualification('intermediate')],
  preferences: [{ cycleProgramId: '', quotaTypeId: '' }],
});
export { blankQualification };

/** Auto-format a CNIC while typing: 3520212345671 → 35202-1234567-1. */
export function formatCnic(value) {
  const digits = String(value ?? '').replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

/** The body sent to the API (strips confirm fields and the honeypot unless filled). */
export function toApplicationBody(values) {
  const { confirmPassword: _confirm, website, ...body } = values;
  return website ? { ...body, website } : body;
}

/** AD15 — what an applicant's complaint is about. Same values as the API. */
export const GRIEVANCE_CATEGORIES = [
  { value: 'eligibility', label: 'Eligibility' }, { value: 'documents', label: 'Documents' }, { value: 'fee', label: 'Fee' }, { value: 'test', label: 'Entry test' },
  { value: 'interview', label: 'Interview' }, { value: 'merit', label: 'Merit list' }, { value: 'offer', label: 'Offer' }, { value: 'other', label: 'Something else' },
];
