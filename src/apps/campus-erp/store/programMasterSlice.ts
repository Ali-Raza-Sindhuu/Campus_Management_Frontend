import { createAction, createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { Program } from "./erpSlice";
import { ProgramMaster, STUDY_MODES, fromLegacyProgram } from "./programModel";

const erpUpsertProgram = createAction<Program>("erp/upsertProgram");
const erpDeleteProgram = createAction<string>("erp/deleteProgram");
const saveFacultyWithDepts = createAction<{ faculty: { id: string }; deptCodes: string[] }>("org/saveFacultyWithDepts");

export { STUDY_MODES };
export type { ProgramMaster };

type State = { list: ProgramMaster[] };

const initialState: State = { list: [] };

const slice = createSlice({
  name: "programMaster",
  initialState,
  reducers: {
    replaceProgramMaster: (state, action: PayloadAction<ProgramMaster[]>) => {
      state.list = action.payload;
    },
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

export const { replaceProgramMaster, upsertProgramMaster, deleteProgramMaster } = slice.actions;
export default slice.reducer;
