import { createSlice, PayloadAction } from "@reduxjs/toolkit";

// Student dues ledger shared by Finance (Step 2), Library and Clearance (Step 6)
export type Due = { id: string; roll: string; source: "Library"; desc: string; amount: number; paid: boolean; date: string };
const slice = createSlice({
  name: "dues", initialState: { list: [] as Due[] },
  reducers: {
    addDue: (s, a: PayloadAction<Due>) => { s.list.unshift(a.payload); },
    payDue: (s, a: PayloadAction<string>) => { const d = s.list.find((x) => x.id === a.payload); if (d) d.paid = true; },
  },
});
export const { addDue, payDue } = slice.actions;
export default slice.reducer;
