import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type FinanceStatus = "Draft" | "Pending" | "Issued" | "Paid" | "Partially Paid" | "Overdue" | "Approved" | "Rejected" | "Posted" | "Cancelled";
export type FinanceVoucher = {
  id: string; voucherNumber: string; studentId: string; studentName: string; program: string;
  session: string; semester: string; issueDate: string; dueDate: string; amount: number;
  paidAmount: number; status: FinanceStatus; category: string;
};
export type FinancePayment = {
  id: string; reference: string; studentId: string; studentName: string; voucherNumber: string;
  amount: number; method: "Bank Deposit" | "Bank Transfer" | "Cash" | "Cheque";
  submittedAt: string; verifiedAt?: string; proofFileName?: string; status: "Pending Verification" | "Verified" | "Rejected";
};
export type FinanceExpense = {
  id: string; requestNumber: string; title: string; department: string; requester: string;
  vendor: string; amount: number; submittedAt: string; stage: "Department Head" | "Finance Manager" | "Treasurer" | "Payment" | "Completed";
  status: "Pending" | "Approved" | "Rejected" | "Paid";
};
export type FinanceVendor = { id: string; name: string; category: string; contact: string; status: "Active" | "Inactive" };
export type FinancePayrollBatch = { id: string; batchNumber: string; period: string; employees: number; total: number; status: "Received from HRMS" | "Under Review" | "Approved" | "Disbursed" };
export type FinanceAccount = { id: string; code: string; name: string; type: "Asset" | "Liability" | "Equity" | "Revenue" | "Expense"; balance: number };
export type FinanceTransaction = { id: string; date: string; reference: string; description: string; category: string; amount: number; direction: "Income" | "Expense"; status: "Posted" | "Pending" };
export type FinanceJournalLine = { accountCode: string; accountName: string; debit: number; credit: number };
export type FinanceJournalEntry = { id: string; reference: string; date: string; description: string; sourceType: "Student Payment" | "University Expense"; sourceId: string; status: "Posted"; lines: FinanceJournalLine[] };
export type FinanceInstallments = { count: number; splits: number[]; lateFeePerDay: number };
export type FinanceFeePlan = { tuitionPerCrHr: number; admissionFee: number; securityDeposit: number; inst: FinanceInstallments };
export type FinanceSlabType = "Merit" | "Kinship" | "Sports";
export type FinanceSlab = { id: string; type: FinanceSlabType; name: string; criteria: string; percent: number };
export const defaultFinancePlan: FinanceFeePlan = { tuitionPerCrHr: 9000, admissionFee: 25000, securityDeposit: 10000, inst: { count: 3, splits: [50, 30, 20], lateFeePerDay: 500 } };
const feePlan = (rate: number): FinanceFeePlan => ({ ...defaultFinancePlan, tuitionPerCrHr: rate });

export type FinanceState = {
  academicYear: string;
  plans: Record<string, FinanceFeePlan>;
  slabs: FinanceSlab[];
  vouchers: FinanceVoucher[];
  payments: FinancePayment[];
  expenses: FinanceExpense[];
  vendors: FinanceVendor[];
  payrollBatches: FinancePayrollBatch[];
  accounts: FinanceAccount[];
  transactions: FinanceTransaction[];
  journalEntries: FinanceJournalEntry[];
};

