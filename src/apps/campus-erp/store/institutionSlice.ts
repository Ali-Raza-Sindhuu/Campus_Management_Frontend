import { createSlice, PayloadAction } from "@reduxjs/toolkit";
export type Institution = { name: string; shortName: string; code: string; type: string; email: string; phone: string; website: string; address: string; city: string; country: string; status: "Active" | "Inactive" };
const initial: Institution = { name: "Example University", shortName: "EU", code: "EU-001", type: "University", email: "info@example.edu", phone: "+92 42 0000000", website: "https://example.edu", address: "University Avenue", city: "Lahore", country: "Pakistan", status: "Active" };
const slice = createSlice({ name: "institution", initialState: initial, reducers: { updateInstitution: (s, a: PayloadAction<Institution>) => Object.assign(s, a.payload) } });
export const { updateInstitution } = slice.actions;
export default slice.reducer;
