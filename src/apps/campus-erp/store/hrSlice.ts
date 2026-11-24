import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { TEMPORARY_HRMS_IDENTITIES, temporaryHrmsIdentityFor } from "@/shared/temporaryHrmsIdentities";
import { TEMPORARY_CSE_ASSISTANT_PROFESSORS } from "@/shared/temporaryCseStaffing";

type Base = { id: string; name: string; kind: "Faculty" | "Staff"; designation: string; dept: string; qualification: string; email: string; maxLoad: number; recruitmentRole?: string; isTemporaryDemo?: boolean };
export type Extras = {
  empId: string; fatherName: string; cnic: string; cnicExpiry: string; dob: string; gender: string; marital: string; blood: string; domicile: string;
  mobile: string; personalEmail: string; address: string; permAddress: string; emergencyName: string; emergencyRelation: string; emergencyMobile: string;
  employmentType: string; joiningDate: string; probationEnd: string; contractEnd: string; reportsTo: string; payScale: string;
  specialization: string; institution: string; passYear: number; hec: string; status: string; supervisor: boolean; publications: number; researchAreas: string;
};
export type Person = Base & Partial<Extras>; // older screens only know the Base fields
export type Employee = Base & Extras;
export const EMPTY: Extras = {
  empId: "", fatherName: "", cnic: "", cnicExpiry: "", dob: "", gender: "Male", marital: "Single", blood: "O+", domicile: "Punjab", mobile: "", personalEmail: "", address: "", permAddress: "",
  emergencyName: "", emergencyRelation: "Father", emergencyMobile: "", employmentType: "Permanent / Regular", joiningDate: "", probationEnd: "", contractEnd: "", reportsTo: "", payScale: "TTS",
  specialization: "", institution: "", passYear: 2015, hec: "Attested", status: "Active", supervisor: false, publications: 0, researchAreas: "",
};
export const full = (p: Person): Employee => ({ ...EMPTY, ...p, empId: p.empId || p.id });

export const LOAD: Record<string, number> = { Professor: 9, "Associate Professor": 12, "Assistant Professor": 12, Lecturer: 15, "Visiting Faculty": 6 };
export const FACULTY_DESIGNATIONS = Object.keys(LOAD);
export const STAFF_DESIGNATIONS = ["Admission Counselor", "Admission Officer", "Accounts Officer", "Librarian", "Lab Engineer", "Exam Coordinator", "HR Officer", "Admin Officer", "IT Support"];
export const DESIGNATIONS = [...FACULTY_DESIGNATIONS, ...STAFF_DESIGNATIONS];
export const OFFICES = ["Admissions Office", "Registrar Office", "Accounts & Finance Office", "Examination Cell", "Library", "IT Services", "HR Office", "Student Affairs"];
export const EMP_TYPES = ["Permanent / Regular", "Contract", "Visiting"], PAY_SCALES = ["TTS", "MTS", "Fixed Pay"], STATUSES = ["Active", "On Leave", "Resigned", "Terminated"];
export const OFFICIAL_DOMAIN = "campus.edu.pk";
export const kindOf = (d: string): Person["kind"] => (d in LOAD ? "Faculty" : "Staff");
export const nextEmpId = (people: Person[], year: string) =>
  `EMP-${year}-${Math.max(100, ...people.map((p) => +(p.empId ?? "").split("-")[2] || 0)) + 1}`;

