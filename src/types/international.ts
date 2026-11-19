export interface InternationalApplicationData {
  nationality: string;
  countryOfResidence: string;
  passportNumber: string;
  passportExpiryDate: string;
  internationalEmail: string;
  internationalPhone: string;
  institutionName: string;
  institutionCountry: string;
  qualificationType: string;
  gradingSystem: string;
  academicResults: string;
  englishProficiency: string;
  languageTestDetails: string;
  admissionSessionId: number;
  programAdmissionSessionId: number;
  equivalenceDocumentation: string;
  sponsorshipDetails: string;
  fundingInformation: string;
  visaDocumentation: string;
  documents: string[];
}

export interface InternationalApplication {
  id: number;
  applicationNumber: string | null;
  status: 'DRAFT' | 'SUBMITTED' | 'UNDER_REVIEW' | 'PROVISIONAL_ACCEPTED' | 'ACCEPTED' | 'REJECTED';
  submittedAt: string | null;
  updatedAt: string;
  data: InternationalApplicationData;
  equivalenceStatus: string;
  externalVisaStatus: string;
  reviewRemarks?: string | null;
}
