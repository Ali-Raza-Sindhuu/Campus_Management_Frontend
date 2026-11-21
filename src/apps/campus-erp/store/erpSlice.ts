import { createAction, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { toLegacyProgram } from "./programModel";
import type { ProgramMaster } from "./programModel";

const setActiveAcademicSession = createAction<string>("academicSessions/setActiveAcademicSession");
const upsertProgramMaster = createAction<ProgramMaster>("programMaster/upsertProgramMaster");
const deleteProgramMaster = createAction<{ id: string; code: string }>("programMaster/deleteProgramMaster");
const setGradingPolicy = createAction<{ minAttendance?: number; probationCGPA?: number }>("grading/setGradingPolicy");
const saveFacultyWithDepts = createAction<{ faculty: { id: string }; deptCodes: string[] }>("org/saveFacultyWithDepts");

export type Program = { code: string; title: string; dept: string; faculty: string; hecCode: string; level: string; credits: number; semesters: number; eligibility: string; minPct: number; shifts: string[]; seats: number };
export type Course = { code: string; title: string; theory: number; lab: number; type: string; prereqs: string[]; coreqs: string[]; minCredits?: number };
export const CATEGORIES = ["Core", "Major Elective", "General Education", "Supporting"];
export type Calendar = { admissionsOpen: string; classesCommence: string; addDropDeadline: string; midtermWeek: string; finalExams: string };
export type Role = "Super Admin" | "Academic Manager" | "Academic Officer" | "Faculty Dean" | "Department Head" | "Admission Counselor" | "Finance Officer" | "Faculty";
export const crHrs = (c: Course) => c.theory + c.lab;
export const FACULTIES = ["Faculty of Information Technology", "Faculty of Management Sciences"];

const FSSH = "Faculty of Social Sciences & Humanities";
const P = (code: string, title: string, dept: string, faculty: string, credits: number, seats: number, o: Partial<Program> = {}): Program =>
  ({ code, title, dept, faculty, hecCode: `HEC-${code}-01`, level: "BS 4-Year", credits, semesters: 8, eligibility: "50% in HSSC Pre-Eng / ICS", minPct: 50, shifts: ["Morning", "Evening"], seats, ...o });
const MS = (o: Partial<Program> = {}): Partial<Program> => ({ level: "MS/MPhil", semesters: 4, eligibility: "16 years education in a related field, min 2.50 CGPA", minPct: 50, shifts: ["Evening", "Weekend"], ...o });
const CAT: Record<string, string> = { C: "Core", E: "Major Elective", G: "General Education", S: "Supporting" };
// code|title|theory|lab|category|prerequisites|corequisites|min earned credit hours
const row = (r: string): Course => { const [code, title, t, l, k, pre, co, min] = r.split("|"); return { code, title, theory: +t, lab: +l, type: CAT[k], prereqs: pre ? pre.split(",") : [], coreqs: co ? co.split(",") : [], minCredits: min ? +min : undefined }; };
const COURSE_ROWS = `CS-101|Programming Fundamentals|3|1|C
CS-102|Object Oriented Programming|3|1|C|CS-101
CS-103|Computer Organization & Assembly Language|3|1|C
CS-201|Data Structures & Algorithms|3|1|C|CS-102
CS-202|Database Systems|3|1|C|CS-102
CS-203|Digital Logic Design|3|1|C
CS-204|Software Engineering|3|0|C|CS-102
CS-205|Theory of Automata|3|0|C|MT-102
CS-301|Operating Systems|3|1|C|CS-201
CS-302|Computer Networks|3|1|C|CS-201
CS-303|Analysis of Algorithms|3|0|C|CS-201
CS-304|Web Engineering|2|1|C|CS-202
CS-305|Artificial Intelligence|3|1|C|CS-201
CS-306|Human Computer Interaction|3|0|E
CS-401|Compiler Construction|3|0|E|CS-205
CS-402|Information Security|3|0|E|CS-302
CS-403|Machine Learning|3|1|E|CS-305
CS-404|Mobile Application Development|2|1|E|CS-304
CS-410|Network Security|2|0|E|CS-302|CS-410L
CS-410L|Network Security Lab|0|1|E|CS-302|CS-410
CS-498|Final Year Project I|0|3|C|||90
CS-499|Final Year Project II|0|3|C|CS-498||90
SE-201|Software Requirements Engineering|3|0|C|CS-204
SE-301|Software Design & Architecture|3|0|C|SE-201
SE-302|Software Quality Assurance|3|0|C|CS-204
SE-401|Software Project Management|3|0|E|SE-301
AI-302|Natural Language Processing|3|0|E|CS-305
AI-303|Computer Vision|3|0|E|CS-305
AI-401|Deep Learning|3|0|E|CS-403
MT-101|Calculus & Analytical Geometry|3|0|G
MT-102|Discrete Structures|3|0|C|MT-101
MT-201|Linear Algebra|3|0|G|MT-101
MT-202|Probability & Statistics|3|0|S|MT-101
MT-203|Numerical Computing|3|0|S|MT-201
MT-301|Differential Equations|3|0|S|MT-101
MG-101|Principles of Management|3|0|C
MG-201|Organizational Behavior|3|0|C|MG-101
MG-202|Marketing Management|3|0|C|MG-101
MG-301|Human Resource Management|3|0|C|MG-201
MG-401|Strategic Management|3|0|C|MG-301
MG-499|Business Capstone Project|0|3|C|MG-401||90
AC-101|Financial Accounting|3|0|C
AC-102|Cost Accounting|3|0|C|AC-101
AC-201|Corporate Finance|3|0|C|AC-101
AC-301|Auditing|3|0|E|AC-102
EN-101|English Composition|3|0|G
EN-102|Communication Skills|3|0|G|EN-101
EN-201|Technical Report Writing|3|0|G|EN-102
IS-101|Islamic Studies|2|0|G
PK-101|Pakistan Studies|2|0|G
PH-101|Applied Physics|3|0|S||PH-101L
PH-101L|Applied Physics Lab|0|1|S||PH-101
EE-101|Basic Electronics|3|0|S||EE-101L
EE-101L|Basic Electronics Lab|0|1|S||EE-101`;

export const DEFAULT_PROGRAMS: Program[] = [
    P("BSCS", "BS Computer Science", "CS", FACULTIES[0], 133, 120), P("BSSE", "BS Software Engineering", "SE", FACULTIES[0], 135, 80),
    P("BSAI", "BS Artificial Intelligence", "AI", FACULTIES[0], 134, 60, { minPct: 60, eligibility: "60% in HSSC Pre-Eng / ICS with Mathematics" }),
    P("BSIT", "BS Information Technology", "IT", FACULTIES[0], 132, 100),
    P("BBA", "BBA", "BA", FACULTIES[1], 130, 100, { eligibility: "50% in HSSC (any group)", shifts: ["Morning", "Evening", "Weekend"] }),
    P("BSAF", "BS Accounting & Finance", "AF", FACULTIES[1], 132, 80, { eligibility: "50% in HSSC Commerce / ICS" }),
    P("BSENG", "BS English", "ENG", FSSH, 130, 60, { minPct: 45, eligibility: "45% in HSSC (any group)" }),
    P("MSDS", "MS Data Science", "CS", FACULTIES[0], 30, 30, MS()), P("MSCS", "MS Computer Science", "CS", FACULTIES[0], 30, 30, MS()),
    P("MBA", "MBA", "BA", FACULTIES[1], 60, 40, MS({ eligibility: "16 years education (BBA / BCom / BS), min 2.50 CGPA" })),
];

const initial = {
  session: "Fall 2026", campus: "Main Campus - Lahore", role: "Super Admin" as Role,
  programs: DEFAULT_PROGRAMS,
  courses: COURSE_ROWS.split("\n").map(row),
  // programCode -> semester -> course codes
  scheme: {
    BSCS: { 1: ["CS-101", "MT-101", "EN-101", "IS-101"], 2: ["CS-102", "MT-102"], 3: ["CS-201", "CS-202", "MT-201"] },
    BBA: { 1: ["MG-101", "EN-101", "IS-101"] },
  } as Record<string, Record<number, string[]>>,
  calendar: { admissionsOpen: "2026-07-01", classesCommence: "2026-09-07", addDropDeadline: "2026-09-21", midtermWeek: "2026-10-26", finalExams: "2026-12-14" } as Calendar,
  policy: { minAttendance: 75, probationCGPA: 2.0 },
};

const upsert = <T extends { code: string }>(list: T[], x: T) => {
  const i = list.findIndex((o) => o.code === x.code);
  i >= 0 ? (list[i] = x) : list.push(x);
};

const erpSlice = createSlice({
  name: "erp", initialState: initial,
  reducers: {
    upsertProgram: (s, a: PayloadAction<Program>) => upsert(s.programs, a.payload),
    deleteProgram: (s, a: PayloadAction<string>) => { s.programs = s.programs.filter((p) => p.code !== a.payload); delete s.scheme[a.payload]; },
    upsertCourse: (s, a: PayloadAction<Course>) => upsert(s.courses, a.payload),
    replaceCourses: (s, a: PayloadAction<Course[]>) => { s.courses = a.payload; },
    deleteCourse: (s, a: PayloadAction<string>) => { s.courses = s.courses.filter((c) => c.code !== a.payload); },
    assignCourse: (s, a: PayloadAction<{ prog: string; sem: number; code: string }>) => {
      const { prog, sem, code } = a.payload;
      const program = s.programs.find((item) => item.code === prog);
      const courseExists = s.courses.some((item) => item.code === code);
      if (!program || !courseExists || !Number.isInteger(sem) || sem < 1 || sem > program.semesters) return;
      const programPlan = (s.scheme[prog] ??= {});
      const semesterCourses = (programPlan[sem] ??= []);
      if (Object.values(programPlan).some((codes) => codes.includes(code))) return;
      semesterCourses.push(code);
    },
    unassignCourse: (s, a: PayloadAction<{ prog: string; sem: number; code: string }>) => {
      const { prog, sem, code } = a.payload;
      const semesterCourses = s.scheme[prog]?.[sem];
      if (!semesterCourses) return;
      s.scheme[prog][sem] = semesterCourses.filter((courseCode) => courseCode !== code);
      if (s.scheme[prog][sem].length === 0) delete s.scheme[prog][sem];
    },
    setCalendar: (s, a: PayloadAction<Partial<Calendar>>) => { Object.assign(s.calendar, a.payload); },
    setPolicy: (s, a: PayloadAction<Partial<typeof initial.policy>>) => { Object.assign(s.policy, a.payload); },
    setRole: (s, a: PayloadAction<Role>) => { s.role = a.payload; },
  },
  extraReducers: (builder) => {
    builder.addCase(setActiveAcademicSession, (state, action) => {
      const [season, year] = action.payload.split("-");
      state.session = `${season} ${year}`;
    });
    builder.addCase(upsertProgramMaster, (state, action) => {
      const legacy = toLegacyProgram(action.payload);
      upsert(state.programs, legacy);
    });
    builder.addCase(deleteProgramMaster, (state, action) => {
      state.programs = state.programs.filter((program) => program.code !== action.payload.code);
      delete state.scheme[action.payload.code];
    });
    builder.addCase(setGradingPolicy, (state, action) => {
      if (action.payload.minAttendance !== undefined) state.policy.minAttendance = action.payload.minAttendance;
      if (action.payload.probationCGPA !== undefined) state.policy.probationCGPA = action.payload.probationCGPA;
    });
    builder.addCase(saveFacultyWithDepts, (state, action) => {
      const assignedDepartments = new Set(action.payload.deptCodes);
      state.programs.forEach((program) => {
        if (assignedDepartments.has(program.dept)) program.faculty = action.payload.faculty.id;
        else if (program.faculty === action.payload.faculty.id) program.faculty = "";
      });
    });
  },
});
export const { upsertProgram, deleteProgram, upsertCourse, replaceCourses, deleteCourse, assignCourse, unassignCourse, setCalendar, setPolicy, setRole } = erpSlice.actions;
export default erpSlice.reducer;