// id|name|designation|department|qualification|specialization|type|joined|status|extras (key=value;...)
const ROWS = `F2|Dr. Sadia Anwar|Associate Professor|Department of Software Engineering|PhD|Requirements Engineering|Permanent / Regular|2015-09-01|Active|
F3|Mr. Kamran Butt|Lecturer|Department of Computer Science|MS/MPhil|Web Technologies|Permanent / Regular|2019-02-11|Active|
F4|Ms. Hina Farooq|Lecturer|Department of Business Administration|MS/MPhil|Marketing|Permanent / Regular|2020-01-20|Active|
F5|Dr. Zubair Hussain|Assistant Professor|Department of Business Administration|PhD|Strategic Management|Permanent / Regular|2018-09-03|Active|
E102|Dr. Ayesha Tariq|Associate Professor|Department of Computer Science|PhD|Information Security|Permanent / Regular|2014-08-18|Active|
E103|Mr. Bilal Ahmed|Lecturer|Department of Computer Science|MS/MPhil|Programming and Algorithms|Permanent / Regular|2021-03-08|Active|
E104|Dr. Naveed Akhtar|Professor|Department of Information Technology|PhD|Computer Networks|Permanent / Regular|2011-01-17|Active|
E105|Dr. Mehwish Raza|Associate Professor|Department of Accounting & Finance|PhD|Corporate Finance|Permanent / Regular|2016-02-10|Active|
E106|Dr. Saima Kausar|Professor|Department of English|PhD|Applied Linguistics|Permanent / Regular|2013-07-22|Active|
E107|Dr. Abdul Rehman|Associate Professor|Department of Mathematics|PhD|Numerical Analysis|Permanent / Regular|2015-01-12|Active|
E108|Dr. Hira Batool|Assistant Professor|Department of Psychology|PhD|Clinical Psychology|Permanent / Regular|2019-09-02|Active|
E109|Mr. Faisal Mehmood|Assistant Professor|Department of Software Engineering|MS/MPhil|Software Testing|Contract|2024-02-01|Active|contractEnd=2026-12-31
E110|Ms. Mariam Javed|Lecturer|Department of Artificial Intelligence|MS/MPhil|Computer Vision|Contract|2025-09-01|Active|contractEnd=2027-02-28;hec=Pending
E111|Mr. Asad Ullah|Visiting Faculty|Department of Mathematics|MS/MPhil|Statistics|Visiting|2026-09-01|Active|contractEnd=2026-12-31
E112|Ms. Nida Farhan|Lecturer|Department of English|MS/MPhil|TESOL|Permanent / Regular|2022-08-29|On Leave|
E113|Mr. Rizwan Ahmad|Lecturer|Department of Accounting & Finance|MS/MPhil|Auditing|Permanent / Regular|2026-07-01|Active|probationEnd=2026-12-31;hec=Pending
S1|Mr. Tahir Mehmood|Admin Officer|Registrar Office|BS/Masters||Permanent / Regular|2014-03-10|Active|
S2|Ms. Rabia Saleem|Accounts Officer|Accounts & Finance Office|BS/Masters||Permanent / Regular|2016-10-03|Active|
E114|Ms. Sana Malik|Admission Counselor|Admissions Office|BS/Masters||Permanent / Regular|2019-06-03|Active|
E115|Mr. Hamza Tariq|Admission Officer|Admissions Office|BS/Masters||Permanent / Regular|2023-01-16|Active|
E116|Mr. Usman Raza|Accounts Officer|Accounts & Finance Office|BS/Masters||Permanent / Regular|2017-11-06|Active|
E117|Mr. Adeel Khan|Librarian|Library|MS/MPhil|Library Science|Permanent / Regular|2016-04-18|Active|
E118|Mr. Shahid Mahmood|Lab Engineer|Department of Computer Science|BS/Masters||Permanent / Regular|2018-02-12|Active|
E119|Ms. Farah Naz|Exam Coordinator|Examination Cell|BS/Masters||Permanent / Regular|2018-10-01|Active|
E120|Mr. Waqas Iqbal|IT Support|IT Services|BS/Masters||Contract|2025-05-09|Active|contractEnd=2027-05-08
E121|Ms. Saira Bano|HR Officer|HR Office|BS/Masters||Permanent / Regular|2020-08-24|Active|`;

