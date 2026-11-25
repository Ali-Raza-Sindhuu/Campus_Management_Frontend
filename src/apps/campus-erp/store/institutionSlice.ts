import { createSlice, PayloadAction } from "@reduxjs/toolkit";
export type Institution = { name: string; shortName: string; code: string; type: string; email: string; phone: string; website: string; address: string; city: string; country: string; status: "Active" | "Inactive" };
const initial: Institution = { name: "", shortName: "", code: "", type: "", email: "", phone: "", website: "", address: "", city: "", country: "", status: "Inactive" };
const slice = createSlice({ name: "institution", initialState: initial, reducers: { updateInstitution: (s, a: PayloadAction<Institution>) => Object.assign(s, a.payload) } });
export const { updateInstitution } = slice.actions;
export default slice.reducer;
