import { createSlice, PayloadAction } from "@reduxjs/toolkit";
export type Section = { id: string; batchId: string; name: string; capacity: number; room: string; status: "Active" | "Inactive"; createdAt: number };
const slice = createSlice({ name: "sections", initialState: { list: [{ id: "SEC-BSCS-F26-A", batchId: "Fall-2026-BSCS", name: "A", capacity: 60, room: "J-101", status: "Active", createdAt: -2 }, { id: "SEC-BSCS-F26-B", batchId: "Fall-2026-BSCS", name: "B", capacity: 60, room: "J-102", status: "Active", createdAt: -1 }] as Section[] }, reducers: {
  upsertSection: (s, a: PayloadAction<Section>) => { const i = s.list.findIndex((x) => x.id === a.payload.id); i >= 0 ? (s.list[i] = a.payload) : s.list.push(a.payload); },
  deleteSection: (s, a: PayloadAction<string>) => { s.list = s.list.filter((x) => x.id !== a.payload); },
} });
export const { upsertSection, deleteSection } = slice.actions;
export default slice.reducer;
