import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';
import type { ApiEnvelope } from '@/shared/api/types';

export type AcademicYearStatus = 'planned' | 'active' | 'closed';
export type TermType = 'fall' | 'spring' | 'summer' | 'other';
export type TermStatus = 'planned' | 'registration_open' | 'in_progress' | 'exams' | 'grading' | 'closed';
export type TermTransition = 'open-registration' | 'start' | 'begin-exams' | 'begin-grading' | 'close';

export interface AcademicYear {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
  status: AcademicYearStatus;
  isCurrent: boolean;
  notes: string | null;
  termCount: number;
  currentTermName: string | null;
}

export interface AcademicYearInput {
  name: string;
  startDate: string;
  endDate: string;
  notes?: string | null;
}

export interface Term {
  id: number;
  academicYearId: number;
  academicYear?: { id: number; name: string; startDate: string; endDate: string; status: string; isCurrent: boolean };
  name: string;
  type: TermType;
  sequence: number;
  startDate: string;
  endDate: string;
  registrationStart: string | null;
  registrationEnd: string | null;
  addDropEnd: string | null;
  withdrawalDeadline: string | null;
  examStart: string | null;
  examEnd: string | null;
  resultPublishDate: string | null;
  status: TermStatus;
  isCurrent: boolean;
  notes: string | null;
  offeringCount: number;
  computedPhase?: string;
  counts?: { offerings: number; registrationWindows: number; batches: number; results: number; timetableSlots: number; programOfferings: number };
}

export interface TermInput {
  academicYearId: number;
  name: string;
  type: TermType;
  sequence: number;
  startDate: string;
  endDate: string;
  registrationStart: string | null;
  registrationEnd: string | null;
  addDropEnd: string | null;
  withdrawalDeadline: string | null;
  examStart: string | null;
  examEnd: string | null;
  resultPublishDate: string | null;
  notes: string | null;
}

export interface CurrentTermProgress {
  term: Term;
  progressPercent: number;
  nextImportantDate: { name: string; date: string; daysRemaining: number } | null;
}

export interface AcademicPage<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export async function listAcademicYears(): Promise<AcademicPage<AcademicYear>> {
  const response = await apiDataClient.get<ApiEnvelope<AcademicYear[]> & { meta?: { page?: number; pageSize?: number; total?: number } }>(
    apiEndpoints.academic.calendar.academicYears,
    { params: { page: 1, pageSize: 100, sort: '-startDate' } },
  );
  return {
    items: response.data.data,
    total: response.data.meta?.total ?? response.data.data.length,
    page: response.data.meta?.page ?? 1,
    pageSize: response.data.meta?.pageSize ?? response.data.data.length,
  };
}

export async function createAcademicYear(input: AcademicYearInput): Promise<AcademicYear> {
  const response = await apiDataClient.post<ApiEnvelope<AcademicYear>>(
    apiEndpoints.academic.calendar.academicYears,
    input,
  );
  return response.data.data;
}

export async function updateAcademicYear(id: number, input: Partial<AcademicYearInput>): Promise<AcademicYear> {
  const response = await apiDataClient.patch<ApiEnvelope<AcademicYear>>(
    apiEndpoints.academic.calendar.academicYear(id),
    input,
  );
  return response.data.data;
}

export async function setCurrentAcademicYear(id: number): Promise<AcademicYear> {
  const response = await apiDataClient.post<ApiEnvelope<AcademicYear>>(
    apiEndpoints.academic.calendar.setCurrentAcademicYear(id),
  );
  return response.data.data;
}

export async function listTerms(): Promise<AcademicPage<Term>> {
  const response = await apiDataClient.get<ApiEnvelope<Term[]> & { meta?: { page?: number; pageSize?: number; total?: number } }>(
    apiEndpoints.academic.calendar.terms,
    { params: { page: 1, pageSize: 100, sort: 'sequence' } },
  );
  return {
    items: response.data.data,
    total: response.data.meta?.total ?? response.data.data.length,
    page: response.data.meta?.page ?? 1,
    pageSize: response.data.meta?.pageSize ?? response.data.data.length,
  };
}

export async function createTerm(input: TermInput): Promise<Term> {
  const response = await apiDataClient.post<ApiEnvelope<Term>>(
    apiEndpoints.academic.calendar.terms,
    input,
  );
  return response.data.data;
}

export async function updateTerm(id: number, input: Partial<TermInput>): Promise<Term> {
  const response = await apiDataClient.patch<ApiEnvelope<Term>>(
    apiEndpoints.academic.calendar.term(id),
    input,
  );
  return response.data.data;
}

export async function setCurrentTerm(id: number): Promise<Term> {
  const response = await apiDataClient.post<ApiEnvelope<Term>>(
    apiEndpoints.academic.calendar.setCurrentTerm(id),
  );
  return response.data.data;
}

export async function transitionTerm(id: number, action: TermTransition): Promise<Term> {
  const response = await apiDataClient.post<ApiEnvelope<Term>>(
    apiEndpoints.academic.calendar.transitionTerm(id, action),
  );
  return response.data.data;
}

export async function getCurrentTermProgress(): Promise<CurrentTermProgress | null> {
  const response = await apiDataClient.get<ApiEnvelope<CurrentTermProgress | null>>(
    apiEndpoints.academic.calendar.currentTerm,
  );
  return response.data.data;
}
