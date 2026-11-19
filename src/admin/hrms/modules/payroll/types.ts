export type PayrollRunStatus = "Draft" | "Processing" | "Completed" | "On Hold";
export type PaymentStatus = "Paid" | "Pending" | "Failed";
export interface PayrollRun {
  id: string;
  period: string;
  payDate: string;
  employees: number;
  gross: number;
  deductions: number;
  net: number;
  status: PayrollRunStatus;
}
export interface SalaryStructure {
  id: string;
  name: string;
  grade: string;
  basicSalary: number;
  housing: number;
  medical: number;
  transport: number;
  otherAllowance: number;
  active: boolean;
}
export interface EmployeeCompensation {
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  structureId: string;
  basicSalary: number;
  effectiveDate: string;
  paymentMethod: string;
  bankLabel: string;
}
export interface PayrollComponent {
  id: string;
  name: string;
  category: "Allowance" | "Deduction";
  calculation: "Fixed" | "Percentage";
  amount: number;
  taxable: boolean;
  active: boolean;
}
export interface Payslip {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  period: string;
  gross: number;
  deductions: number;
  net: number;
  paymentStatus: PaymentStatus;
}
export interface TaxRule {
  id: string;
  name: string;
  jurisdiction: string;
  rate: number;
  threshold: number;
  active: boolean;
}
