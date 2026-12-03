import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';

export type ListMeta = { page: number; pageSize: number; total: number };
export type ListResponse<T> = { success: boolean; message: string; data: T[]; meta?: ListMeta };
export type FinanceRow = Record<string, unknown> & { id: number; version?: number };
export type FinanceSettings = FinanceRow & { graceDays?: number; minPaymentPercentForRegistration?: number; fineCapPerChallan?: number };
export type StudentFinanceSummary = { balance: number | string; openChallansCount: number; clearance: { cleared: boolean; dueAmount: number | string; overdueChallans: number; graceDaysApplied: number } };

const list = <T>(path: string, params: Record<string, unknown> = {}) => apiDataClient.get<ListResponse<T>>(path, { params: { page: 1, pageSize: 25, sort: 'id:DESC', ...params } });
export const financeApi = {
  feeHeads: (params?: Record<string, unknown>) => list<FinanceRow>(apiEndpoints.finance.feeHeads, params),
  feeStructures: (params?: Record<string, unknown>) => list<FinanceRow>(apiEndpoints.finance.feeStructures, params),
  challans: (params?: Record<string, unknown>) => list<FinanceRow>(apiEndpoints.finance.challans, params),
  payments: (params?: Record<string, unknown>) => list<FinanceRow>(apiEndpoints.finance.payments, params),
  waivers: (params?: Record<string, unknown>) => list<FinanceRow>(apiEndpoints.finance.waivers, params),
  refunds: (params?: Record<string, unknown>) => list<FinanceRow>(apiEndpoints.finance.refunds, params),
  reversals: (params?: Record<string, unknown>) => list<FinanceRow>(apiEndpoints.finance.reversals, params),
  settings: () => apiDataClient.get<{ success: boolean; message: string; data: FinanceSettings }>(apiEndpoints.finance.settings),
  reports: {
    receivables: () => list<FinanceRow>(apiEndpoints.finance.reports.receivables),
    defaulters: () => list<FinanceRow>(apiEndpoints.finance.reports.defaulters),
    collections: (fromDate?: string, toDate?: string) => apiDataClient.get<ListResponse<FinanceRow>>(apiEndpoints.finance.reports.collections, { params: { fromDate, toDate } }),
    aging: () => apiDataClient.get<{ success: boolean; message: string; data: FinanceRow }>(apiEndpoints.finance.reports.aging),
    scholarships: () => apiDataClient.get<{ success: boolean; message: string; data: FinanceRow }>(apiEndpoints.finance.reports.scholarships),
    refunds: () => apiDataClient.get<{ success: boolean; message: string; data: FinanceRow }>(apiEndpoints.finance.reports.refunds),
    dailyCash: (date?: string) => apiDataClient.get<{ success: boolean; message: string; data: FinanceRow }>(apiEndpoints.finance.reports.dailyCash, { params: { date } }),
  },
  postCounterPayment: (body: { challanReference: string; amount: number; bankReference?: string | null; paidAt?: string; idempotencyKey: string }) => apiDataClient.post<{ success: boolean; message: string; data: FinanceRow }>(apiEndpoints.finance.counterPayment, body),
  generateAssessment: (body: { studentUserId: number; semesterId: number; installmentPlanId?: number | null; selectedOptionalHeadIds?: number[] }) => apiDataClient.post<{ success: boolean; message: string; data: FinanceRow }>(apiEndpoints.finance.generateAssessment, body),
  bulkGenerate: (body: { semesterId: number; programId?: number; cohortId?: number; periodKey?: string }) => apiDataClient.post<{ success: boolean; message: string; data: FinanceRow }>(apiEndpoints.finance.bulkGenerateAssessments, body),
  cancelChallan: (id: number, reason: string) => apiDataClient.post<{ success: boolean; message: string; data: FinanceRow }>(apiEndpoints.finance.cancelChallan(id), { reason }),
  updateSettings: (body: Record<string, unknown>) => apiDataClient.put<{ success: boolean; message: string; data: FinanceSettings }>(apiEndpoints.finance.settings, body),
  studentSummary: () => apiDataClient.get<{ success: boolean; message: string; data: StudentFinanceSummary }>(apiEndpoints.finance.studentSummary),
  studentLedger: (params?: Record<string, unknown>) => list<FinanceRow>(apiEndpoints.finance.studentLedger, params),
  studentChallans: (params?: Record<string, unknown>) => list<FinanceRow>(apiEndpoints.finance.studentChallans, params),
  studentClearance: () => apiDataClient.get<{ success: boolean; message: string; data: StudentFinanceSummary['clearance'] }>(apiEndpoints.finance.studentClearance),
  studentChallan: (id: number) => apiDataClient.get<{ success: boolean; message: string; data: FinanceRow & { challan: FinanceRow; bankInstructions: unknown[] } }>(apiEndpoints.finance.studentChallan(id)),
  sandboxPay: (id: number, idempotencyKey: string) => apiDataClient.post<{ success: boolean; message: string; data: FinanceRow }>(apiEndpoints.finance.studentSandboxPay(id), { idempotencyKey }),
};
