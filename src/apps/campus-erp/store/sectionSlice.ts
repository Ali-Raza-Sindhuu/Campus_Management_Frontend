import { createSlice, PayloadAction } from "@reduxjs/toolkit";
export type Section = { id: string; batchId: string; name: string; capacity: number; room: string; status: "Active" | "Inactive"; createdAt: number };
const slice = createSlice({ name: "sections", initialState: { list: [] as Section[] }, reducers: {
  upsertSection: (s, a: PayloadAction<Section>) => { const i = s.list.findIndex((x) => x.id === a.payload.id); i >= 0 ? (s.list[i] = a.payload) : s.list.push(a.payload); },
  deleteSection: (s, a: PayloadAction<string>) => { s.list = s.list.filter((x) => x.id !== a.payload); },
} });
export const { upsertSection, deleteSection } = slice.actions;
export default slice.reducer;
