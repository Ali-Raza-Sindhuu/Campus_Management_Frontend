import type {
  FacultyMember,
  Qualification,
  ResearchInterest,
  Publication,
  ResearchProject,
  TeachingAssignment,
  PromotionRecord,
} from "./types";
import { temporaryHrmsIdentityFor } from "@/shared/temporaryHrmsIdentities";
import { TEMPORARY_CSE_ASSISTANT_PROFESSORS } from "@/shared/temporaryCseStaffing";

export const facultyMembers: FacultyMember[] = [
  { id: "FAC-001", employeeId: temporaryHrmsIdentityFor("DEAN").employeeId, name: temporaryHrmsIdentityFor("DEAN").fullName, designation: "Dean, Faculty of Computing & Information Technology", academicRank: "Professor", department: "Computer Science", faculty: temporaryHrmsIdentityFor("DEAN").facultyName ?? "", email: temporaryHrmsIdentityFor("DEAN").email, phone: "", specialization: "Artificial Intelligence", highestQualification: "PhD Computer Science", status: "Active", joiningDate: "2018-08-01", office: "Faculty Office (Temporary Demo)" },
  { id: "FAC-002", employeeId: "EMP-1002", name: "Dr. Sana Malik", designation: "Associate Professor", academicRank: "Associate Professor", department: "Computer Science", faculty: "Faculty of Computing", email: "sana.malik@university.edu", phone: "+92 300 2223344", specialization: "Data Science", highestQualification: "PhD Data Science", status: "Active", joiningDate: "2019-02-11", office: "Block A, Room 208" },
  { id: "FAC-003", employeeId: "EMP-1003", name: "Usman Tariq", designation: "Assistant Professor", academicRank: "Assistant Professor", department: "Computer Science", faculty: "Faculty of Computing", email: "usman.tariq@university.edu", phone: "+92 300 3334455", specialization: "Software Engineering", highestQualification: "MS Software Engineering", status: "Active", joiningDate: "2022-03-01", office: "Block A, Room 211" },
  { id: "FAC-004", employeeId: "EMP-1004", name: "Ayesha Noor", designation: "Lecturer", academicRank: "Lecturer", department: "Computer Science", faculty: "Faculty of Computing", email: "ayesha.noor@university.edu", phone: "+92 300 4445566", specialization: "Human-Computer Interaction", highestQualification: "MS Computer Science", status: "On Leave", joiningDate: "2024-06-01", office: "Block A, Room 215" },
  { id: "FAC-005", employeeId: "EMP-1005", name: "Bilal Hassan", designation: "Lab Coordinator", academicRank: "Instructor", department: "Computer Science", faculty: "Faculty of Computing", email: "bilal.hassan@university.edu", phone: "+92 300 5556677", specialization: "Computer Networks", highestQualification: "BS Information Technology", status: "Active", joiningDate: "2021-01-10", office: "Computing Lab 2" },
  { id: "FAC-006", employeeId: "EMP-1006", name: "Dr. Farah Iqbal", designation: "Dean, Business School", academicRank: "Professor", department: "Business Administration", faculty: "Faculty of Management Sciences", email: "farah.iqbal@university.edu", phone: "+92 300 6667788", specialization: "Strategic Management", highestQualification: "PhD Management", status: "Active", joiningDate: "2017-09-04", office: "Business Block, Room 301" },
  { id: "FAC-007", employeeId: "EMP-1007", name: "Hammad Ali", designation: "Assistant Professor", academicRank: "Assistant Professor", department: "Business Administration", faculty: "Faculty of Management Sciences", email: "hammad.ali@university.edu", phone: "+92 300 7778899", specialization: "Finance", highestQualification: "PhD Finance", status: "Active", joiningDate: "2020-02-17", office: "Business Block, Room 305" },
  { id: "FAC-008", employeeId: "EMP-1011", name: "Dr. Rabia Khan", designation: "Associate Professor", academicRank: "Associate Professor", department: "Electrical Engineering", faculty: "Faculty of Engineering", email: "rabia.khan@university.edu", phone: "+92 300 8889900", specialization: "Power Systems", highestQualification: "PhD Electrical Engineering", status: "Visiting", joiningDate: "2023-09-01", office: "Engineering Block, Room 115" },
  { id: "FAC-009", employeeId: "EMP-1012", name: "Omar Siddiqui", designation: "Lecturer", academicRank: "Lecturer", department: "Mathematics", faculty: "Faculty of Natural Sciences", email: "omar.siddiqui@university.edu", phone: "+92 300 9990011", specialization: "Applied Mathematics", highestQualification: "MS Mathematics", status: "Active", joiningDate: "2022-08-15", office: "Science Block, Room 102" },
  { id: "FAC-010", employeeId: "EMP-1013", name: "Dr. Hira Shah", designation: "Assistant Professor", academicRank: "Assistant Professor", department: "Physics", faculty: "Faculty of Natural Sciences", email: "hira.shah@university.edu", phone: "+92 300 1110022", specialization: "Materials Physics", highestQualification: "PhD Physics", status: "Inactive", joiningDate: "2019-11-01", office: "Science Block, Room 118" },
  { id: "FAC-011", employeeId: temporaryHrmsIdentityFor("DEPARTMENT_HEAD").employeeId, name: temporaryHrmsIdentityFor("DEPARTMENT_HEAD").fullName, designation: temporaryHrmsIdentityFor("DEPARTMENT_HEAD").responsibility, academicRank: "Professor", department: "Computer Science", faculty: temporaryHrmsIdentityFor("DEPARTMENT_HEAD").facultyName ?? "", email: temporaryHrmsIdentityFor("DEPARTMENT_HEAD").email, phone: "", specialization: "", highestQualification: "", status: "Active", joiningDate: "", office: "Computer Science Department (Temporary Demo)" },
  ...TEMPORARY_CSE_ASSISTANT_PROFESSORS.map((employee, index): FacultyMember => ({
    id: `FAC-DEMO-${String(index + 1).padStart(2, "0")}`,
    employeeId: employee.employeeId,
    name: employee.fullName,
    designation: employee.designation,
    academicRank: employee.designation,
    department: employee.departmentName,
    faculty: employee.facultyName,
    email: employee.email,
    phone: "",
    specialization: "Temporary fictional staffing record",
    highestQualification: "",
    status: "Active",
    joiningDate: employee.joiningDate,
    office: "Computer Science Department (Temporary Demo)",
  })),
];

