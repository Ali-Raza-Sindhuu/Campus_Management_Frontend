import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type SISAcademicRecord = {
  id: string;
  registrationId: string;
  studentId: string;
  sessionId: string;
  courseCode: string;
  sectionCode: string;
  credits: number;
  score: number;
  letter: string;
  gradePoints: number;
  result: "Pass" | "Fail";
  published: boolean;
  createdAt: string;
  updatedAt: string;
  history: Array<{ score: number; letter: string; gradePoints: number; result: "Pass" | "Fail"; changedAt: string; note: string }>;
};
type State = { records: SISAcademicRecord[] };
const initialState: State = { records: [] };

const slice = createSlice({
  name: "sisAcademicRecords",
  initialState,
  reducers: {
    saveAcademicRecord: (state, action: PayloadAction<SISAcademicRecord>) => {
      const next = action.payload;
      const existing = state.records.find((item) => item.registrationId === next.registrationId);
      if (!existing) state.records.unshift(next);
      else {
        Object.assign(existing, next, { id: existing.id, createdAt: existing.createdAt });
      }
    },
    setAcademicRecordPublished: (state, action: PayloadAction<{ id: string; published: boolean }>) => {
      const item = state.records.find((row) => row.id === action.payload.id);
      if (item) { item.published = action.payload.published; item.updatedAt = new Date().toISOString(); }
    },
  },
});
export const { saveAcademicRecord, setAcademicRecordPublished } = slice.actions;
export default slice.reducer;
