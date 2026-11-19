import { createAction, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { DEFAULT_PROGRAMS } from "./erpSlice";
import type { Program } from "./erpSlice";
import { AcademicProgram, ProgramMaster, STUDY_MODES, fromLegacyProgram, mergeProgramRecords } from "./programModel";

const erpUpsertProgram = createAction<Program>("erp/upsertProgram");
const erpDeleteProgram = createAction<string>("erp/deleteProgram");
const saveFacultyWithDepts = createAction<{ faculty: { id: string }; deptCodes: string[] }>("org/saveFacultyWithDepts");

export { STUDY_MODES };
export type { ProgramMaster };

type State = { list: ProgramMaster[] };

const MASTER_SEEDS: Partial<AcademicProgram>[] = [
  { id: "PM-BSCS", code: "BSCS", name: "BS Computer Science", shortName: "BSCS", departmentId: "CS", degreeId: "DG-BS", durationYears: 4, totalSemesters: 8, studyMode: "Regular", description: "Undergraduate computer science program.", status: "Active", createdAt: -3, updatedAt: -3 },
  { id: "PM-BSSE", code: "BSSE", name: "BS Software Engineering", shortName: "BSSE", departmentId: "SE", degreeId: "DG-BS", durationYears: 4, totalSemesters: 8, studyMode: "Regular", description: "Undergraduate software engineering program.", status: "Active", createdAt: -2, updatedAt: -2 },
  { id: "PM-BSAI", code: "BSAI", name: "BS Artificial Intelligence", shortName: "BSAI", departmentId: "AI", degreeId: "DG-BS", durationYears: 4, totalSemesters: 8, studyMode: "Morning", description: "Undergraduate artificial intelligence program.", status: "Active", createdAt: -1, updatedAt: -1 },
];

const initialState: State = { list: mergeProgramRecords(DEFAULT_PROGRAMS, MASTER_SEEDS) };

const slice = createSlice({
  name: "programMaster",
  initialState,
  reducers: {
    upsertProgramMaster: (state, action: PayloadAction<ProgramMaster>) => {
      const index = state.list.findIndex((program) => program.id === action.payload.id || program.code === action.payload.code);
      if (index >= 0) state.list[index] = { ...action.payload, createdAt: state.list[index].createdAt };
      else state.list.push(action.payload);
    },
    deleteProgramMaster: (state, action: PayloadAction<{ id: string; code: string }>) => {
      state.list = state.list.filter((program) => program.id !== action.payload.id && program.code !== action.payload.code);
    },
  },
  extraReducers: (builder) => {
    builder.addCase(erpUpsertProgram, (state, action) => {
      const existing = state.list.find((program) => program.code === action.payload.code);
      const converted = fromLegacyProgram(action.payload, [], existing ? { ...existing, name: action.payload.title, departmentId: action.payload.dept } : undefined);
      const index = state.list.findIndex((program) => program.code === converted.code);
      if (index >= 0) state.list[index] = converted;
      else state.list.push(converted);
    });
    builder.addCase(erpDeleteProgram, (state, action) => {
      state.list = state.list.filter((program) => program.code !== action.payload);
    });
    builder.addCase(saveFacultyWithDepts, (state, action) => {
      const assignedDepartments = new Set(action.payload.deptCodes);
      state.list.forEach((program) => {
        if (assignedDepartments.has(program.departmentId)) program.facultyId = action.payload.faculty.id;
        else if (program.facultyId === action.payload.faculty.id) program.facultyId = "";
      });
    });
  },
});

export const { upsertProgramMaster, deleteProgramMaster } = slice.actions;
export default slice.reducer;
