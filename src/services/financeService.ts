import { apiDataClient } from './apiClient';

export type ListMeta = { page: number; pageSize: number; total: number };
export type ListResponse<T> = { success: boolean; message: string; data: T[]; meta?: ListMeta };
export type FinanceRow = Record<string, unknown> & { id: number; version?: number };
export type FinanceSettings = FinanceRow & { graceDays?: number; minPaymentPercentForRegistration?: number; fineCapPerChallan?: number };
export type StudentFinanceSummary = { balance: number | string; openChallansCount: number; clearance: { cleared: boolean; dueAmount: number | string; overdueChallans: number; graceDaysApplied: number } };

const list = <T>(path: string, params: Record<string, unknown> = {}) => apiDataClient.get<ListResponse<T>>(path, { params: { page: 1, pageSize: 25, sort: 'id:DESC', ...params } });
export const financeApi = {
  feeHeads: (params?: Record<string, unknown>) => list<FinanceRow>('v1/admin/finance/fee-heads', params),
  feeStructures: (params?: Record<string, unknown>) => list<FinanceRow>('v1/admin/finance/fee-structures', params),
  challans: (params?: Record<string, unknown>) => list<FinanceRow>('v1/admin/finance/challans', params),
  payments: (params?: Record<string, unknown>) => list<FinanceRow>('v1/admin/finance/payments', params),
  waivers: (params?: Record<string, unknown>) => list<FinanceRow>('v1/admin/finance/waivers', params),
  refunds: (params?: Record<string, unknown>) => list<FinanceRow>('v1/admin/finance/refunds', params),
  reversals: (params?: Record<string, unknown>) => list<FinanceRow>('v1/admin/finance/reversals', params),
  settings: () => apiDataClient.get<{ success: boolean; message: string; data: FinanceSettings }>('v1/admin/finance/settings'),
  reports: {
    receivables: () => list<FinanceRow>('v1/admin/finance/reports/receivables'),
    defaulters: () => list<FinanceRow>('v1/admin/finance/reports/defaulters'),
    collections: (fromDate?: string, toDate?: string) => apiDataClient.get<ListResponse<FinanceRow>>('v1/admin/finance/reports/collections', { params: { fromDate, toDate } }),
    aging: () => apiDataClient.get<{ success: boolean; message: string; data: FinanceRow }>('v1/admin/finance/reports/aging'),
    scholarships: () => apiDataClient.get<{ success: boolean; message: string; data: FinanceRow }>('v1/admin/finance/reports/scholarships'),
    refunds: () => apiDataClient.get<{ success: boolean; message: string; data: FinanceRow }>('v1/admin/finance/reports/refunds'),
    dailyCash: (date?: string) => apiDataClient.get<{ success: boolean; message: string; data: FinanceRow }>('v1/admin/finance/reports/daily-cash', { params: { date } }),
  },
  postCounterPayment: (body: { challanReference: string; amount: number; bankReference?: string | null; paidAt?: string; idempotencyKey: string }) => apiDataClient.post<{ success: boolean; message: string; data: FinanceRow }>('v1/admin/finance/payments/counter', body),
  generateAssessment: (body: { studentUserId: number; semesterId: number; installmentPlanId?: number | null; selectedOptionalHeadIds?: number[] }) => apiDataClient.post<{ success: boolean; message: string; data: FinanceRow }>('v1/admin/finance/assessments/generate', body),
  bulkGenerate: (body: { semesterId: number; programId?: number; cohortId?: number; periodKey?: string }) => apiDataClient.post<{ success: boolean; message: string; data: FinanceRow }>('v1/admin/finance/assessments/bulk', body),
  cancelChallan: (id: number, reason: string) => apiDataClient.post<{ success: boolean; message: string; data: FinanceRow }>(`v1/admin/finance/challans/${id}/cancel`, { reason }),
  updateSettings: (body: Record<string, unknown>) => apiDataClient.put<{ success: boolean; message: string; data: FinanceSettings }>('v1/admin/finance/settings', body),
  studentSummary: () => apiDataClient.get<{ success: boolean; message: string; data: StudentFinanceSummary }>('v1/student/finance/summary'),
  studentLedger: (params?: Record<string, unknown>) => list<FinanceRow>('v1/student/finance/ledger', params),
  studentChallans: (params?: Record<string, unknown>) => list<FinanceRow>('v1/student/finance/challans', params),
  studentClearance: () => apiDataClient.get<{ success: boolean; message: string; data: StudentFinanceSummary['clearance'] }>('v1/student/finance/clearance'),
  studentChallan: (id: number) => apiDataClient.get<{ success: boolean; message: string; data: FinanceRow & { challan: FinanceRow; bankInstructions: unknown[] } }>(`v1/student/finance/challans/${id}`),
  sandboxPay: (id: number, idempotencyKey: string) => apiDataClient.post<{ success: boolean; message: string; data: FinanceRow }>(`v1/student/finance/challans/${id}/pay-sandbox`, { idempotencyKey }),
};
