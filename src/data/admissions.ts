import type { FaqItem, ProcessStep } from '@/types/university';

// Illustrative demo guidance. Admission guidance is illustrative and should be approved by the institution before launch.
export const admissionSteps: ProcessStep[] = [
  { title: 'Create an admission account', description: 'Register an applicant account and sign in to the admissions workspace.' },
  { title: 'Complete your profile', description: 'Provide personal, guardian, and contact information.' },
  { title: 'Add academic records', description: 'Enter previous qualifications and marks.' },
  { title: 'Select a programme', description: 'Choose an available admission session and programme.' },
  { title: 'Upload documents', description: 'Add the illustrative document set requested for your application.' },
  { title: 'Review your application', description: 'Check saved information before submission.' },
  { title: 'Submit and track', description: 'Submit the application and view its simulated or real status.' },
];
export const eligibilityRequirements: string[] = ['Applicants must meet the programme-specific academic threshold.', 'Required qualifications and documents vary by programme.', 'All public requirements on this demo site are illustrative.'];
export const requiredDocuments: string[] = ['CNIC/B-Form or equivalent identifier', 'Academic certificates and transcripts', 'Recent photograph and signature', 'Guardian information where required'];
export const admissionFaqs: FaqItem[] = [
  { question: 'Is this admissions information official?', answer: 'No. Public demo content is illustrative until replaced by approved university configuration.' },
  { question: 'Can I save an application?', answer: 'In demo mode, progress is held in temporary browser memory. In a future connected release, drafts will be stored in the university system.' },
  { question: 'Are payments processed here?', answer: 'Demo mode never processes payments. A future connected release will record payment references for administrator verification.' },
];
export const internationalSteps: ProcessStep[] = [
  { title: 'Create an admission account', description: 'Register with fictional demo information and sign in to the admissions workspace.' },
  { title: 'Review programme requirements', description: 'Check the programme-specific academic, language, and document requirements before applying.' },
  { title: 'Prepare credentials', description: 'Collect transcripts and any equivalence records required for your qualification.' },
  { title: 'Submit an application', description: 'Complete the international applicant details and upload simulated documents.' },
  { title: 'Track review and external steps', description: 'Use the portal to follow university review. External credential and visa processes remain with their relevant authorities.' },
];
export const internationalRequiredDocuments: string[] = [
  'Passport identity page (only if required for the selected programme)',
  'Academic transcripts and certificates',
  'Qualification equivalence documents where applicable',
  'Photograph and programme-specific supporting records',
  'English proficiency evidence only where configured for a programme',
  'Sponsorship or funding evidence where applicable',
];
export const internationalEntryRequirements: string[] = [
  'Academic eligibility is programme-specific; the sample requirements on this page are illustrative.',
  'Qualification equivalence requirements depend on the credential and applicable evaluation authority.',
  'Language evidence is required only when configured for the selected programme.',
  'Required documents must be configured for each applicant; this list is not a universal checklist.',
];
export const internationalFeesGuidance = [
  'International tuition and fee amounts have not been confirmed for this illustrative site.',
  'The configured admission processing fee is separate from tuition and any external evaluation or government fees.',
  'Check approved university information before making a payment; demo vouchers and payment actions do not transfer funds.',
];
export const equivalenceGuidance = [
  'The university may request credential equivalence or verification for some prior qualifications.',
  'The exact documents and process depend on the applicant’s qualification and destination programme.',
  'External credential evaluation is performed by the relevant authority, not by this demonstration website.',
];
export const visaGuidance: string[] = [
  'Visa requirements and decisions are determined by the relevant government authority.',
  'Applicants should consult official government sources for current requirements and application steps.',
  'A university application, offer, or admission decision does not guarantee visa approval.',
  'The university cannot represent or promise an external visa outcome through this demo.',
];
export const accommodationInfo: string[] = [
  'Accommodation availability and terms require university confirmation.',
  'Do not make travel or housing commitments based on this illustrative page.',
];
export const internationalSupport: string[] = [
  'Applicants may contact the admissions office for programme-specific application guidance.',
  'Any arrival, orientation, or student support services must be confirmed through official university channels.',
];
export const internationalFaqs: FaqItem[] = [
  { question: 'Are the international admission requirements official?', answer: 'No. The content is illustrative and must be replaced with approved university requirements before production use.' },
  { question: 'Does every applicant need an equivalence certificate?', answer: 'No universal requirement is represented here. The need for an evaluation depends on the qualification and applicable rules.' },
  { question: 'Does admission guarantee a visa?', answer: 'No. Visa decisions are external government decisions and are never guaranteed by this website.' },
  { question: 'Are all listed documents required?', answer: 'No. Requirements must be configured for each programme and applicant; the sample list is illustrative.' },
];
