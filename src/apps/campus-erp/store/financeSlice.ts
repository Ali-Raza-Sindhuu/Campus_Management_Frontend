import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type Installments = { count: number; splits: number[]; lateFeePerDay: number };
export type FeePlan = { tuitionPerCrHr: number; admissionFee: number; securityDeposit: number; inst: Installments };
export type SlabType = "Merit" | "Kinship" | "Sports";
export type Slab = { id: string; type: SlabType; name: string; criteria: string; percent: number };

export const defaultPlan: FeePlan = { tuitionPerCrHr: 9000, admissionFee: 25000, securityDeposit: 10000, inst: { count: 3, splits: [50, 30, 20], lateFeePerDay: 500 } };
const plan = (rate: number): FeePlan => ({ ...defaultPlan, tuitionPerCrHr: rate });
const S = (id: string, type: SlabType, name: string, criteria: string, percent: number): Slab => ({ id, type, name, criteria, percent });

const initial = {
  plans: { BSCS: plan(9500), BSSE: plan(9500), BSAI: plan(10500), BBA: plan(8500), BSAF: plan(8500) } as Record<string, FeePlan>,
  slabs: [
    S("m1", "Merit", "Distinction", "Merit aggregate 90% and above", 50), S("m2", "Merit", "High achiever", "Merit aggregate 85% to 89.99%", 25),
    S("m3", "Merit", "Merit award", "Merit aggregate 80% to 84.99%", 10),
    S("k1", "Kinship", "Sibling enrolled", "Real sibling currently studying at the university", 10), S("k2", "Kinship", "Employee child", "Child of a permanent university employee", 50),
    S("s1", "Sports", "National level", "Represented Pakistan, certificate verified", 50), S("s2", "Sports", "Provincial / inter-university", "Medal at provincial or HEC inter-university events", 25),
    S("s3", "Sports", "District level", "District team representation", 10),
  ] as Slab[],
};

const slice = createSlice({
  name: "finance", initialState: initial,
  reducers: {
    setPlan: (s, a: PayloadAction<{ code: string; plan: FeePlan }>) => { s.plans[a.payload.code] = a.payload.plan; },
    upsertSlab: (s, a: PayloadAction<Slab>) => {
      const i = s.slabs.findIndex((x) => x.id === a.payload.id);
      i >= 0 ? (s.slabs[i] = a.payload) : s.slabs.push(a.payload);
    },
    deleteSlab: (s, a: PayloadAction<string>) => { s.slabs = s.slabs.filter((x) => x.id !== a.payload); },
  },
});
export const { setPlan, upsertSlab, deleteSlab } = slice.actions;
export default slice.reducer;
