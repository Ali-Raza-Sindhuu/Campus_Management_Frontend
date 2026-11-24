import type { PerformanceCycle, PerformanceReview, Goal, Competency, Feedback, DevelopmentPlan } from "./types";
import { temporaryHrmsIdentityFor } from "@/shared/temporaryHrmsIdentities";

export const cycles: PerformanceCycle[] = [
  { id: "PC-2026-ANNUAL", name: "2026 Annual Performance Review", startDate: "2026-01-01", endDate: "2026-12-31", dueDate: "2026-12-15", status: "Active", participants: 248, completed: 126 },
  { id: "PC-2026-MID", name: "2026 Mid-Year Review", startDate: "2026-01-01", endDate: "2026-06-30", dueDate: "2026-07-15", status: "Closed", participants: 241, completed: 238 },
  { id: "PC-2025-ANNUAL", name: "2025 Annual Performance Review", startDate: "2025-01-01", endDate: "2025-12-31", dueDate: "2025-12-15", status: "Closed", participants: 232, completed: 232 }
];

export const reviews: PerformanceReview[] = [
  { id: "REV-2601", employeeId: "EMP-1001", employeeName: "Ayesha Khan", department: "Computer Science", designation: "Assistant Professor", manager: "Dr. Imran Shah", cycleId: "PC-2026-ANNUAL", status: "Manager Review", selfRating: 4, managerRating: null, dueDate: "2026-12-15", lastUpdated: "2026-11-12" },
  { id: "REV-2602", employeeId: "EMP-1002", employeeName: "Usman Tariq", department: "Finance", designation: "Finance Officer", manager: temporaryHrmsIdentityFor("HR_MANAGER").fullName, cycleId: "PC-2026-ANNUAL", status: "Self Assessment", selfRating: 3, managerRating: null, dueDate: "2026-12-15", lastUpdated: "2026-11-10" },
  { id: "REV-2603", employeeId: temporaryHrmsIdentityFor("HR_MANAGER").employeeId, employeeName: temporaryHrmsIdentityFor("HR_MANAGER").fullName, department: temporaryHrmsIdentityFor("HR_MANAGER").departmentName, designation: temporaryHrmsIdentityFor("HR_MANAGER").responsibility, manager: "Registrar Office", cycleId: "PC-2026-ANNUAL", status: "Completed", selfRating: 5, managerRating: 4, dueDate: "2026-12-15", lastUpdated: "2026-11-08" },
  { id: "REV-2604", employeeId: "EMP-1004", employeeName: "Hamza Ali", department: "Electrical Engineering", designation: "Lab Engineer", manager: "Prof. Sara Noor", cycleId: "PC-2026-ANNUAL", status: "Draft", selfRating: null, managerRating: null, dueDate: "2026-12-15", lastUpdated: "2026-11-02" },
  { id: "REV-2605", employeeId: "EMP-1005", employeeName: "Sara Ahmed", department: "Admissions", designation: "Admission Officer", manager: "Nadia Saleem", cycleId: "PC-2026-ANNUAL", status: "Completed", selfRating: 4, managerRating: 4, dueDate: "2026-12-15", lastUpdated: "2026-11-11" },
  { id: "REV-2606", employeeId: "EMP-1006", employeeName: "Bilal Shah", department: "Computer Science", designation: "Lecturer", manager: "Dr. Imran Shah", cycleId: "PC-2026-ANNUAL", status: "Overdue", selfRating: null, managerRating: null, dueDate: "2026-11-10", lastUpdated: "2026-10-20" },
  { id: "REV-2607", employeeId: "EMP-1007", employeeName: "Maham Raza", department: "Library", designation: "Librarian", manager: "Farah Noor", cycleId: "PC-2026-ANNUAL", status: "Calibration", selfRating: 4, managerRating: 3, dueDate: "2026-12-15", lastUpdated: "2026-11-13" }
];

