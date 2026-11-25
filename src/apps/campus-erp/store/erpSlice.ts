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

const initial = {
  session: "", campus: "", role: "Faculty" as Role,
  programs: [] as Program[],
  courses: [] as Course[],
  scheme: {} as Record<string, Record<number, string[]>>,
  calendar: { admissionsOpen: "", classesCommence: "", addDropDeadline: "", midtermWeek: "", finalExams: "" } as Calendar,
  policy: { minAttendance: 0, probationCGPA: 0 },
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