export const qualifications: Qualification[] = [
  { id: "QUA-001", facultyId: "FAC-001", degree: "PhD", field: "Computer Science", institution: "National University of Sciences", country: "Pakistan", year: 2016, grade: "Distinction" },
  { id: "QUA-002", facultyId: "FAC-001", degree: "MS", field: "Computer Science", institution: "University of Lahore", country: "Pakistan", year: 2011, grade: "3.82 CGPA" },
  { id: "QUA-003", facultyId: "FAC-002", degree: "PhD", field: "Data Science", institution: "University of Glasgow", country: "United Kingdom", year: 2018, grade: "Awarded" },
  { id: "QUA-004", facultyId: "FAC-003", degree: "MS", field: "Software Engineering", institution: "COMSATS University", country: "Pakistan", year: 2020, grade: "3.75 CGPA" },
  { id: "QUA-005", facultyId: "FAC-006", degree: "PhD", field: "Management", institution: "University of Manchester", country: "United Kingdom", year: 2014, grade: "Awarded" },
];

export const researchInterests: ResearchInterest[] = [
  { id: "RES-001", facultyId: "FAC-001", area: "Artificial Intelligence", keywords: "Machine Learning, Neural Networks, Responsible AI", category: "AI & Computing" },
  { id: "RES-002", facultyId: "FAC-001", area: "Computer Vision", keywords: "Image Recognition, Deep Learning", category: "AI & Computing" },
  { id: "RES-003", facultyId: "FAC-002", area: "Data Science", keywords: "Big Data, Predictive Analytics, Data Mining", category: "Data & Analytics" },
  { id: "RES-004", facultyId: "FAC-003", area: "Software Architecture", keywords: "Distributed Systems, Cloud Native, Testing", category: "Software Systems" },
  { id: "RES-005", facultyId: "FAC-006", area: "Strategic Management", keywords: "Innovation, Leadership, Organizational Strategy", category: "Management" },
];

