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

const makeSession = (season: AcademicSeason, year: number, dates: Partial<AcademicSession> = {}): AcademicSession => ({
  id: academicSessionId(season, year),
  season,
  year,
  academicYear: `${year}-${year + 1}`,
  startDate: "",
  endDate: "",
  registrationStart: "",
  registrationEnd: "",
  status: "Planned",
  ...dates,
});

const initialState: AcademicSessionsState = {
  activeSessionId: "Fall-2026",
  list: [
    makeSession("Fall", 2026, { startDate: "2026-09-07", endDate: "2027-01-15", registrationStart: "2026-07-01", registrationEnd: "2026-08-31", status: "Active" }),
    makeSession("Spring", 2027, { startDate: "2027-02-08", endDate: "2027-06-18", registrationStart: "2026-12-01", registrationEnd: "2027-01-31", status: "Planned" }),
    makeSession("Spring", 2026, { startDate: "2026-02-09", endDate: "2026-06-19", registrationStart: "2025-12-01", registrationEnd: "2026-01-31", status: "Completed" }),
    makeSession("Fall", 2025, { startDate: "2025-09-08", endDate: "2026-01-16", registrationStart: "2025-07-01", registrationEnd: "2025-08-31", status: "Completed" }),
  ],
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
