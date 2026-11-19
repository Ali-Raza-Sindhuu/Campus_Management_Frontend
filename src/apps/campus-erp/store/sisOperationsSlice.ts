import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type SISDocumentStatus = "Pending" | "Verified" | "Rejected";
export type SISDocument = {
  id: string; studentId: string; category: string; fileName: string; mimeType: string;
  size: number; status: SISDocumentStatus; expiryDate: string; note: string;
  uploadedAt: string; reviewedAt: string; reviewedBy: string; reviewNote: string;
};
export type SISDisciplineStatus = "Open" | "Under Review" | "Resolved" | "Appealed";
export type SISDisciplineCase = {
  id: string; studentId: string; category: string; severity: "Low" | "Medium" | "High";
  description: string; status: SISDisciplineStatus; action: string; createdAt: string;
  updatedAt: string; history: Array<{ status: SISDisciplineStatus; at: string; note: string }>;
};
export type SISGraduationRequirement = { programCode: string; requiredCredits: number; minimumCGPA: number };
export type SISClearance = {
  id: string; studentId: string; department: "Library" | "Finance" | "Department";
  status: "Pending" | "Cleared" | "Not Required"; note: string; updatedAt: string;
};
export type SISGraduationApplication = {
  id: string; studentId: string; status: "Draft" | "Submitted" | "Eligible" | "Ineligible" | "Approved" | "Conferred";
  assessedCredits: number; assessedCGPA: number | null; createdAt: string; updatedAt: string; note: string;
};
type State = {
  documents: SISDocument[];
  disciplineCases: SISDisciplineCase[];
  graduationRequirements: SISGraduationRequirement[];
  clearances: SISClearance[];
  graduationApplications: SISGraduationApplication[];
  studentNumberPrefix: string;
};
const initialState: State = { documents: [], disciplineCases: [], graduationRequirements: [], clearances: [], graduationApplications: [], studentNumberPrefix: "" };

const slice = createSlice({
  name: "sisOperations",
  initialState,
  reducers: {
    addSISDocument: (state, action: PayloadAction<SISDocument>) => {
      const item = action.payload;
      if (!state.documents.some((row) => row.id === item.id)) state.documents.unshift(item);
    },
    reviewSISDocument: (state, action: PayloadAction<{ id: string; status: SISDocumentStatus; reviewedBy: string; reviewNote: string }>) => {
      const item = state.documents.find((row) => row.id === action.payload.id);
      if (!item || !["Verified", "Rejected"].includes(action.payload.status)) return;
      item.status = action.payload.status; item.reviewedBy = action.payload.reviewedBy;
      item.reviewNote = action.payload.reviewNote.trim(); item.reviewedAt = new Date().toISOString();
    },
    addDisciplineCase: (state, action: PayloadAction<SISDisciplineCase>) => {
      if (!state.disciplineCases.some((row) => row.id === action.payload.id)) state.disciplineCases.unshift(action.payload);
    },
    updateDisciplineCase: (state, action: PayloadAction<{ id: string; status: SISDisciplineStatus; action: string; note: string }>) => {
      const item = state.disciplineCases.find((row) => row.id === action.payload.id);
      if (!item || item.status === "Resolved" || item.status === "Appealed") return;
      item.status = action.payload.status; item.action = action.payload.action.trim(); item.updatedAt = new Date().toISOString();
      item.history.unshift({ status: item.status, at: item.updatedAt, note: action.payload.note.trim() });
    },
    saveGraduationRequirement: (state, action: PayloadAction<SISGraduationRequirement>) => {
      const item = action.payload;
      if (item.requiredCredits <= 0 || item.minimumCGPA < 0 || item.minimumCGPA > 4) return;
      const existing = state.graduationRequirements.find((row) => row.programCode === item.programCode);
      if (existing) Object.assign(existing, item); else state.graduationRequirements.push(item);
    },
    saveSISClearance: (state, action: PayloadAction<SISClearance>) => {
      const item = action.payload;
      const existing = state.clearances.find((row) => row.studentId === item.studentId && row.department === item.department);
      if (existing) Object.assign(existing, item, { id: existing.id }); else state.clearances.unshift(item);
    },
    saveGraduationApplication: (state, action: PayloadAction<SISGraduationApplication>) => {
      const item = action.payload;
      const existing = state.graduationApplications.find((row) => row.studentId === item.studentId);
      if (existing) Object.assign(existing, item, { id: existing.id, createdAt: existing.createdAt }); else state.graduationApplications.unshift(item);
    },
    setStudentNumberPrefix: (state, action: PayloadAction<string>) => {
      state.studentNumberPrefix = action.payload.trim().slice(0, 12);
    },
  },
});
export const { addSISDocument, reviewSISDocument, addDisciplineCase, updateDisciplineCase, saveGraduationRequirement, saveSISClearance, saveGraduationApplication, setStudentNumberPrefix } = slice.actions;
export default slice.reducer;