export const publications: Publication[] = [
  { id: "PUB-001", facultyId: "FAC-001", title: "Explainable Learning Systems for Decision Support", type: "Journal", journal: "Journal of Applied Computing", year: 2025, doi: "10.1234/jac.2025.001", status: "Published" },
  { id: "PUB-002", facultyId: "FAC-001", title: "Efficient Vision Models for Edge Devices", type: "Conference", journal: "International AI Conference", year: 2024, doi: "10.1234/iaic.2024.041", status: "Published" },
  { id: "PUB-003", facultyId: "FAC-002", title: "Forecasting Student Outcomes with Learning Analytics", type: "Journal", journal: "Education Data Review", year: 2026, doi: "Pending", status: "Accepted" },
  { id: "PUB-004", facultyId: "FAC-003", title: "Testing Strategies for Distributed Applications", type: "Conference", journal: "Software Systems Symposium", year: 2025, doi: "10.1234/sss.2025.088", status: "Under Review" },
];

export const researchProjects: ResearchProject[] = [
  { id: "PRJ-001", facultyId: "FAC-001", title: "Responsible AI for Public Services", role: "Principal Investigator", sponsor: "University Research Fund", startDate: "2025-01-01", endDate: "2026-12-31", budget: 2500000, status: "Ongoing" },
  { id: "PRJ-002", facultyId: "FAC-002", title: "Learning Analytics Pilot", role: "Co-Investigator", sponsor: "Higher Education Research Grant", startDate: "2024-07-01", endDate: "2025-12-31", budget: 1800000, status: "Completed" },
  { id: "PRJ-003", facultyId: "FAC-003", title: "Secure Campus Applications", role: "Researcher", sponsor: "Internal Innovation Fund", startDate: "2026-03-01", endDate: "2027-02-28", budget: 900000, status: "Proposed" },
];

export const teachingAssignments: TeachingAssignment[] = [
  { id: "TAS-001", facultyId: "FAC-001", courseCode: "CS-501", courseTitle: "Advanced Artificial Intelligence", program: "MS Computer Science", semester: "Fall 2026", section: "A", students: 28, weeklyHours: 3, status: "In Progress" },
  { id: "TAS-002", facultyId: "FAC-001", courseCode: "CS-610", courseTitle: "Research Methods", program: "PhD Computer Science", semester: "Fall 2026", section: "A", students: 12, weeklyHours: 2, status: "Assigned" },
  { id: "TAS-003", facultyId: "FAC-002", courseCode: "CS-420", courseTitle: "Data Mining", program: "BS Computer Science", semester: "Fall 2026", section: "B", students: 35, weeklyHours: 3, status: "In Progress" },
  { id: "TAS-004", facultyId: "FAC-002", courseCode: "CS-530", courseTitle: "Big Data Analytics", program: "MS Data Science", semester: "Fall 2026", section: "A", students: 22, weeklyHours: 3, status: "Assigned" },
  { id: "TAS-005", facultyId: "FAC-003", courseCode: "CS-305", courseTitle: "Software Engineering", program: "BS Computer Science", semester: "Fall 2026", section: "A", students: 40, weeklyHours: 3, status: "In Progress" },
  { id: "TAS-006", facultyId: "FAC-003", courseCode: "CS-322", courseTitle: "Web Engineering", program: "BS Computer Science", semester: "Fall 2026", section: "B", students: 32, weeklyHours: 3, status: "Assigned" },
];

export const promotionRecords: PromotionRecord[] = [
  { id: "PRO-001", facultyId: "FAC-001", previousRank: "Associate Professor", newRank: "Professor", effectiveDate: "2021-09-01", reference: "PROM/2021/018", decision: "Approved", remarks: "Promotion approved by the competent authority." },
  { id: "PRO-002", facultyId: "FAC-002", previousRank: "Assistant Professor", newRank: "Associate Professor", effectiveDate: "2023-07-01", reference: "PROM/2023/031", decision: "Approved", remarks: "Promotion following academic review." },
  { id: "PRO-003", facultyId: "FAC-003", previousRank: "Lecturer", newRank: "Assistant Professor", effectiveDate: "2026-12-01", reference: "PROM/2026/014", decision: "Pending", remarks: "Submitted for review by the promotion committee." },
];
