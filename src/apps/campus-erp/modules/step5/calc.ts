import type { RootState } from "@/apps/campus-erp/store";
import type { MarkRec } from "@/apps/campus-erp/store/lmsSlice";

// Grade scale: minimum total %, letter, grade points (4.0 scale)
export const GRADES: [number, string, number][] = [[85, "A", 4], [80, "A-", 3.67], [75, "B+", 3.33], [70, "B", 3], [65, "B-", 2.67], [61, "C+", 2.33], [58, "C", 2], [55, "C-", 1.67], [50, "D", 1], [0, "F", 0]];
export const WEIGHTS = { sessional: 20, mid: 30, fin: 50 };

export function result(m: MarkRec | undefined, asgs: { id: string; total: number }[]) {
  const at = asgs.reduce((n, a) => n + a.total, 0), got = asgs.reduce((n, a) => n + (m?.asg[a.id] ?? 0), 0);
  const ses = at ? (got / at) * WEIGHTS.sessional : 0;
  const total = ses + (m?.mid ?? 0) + (m?.fin ?? 0);
  const g = GRADES.find((x) => total >= x[0])!;
  return { ses, total, letter: g[1], gp: g[2], complete: m?.mid !== undefined && m?.fin !== undefined };
}
export const roster = (s: RootState, course: string, sec: string) =>
  s.admissions.list.filter((a) => a.status === "Admitted" && s.sis.section[a.id] === sec && s.sis.enrol[a.id]?.includes(course));

// every course+section that has enrolled students (Step 4)
export function offerings(s: RootState) {
  const m: Record<string, number> = {};
  s.admissions.list.filter((a) => a.status === "Admitted").forEach((a) => {
    const sec = s.sis.section[a.id];
    if (sec) (s.sis.enrol[a.id] ?? []).forEach((c) => { m[`${c}|${sec}`] = (m[`${c}|${sec}`] ?? 0) + 1; });
  });
  return Object.entries(m).sort(([a], [b]) => a.localeCompare(b)).map(([key, n]) => ({ key, course: key.split("|")[0], section: key.split("|")[1], n }));
}
