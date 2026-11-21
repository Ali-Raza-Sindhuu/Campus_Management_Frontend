import { ReactNode, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, BookOpen, CalendarDays, GraduationCap, Layers, RefreshCw, School, ShieldCheck } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getAcademicStructureOverview } from "@/services/academicStructureService";
import type { AcademicOverview } from "@/types/academicStructure";

const chartAxis = { tick: { fill: "var(--color-ink-muted)", fontSize: 11 }, axisLine: false, tickLine: false } as const;
const chartTooltip = {
  contentStyle: { backgroundColor: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 10, color: "var(--color-ink)", fontSize: 12 },
  labelStyle: { color: "var(--color-ink)" },
};
const chartColors = ["#2563eb", "#0f766e", "#d97706", "#7c3aed", "#db2777", "#0891b2"];

const Card = ({ i, dark, className = "", children }: { i: number; dark?: boolean; className?: string; children: ReactNode }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
    className={`rounded-3xl p-5 shadow-sm ring-1 ring-ink/5 ${dark ? "bg-ink text-white" : "bg-white"} ${className}`}>{children}</motion.div>
);
export default function Dashboard() {
  const [overview, setOverview] = useState<AcademicOverview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getAcademicStructureOverview()
      .then((data) => { if (active) setOverview(data); })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Unable to load academic data.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);

  if (loading) return <p role="status" className="rounded-2xl bg-white p-6 text-sm text-slate-600">Loading academic data from the backend…</p>;
  if (error || !overview) return <section role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
    <p className="font-semibold">Unable to load the academic dashboard</p>
    <p className="mt-1">{error || "The backend returned no academic overview."}</p>
    <button onClick={() => setRetry((value) => value + 1)} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-rose-700 px-3 py-2 font-semibold text-white"><RefreshCw className="size-4" />Retry</button>
  </section>;

  const counts = overview.counts;
  const metrics = [
    { label: "Programmes", value: counts.programmes, icon: GraduationCap },
    { label: "Courses", value: counts.courses, icon: BookOpen },
    { label: "Academic units", value: counts.academicUnits, icon: School },
    { label: "Departments", value: counts.departments, icon: Layers },
    { label: "Academic years", value: counts.academicYears, icon: CalendarDays },
    { label: "Curricula", value: counts.curricula, icon: ShieldCheck },
  ];
  const structureData = [
    { name: "Academic units", count: counts.academicUnits ?? 0 },
    { name: "Departments", count: counts.departments ?? 0 },
    { name: "Programmes", count: counts.programmes ?? 0 },
    { name: "Courses", count: counts.courses ?? 0 },
    { name: "Curricula", count: counts.curricula ?? 0 },
  ];
  const academicYearData = overview.terms.map((term) => ({
    year: term.name,
    semesters: term.semesters.length,
    status: term.status,
  }));
  const degreeTypeData = Object.entries(overview.degreeTypes.reduce<Record<string, number>>((totals, degreeType) => {
    const level = degreeType.awardLevel?.replaceAll("_", " ") ?? "Unspecified";
    totals[level] = (totals[level] ?? 0) + 1;
    return totals;
  }, {})).map(([level, count]) => ({ level, count }));

  return (
    <div className="space-y-4 pb-6">
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map((metric, i) => (
          <motion.div key={metric.label} whileHover={{ y: -3 }} className="contents">
            <Card i={i} className="border border-slate-200/80 bg-white">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{metric.label}</span>
                <span className="grid size-9 place-items-center rounded-xl border border-blue-100 bg-blue-50 text-blue-700">
                  <metric.icon className="size-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-black tracking-tight text-slate-900">{metric.value ?? 0}</p>
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">Live backend data</span>
            </Card>
          </motion.div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card i={6} className="border border-slate-200/80 bg-white">
          <h2 className="font-bold text-slate-900">Academic structure</h2>
          <p className="mt-1 text-xs text-slate-500">Live counts of core academic records</p>
          {structureData.some((item) => item.count > 0) ? (
            <div className="mt-4 h-64" role="img" aria-label="Bar chart showing counts of academic units, departments, programmes, courses, and curricula">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={structureData} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 16 }}>
                  <CartesianGrid horizontal={false} stroke="var(--color-line)" />
                  <XAxis type="number" allowDecimals={false} {...chartAxis} />
                  <YAxis type="category" dataKey="name" width={112} {...chartAxis} />
                  <Tooltip {...chartTooltip} />
                  <Bar dataKey="count" name="Records" fill="var(--color-primary)" radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-16 text-center text-sm text-slate-500">Academic structure counts will appear here when records are available.</p>}
        </Card>
        <Card i={7} className="border border-slate-200/80 bg-white">
          <h2 className="font-bold text-slate-900">Semesters by academic year</h2>
          <p className="mt-1 text-xs text-slate-500">Configured semesters in each academic year</p>
          {academicYearData.length ? (
            <div className="mt-4 h-64" role="img" aria-label="Bar chart showing configured semesters in each academic year">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={academicYearData} margin={{ top: 8, right: 12, bottom: 4, left: -12 }}>
                  <CartesianGrid vertical={false} stroke="var(--color-line)" />
                  <XAxis dataKey="year" {...chartAxis} />
                  <YAxis allowDecimals={false} {...chartAxis} />
                  <Tooltip {...chartTooltip} />
                  <Bar dataKey="semesters" name="Semesters" fill="var(--color-primary)" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-16 text-center text-sm text-slate-500">Academic years will appear here when configured.</p>}
        </Card>
        <Card i={8} className="border border-slate-200/80 bg-white">
          <h2 className="font-bold text-slate-900">Degree types by award level</h2>
          <p className="mt-1 text-xs text-slate-500">Distribution of configured degree types</p>
          {degreeTypeData.length ? (
            <div className="mt-4 h-64" role="img" aria-label="Pie chart showing degree types grouped by award level">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={degreeTypeData} dataKey="count" nameKey="level" cx="50%" cy="48%" innerRadius={56} outerRadius={90} paddingAngle={3}>
                    {degreeTypeData.map((item, index) => <Cell key={item.level} fill={chartColors[index % chartColors.length]} />)}
                  </Pie>
                  <Tooltip {...chartTooltip} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-16 text-center text-sm text-slate-500">Degree types will appear here when configured.</p>}
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card i={9} className="border border-slate-200/80 bg-white">
          <h2 className="font-bold text-slate-900">Current academic years</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {overview.terms.length === 0 && <li className="py-5 text-sm text-slate-500">No academic years are configured in the backend.</li>}
            {overview.terms.map((term) => <li key={term.id} className="py-3">
              <p className="font-semibold">{term.name} <span className="text-xs font-normal text-slate-500">({term.status})</span></p>
              <p className="mt-1 text-xs text-slate-500">{term.semesters.map((semester) => `${semester.name} · ${semester.status}`).join(" | ") || "No semesters configured"}</p>
            </li>)}
          </ul>
        </Card>
        <Card i={10} className="border border-slate-200/80 bg-white">
          <h2 className="flex items-center gap-2 font-bold text-slate-900"><AlertTriangle className="size-4 text-amber-600" />Items needing attention</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {overview.attention.length === 0 && <li className="py-5 text-sm text-emerald-700">No academic structure issues were reported by the backend.</li>}
            {overview.attention.map((item) => <li key={item.code} className="flex items-start justify-between gap-3 py-3">
              <div><p className="text-sm font-medium">{item.message}</p><p className="mt-0.5 text-xs text-slate-500">Record IDs: {item.ids.join(", ")}</p></div>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">{item.count}</span>
            </li>)}
          </ul>
        </Card>
      </div>
    </div>
  );
}
