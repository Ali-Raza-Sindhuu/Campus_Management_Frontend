export type ApplicantType = 'DOMESTIC' | 'OVERSEAS_PAKISTANI' | 'INTERNATIONAL';
export type AdmissionStatus = 'DRAFT' | 'SUBMITTED' | 'UNDER_REVIEW' | 'NEEDS_CORRECTION' | 'VERIFIED' | 'ELIGIBLE' | 'INELIGIBLE' | 'ACCEPTED' | 'REJECTED' | 'WAITLISTED' | 'WITHDRAWN' | 'ENROLLED';

export interface GateResult { blockers: string[]; payment: Record<string, unknown>; strict: boolean }
export interface AdmissionCondition { id: number; conditionType: string; title: string; description?: string | null; requiredBefore: string; deadline?: string | null; status: string; }
export interface SeatSummary { totalSeats: number; used: number; available: number; quotas: Array<{ quotaCode: string; reserved: number; used: number; available: number }>; open: { available: number } }
export interface FeeSummary { assessments: unknown[]; challans: unknown[]; credits: unknown[]; enrollmentPaymentStatus: unknown }
export interface ReportResult { rows: Array<Record<string, unknown>>; totals: Record<string, unknown> }
export interface AdmissionApplicationSummary { id: number; applicationNumber?: string | null; applicationStatus: AdmissionStatus; applicantType: ApplicantType; admissionCategory: string; entryType: string; strictAdmissionControls?: boolean; }
