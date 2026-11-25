import { createSlice, PayloadAction } from "@reduxjs/toolkit";
export type TimetableEntry = { id: string; sessionId: string; programCode: string; batchId: string; sectionId: string; courseCode: string; faculty: string; room: string; day: string; start: string; end: string; type: "Lecture" | "Lab" | "Tutorial" };
type State = { entries: TimetableEntry[] };
const initialState: State = { entries: [] };
const slice = createSlice({ name: "timetable", initialState, reducers: {
  upsertTimetableEntry: (state, action: PayloadAction<TimetableEntry>) => { const i = state.entries.findIndex((x) => x.id === action.payload.id); if (i < 0) state.entries.push(action.payload); else state.entries[i] = action.payload; },
  deleteTimetableEntry: (state, action: PayloadAction<string>) => { state.entries = state.entries.filter((x) => x.id !== action.payload); },
} });
export const { upsertTimetableEntry, deleteTimetableEntry } = slice.actions;
export default slice.reducer;
