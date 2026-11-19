import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export const DEGREE_LEVELS = ["Undergraduate", "Graduate", "Postgraduate", "Doctoral"] as const;
export type DegreeLevel = (typeof DEGREE_LEVELS)[number];
export type Degree = {
  id: string;
  code: string;
  name: string;
  shortName: string;
  level: DegreeLevel;
  description: string;
  status: "Active" | "Inactive";
  createdAt: number; // used only to list the newest record first
};

// NOTE: like every other module in this app, degrees live in Redux (in memory) only. There is no backend call here yet;
// see the Degree Master page notice. Starts empty on purpose: no mock records.
const slice = createSlice({
  name: "degrees",
  initialState: { list: [
    { id: "DG-BS", code: "BS", name: "Bachelor of Science", shortName: "BS", level: "Undergraduate", description: "Four-year undergraduate qualification.", status: "Active", createdAt: -4 },
    { id: "DG-MS", code: "MS", name: "Master of Science", shortName: "MS", level: "Graduate", description: "Graduate qualification.", status: "Active", createdAt: -3 },
    { id: "DG-MPHIL", code: "MPHIL", name: "Master of Philosophy", shortName: "MPhil", level: "Postgraduate", description: "Research-oriented postgraduate qualification.", status: "Active", createdAt: -2 },
    { id: "DG-PHD", code: "PHD", name: "Doctor of Philosophy", shortName: "PhD", level: "Doctoral", description: "Doctoral research qualification.", status: "Active", createdAt: -1 },
  ] as Degree[] },
  reducers: {
    upsertDegree: (s, a: PayloadAction<Degree>) => {
      const i = s.list.findIndex((d) => d.id === a.payload.id);
      if (i >= 0) s.list[i] = { ...a.payload, createdAt: s.list[i].createdAt }; else s.list.push(a.payload);
    },
    deleteDegree: (s, a: PayloadAction<string>) => { s.list = s.list.filter((d) => d.id !== a.payload); },
  },
});
export const { upsertDegree, deleteDegree } = slice.actions;
export default slice.reducer;
