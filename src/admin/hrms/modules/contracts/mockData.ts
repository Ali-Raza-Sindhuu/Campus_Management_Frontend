import type { EmploymentContract, ContractTemplate, RenewalRequest, ServiceRecord, ContractDocument } from "./types";
import { temporaryHrmsIdentityFor } from "@/shared/temporaryHrmsIdentities";

export const contracts: EmploymentContract[] = [
  { id: "CON-2026-001", employeeId: "EMP-1001", employeeName: "Ayesha Khan", department: "Computer Science", designation: "Assistant Professor", contractType: "Permanent", startDate: "2022-08-01", endDate: null, salary: 125000, status: "Active", signedDate: "2022-07-25", documentName: "Ayesha-Khan-Employment.pdf" },
  { id: "CON-2026-002", employeeId: "EMP-1002", employeeName: "Usman Tariq", department: "Finance", designation: "Finance Officer", contractType: "Fixed Term", startDate: "2025-01-01", endDate: "2026-12-31", salary: 96000, status: "Expiring Soon", signedDate: "2024-12-20", documentName: "Usman-Tariq-Contract.pdf" },
  { id: "CON-2026-003", employeeId: temporaryHrmsIdentityFor("HR_MANAGER").employeeId, employeeName: temporaryHrmsIdentityFor("HR_MANAGER").fullName, department: temporaryHrmsIdentityFor("HR_MANAGER").departmentName, designation: temporaryHrmsIdentityFor("HR_MANAGER").responsibility, contractType: "Permanent", startDate: "2021-03-15", endDate: null, salary: 164000, status: "Active", signedDate: "2021-03-10", documentName: "Usama-Ahmed-Employment-Demo.pdf" },
  { id: "CON-2026-004", employeeId: "EMP-1004", employeeName: "Hamza Ali", department: "Electrical Engineering", designation: "Lab Engineer", contractType: "Probation", startDate: "2026-09-01", endDate: "2026-11-30", salary: 96000, status: "Expiring Soon", signedDate: "2026-08-28", documentName: "Hamza-Ali-Probation.pdf" },
  { id: "CON-2026-005", employeeId: "EMP-1005", employeeName: "Sara Ahmed", department: "Admissions", designation: "Admission Officer", contractType: "Fixed Term", startDate: "2024-02-01", endDate: "2026-01-31", salary: 85500, status: "Expired", signedDate: "2024-01-25", documentName: "Sara-Ahmed-Contract.pdf" },
  { id: "CON-2026-006", employeeId: "EMP-1006", employeeName: "Bilal Shah", department: "Computer Science", designation: "Lecturer", contractType: "Visiting", startDate: "2026-08-15", endDate: "2027-01-15", salary: 85000, status: "Active", signedDate: "2026-08-10", documentName: "Bilal-Shah-Visiting.pdf" },
  { id: "CON-2026-007", employeeId: "EMP-1007", employeeName: "Maham Raza", department: "Library", designation: "Librarian", contractType: "Part Time", startDate: "2025-06-01", endDate: "2026-05-31", salary: 52000, status: "Terminated", signedDate: "2025-05-27", documentName: "Maham-Raza-Contract.pdf" },
  { id: "CON-2026-008", employeeId: "EMP-1008", employeeName: "Zain Abbas", department: "Finance", designation: "Accounts Assistant", contractType: "Consultancy", startDate: "2026-07-01", endDate: "2026-12-15", salary: 70000, status: "On Hold", signedDate: "2026-06-25", documentName: "Zain-Abbas-Consultancy.pdf" }
];

export const contractTemplates: ContractTemplate[] = [
  { id: "TPL-01", name: "Permanent Faculty Employment", contractType: "Permanent", version: "2.1", updatedAt: "2026-08-10", status: "Published", description: "Standard employment terms for permanent academic staff." },
  { id: "TPL-02", name: "Fixed-Term Staff Contract", contractType: "Fixed Term", version: "1.4", updatedAt: "2026-07-18", status: "Published", description: "Time-bound employment terms with defined start and end dates." },
  { id: "TPL-03", name: "Probation Appointment", contractType: "Probation", version: "1.0", updatedAt: "2026-09-01", status: "Published", description: "Initial probationary appointment and review conditions." },
  { id: "TPL-04", name: "Visiting Faculty Agreement", contractType: "Visiting", version: "1.2", updatedAt: "2026-05-12", status: "Draft", description: "Visiting faculty engagement and teaching conditions." },
  { id: "TPL-05", name: "Consultancy Agreement", contractType: "Consultancy", version: "1.0", updatedAt: "2026-04-20", status: "Archived", description: "Consultancy scope, deliverables, and payment terms." }
];