const FEMALE = new Set(["Sadia", "Ayesha", "Mehwish", "Saima", "Hira", "Hina", "Mariam", "Nida", "Sana", "Farah", "Saira", "Rabia"]);
const DADS = ["Muhammad", "Abdul", "Ghulam", "Tariq", "Javed", "Nasir", "Iqbal", "Rashid"], AREAS = ["Johar Town", "Model Town", "Gulberg III", "DHA Phase 5", "Wapda Town", "Bahria Town", "Valencia Town", "Samanabad"];
const INST = ["University of the Punjab", "LUMS", "NUST", "UET Lahore", "COMSATS University", "GC University Lahore", "FAST-NUCES", "Quaid-i-Azam University"];
const AGE: Record<string, number> = { Professor: 54, "Associate Professor": 46, "Assistant Professor": 40, Lecturer: 33, "Visiting Faculty": 38 };
const rank = (p: Person) => (p.designation === "Professor" ? 0 : p.designation === "Associate Professor" ? 1 : 2);
const digits = (i: number, n: number) => String((i * 7919 + 1234567) % 10 ** n).padStart(n, "0");

const seed = (r: string, i: number): Person => {
  const [id, name, designation, dept, qualification, specialization, employmentType, joiningDate, status, extra = ""] = r.split("|");
  const ex = Object.fromEntries(extra.split(";").filter(Boolean).map((s) => s.split("="))) as Record<string, string>;
  const [first, last] = [name.replace(/^(Dr|Mr|Ms)\.\s*/, "").split(" ")[0], name.split(" ").slice(-1)[0]];
  const age = (AGE[designation] ?? 36) + (i % 7), kind = kindOf(designation), senior = kind === "Faculty" && qualification === "PhD" && rank({ designation } as Person) < 2;
  const mobile = (k: number) => `03${[0, 1, 2, 3, 4][(i + k) % 5]}${(i + k) % 10}-${digits(i + k, 7)}`, area = `${AREAS[i % 8]}, Lahore`;
  return {
    id, empId: `EMP-${joiningDate.slice(0, 4)}-${101 + i}`, name, kind, designation, dept, qualification, maxLoad: LOAD[designation] ?? 0,
    email: `${first}.${last}@${OFFICIAL_DOMAIN}`.toLowerCase(), fatherName: `${DADS[i % 8]} ${last}`, cnic: `${["35202", "35201", "35200", "36302", "33100"][i % 5]}-${digits(i, 7)}-${(i % 9) + 1}`,
    cnicExpiry: `${2027 + (i % 6)}-0${(i % 9) + 1}-15`, dob: `${2026 - age}-0${(i % 9) + 1}-${10 + (i % 18)}`, gender: name.startsWith("Ms.") || FEMALE.has(first) ? "Female" : "Male",
    marital: age > 30 ? "Married" : "Single", blood: ["A+", "B+", "O+", "AB+", "A-", "B-", "O-", "AB-"][i % 8], domicile: i % 11 === 5 ? "Khyber Pakhtunkhwa" : "Punjab",
    mobile: mobile(0), personalEmail: `${first}${last}${i}@gmail.com`.toLowerCase(), address: `House ${10 + i * 3}, ${area}`, permAddress: `House ${10 + i * 3}, ${area}`,
    emergencyName: `${DADS[(i + 3) % 8]} ${last}`, emergencyRelation: age > 30 ? "Spouse" : "Father", emergencyMobile: mobile(4), employmentType, joiningDate,
    probationEnd: ex.probationEnd ?? "", contractEnd: ex.contractEnd ?? "", reportsTo: "", payScale: employmentType === "Permanent / Regular" ? (kind === "Faculty" ? "TTS" : "MTS") : "Fixed Pay",
    specialization, institution: INST[i % 8], passYear: 2026 - age + (qualification === "PhD" ? 31 : qualification === "MS/MPhil" ? 26 : 23), hec: ex.hec ?? "Attested", status,
    supervisor: senior, publications: kind === "Faculty" ? [40, 22, 9, 3, 1][Math.min(4, rank({ designation } as Person) + (designation === "Visiting Faculty" ? 2 : 0) + (rank({ designation } as Person) === 2 && designation !== "Assistant Professor" ? 1 : 0))] + (i % 5) : 0,
    researchAreas: specialization,
  };
};
const seeded = ROWS.split("\n").map(seed);
const temporaryPeople: Person[] = TEMPORARY_HRMS_IDENTITIES.map((identity) => ({
  id: identity.employeeId,
  name: identity.fullName,
  kind: identity.roleName === "HR_MANAGER" ? "Staff" : "Faculty",
  designation: identity.designation,
  dept: identity.roleName === "DEPARTMENT_HEAD" ? "Department of Computer Science" : identity.departmentName,
  qualification: "",
  email: identity.email,
  maxLoad: identity.roleName === "HR_MANAGER" ? 0 : LOAD.Professor,
  empId: identity.employeeId,
  employmentType: "Temporary Demo",
  status: "Active",
  supervisor: identity.roleName !== "HR_MANAGER",
  recruitmentRole: identity.roleName,
  isTemporaryDemo: true,
}));
const temporaryCseFaculty: Person[] = TEMPORARY_CSE_ASSISTANT_PROFESSORS.map((employee) => ({
  id: employee.employeeId,
  empId: employee.employeeId,
  name: employee.fullName,
  kind: "Faculty",
  designation: employee.designation,
  dept: "Department of Computer Science",
  qualification: "",
  email: employee.email,
  maxLoad: LOAD[employee.designation] ?? 0,
  employmentType: "Permanent / Regular",
  joiningDate: employee.joiningDate,
  status: "Active",
  specialization: "Temporary fictional staffing record",
  supervisor: false,
  recruitmentRole: employee.designation,
  isTemporaryDemo: true,
}));
const allPeople = [...seeded, ...temporaryPeople, ...temporaryCseFaculty];
const temporaryHeadId = temporaryHrmsIdentityFor("DEPARTMENT_HEAD").employeeId;
const temporaryDeanId = temporaryHrmsIdentityFor("DEAN").employeeId;
const temporaryHrManagerId = temporaryHrmsIdentityFor("HR_MANAGER").employeeId;
const people = allPeople.map((p) => ({
  ...p,
  reportsTo: p.id === "S1" || p.id === temporaryHrManagerId ? ""
    : p.id === temporaryHeadId ? temporaryDeanId
      : p.kind === "Staff" ? "S1"
        : allPeople.find((q) => q.dept === p.dept && q.id !== p.id && q.kind === "Faculty" && rank(q) < rank(p))?.id ?? "",
}));
const canonicalTemporaryPeople = people.filter((person) => person.isTemporaryDemo);

