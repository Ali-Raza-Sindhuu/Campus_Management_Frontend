import type { PayrollRun, SalaryStructure, EmployeeCompensation, PayrollComponent, Payslip, TaxRule } from "./types";
import { temporaryHrmsIdentityFor } from "@/shared/temporaryHrmsIdentities";

export const payrollRuns: PayrollRun[] = [
  { id: "PR-2026-10", period: "October 2026", payDate: "2026-10-31", employees: 248, gross: 28450000, deductions: 4210000, net: 24240000, status: "Completed" },
  { id: "PR-2026-11", period: "November 2026", payDate: "2026-11-30", employees: 252, gross: 29120000, deductions: 4380000, net: 24740000, status: "Processing" },
  { id: "PR-2026-09", period: "September 2026", payDate: "2026-09-30", employees: 245, gross: 27980000, deductions: 4050000, net: 23930000, status: "Completed" },
  { id: "PR-2026-12-D", period: "December 2026", payDate: "2026-12-31", employees: 0, gross: 0, deductions: 0, net: 0, status: "Draft" }
];

export const salaryStructures: SalaryStructure[] = [
  { id: "SS-01", name: "Faculty Grade BPS-17", grade: "BPS-17", basicSalary: 85000, housing: 22000, medical: 8000, transport: 6000, otherAllowance: 4000, active: true },
  { id: "SS-02", name: "Senior Faculty BPS-18", grade: "BPS-18", basicSalary: 112000, housing: 28000, medical: 10000, transport: 8000, otherAllowance: 6000, active: true },
  { id: "SS-03", name: "Administrative Grade BPS-16", grade: "BPS-16", basicSalary: 68000, housing: 18000, medical: 7000, transport: 5000, otherAllowance: 3000, active: true },
  { id: "SS-04", name: "Support Staff BPS-11", grade: "BPS-11", basicSalary: 42000, housing: 12000, medical: 5000, transport: 3000, otherAllowance: 2000, active: false }
];

export const employeeCompensation: EmployeeCompensation[] = [
  { employeeId: "EMP-1001", employeeName: "Ayesha Khan", department: "Computer Science", designation: "Assistant Professor", structureId: "SS-01", basicSalary: 85000, effectiveDate: "2026-07-01", paymentMethod: "Bank Transfer", bankLabel: "Bank account ending 4821" },
  { employeeId: "EMP-1002", employeeName: "Usman Tariq", department: "Finance", designation: "Finance Officer", structureId: "SS-03", basicSalary: 68000, effectiveDate: "2026-04-01", paymentMethod: "Bank Transfer", bankLabel: "Bank account ending 1904" },
  { employeeId: temporaryHrmsIdentityFor("HR_MANAGER").employeeId, employeeName: temporaryHrmsIdentityFor("HR_MANAGER").fullName, department: temporaryHrmsIdentityFor("HR_MANAGER").departmentName, designation: temporaryHrmsIdentityFor("HR_MANAGER").responsibility, structureId: "SS-02", basicSalary: 112000, effectiveDate: "2026-01-01", paymentMethod: "Bank Transfer", bankLabel: "Demo account ending 6630" },
  { employeeId: "EMP-1004", employeeName: "Hamza Ali", department: "Electrical Engineering", designation: "Lab Engineer", structureId: "SS-03", basicSalary: 68000, effectiveDate: "2026-08-01", paymentMethod: "Bank Transfer", bankLabel: "Bank account ending 7742" },
  { employeeId: "EMP-1005", employeeName: "Sara Ahmed", department: "Admissions", designation: "Admission Officer", structureId: "SS-03", basicSalary: 68000, effectiveDate: "2026-03-01", paymentMethod: "Cheque", bankLabel: "Cheque payment" },
  { employeeId: "EMP-1006", employeeName: "Bilal Shah", department: "Computer Science", designation: "Lecturer", structureId: "SS-01", basicSalary: 85000, effectiveDate: "2026-06-01", paymentMethod: "Bank Transfer", bankLabel: "Bank account ending 2188" }
];

export const payrollComponents: PayrollComponent[] = [
  { id: "PC-01", name: "House Rent Allowance", category: "Allowance", calculation: "Fixed", amount: 22000, taxable: true, active: true },
  { id: "PC-02", name: "Medical Allowance", category: "Allowance", calculation: "Fixed", amount: 8000, taxable: false, active: true },
  { id: "PC-03", name: "Transport Allowance", category: "Allowance", calculation: "Fixed", amount: 6000, taxable: true, active: true },
  { id: "PC-04", name: "Provident Fund", category: "Deduction", calculation: "Percentage", amount: 8, taxable: false, active: true },
  { id: "PC-05", name: "Income Tax", category: "Deduction", calculation: "Percentage", amount: 5, taxable: false, active: true },
  { id: "PC-06", name: "Staff Welfare", category: "Deduction", calculation: "Fixed", amount: 500, taxable: false, active: false }
];

export const payslips: Payslip[] = [
  { id: "PS-2026-11001", employeeId: "EMP-1001", employeeName: "Ayesha Khan", department: "Computer Science", period: "November 2026", gross: 125000, deductions: 12500, net: 112500, paymentStatus: "Paid" },
  { id: "PS-2026-11002", employeeId: "EMP-1002", employeeName: "Usman Tariq", department: "Finance", period: "November 2026", gross: 96000, deductions: 11200, net: 84800, paymentStatus: "Pending" },
  { id: "PS-2026-11003", employeeId: temporaryHrmsIdentityFor("HR_MANAGER").employeeId, employeeName: temporaryHrmsIdentityFor("HR_MANAGER").fullName, department: temporaryHrmsIdentityFor("HR_MANAGER").departmentName, period: "November 2026", gross: 164000, deductions: 21000, net: 143000, paymentStatus: "Paid" },
  { id: "PS-2026-11004", employeeId: "EMP-1004", employeeName: "Hamza Ali", department: "Electrical Engineering", period: "November 2026", gross: 96000, deductions: 9800, net: 86200, paymentStatus: "Failed" },
  { id: "PS-2026-11005", employeeId: "EMP-1005", employeeName: "Sara Ahmed", department: "Admissions", period: "November 2026", gross: 96000, deductions: 10500, net: 85500, paymentStatus: "Pending" },
  { id: "PS-2026-11006", employeeId: "EMP-1006", employeeName: "Bilal Shah", department: "Computer Science", period: "November 2026", gross: 125000, deductions: 12500, net: 112500, paymentStatus: "Paid" }
];

export const taxRules: TaxRule[] = [
  { id: "TX-01", name: "Income Tax Withholding", jurisdiction: "Pakistan - Federal", rate: 5, threshold: 600000, active: true },
  { id: "TX-02", name: "Provident Fund Contribution", jurisdiction: "Institution Policy", rate: 8, threshold: 0, active: true },
  { id: "TX-03", name: "Staff Welfare Contribution", jurisdiction: "Institution Policy", rate: 0, threshold: 0, active: false }
];