export const renewalRequests: RenewalRequest[] = [
  { id: "REN-2026-021", contractId: "CON-2026-002", employeeName: "Usman Tariq", department: "Finance", currentEndDate: "2026-12-31", proposedEndDate: "2027-12-31", requestedOn: "2026-11-05", status: "Under Review", note: "Renewal recommended by department head." },
  { id: "REN-2026-022", contractId: "CON-2026-004", employeeName: "Hamza Ali", department: "Electrical Engineering", currentEndDate: "2026-11-30", proposedEndDate: "2027-11-30", requestedOn: "2026-11-10", status: "Not Started", note: "Probation review pending." },
  { id: "REN-2026-019", contractId: "CON-2026-006", employeeName: "Bilal Shah", department: "Computer Science", currentEndDate: "2027-01-15", proposedEndDate: "2027-07-15", requestedOn: "2026-10-20", status: "Approved", note: "Extension approved subject to final signature." }
];

export const serviceRecords: ServiceRecord[] = [
  { id: "SRV-001", employeeId: "EMP-1001", employeeName: "Ayesha Khan", event: "Appointment", effectiveDate: "2022-08-01", reference: "HR/APPT/2022/041", details: "Appointed as Assistant Professor, Computer Science.", recordedBy: "HR Admin" },
  { id: "SRV-002", employeeId: "EMP-1001", employeeName: "Ayesha Khan", event: "Promotion", effectiveDate: "2025-07-01", reference: "HR/PROM/2025/018", details: "Promoted to Assistant Professor Grade II.", recordedBy: "HR Admin" },
  { id: "SRV-003", employeeId: temporaryHrmsIdentityFor("HR_MANAGER").employeeId, employeeName: temporaryHrmsIdentityFor("HR_MANAGER").fullName, event: "Department Transfer", effectiveDate: "2023-02-01", reference: "DEMO-HR/TRF/2023/009", details: "Temporary demo assignment to Central HR.", recordedBy: "HR Admin" },
  { id: "SRV-004", employeeId: "EMP-1004", employeeName: "Hamza Ali", event: "Appointment", effectiveDate: "2026-09-01", reference: "HR/APPT/2026/072", details: "Started probationary appointment as Lab Engineer.", recordedBy: "HR Admin" },
  { id: "SRV-005", employeeId: "EMP-1005", employeeName: "Sara Ahmed", event: "Contract Expiry", effectiveDate: "2026-01-31", reference: "HR/EXP/2026/011", details: "Fixed-term contract reached its end date.", recordedBy: "HR Admin" }
];

export const contractDocuments: ContractDocument[] = [
  { id: "DOC-001", contractId: "CON-2026-001", employeeName: "Ayesha Khan", name: "Ayesha-Khan-Employment.pdf", category: "Signed Contract", uploadedAt: "2022-07-25", status: "Verified" },
  { id: "DOC-002", contractId: "CON-2026-002", employeeName: "Usman Tariq", name: "Usman-Tariq-Contract.pdf", category: "Signed Contract", uploadedAt: "2024-12-20", status: "Verified" },
  { id: "DOC-003", contractId: "CON-2026-004", employeeName: "Hamza Ali", name: "Probation-Review.pdf", category: "Probation Review", uploadedAt: "2026-11-12", status: "Pending Review" },
  { id: "DOC-004", contractId: "CON-2026-006", employeeName: "Bilal Shah", name: "Visiting-Faculty-Agreement.pdf", category: "Signed Contract", uploadedAt: "2026-08-10", status: "Verified" },
  { id: "DOC-005", contractId: "CON-2026-008", employeeName: "Zain Abbas", name: "Consultancy-Addendum.pdf", category: "Addendum", uploadedAt: "2026-07-03", status: "Rejected" }
];