export function reconcileTemporaryHrPeople(state: { people?: Person[]; assign?: Record<string, string> }) {
  const legacyIds: Record<string, string> = {
    F1: temporaryDeanId,
    E101: temporaryHeadId,
  };
  const currentPeople = (state.people ?? []).filter((person) => !(person.id in legacyIds));
  const reconciledPeople = new Map(currentPeople.map((person) => [person.id, person]));
  for (const person of canonicalTemporaryPeople) reconciledPeople.set(person.id, person);
  const assign = Object.fromEntries(Object.entries(state.assign ?? {}).map(([key, personId]) => [key, legacyIds[personId] ?? personId]));
  return { ...state, people: [...reconciledPeople.values()], assign };
}

const slice = createSlice({
  name: "hr",
  initialState: { people: people as Person[], assign: {} as Record<string, string> }, // assign: "CS-101|A" -> person id
  reducers: {
    upsertPerson: (s, a: PayloadAction<Person>) => {
      const i = s.people.findIndex((p) => p.id === a.payload.id);
      i >= 0 ? (s.people[i] = { ...s.people[i], ...a.payload }) : s.people.push(a.payload);
    },
    deletePerson: (s, a: PayloadAction<string>) => { s.people = s.people.filter((p) => p.id !== a.payload); },
    assignOffering: (s, a: PayloadAction<{ key: string; id: string | null }>) => {
      if (a.payload.id) s.assign[a.payload.key] = a.payload.id; else delete s.assign[a.payload.key];
    },
  },
});
export const { upsertPerson, deletePerson, assignOffering } = slice.actions;
export default slice.reducer;
