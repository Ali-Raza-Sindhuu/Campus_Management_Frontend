import { createSlice, PayloadAction } from "@reduxjs/toolkit";
export type TimetableEntry = { id: string; sessionId: string; programCode: string; batchId: string; sectionId: string; courseCode: string; faculty: string; room: string; day: string; start: string; end: string; type: "Lecture" | "Lab" | "Tutorial" };
type State = { entries: TimetableEntry[] };
const initialState: State = { entries: [
  { id: "TT-001", sessionId: "Fall-2026", programCode: "BSCS", batchId: "Fall-2026-BSCS", sectionId: "A", courseCode: "CS-101", faculty: "Faculty Member 1", room: "LT-01", day: "Monday", start: "09:00", end: "10:00", type: "Lecture" },
  { id: "TT-002", sessionId: "Fall-2026", programCode: "BSCS", batchId: "Fall-2026-BSCS", sectionId: "A", courseCode: "MT-101", faculty: "Faculty Member 2", room: "LT-02", day: "Monday", start: "10:00", end: "11:00", type: "Lecture" },
] };
const slice = createSlice({ name: "timetable", initialState, reducers: {
  upsertTimetableEntry: (state, action: PayloadAction<TimetableEntry>) => { const i = state.entries.findIndex((x) => x.id === action.payload.id); if (i < 0) state.entries.push(action.payload); else state.entries[i] = action.payload; },
  deleteTimetableEntry: (state, action: PayloadAction<string>) => { state.entries = state.entries.filter((x) => x.id !== action.payload); },
} });
export const { upsertTimetableEntry, deleteTimetableEntry } = slice.actions;
export default slice.reducer;
