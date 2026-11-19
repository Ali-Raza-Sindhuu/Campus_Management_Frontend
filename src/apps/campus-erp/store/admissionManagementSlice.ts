import { createSlice, PayloadAction } from "@reduxjs/toolkit";
export type AdmissionApplication = { id: string; applicantName: string; email: string; phone: string; cnic: string; programCode: string; shift: string; sessionId: string; applicationType: "Fee-based" | "No-fee"; resultStatus: "Complete" | "Awaiting 12th result"; applicationStatus: "Draft" | "Submitted" | "Under review" | "Offer issued" | "Enrolled" | "Rejected"; feeStatus: "Not applicable" | "Unpaid" | "Paid"; manualEntry: boolean; documents: string[]; createdAt: string };
type State = { applications: AdmissionApplication[] };
const initialState: State = { applications: [] };
const slice = createSlice({ name: "admissionManagement", initialState, reducers: {
  submitApplication: (state, action: PayloadAction<AdmissionApplication>) => { state.applications.unshift(action.payload); },
  updateApplication: (state, action: PayloadAction<Partial<AdmissionApplication> & { id: string }>) => { const item = state.applications.find((x) => x.id === action.payload.id); if (item) Object.assign(item, action.payload); },
  deleteApplication: (state, action: PayloadAction<string>) => { state.applications = state.applications.filter((x) => x.id !== action.payload); },
} });
export const { submitApplication, updateApplication, deleteApplication } = slice.actions;
export default slice.reducer;
