import { del, get, post, request } from '@/shared/api/httpClient';

// Public (P-07 fee structure, P-08 scholarships, applicant tracker voucher).
export const fetchFeeStructures = (params, signal) => get('public/admissions/fee-structures', params, signal);
export const fetchScholarships = (signal) => get('public/scholarships', undefined, signal);
export const fetchApplicantVoucher = async (body) => (await post('public/admissions/applications/track/voucher', body)).data;

// Admin Finance v3.1 — backend docs/03 §5 "Finance v3.1", frontend docs/13 §10.0.
const F = 'admin/finance';
const data = async (promise) => (await promise).data;
const put = (path, body) => request(path, { method: 'PUT', body });
const patchJson = (path, body) => request(path, { method: 'PATCH', body });

export const fetchOverview = (termId, signal) => get(`${F}/overview`, { termId }, signal);
export const fetchLookups = (signal) => get(`${F}/lookups`, undefined, signal);

// A-602 fee setup.
export const listFeeHeads = (signal) => get(`${F}/fee-heads`, undefined, signal);
export const saveFeeHead = ({ id, ...body }) => data(id ? patchJson(`${F}/fee-heads/${id}`, body) : post(`${F}/fee-heads`, body));
export const listFeeStructures = (params, signal) => get(`${F}/fee-structures`, params, signal);
export const getFeeStructure = (id, signal) => get(`${F}/fee-structures/${id}`, undefined, signal);
export const saveFeeStructure = ({ id, ...body }) => data(id ? put(`${F}/fee-structures/${id}`, body) : post(`${F}/fee-structures`, body));
export const deleteFeeStructure = (id) => data(del(`${F}/fee-structures/${id}`));
export const approveFeeStructure = ({ id, version }) => data(post(`${F}/fee-structures/${id}/approve`, { version }));
export const newFeeStructureVersion = (id) => data(post(`${F}/fee-structures/${id}/new-version`));
export const fetchPolicies = (signal) => get(`${F}/policies`, undefined, signal);
export const savePolicies = (body) => data(put(`${F}/policies`, body));
export const saveBankAccount = ({ id, ...body }) => data(id ? put(`${F}/bank-accounts/${id}`, body) : post(`${F}/bank-accounts`, body));

// A-603 vouchers and invoices.
export const previewBilling = (body) => data(post(`${F}/billing/preview`, body));
export const generateBilling = (body) => data(post(`${F}/billing/generate`, body));
export const listVouchers = (params, signal) => get(`${F}/vouchers`, params, signal);
export const listInvoices = (params, signal) => get(`${F}/invoices`, params, signal);
export const getInvoice = (id, signal) => get(`${F}/invoices/${id}`, undefined, signal);
export const createInvoice = (body) => data(post(`${F}/invoices`, body));
export const splitInstallments = ({ id, ...body }) => data(post(`${F}/invoices/${id}/installments`, body));
export const cancelInvoice = ({ id, ...body }) => data(post(`${F}/invoices/${id}/cancel`, body));
export const reissueVoucher = ({ id, dueDate }) => data(post(`${F}/vouchers/${id}/reissue`, { dueDate }));

// A-604 payments, A-605 reconciliation.
export const searchPayers = (q, signal) => get(`${F}/payers`, { q }, signal);
export const fetchOpenVouchers = (params, signal) => get(`${F}/open-vouchers`, params, signal);
export const listPayments = (params, signal) => get(`${F}/payments`, params, signal);
export const getPayment = (id, signal) => get(`${F}/payments/${id}`, undefined, signal);
export const recordPayment = ({ idempotencyKey, ...body }) => data(request(`${F}/payments`, { method: 'POST', body, headers: { 'Idempotency-Key': idempotencyKey } }));
export const paymentAction = ({ id, action, ...body }) => data(post(`${F}/payments/${id}/${action}`, body));
export const listStatementLines = (params, signal) => get(`${F}/reconciliation/lines`, params, signal);
export const importStatement = (body) => data(post(`${F}/reconciliation/import`, body));
export const matchStatementLine = ({ id, ...body }) => data(post(`${F}/reconciliation/lines/${id}/match`, body));

// A-614 student accounts, defaulters.
export const fetchStudentAccount = (id, signal) => get(`${F}/students/${id}/account`, undefined, signal);
export const saveStudentProfile = ({ id, ...body }) => data(put(`${F}/students/${id}/profile`, body));
export const listDefaulters = (signal) => get(`${F}/defaulters`, undefined, signal);
export const placeHolds = (studentIds) => data(post(`${F}/defaulters/holds`, { studentIds }));

