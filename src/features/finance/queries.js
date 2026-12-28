import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';

// Public.
export const useFeeStructures = (params = {}) => useQuery({ queryKey: ['public', 'fee-structures', params], queryFn: ({ signal }) => api.fetchFeeStructures(params, signal), placeholderData: keepPreviousData });
export const useScholarships = () => useQuery({ queryKey: ['public', 'scholarships'], queryFn: ({ signal }) => api.fetchScholarships(signal) });

// Admin Finance. Every write refreshes the whole ['admin','finance'] tree: invoices ↔ vouchers ↔ payments ↔ journals ↔ reports.
const FIN = ['admin', 'finance'];
const q = (name, fn, options = {}) => useQuery({ queryKey: [...FIN, ...name], queryFn: ({ signal }) => fn(signal), ...options });

export const useFinanceOverview = (termId) => q(['overview', termId ?? null], (signal) => api.fetchOverview(termId, signal), { placeholderData: keepPreviousData });
export const useFinanceLookups = () => q(['lookups'], api.fetchLookups, { staleTime: 60_000 });
export const useFeeHeads = () => q(['fee-heads'], api.listFeeHeads);
export const useAdminFeeStructures = (params = {}) => q(['fee-structures', params], (signal) => api.listFeeStructures(params, signal));
export const useFeeStructure = (id) => q(['fee-structure', String(id)], (signal) => api.getFeeStructure(id, signal), { enabled: Boolean(id) });
export const usePolicies = () => q(['policies'], api.fetchPolicies);
export const useVouchers = (params = {}) => q(['vouchers', params], (signal) => api.listVouchers(params, signal), { placeholderData: keepPreviousData });
export const useInvoice = (id) => q(['invoice', String(id)], (signal) => api.getInvoice(id, signal), { enabled: Boolean(id) });
export const usePayers = (term) => q(['payers', term], (signal) => api.searchPayers(term, signal), { enabled: term.trim().length >= 2, placeholderData: keepPreviousData });
export const useOpenVouchers = (params) => q(['open-vouchers', params], (signal) => api.fetchOpenVouchers(params, signal), { enabled: Boolean(params.payerId || (params.search ?? '').length >= 4) });
export const usePayments = (params = {}) => q(['payments', params], (signal) => api.listPayments(params, signal), { placeholderData: keepPreviousData });
export const usePayment = (id) => q(['payment', String(id)], (signal) => api.getPayment(id, signal), { enabled: Boolean(id) });
export const useStatementLines = (params = {}) => q(['statement-lines', params], (signal) => api.listStatementLines(params, signal));
export const useStudentAccount = (id) => q(['student-account', String(id)], (signal) => api.fetchStudentAccount(id, signal), { enabled: Boolean(id) });
export const useDefaulters = () => q(['defaulters'], api.listDefaulters);
export const useSchemes = () => q(['schemes'], api.listSchemes);
export const useScholarshipApplications = () => q(['scholarship-applications'], api.listApplications);
export const useAwards = () => q(['awards'], api.listAwards);
export const useFines = () => q(['fines'], api.listFines);
export const useRefunds = () => q(['refunds'], api.listRefunds);
export const useRefundQuote = (invoiceId) => q(['refund-quote', String(invoiceId)], (signal) => api.fetchRefundQuote(invoiceId, signal), { enabled: Boolean(invoiceId) });
export const useAccounts = () => q(['accounts'], api.listAccounts);
export const useFiscalYears = () => q(['fiscal-years'], api.listFiscalYears);
export const useJournals = (params = {}) => q(['journals', params], (signal) => api.listJournals(params, signal), { placeholderData: keepPreviousData });
export const useJournal = (id) => q(['journal', String(id)], (signal) => api.getJournal(id, signal), { enabled: Boolean(id) });
export const useBudgets = () => q(['budgets'], api.listBudgets);
export const useVendors = () => q(['vendors'], api.listVendors);
export const useCostCenters = () => q(['cost-centers'], api.listCostCenters);
export const usePurchaseOrders = () => q(['purchase-orders'], api.listPurchaseOrders);
export const usePurchaseOrder = (id) => q(['purchase-order', String(id)], (signal) => api.getPurchaseOrder(id, signal), { enabled: Boolean(id) });
export const useBills = () => q(['bills'], api.listBills);
export const useBill = (id) => q(['bill', String(id)], (signal) => api.getBill(id, signal), { enabled: Boolean(id) });
export const useFinanceReport = (name, params = {}) => q(['report', name, params], (signal) => api.fetchReport(name, params, signal), { placeholderData: keepPreviousData });
export const useVoucherPrint = (voucherNo, scope) => useQuery({ queryKey: ['print', 'voucher', scope, voucherNo], queryFn: ({ signal }) => api.fetchVoucherPrint(voucherNo, scope, signal), enabled: Boolean(voucherNo) && scope !== 'applicant' });
export const useReceiptPrint = (paymentId, scope) => useQuery({ queryKey: ['print', 'receipt', scope, paymentId], queryFn: ({ signal }) => api.fetchReceiptPrint(paymentId, scope, signal), enabled: Boolean(paymentId) });

/** One mutation hook for every Finance write; `fn` is an api.js function. */
export function useFinanceMutation(fn) {
  const client = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => { client.invalidateQueries({ queryKey: FIN }); client.invalidateQueries({ queryKey: ['print'] }); } });
}

// Student portal S-08.
export const useMyAccount = () => useQuery({ queryKey: ['student', 'finance', 'account'], queryFn: ({ signal }) => api.fetchMyAccount(signal) });
export const useMyScholarships = () => useQuery({ queryKey: ['student', 'finance', 'scholarships'], queryFn: ({ signal }) => api.fetchMyScholarships(signal) });
export function useApplyForScholarship() {
  const client = useQueryClient();
  return useMutation({ mutationFn: api.applyForScholarship, onSuccess: () => client.invalidateQueries({ queryKey: ['student', 'finance'] }) });
}
export const useApplicantVoucher = () => useMutation({ mutationFn: api.fetchApplicantVoucher });
