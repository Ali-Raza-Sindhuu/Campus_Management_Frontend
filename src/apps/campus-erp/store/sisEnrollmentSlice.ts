import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type SISOffering = {
  id: string;
  sessionId: string;
  courseCode: string;
  sectionCode: string;
  capacity: number;
  status: "Open" | "Closed";
  createdAt: string;
};
export type SISRegistration = {
  id: string;
  studentId: string;
  offeringId: string;
  sessionId: string;
  courseCode: string;
  sectionCode: string;
  credits: number;
  status: "Registered" | "Waitlisted" | "Dropped" | "Completed" | "Failed";
  createdAt: string;
  updatedAt: string;
  history: Array<{ status: SISRegistration["status"]; at: string; note: string }>;
};
type State = { offerings: SISOffering[]; registrations: SISRegistration[] };
const initialState: State = { offerings: [], registrations: [] };

const normalized = (value: string) => value.trim().toLowerCase();

const slice = createSlice({
  name: "sisEnrollment",
  initialState,
  reducers: {
    addOffering: (state, action: PayloadAction<SISOffering>) => {
      const item = action.payload;
      const duplicate = state.offerings.some((row) => row.sessionId === item.sessionId && normalized(row.courseCode) === normalized(item.courseCode) && normalized(row.sectionCode) === normalized(item.sectionCode));
      if (!duplicate && item.id.trim() && item.sessionId.trim() && item.courseCode.trim() && item.sectionCode.trim() && Number.isInteger(item.capacity) && item.capacity > 0) state.offerings.unshift({ ...item, courseCode: item.courseCode.trim().toUpperCase(), sectionCode: item.sectionCode.trim().toUpperCase() });
    },
    updateOffering: (state, action: PayloadAction<Pick<SISOffering, "id"> & Partial<Omit<SISOffering, "id">>>) => {
      const item = state.offerings.find((row) => row.id === action.payload.id);
      if (!item) return;
      const nextCapacity = action.payload.capacity ?? item.capacity;
      const enrolled = state.registrations.filter((row) => row.offeringId === item.id && row.status === "Registered").length;
      if (!Number.isInteger(nextCapacity) || nextCapacity < enrolled || nextCapacity < 1) return;
      const nextCourse = action.payload.courseCode ?? item.courseCode;
      const nextSection = action.payload.sectionCode ?? item.sectionCode;
      const nextSession = action.payload.sessionId ?? item.sessionId;
      const duplicate = state.offerings.some((row) => row.id !== item.id && row.sessionId === nextSession && normalized(row.courseCode) === normalized(nextCourse) && normalized(row.sectionCode) === normalized(nextSection));
      if (duplicate || !nextCourse.trim() || !nextSection.trim() || !nextSession.trim()) return;
      Object.assign(item, action.payload, { courseCode: nextCourse.trim().toUpperCase(), sectionCode: nextSection.trim().toUpperCase() });
    },
    createRegistration: (state, action: PayloadAction<SISRegistration>) => {
      const item = action.payload;
      const duplicate = state.registrations.some((row) => row.studentId === item.studentId && row.sessionId === item.sessionId && normalized(row.courseCode) === normalized(item.courseCode) && ["Registered", "Waitlisted"].includes(row.status));
      const offering = state.offerings.find((row) => row.id === item.offeringId);
      const enrolled = state.registrations.filter((row) => row.offeringId === item.offeringId && row.status === "Registered").length;
      const validOffering = offering && offering.sessionId === item.sessionId && normalized(offering.courseCode) === normalized(item.courseCode) && normalized(offering.sectionCode) === normalized(item.sectionCode);
      const validSeatState = offering && (enrolled < offering.capacity ? item.status === "Registered" : item.status === "Waitlisted");
      if (!duplicate && validOffering && offering?.status === "Open" && item.id.trim() && item.studentId.trim() && Number.isFinite(item.credits) && item.credits > 0 && validSeatState) state.registrations.unshift(item);
    },
    changeRegistrationStatus: (state, action: PayloadAction<{ id: string; status: SISRegistration["status"]; note: string }>) => {
      const item = state.registrations.find((row) => row.id === action.payload.id);
      if (!item || item.status === action.payload.status) return;
      const allowed: Record<SISRegistration["status"], SISRegistration["status"][]> = {
        Registered: ["Dropped", "Completed", "Failed"],
        Waitlisted: ["Registered", "Dropped"],
        Dropped: [],
        Completed: [],
        Failed: [],
      };
      if (!allowed[item.status].includes(action.payload.status)) return;
      if (action.payload.status === "Registered") {
        const offering = state.offerings.find((row) => row.id === item.offeringId);
        const enrolled = state.registrations.filter((row) => row.offeringId === item.offeringId && row.status === "Registered").length;
        if (!offering || offering.status !== "Open" || enrolled >= offering.capacity) return;
      }
      item.status = action.payload.status;
      item.updatedAt = new Date().toISOString();
      item.history.unshift({ status: item.status, at: item.updatedAt, note: action.payload.note.trim() || "Registration status updated" });
    },
  },
});
export const { addOffering, updateOffering, createRegistration, changeRegistrationStatus } = slice.actions;
export default slice.reducer;
