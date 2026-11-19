export type FacultyStatus = "Active" | "On Leave" | "Visiting" | "Inactive";

export type FacultyMember = {
  id: string;
  employeeId: string;
  name: string;
  designation: string;
  academicRank: string;
  department: string;
  faculty: string;
  email: string;
  phone: string;
  specialization: string;
  highestQualification: string;
  status: FacultyStatus;
  joiningDate: string;
  office: string;
};

export type Qualification = {
  id: string;
  facultyId: string;
  degree: string;
  field: string;
  institution: string;
  country: string;
  year: number;
  grade: string;
};

export type ResearchInterest = {
  id: string;
  facultyId: string;
  area: string;
  keywords: string;
  category: string;
};

export type Publication = {
  id: string;
  facultyId: string;
  title: string;
  type: "Journal" | "Conference" | "Book" | "Chapter";
  journal: string;
  year: number;
  doi: string;
  status: "Published" | "Accepted" | "Under Review";
};

export type ResearchProject = {
  id: string;
  facultyId: string;
  title: string;
  role: string;
  sponsor: string;
  startDate: string;
  endDate: string;
  budget: number;
  status: "Ongoing" | "Completed" | "Proposed";
};

export type TeachingAssignment = {
  id: string;
  facultyId: string;
  courseCode: string;
  courseTitle: string;
  program: string;
  semester: string;
  section: string;
  students: number;
  weeklyHours: number;
  status: "Assigned" | "In Progress" | "Completed";
};

export type PromotionRecord = {
  id: string;
  facultyId: string;
  previousRank: string;
  newRank: string;
  effectiveDate: string;
  reference: string;
  decision: "Approved" | "Pending" | "Rejected";
  remarks: string;
};