const initialState: FinanceState = {
  academicYear: "2026-2027",
  plans: { BSCS: feePlan(9500), BSSE: feePlan(9500), BSAI: feePlan(10500), BBA: feePlan(8500), BSAF: feePlan(8500) },
  slabs: [
    { id: "m1", type: "Merit", name: "Distinction", criteria: "Merit aggregate 90% and above", percent: 50 },
    { id: "m2", type: "Merit", name: "High achiever", criteria: "Merit aggregate 85% to 89.99%", percent: 25 },
    { id: "m3", type: "Merit", name: "Merit award", criteria: "Merit aggregate 80% to 84.99%", percent: 10 },
    { id: "k1", type: "Kinship", name: "Sibling enrolled", criteria: "Real sibling currently studying at the university", percent: 10 },
    { id: "k2", type: "Kinship", name: "Employee child", criteria: "Child of a permanent university employee", percent: 50 },
    { id: "s1", type: "Sports", name: "National level", criteria: "Represented Pakistan, certificate verified", percent: 50 },
    { id: "s2", type: "Sports", name: "Provincial / inter-university", criteria: "Medal at provincial or HEC inter-university events", percent: 25 },
    { id: "s3", type: "Sports", name: "District level", criteria: "District team representation", percent: 10 },
  ],
  vouchers: [
    { id: "vch-001", voucherNumber: "NB-FEE-26001", studentId: "STU-2026-001", studentName: "Ayesha Khan", program: "BS Computer Science", session: "Fall 2026", semester: "Semester 1", issueDate: "2026-09-01", dueDate: "2026-09-20", amount: 185000, paidAmount: 120000, status: "Partially Paid", category: "Tuition & Admission" },
    { id: "vch-002", voucherNumber: "NB-FEE-26002", studentId: "STU-2026-002", studentName: "Hamza Ahmed", program: "BS Software Engineering", session: "Fall 2026", semester: "Semester 1", issueDate: "2026-09-01", dueDate: "2026-09-20", amount: 172000, paidAmount: 172000, status: "Paid", category: "Tuition & Admission" },
    { id: "vch-003", voucherNumber: "NB-FEE-26003", studentId: "STU-2025-041", studentName: "Fatima Noor", program: "BS Artificial Intelligence", session: "Fall 2026", semester: "Semester 3", issueDate: "2026-09-02", dueDate: "2026-09-22", amount: 160000, paidAmount: 0, status: "Overdue", category: "Semester Tuition" },
    { id: "vch-004", voucherNumber: "NB-ADM-26004", studentId: "APP-2026-018", studentName: "Usman Tariq", program: "BBA", session: "Fall 2026", semester: "Admission", issueDate: "2026-09-03", dueDate: "2026-09-18", amount: 45000, paidAmount: 0, status: "Issued", category: "Admission Fee" },
    { id: "vch-005", voucherNumber: "NB-FEE-26005", studentId: "STU-2024-113", studentName: "Zainab Ali", program: "BS Accounting & Finance", session: "Fall 2026", semester: "Semester 5", issueDate: "2026-09-04", dueDate: "2026-09-24", amount: 142000, paidAmount: 71000, status: "Partially Paid", category: "Semester Tuition" },
    { id: "vch-portal-001", voucherNumber: "NB-FEE-2026-0186", studentId: "STU-2024-0186", studentName: "Ali Raza", program: "BS Computer Science", session: "Fall 2026", semester: "Semester 5 · Installment 2", issueDate: "2026-11-01", dueDate: "2026-11-25", amount: 101000, paidAmount: 82500, status: "Partially Paid", category: "Tuition & Student Services" },
  ],
  payments: [
    { id: "pay-001", reference: "HBL-982341", studentId: "STU-2026-001", studentName: "Ayesha Khan", voucherNumber: "NB-FEE-26001", amount: 120000, method: "Bank Deposit", submittedAt: "2026-09-12", verifiedAt: "2026-09-13", status: "Verified" },
    { id: "pay-002", reference: "UBL-773190", studentId: "STU-2026-002", studentName: "Hamza Ahmed", voucherNumber: "NB-FEE-26002", amount: 172000, method: "Bank Transfer", submittedAt: "2026-09-14", verifiedAt: "2026-09-14", status: "Verified" },
    { id: "pay-003", reference: "MCB-112903", studentId: "STU-2025-041", studentName: "Fatima Noor", voucherNumber: "NB-FEE-26003", amount: 80000, method: "Bank Deposit", submittedAt: "2026-11-16", status: "Pending Verification" },
    { id: "pay-004", reference: "CASH-26091", studentId: "STU-2024-113", studentName: "Zainab Ali", voucherNumber: "NB-FEE-26005", amount: 71000, method: "Cash", submittedAt: "2026-11-17", status: "Pending Verification" },
    { id: "pay-portal-001", reference: "NB-PORTAL-2026-01", studentId: "STU-2024-0186", studentName: "Ali Raza", voucherNumber: "NB-FEE-2026-0186", amount: 82500, method: "Bank Transfer", submittedAt: "2026-09-12", verifiedAt: "2026-09-13", status: "Verified" },
  ],
  expenses: [
    { id: "exp-001", requestNumber: "EXP-2026-001", title: "Science laboratory equipment", department: "Faculty of Information Technology", requester: "Dr. Sana Malik", vendor: "TechLab Supplies", amount: 485000, submittedAt: "2026-11-12", stage: "Finance Manager", status: "Pending" },
    { id: "exp-002", requestNumber: "EXP-2026-002", title: "Campus electricity bill", department: "Campus Operations", requester: "Bilal Hussain", vendor: "LESCO", amount: 326000, submittedAt: "2026-11-13", stage: "Treasurer", status: "Pending" },
    { id: "exp-003", requestNumber: "EXP-2026-003", title: "Library book procurement", department: "Central Library", requester: "Nadia Rauf", vendor: "Knowledge House", amount: 215000, submittedAt: "2026-11-10", stage: "Completed", status: "Paid" },
    { id: "exp-004", requestNumber: "EXP-2026-004", title: "Department seminar supplies", department: "Faculty of Management Sciences", requester: "Omar Siddiqui", vendor: "Office Mart", amount: 68000, submittedAt: "2026-11-17", stage: "Department Head", status: "Pending" },
  ],
  vendors: [
    { id: "ven-001", name: "TechLab Supplies", category: "Laboratory Equipment", contact: "sales@techlab.example", status: "Active" },
    { id: "ven-002", name: "Knowledge House", category: "Books & Publications", contact: "orders@knowledge.example", status: "Active" },
    { id: "ven-003", name: "Campus Utility Services", category: "Utilities", contact: "billing@campusutility.example", status: "Active" },
  ],
  payrollBatches: [
    { id: "payroll-001", batchNumber: "HR-PAY-2026-10", period: "October 2026", employees: 284, total: 28600000, status: "Received from HRMS" },
    { id: "payroll-002", batchNumber: "HR-PAY-2026-09", period: "September 2026", employees: 279, total: 27950000, status: "Disbursed" },
  ],
  accounts: [
    { id: "acc-1000", code: "1000", name: "Main Bank Account", type: "Asset", balance: 42500000 },
    { id: "acc-1100", code: "1100", name: "Student Receivables", type: "Asset", balance: 8250000 },
    { id: "acc-2000", code: "2000", name: "Accounts Payable", type: "Liability", balance: 1850000 },
    { id: "acc-4000", code: "4000", name: "Tuition Revenue", type: "Revenue", balance: 68400000 },
    { id: "acc-5000", code: "5000", name: "Operating Expenses", type: "Expense", balance: 19200000 },
  ],
  transactions: [
    { id: "txn-001", date: "2026-11-17", reference: "RCPT-26091", description: "Semester fee payment · Ayesha Khan", category: "Student Fees", amount: 120000, direction: "Income", status: "Posted" },
    { id: "txn-002", date: "2026-11-16", reference: "INV-8821", description: "Campus electricity bill", category: "Utilities", amount: 326000, direction: "Expense", status: "Pending" },
    { id: "txn-003", date: "2026-11-15", reference: "RCPT-26087", description: "Semester fee payment · Hamza Ahmed", category: "Student Fees", amount: 172000, direction: "Income", status: "Posted" },
    { id: "txn-004", date: "2026-11-14", reference: "PAY-2026-09", description: "September payroll disbursement", category: "Payroll", amount: 27950000, direction: "Expense", status: "Posted" },
  ],
  journalEntries: [
    { id: "je-001", reference: "JE-2026-001", date: "2026-11-17", description: "Ayesha Khan · semester fee collection", sourceType: "Student Payment", sourceId: "pay-001", status: "Posted", lines: [{ accountCode: "1000", accountName: "Main Bank Account", debit: 120000, credit: 0 }, { accountCode: "1100", accountName: "Student Receivables", debit: 0, credit: 120000 }] },
    { id: "je-002", reference: "JE-2026-002", date: "2026-11-15", description: "Hamza Ahmed · semester fee collection", sourceType: "Student Payment", sourceId: "pay-002", status: "Posted", lines: [{ accountCode: "1000", accountName: "Main Bank Account", debit: 172000, credit: 0 }, { accountCode: "1100", accountName: "Student Receivables", debit: 0, credit: 172000 }] },
    { id: "je-003", reference: "JE-2026-003", date: "2026-11-14", description: "September payroll disbursement", sourceType: "University Expense", sourceId: "payroll-002", status: "Posted", lines: [{ accountCode: "5000", accountName: "Operating Expenses", debit: 27950000, credit: 0 }, { accountCode: "1000", accountName: "Main Bank Account", debit: 0, credit: 27950000 }] },
  ],
};

