import { createAction, createSlice, PayloadAction } from "@reduxjs/toolkit";
export type Fee = { cr: number; slabName: string; admissionFee: number; securityDeposit: number; gross: number; waiver: number; net: number; first: number; firstPct: number; total: number };

const updateApplicationAction = createAction<{ id: string; applicationStatus?: string; feeStatus?: string; resultStatus?: string; applicantName?: string; cnic?: string; phone?: string; programCode?: string; shift?: string; createdAt?: string; documents?: string[]; applicationType?: string }>("admissionManagement/updateApplication");

export const DOCS = ["Original CNIC / B-Form seen", "Matric result card verified", "HSSC result card verified", "Passport-size photographs (2)"];
export type Applicant = {
  id: string; name: string; cnic: string; mobile: string; programCode: string; shift: string; hsscPct: number; date: string;
  docs: boolean[]; admission: "Regular" | "Provisional"; status: "Applied" | "Voucher Issued" | "Admitted";
  fee: Fee; voucherNo?: string; rollNo?: string;
};

const slice = createSlice({
  name: "admissions", initialState: { list: [] as Applicant[], seq: {} as Record<string, number> },
  reducers: {
    addApplicant: (s, a: PayloadAction<Applicant>) => { s.list.unshift(a.payload); },
    issueVoucher: (s, a: PayloadAction<{ id: string; voucherNo: string }>) => {
      const x = s.list.find((l) => l.id === a.payload.id);
      if (x && x.status === "Applied") { x.voucherNo = a.payload.voucherNo; x.status = "Voucher Issued"; }
    },
    payVoucher: (s, a: PayloadAction<string>) => {
      const x = s.list.find((l) => l.id === a.payload);
      if (!x || x.status !== "Voucher Issued") return;
      const n = (s.seq[x.programCode] ?? 0) + 1;
      s.seq[x.programCode] = n;
      x.rollNo = `F26-${x.programCode}-${String(n).padStart(3, "0")}`;
      x.status = "Admitted";
    },
  },
  extraReducers: (builder) => {
    builder.addCase(updateApplicationAction, (state, action) => {
      if (action.payload.applicationStatus !== "Enrolled" || action.payload.resultStatus === "Awaiting 12th result" || (action.payload.applicationType === "Fee-based" && action.payload.feeStatus !== "Paid")) return;
      if (state.list.some((item) => item.id === action.payload.id)) return;
      const seq = (state.seq[action.payload.programCode || "GEN"] ?? 0) + 1;
      const programCode = action.payload.programCode || "GEN";
      state.seq[programCode] = seq;
      state.list.unshift({
        id: action.payload.id, name: action.payload.applicantName || "Applicant", cnic: action.payload.cnic || "",
        mobile: action.payload.phone || "", programCode, shift: action.payload.shift || "Morning", hsscPct: 0,
        date: action.payload.createdAt || new Date().toISOString().slice(0, 10), docs: [true, true, true, true],
        admission: "Regular", status: "Admitted", rollNo: `ADM-${programCode}-${String(seq).padStart(4, "0")}`,
        fee: { cr: 0, slabName: "Workflow admission", admissionFee: 0, securityDeposit: 0, gross: 0, waiver: 0, net: 0, first: 0, firstPct: 100, total: 0 },
      });
    });
  },
});
export const { addApplicant, issueVoucher, payVoucher } = slice.actions;
export default slice.reducer;
