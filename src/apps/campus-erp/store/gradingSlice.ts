import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type GradeBand = { id: string; letter: string; min: number; max: number; points: number; result: "Pass" | "Fail" };
export type AcademicPolicy = { minAttendance: number; probationCGPA: number; maximumCGPA: number; maximumSemesterCredits: number; repeatPolicy: "Latest attempt" | "Highest attempt"; rounding: number };
type GradingState = { scaleName: string; bands: GradeBand[]; policy: AcademicPolicy };
const initialState: GradingState = {
  scaleName: "HEC-style 4.00 scale",
  bands: [
    { id: "g-a", letter: "A", min: 85, max: 100, points: 4, result: "Pass" },
    { id: "g-a-", letter: "A-", min: 80, max: 84.99, points: 3.7, result: "Pass" },
    { id: "g-b+", letter: "B+", min: 75, max: 79.99, points: 3.3, result: "Pass" },
    { id: "g-b", letter: "B", min: 70, max: 74.99, points: 3, result: "Pass" },
    { id: "g-b-", letter: "B-", min: 65, max: 69.99, points: 2.7, result: "Pass" },
    { id: "g-c+", letter: "C+", min: 60, max: 64.99, points: 2.3, result: "Pass" },
    { id: "g-c", letter: "C", min: 55, max: 59.99, points: 2, result: "Pass" },
    { id: "g-d", letter: "D", min: 50, max: 54.99, points: 1, result: "Pass" },
    { id: "g-f", letter: "F", min: 0, max: 49.99, points: 0, result: "Fail" },
  ],
  policy: { minAttendance: 75, probationCGPA: 2, maximumCGPA: 4, maximumSemesterCredits: 21, repeatPolicy: "Highest attempt", rounding: 2 },
};
const slice = createSlice({ name: "grading", initialState, reducers: {
  upsertGradeBand: (state, action: PayloadAction<GradeBand>) => { const i = state.bands.findIndex((x) => x.id === action.payload.id); if (i < 0) state.bands.push(action.payload); else state.bands[i] = action.payload; state.bands.sort((a, b) => b.min - a.min); },
  deleteGradeBand: (state, action: PayloadAction<string>) => { state.bands = state.bands.filter((x) => x.id !== action.payload); },
  setGradingPolicy: (state, action: PayloadAction<Partial<AcademicPolicy>>) => { Object.assign(state.policy, action.payload); },
  setScaleName: (state, action: PayloadAction<string>) => { state.scaleName = action.payload; },
} });
export const { upsertGradeBand, deleteGradeBand, setGradingPolicy, setScaleName } = slice.actions;
export default slice.reducer;