const slice = createSlice({
  name: "financeWorkspace",
  initialState,
  reducers: {
    setAcademicYear: (state, action: PayloadAction<string>) => { state.academicYear = action.payload; },
    setFeePlan: (state, action: PayloadAction<{ code: string; plan: FinanceFeePlan }>) => { state.plans[action.payload.code] = action.payload.plan; },
    upsertScholarshipSlab: (state, action: PayloadAction<FinanceSlab>) => {
      const index = state.slabs.findIndex((item) => item.id === action.payload.id);
      if (index >= 0) state.slabs[index] = action.payload; else state.slabs.push(action.payload);
    },
    deleteScholarshipSlab: (state, action: PayloadAction<string>) => { state.slabs = state.slabs.filter((item) => item.id !== action.payload); },
    addFinancePayment: (state, action: PayloadAction<FinancePayment>) => {
      if (action.payload.amount <= 0 || state.payments.some((item) => item.reference.toLowerCase() === action.payload.reference.toLowerCase())) return;
      const voucher = state.vouchers.find((item) => item.voucherNumber === action.payload.voucherNumber);
      if (!voucher || voucher.amount <= voucher.paidAmount || action.payload.amount > voucher.amount - voucher.paidAmount) return;
      state.payments.unshift(action.payload);
    },
    verifyPayment: (state, action: PayloadAction<{ id: string; verifiedAt: string }>) => {
      const payment = state.payments.find((item) => item.id === action.payload.id);
      if (!payment || payment.status !== "Pending Verification") return;
      payment.status = "Verified";
      payment.verifiedAt = action.payload.verifiedAt;
      const voucher = state.vouchers.find((item) => item.voucherNumber === payment.voucherNumber);
      if (voucher) {
        voucher.paidAmount = Math.min(voucher.amount, voucher.paidAmount + payment.amount);
        voucher.status = voucher.paidAmount >= voucher.amount ? "Paid" : "Partially Paid";
      }
      state.transactions.unshift({
        id: `txn-${Date.now()}`, date: action.payload.verifiedAt, reference: payment.reference,
        description: `Student fee payment · ${payment.studentName}`, category: "Student Fees",
        amount: payment.amount, direction: "Income", status: "Posted",
      });
      const journalNumber = `JE-${state.academicYear.replace("-", "")}-${String(state.journalEntries.length + 1).padStart(3, "0")}`;
      state.journalEntries.unshift({
        id: `je-${Date.now()}`, reference: journalNumber, date: action.payload.verifiedAt,
        description: `${payment.studentName} · verified student payment`, sourceType: "Student Payment",
        sourceId: payment.id, status: "Posted",
        lines: [
          { accountCode: "1000", accountName: "Main Bank Account", debit: payment.amount, credit: 0 },
          { accountCode: "1100", accountName: "Student Receivables", debit: 0, credit: payment.amount },
        ],
      });
      const bank = state.accounts.find((account) => account.code === "1000");
      const receivables = state.accounts.find((account) => account.code === "1100");
      if (bank) bank.balance += payment.amount;
      if (receivables) receivables.balance = Math.max(0, receivables.balance - payment.amount);
    },
    rejectPayment: (state, action: PayloadAction<{ id: string }>) => {
      const payment = state.payments.find((item) => item.id === action.payload.id);
      if (payment && payment.status === "Pending Verification") payment.status = "Rejected";
    },
    approveExpense: (state, action: PayloadAction<{ id: string }>) => {
      const expense = state.expenses.find((item) => item.id === action.payload.id);
      if (!expense || expense.status !== "Pending") return;
      if (expense.stage === "Department Head") expense.stage = "Finance Manager";
      else if (expense.stage === "Finance Manager") expense.stage = "Treasurer";
      else if (expense.stage === "Treasurer") { expense.stage = "Payment"; expense.status = "Approved"; }
    },
    rejectExpense: (state, action: PayloadAction<{ id: string }>) => {
      const expense = state.expenses.find((item) => item.id === action.payload.id);
      if (expense && expense.status === "Pending") expense.status = "Rejected";
    },
    markExpensePaid: (state, action: PayloadAction<{ id: string; date: string }>) => {
      const expense = state.expenses.find((item) => item.id === action.payload.id);
      if (!expense || expense.status !== "Approved") return;
      expense.status = "Paid";
      expense.stage = "Completed";
      state.transactions.unshift({
        id: `txn-${Date.now()}`, date: action.payload.date, reference: expense.requestNumber,
        description: expense.title, category: "University Expenses", amount: expense.amount,
        direction: "Expense", status: "Posted",
      });
      const journalNumber = `JE-${state.academicYear.replace("-", "")}-${String(state.journalEntries.length + 1).padStart(3, "0")}`;
      state.journalEntries.unshift({
        id: `je-${Date.now()}`, reference: journalNumber, date: action.payload.date,
        description: expense.title, sourceType: "University Expense", sourceId: expense.id, status: "Posted",
        lines: [
          { accountCode: "5000", accountName: "Operating Expenses", debit: expense.amount, credit: 0 },
          { accountCode: "1000", accountName: "Main Bank Account", debit: 0, credit: expense.amount },
        ],
      });
      const bank = state.accounts.find((account) => account.code === "1000");
      const expenseAccount = state.accounts.find((account) => account.code === "5000");
      if (bank) bank.balance = Math.max(0, bank.balance - expense.amount);
      if (expenseAccount) expenseAccount.balance += expense.amount;
    },
    addFinanceVoucher: (state, action: PayloadAction<FinanceVoucher>) => {
      if (state.vouchers.some((item) => item.voucherNumber === action.payload.voucherNumber)) return;
      state.vouchers.unshift(action.payload);
    },
  },
});
export const { setAcademicYear, setFeePlan, upsertScholarshipSlab, deleteScholarshipSlab, addFinancePayment, verifyPayment, rejectPayment, approveExpense, rejectExpense, markExpensePaid, addFinanceVoucher } = slice.actions;
export default slice.reducer;
