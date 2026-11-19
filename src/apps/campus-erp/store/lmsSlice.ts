import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type Lecture = { id: string; offering: string; title: string; week: number; link: string };
export type Asg = { id: string; offering: string; title: string; total: number; due: string };
export type MarkRec = { mid?: number; fin?: number; asg: Record<string, number> };

const slice = createSlice({
  name: "lms", initialState: { lectures: [] as Lecture[], assignments: [] as Asg[], marks: {} as Record<string, MarkRec> },
  reducers: {
    addLecture: (s, a: PayloadAction<Lecture>) => { s.lectures.push(a.payload); },
    addAsg: (s, a: PayloadAction<Asg>) => { s.assignments.push(a.payload); },
    // key = "studentId|course"; field = "mid" | "fin" | assignment id
    setMark: (s, a: PayloadAction<{ key: string; field: string; value?: number }>) => {
      const { key, field, value } = a.payload, m = (s.marks[key] ??= { asg: {} });
      if (field === "mid" || field === "fin") { value === undefined ? delete m[field] : (m[field] = value); }
      else { value === undefined ? delete m.asg[field] : (m.asg[field] = value); }
    },
  },
});
export const { addLecture, addAsg, setMark } = slice.actions;
export default slice.reducer;
