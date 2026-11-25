import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type Season = "Fall" | "Spring" | "Summer";
export type Batch = { id: string; program: string; season: Season; year: number; prefix: string; seats: number; enrolled: number; status: "Active" | "Closed" };
export const batchId = (season: string, year: number, program: string) => `${season}-${year}-${program}`;
export const defaultPrefix = (season: Season, year: number) => ({ Fall: "F", Spring: "S", Summer: "U" }[season] + String(year).slice(-2));
const slice = createSlice({
  name: "batches",
  initialState: { list: [] as Batch[] },
  reducers: {
    upsertBatch: (s, a: PayloadAction<Batch>) => { const i = s.list.findIndex((b) => b.id === a.payload.id); i >= 0 ? (s.list[i] = a.payload) : s.list.push(a.payload); },
    deleteBatch: (s, a: PayloadAction<string>) => { s.list = s.list.filter((b) => b.id !== a.payload); },
  },
});
export const { upsertBatch, deleteBatch } = slice.actions;
export default slice.reducer;