export const goals: Goal[] = [
  { id: "GOAL-01", employeeId: "EMP-1001", employeeName: "Ayesha Khan", title: "Publish two peer-reviewed papers", category: "Research", target: "2 publications", progress: 75, status: "In Progress", dueDate: "2026-12-20" },
  { id: "GOAL-02", employeeId: "EMP-1001", employeeName: "Ayesha Khan", title: "Revise undergraduate course material", category: "Teaching", target: "4 courses updated", progress: 100, status: "Completed", dueDate: "2026-10-30" },
  { id: "GOAL-03", employeeId: "EMP-1002", employeeName: "Usman Tariq", title: "Reduce monthly reconciliation time", category: "Operational", target: "20% reduction", progress: 45, status: "At Risk", dueDate: "2026-12-15" },
  { id: "GOAL-04", employeeId: temporaryHrmsIdentityFor("HR_MANAGER").employeeId, employeeName: temporaryHrmsIdentityFor("HR_MANAGER").fullName, title: "Digitize employee file records", category: "Process Improvement", target: "100% active files", progress: 60, status: "In Progress", dueDate: "2026-12-31" },
  { id: "GOAL-05", employeeId: "EMP-1004", employeeName: "Hamza Ali", title: "Complete laboratory safety audit", category: "Compliance", target: "All assigned labs", progress: 20, status: "At Risk", dueDate: "2026-11-30" },
  { id: "GOAL-06", employeeId: "EMP-1005", employeeName: "Sara Ahmed", title: "Improve application response time", category: "Service", target: "Under 2 working days", progress: 90, status: "In Progress", dueDate: "2026-12-10" }
];

export const competencies: Competency[] = [
  { id: "CMP-01", name: "Communication", category: "Core", description: "Communicates clearly with colleagues, students, and stakeholders.", weight: 15 },
  { id: "CMP-02", name: "Teamwork & Collaboration", category: "Core", description: "Works constructively across teams and departments.", weight: 15 },
  { id: "CMP-03", name: "Accountability", category: "Core", description: "Takes ownership and follows through on commitments.", weight: 20 },
  { id: "CMP-04", name: "Role Expertise", category: "Functional", description: "Applies the technical knowledge required for the role.", weight: 25 },
  { id: "CMP-05", name: "Planning & Organization", category: "Functional", description: "Prioritizes tasks and manages time effectively.", weight: 15 },
  { id: "CMP-06", name: "Leadership", category: "Leadership", description: "Guides others and supports sound decisions.", weight: 10 }
];

export const feedback: Feedback[] = [
  { id: "FDB-01", from: "Dr. Imran Shah", to: "Ayesha Khan", relationship: "Manager", date: "2026-11-05", visibility: "Shared", strengths: "Strong classroom engagement and research initiative.", improvement: "Share research progress with the department more regularly." },
  { id: "FDB-02", from: "Colleague A", to: "Ayesha Khan", relationship: "Peer", date: "2026-11-07", visibility: "Confidential", strengths: "Collaborative and helpful with course coordination.", improvement: "Could delegate routine coordination tasks." },
  { id: "FDB-03", from: temporaryHrmsIdentityFor("HR_MANAGER").fullName, to: "Usman Tariq", relationship: "Manager", date: "2026-11-09", visibility: "Shared", strengths: "Reliable financial reporting.", improvement: "Improve documentation of exception handling." },
  { id: "FDB-04", from: "Sara Ahmed", to: temporaryHrmsIdentityFor("HR_MANAGER").fullName, relationship: "Direct Report", date: "2026-11-11", visibility: "Shared", strengths: "Provides clear direction and timely support.", improvement: "More regular one-to-one check-ins would help." }
];

export const developmentPlans: DevelopmentPlan[] = [
  { id: "DEV-01", employeeId: "EMP-1001", employeeName: "Ayesha Khan", objective: "Strengthen research supervision", activity: "Complete research supervision workshop", owner: "Employee", targetDate: "2027-02-28", status: "In Progress" },
  { id: "DEV-02", employeeId: "EMP-1002", employeeName: "Usman Tariq", objective: "Improve advanced spreadsheet and reporting skills", activity: "Attend advanced Excel and Power BI training", owner: "Employee", targetDate: "2027-01-31", status: "Planned" },
  { id: "DEV-03", employeeId: "EMP-1004", employeeName: "Hamza Ali", objective: "Strengthen lab safety practice", activity: "Complete certified lab safety course", owner: "Department Head", targetDate: "2026-12-20", status: "Planned" },
  { id: "DEV-04", employeeId: "EMP-1005", employeeName: "Sara Ahmed", objective: "Develop service process leadership", activity: "Lead an admissions process improvement sprint", owner: "Employee", targetDate: "2026-10-31", status: "Completed" }
];