// A-606 scholarships, A-607 fines, A-608 refunds.
export const listSchemes = (signal) => get(`${F}/scholarship-schemes`, undefined, signal);
export const saveScheme = ({ id, ...body }) => data(id ? patchJson(`${F}/scholarship-schemes/${id}`, body) : post(`${F}/scholarship-schemes`, body));
export const listApplications = (signal) => get(`${F}/scholarship-applications`, undefined, signal);
export const reviewApplication = ({ id, ...body }) => data(post(`${F}/scholarship-applications/${id}/review`, body));
export const listAwards = (signal) => get(`${F}/scholarship-awards`, undefined, signal);
export const createAward = (body) => data(post(`${F}/scholarship-awards`, body));
export const endAward = ({ id, reason }) => data(post(`${F}/scholarship-awards/${id}/end`, { reason }));
export const listFines = (signal) => get(`${F}/fines`, undefined, signal);
export const createFine = (body) => data(post(`${F}/fines`, body));
export const waiveFine = ({ id, reason }) => data(post(`${F}/fines/${id}/waive`, { reason }));
export const invoiceFine = ({ id, ...body }) => data(post(`${F}/fines/${id}/invoice`, body));
export const listRefunds = (signal) => get(`${F}/refunds`, undefined, signal);
export const fetchRefundQuote = (invoiceId, signal) => get(`${F}/refunds/quote`, { invoiceId }, signal);
export const requestRefund = (body) => data(post(`${F}/refunds`, body));
export const refundAction = ({ id, action, ...body }) => data(post(`${F}/refunds/${id}/${action}`, body));

// A-609 accounting, A-610 budgets, A-611 vendors and bills, A-612 reports.
export const listAccounts = (signal) => get(`${F}/accounts`, undefined, signal);
export const createAccount = (body) => data(post(`${F}/accounts`, body));
export const listFiscalYears = (signal) => get(`${F}/fiscal-years`, undefined, signal);
export const createFiscalYear = (body) => data(post(`${F}/fiscal-years`, body));
export const setPeriod = ({ id, action }) => data(post(`${F}/fiscal-periods/${id}/${action}`));
export const listJournals = (params, signal) => get(`${F}/journals`, params, signal);
export const getJournal = (id, signal) => get(`${F}/journals/${id}`, undefined, signal);
export const createJournal = (body) => data(post(`${F}/journals`, body));
export const postJournal = (id) => data(post(`${F}/journals/${id}/post`));
export const reverseJournal = ({ id, reason }) => data(post(`${F}/journals/${id}/reverse`, { reason }));
export const deleteJournal = (id) => data(del(`${F}/journals/${id}`));
export const listBudgets = (signal) => get(`${F}/budgets`, undefined, signal);
export const createBudget = (body) => data(post(`${F}/budgets`, body));
export const approveBudget = ({ id, version }) => data(post(`${F}/budgets/${id}/approve`, { version }));
export const listVendors = (signal) => get(`${F}/vendors`, undefined, signal);
export const createVendor = (body) => data(post(`${F}/vendors`, body));
export const listCostCenters = (signal) => get(`${F}/cost-centers`, undefined, signal);
export const saveCostCenter = ({ id, ...body }) => data(id ? request(`${F}/cost-centers/${id}`, { method: 'PUT', body }) : post(`${F}/cost-centers`, body));
export const listPurchaseOrders = (signal) => get(`${F}/purchase-orders`, undefined, signal);
export const getPurchaseOrder = (id, signal) => get(`${F}/purchase-orders/${id}`, undefined, signal);
export const saveOrder = ({ id, version, ...body }) => data(id ? request(`${F}/purchase-orders/${id}`, { method: 'PUT', body: { ...body, version } }) : post(`${F}/purchase-orders`, body));
export const approveOrder = ({ id, version }) => data(post(`${F}/purchase-orders/${id}/approve`, { version }));
export const cancelOrder = ({ id, version }) => data(post(`${F}/purchase-orders/${id}/cancel`, { version }));
export const receiveOrder = ({ id, ...body }) => data(post(`${F}/purchase-orders/${id}/receive`, body));
export const listBills = (signal) => get(`${F}/bills`, undefined, signal);
export const createBill = (body) => data(post(`${F}/bills`, body));
export const getBill = (id, signal) => get(`${F}/bills/${id}`, undefined, signal);
export const approveBill = (id) => data(post(`${F}/bills/${id}/approve`));
export const cancelBill = (id) => data(post(`${F}/bills/${id}/cancel`));
export const payBill = ({ id, ...body }) => data(post(`${F}/bills/${id}/pay`, body));
export const fetchReport = (name, params, signal) => get(`${F}/reports/${name}`, params, signal);

// Print data (A-603 print route) for staff and for the student portal (S-08).
export const fetchVoucherPrint = (voucherNo, scope, signal) => get(scope === 'applicant-portal' ? `applicant/vouchers/${encodeURIComponent(voucherNo)}` : scope === 'student' ? `student/finance/vouchers/${encodeURIComponent(voucherNo)}/print` : `${F}/vouchers/${encodeURIComponent(voucherNo)}/print`, undefined, signal);
export const fetchReceiptPrint = (paymentId, scope, signal) => get(scope === 'student' ? `student/finance/payments/${paymentId}/receipt` : `${F}/payments/${paymentId}/receipt`, undefined, signal);

// Student portal S-08.
export const fetchMyAccount = (signal) => get('student/finance/account', undefined, signal);
export const fetchMyScholarships = (signal) => get('student/finance/scholarships', undefined, signal);
export const applyForScholarship = (body) => data(post('student/finance/scholarships/applications', body));
