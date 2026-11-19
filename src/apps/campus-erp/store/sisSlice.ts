import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type Mark = "P" | "A";
export type Session = { id: string; course: string; section: string; date: string; marks: Record<string, Mark> };

const slice = createSlice({
  name: "sis", initialState: { section: {} as Record<string, string>, enrol: {} as Record<string, string[]>, sessions: [] as Session[] },
  reducers: {
    setSection: (s, a: PayloadAction<{ id: string; section: string | null }>) => {
      if (a.payload.section) s.section[a.payload.id] = a.payload.section; else delete s.section[a.payload.id];
    },
    setEnrol: (s, a: PayloadAction<{ id: string; codes: string[] }>) => { s.enrol[a.payload.id] = a.payload.codes; },
    upsertSession: (s, a: PayloadAction<Session>) => {
      const i = s.sessions.findIndex((x) => x.id === a.payload.id);
      i >= 0 ? (s.sessions[i] = a.payload) : s.sessions.push(a.payload);
    },
  },
});
export const { setSection, setEnrol, upsertSession } = slice.actions;
export default slice.reducer;
