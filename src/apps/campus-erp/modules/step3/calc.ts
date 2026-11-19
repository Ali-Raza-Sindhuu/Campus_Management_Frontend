import type { RootState } from "@/apps/campus-erp/store";
import { crHrs } from "@/apps/campus-erp/store/erpSlice";
import { defaultFinancePlan } from "@/apps/finance/store/financeWorkspaceSlice";

// "50% in HSSC" -> 50
export const minPct = (eligibility: string) => parseFloat(eligibility.match(/\d+(\.\d+)?/)?.[0] ?? "0");

export function fees(s: RootState, code: string, slabId: string) {
  const { programs, scheme, courses } = s.erp, { plans, slabs } = s.financeWorkspace;
  const pr = programs.find((p) => p.code === code);
  if (!pr) return null;
  const pl = plans[code] ?? defaultFinancePlan;
  const cr = (scheme[code]?.[1] ?? []).reduce((n, c) => n + crHrs(courses.find((x) => x.code === c)!), 0) || Math.round(pr.credits / pr.semesters);
  const slab = slabs.find((x) => x.id === slabId);
  const gross = pl.tuitionPerCrHr * cr, waiver = (gross * (slab?.percent ?? 0)) / 100, net = gross - waiver, first = (net * pl.inst.splits[0]) / 100;
  return { cr, slabName: slab ? `${slab.type} · ${slab.name} (${slab.percent}%)` : "None", admissionFee: pl.admissionFee, securityDeposit: pl.securityDeposit, gross, waiver, net, first, firstPct: pl.inst.splits[0], total: pl.admissionFee + pl.securityDeposit + first };
}
export type Fee = NonNullable<ReturnType<typeof fees>>;
