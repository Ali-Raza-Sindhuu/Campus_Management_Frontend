import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type SISAttendanceStatus = "Present" | "Absent" | "Late" | "Excused";
export type SISAttendanceRecord = {
  id: string;
  registrationId: string;
  studentId: string;
  offeringId: string;
  sessionId: string;
  courseCode: string;
  sectionCode: string;
  date: string;
  status: SISAttendanceStatus;
  note: string;
  recordedAt: string;
  updatedAt: string;
};
type State = {
  records: SISAttendanceRecord[];
  minimumAttendancePercent: number | null;
};
const initialState: State = { records: [], minimumAttendancePercent: null };

const slice = createSlice({
  name: "sisAttendance",
  initialState,
  reducers: {
    saveAttendance: (state, action: PayloadAction<SISAttendanceRecord>) => {
      const item = action.payload;
      if (!item.registrationId || !item.studentId || !item.date || !item.courseCode) return;
      const existing = state.records.find((row) => row.registrationId === item.registrationId && row.date === item.date);
      if (existing) {
        Object.assign(existing, item, { id: existing.id, recordedAt: existing.recordedAt, updatedAt: new Date().toISOString() });
      } else {
        state.records.unshift(item);
      }
    },
    setMinimumAttendancePercent: (state, action: PayloadAction<number | null>) => {
      const value = action.payload;
      if (value === null) state.minimumAttendancePercent = null;
      else if (Number.isFinite(value) && value >= 0 && value <= 100) state.minimumAttendancePercent = value;
    },
    deleteAttendance: (state, action: PayloadAction<string>) => {
      state.records = state.records.filter((row) => row.id !== action.payload);
    },
  },
});
export const { saveAttendance, setMinimumAttendancePercent, deleteAttendance } = slice.actions;
export default slice.reducer;
