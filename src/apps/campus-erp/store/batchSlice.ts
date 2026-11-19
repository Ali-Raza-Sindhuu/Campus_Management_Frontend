import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type Season = "Fall" | "Spring" | "Summer";
export type Batch = { id: string; program: string; season: Season; year: number; prefix: string; seats: number; enrolled: number; status: "Active" | "Closed" };
export const batchId = (season: string, year: number, program: string) => `${season}-${year}-${program}`;
export const defaultPrefix = (season: Season, year: number) => ({ Fall: "F", Spring: "S", Summer: "U" }[season] + String(year).slice(-2));
const B = (program: string, season: Season, year: number, seats: number, enrolled: number, status: Batch["status"] = "Active"): Batch =>
  ({ id: batchId(season, year, program), program, season, year, prefix: defaultPrefix(season, year), seats, enrolled, status });

const slice = createSlice({
  name: "batches",
  initialState: { list: [
    B("BSCS", "Fall", 2026, 120, 0), B("BBA", "Fall", 2026, 100, 0), B("BSSE", "Fall", 2026, 80, 0), B("MSDS", "Fall", 2026, 30, 0),
    B("BSCS", "Spring", 2026, 60, 52, "Closed"), B("BBA", "Spring", 2026, 60, 41, "Closed"),
    B("BSCS", "Fall", 2025, 120, 112, "Closed"), B("BBA", "Fall", 2025, 100, 94, "Closed"),
  ] as Batch[] },
  reducers: {
    upsertBatch: (s, a: PayloadAction<Batch>) => { const i = s.list.findIndex((b) => b.id === a.payload.id); i >= 0 ? (s.list[i] = a.payload) : s.list.push(a.payload); },
    deleteBatch: (s, a: PayloadAction<string>) => { s.list = s.list.filter((b) => b.id !== a.payload); },
  },
});
export const { upsertBatch, deleteBatch } = slice.actions;
export default slice.reducer;
