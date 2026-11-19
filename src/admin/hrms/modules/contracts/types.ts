export type ContractStatus = "Draft" | "Active" | "Expiring Soon" | "Expired" | "Terminated" | "On Hold";
export type ContractType = "Permanent" | "Fixed Term" | "Probation" | "Visiting" | "Part Time" | "Consultancy" | "Temporary";
export type RenewalStatus = "Not Started" | "Under Review" | "Approved" | "Rejected" | "Renewed";
export interface EmploymentContract {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  contractType: ContractType;
  startDate: string;
  endDate: string | null;
  salary: number;
  status: ContractStatus;
  signedDate: string | null;
  documentName: string;
}
export interface ContractTemplate {
  id: string;
  name: string;
  contractType: ContractType;
  version: string;
  updatedAt: string;
  status: "Published" | "Draft" | "Archived";
  description: string;
}
export interface RenewalRequest {
  id: string;
  contractId: string;
  employeeName: string;
  department: string;
  currentEndDate: string;
  proposedEndDate: string;
  requestedOn: string;
  status: RenewalStatus;
  note: string;
}
export interface ServiceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  event: string;
  effectiveDate: string;
  reference: string;
  details: string;
  recordedBy: string;
}
export interface ContractDocument {
  id: string;
  contractId: string;
  employeeName: string;
  name: string;
  category: string;
  uploadedAt: string;
  status: "Verified" | "Pending Review" | "Rejected";
}
