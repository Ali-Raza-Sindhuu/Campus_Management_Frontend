import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type AcademicSeason = "Fall" | "Spring" | "Summer";
export type AcademicSessionStatus = "Planned" | "Active" | "Completed";
export type AcademicSession = {
  id: string;
  season: AcademicSeason;
  year: number;
  academicYear: string;
  startDate: string;
  endDate: string;
  registrationStart: string;
  registrationEnd: string;
  status: AcademicSessionStatus;
};

type AcademicSessionsState = { list: AcademicSession[]; activeSessionId: string };

export const academicSessionId = (season: AcademicSeason, year: number) => `${season}-${year}`;

const initialState: AcademicSessionsState = {
  activeSessionId: "",
  list: [],
};

const slice = createSlice({
  name: "academicSessions",
  initialState,
  reducers: {
    upsertAcademicSession: (state, action: PayloadAction<AcademicSession>) => {
      const index = state.list.findIndex((session) => session.id === action.payload.id);
      if (index >= 0) state.list[index] = action.payload;
      else state.list.push(action.payload);
      if (action.payload.status === "Active") {
        state.list.forEach((session) => {
          if (session.id !== action.payload.id && session.status === "Active") session.status = "Planned";
        });
        state.activeSessionId = action.payload.id;
      }
    },
    setActiveAcademicSession: (state, action: PayloadAction<string>) => {
      const selected = state.list.find((session) => session.id === action.payload);
      if (!selected || selected.status === "Completed") return;
      state.list.forEach((session) => { session.status = session.id === selected.id ? "Active" : session.status === "Active" ? "Planned" : session.status; });
      state.activeSessionId = selected.id;
    },
    deleteAcademicSession: (state, action: PayloadAction<string>) => {
      if (state.activeSessionId === action.payload) return;
      state.list = state.list.filter((session) => session.id !== action.payload);
    },
  },
});

export const { upsertAcademicSession, setActiveAcademicSession, deleteAcademicSession } = slice.actions;
export default slice.reducer;
