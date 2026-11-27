import { z } from 'zod';
import { ApiError, apiDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import type { ApiResponse } from '@/types/api';
import type { StudentApplication } from '@/types/admission';
import { getMyApplications } from '@/services/studentAdmissionService';

const countryCode = z.string().regex(/^[A-Z]{2}$/, 'Use a two-letter ISO country code.');

export const internationalDetailsSchema = z.object({
  nationalityCountry: countryCode,
  passportNumber: z.string().trim().min(3).max(40),
  passportIssueDate: z.string().date(),
  passportExpiryDate: z.string().date(),
  passportIssuingCountry: countryCode,
  countryOfResidence: countryCode,
  visaStatus: z.enum(['NOT_REQUIRED', 'NOT_STARTED', 'APPLIED', 'ISSUED', 'REFUSED', 'EXPIRED']),
  visaType: z.string().max(60).nullable(),
  visaNumber: z.string().max(60).nullable(),
  visaIssueDate: z.string().date().nullable(),
  visaExpiryDate: z.string().date().nullable(),
  equivalenceStatus: z.enum(['NOT_REQUIRED', 'PENDING', 'SUBMITTED', 'VERIFIED', 'REJECTED']),
  equivalenceBody: z.enum(['NONE', 'IBCC', 'HEC']),
  equivalenceCertificateNumber: z.string().max(60).nullable(),
  equivalenceDueDate: z.string().date().nullable(),
  fundingSource: z.enum(['SELF', 'FAMILY', 'GOVERNMENT_SCHOLARSHIP', 'EMBASSY', 'EMPLOYER', 'OTHER']),
  sponsorName: z.string().max(180).nullable(),
}).refine((value) => value.passportExpiryDate > value.passportIssueDate, {
  path: ['passportExpiryDate'],
  message: 'Passport expiry must follow its issue date.',
}).refine(
  (value) => !value.visaIssueDate || !value.visaExpiryDate || value.visaExpiryDate >= value.visaIssueDate,
  { path: ['visaExpiryDate'], message: 'Visa expiry must not precede its issue date.' },
);

export type InternationalDetails = z.infer<typeof internationalDetailsSchema>;

export async function getInternationalApplications(): Promise<StudentApplication[]> {
  const applications = await getMyApplications();
  return applications.filter((application) => application.applicantType === 'INTERNATIONAL');
}

export async function getApplicantInternationalDetails(applicationId: number): Promise<InternationalDetails | null> {
  try {
    const response = await apiDataClient.get<ApiResponse<InternationalDetails | null>>(
      endpoints.student.applicationInternational(applicationId),
    );
    return response.data.data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function saveApplicantInternationalDetails(
  applicationId: number,
  input: InternationalDetails,
): Promise<InternationalDetails> {
  const response = await apiDataClient.put<ApiResponse<InternationalDetails>>(
    endpoints.student.applicationInternational(applicationId),
    input,
  );
  return response.data.data;
}

export async function submitInternationalApplication(applicationId: number): Promise<StudentApplication> {
  const response = await apiDataClient.post<ApiResponse<StudentApplication>>(
    endpoints.student.applicationSubmit(applicationId),
    {},
  );
  return response.data.data;
}
