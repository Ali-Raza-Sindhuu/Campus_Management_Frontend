import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export const DEGREE_LEVELS = ["Undergraduate", "Graduate", "Postgraduate", "Doctoral", "Non-degree"] as const;
export type DegreeLevel = (typeof DEGREE_LEVELS)[number];
export type Degree = {
  id: string;
  code: string;
  name: string;
  shortName: string;
  level: DegreeLevel;
  degreeTypeId?: number | null;
  description: string;
  status: "Active" | "Inactive";
  createdAt: number; // used only to list the newest record first
};

const slice = createSlice({
  name: "degrees",
  initialState: { list: [] as Degree[] },
  reducers: {
    replaceDegrees: (s, a: PayloadAction<Degree[]>) => { s.list = a.payload; },
    upsertDegree: (s, a: PayloadAction<Degree>) => {
      const i = s.list.findIndex((d) => d.id === a.payload.id);
      if (i >= 0) s.list[i] = { ...a.payload, createdAt: s.list[i].createdAt }; else s.list.push(a.payload);
    },
    deleteDegree: (s, a: PayloadAction<string>) => { s.list = s.list.filter((d) => d.id !== a.payload); },
  },
});
export const { replaceDegrees, upsertDegree, deleteDegree } = slice.actions;
export default slice.reducer;
