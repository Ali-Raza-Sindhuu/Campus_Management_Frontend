import { ReactNode, useState } from "react";
import { motion } from "framer-motion";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowUpRight, BookOpen, GraduationCap, Layers, TrendingUp, Users } from "lucide-react";
import { useAppSelector } from "@/apps/campus-erp/store";

const Card = ({ i, dark, className = "", children }: { i: number; dark?: boolean; className?: string; children: ReactNode }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
    className={`rounded-3xl p-5 shadow-sm ring-1 ring-ink/5 ${dark ? "bg-ink text-white" : "bg-white"} ${className}`}>{children}</motion.div>
);
const tip = { contentStyle: { background: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 12, color: "var(--color-ink)", fontSize: 12 }, labelStyle: { color: "var(--color-ink)" }, itemStyle: { color: "var(--color-ink)" }, cursor: { stroke: "var(--color-primary)", strokeOpacity: 0.3 } };
const axis = { tick: { fill: "var(--color-ink-muted)", fontSize: 12 }, axisLine: false, tickLine: false } as const;

export default function Dashboard() {
  const st = useAppSelector((s) => s);
  const [range, setRange] = useState<"Week" | "Month">("Week");
  const { programs } = st.erp, list = st.admissions.list, sis = st.sis;
  const admitted = list.filter((a) => a.status === "Admitted");
  const sectioned = admitted.filter((a) => sis.section[a.id]).length;
  const applicationsByDay = list.reduce<Record<string, number>>((groups, application) => {
    const key = application.date.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || Number.isNaN(new Date(`${key}T00:00:00`).getTime())) return groups;
    groups[key] = (groups[key] ?? 0) + 1;
    return groups;
  }, {});
  const latestApplicationDate = Object.keys(applicationsByDay).sort().slice(-1)[0];
  const applicationTrendWeek = latestApplicationDate
    ? Array.from({ length: 7 }, (_, index) => {
      const date = new Date(`${latestApplicationDate}T00:00:00`);
      date.setDate(date.getDate() - (6 - index));
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      return { d: date.toLocaleDateString("en", { month: "short", day: "numeric" }), v: applicationsByDay[key] ?? 0 };
    })
    : [];
  const applicationsByMonth = list.reduce<Record<string, { d: string; v: number }>>((groups, application) => {
    const key = application.date.slice(0, 7);
    const date = new Date(`${key}-01T00:00:00`);
    if (!/^\d{4}-\d{2}$/.test(key) || Number.isNaN(date.getTime())) return groups;
    const current = groups[key] ?? { d: date.toLocaleDateString("en", { month: "short", year: "2-digit" }), v: 0 };
    current.v += 1;
    groups[key] = current;
    return groups;
  }, {});
  const applicationTrendMonth = Object.entries(applicationsByMonth).sort(([a], [b]) => a.localeCompare(b)).map(([, value]) => value);
  const applicationChartData = range === "Week" ? applicationTrendWeek : applicationTrendMonth;
  const progress = [
    { l: "Admitted students assigned to sections", v: admitted.length ? (sectioned / admitted.length) * 100 : 0 },
    { l: "Programmes with credit structures", v: programs.length ? (programs.filter((program) => program.credits > 0).length / programs.length) * 100 : 0 },
    { l: "Applications with a decision", v: list.length ? (list.filter((application) => application.status !== "Applied").length / list.length) * 100 : 0 },
  ];
  const kpis = [
    { label: "Degree programmes", value: String(programs.length), delta: "Configured programmes", icon: Layers, tone: "bg-rose-50 text-primary border-rose-100" },
    { label: "Enrolled students", value: String(admitted.length), delta: `${list.length} applicants`, icon: GraduationCap, tone: "bg-amber-50 text-amber-800 border-amber-100" },
    { label: "Course catalogue", value: String(st.erp.courses.length), delta: "Academic course records", icon: BookOpen, tone: "bg-blue-50 text-blue-700 border-blue-100" },
    { label: "Students in sections", value: String(sectioned), delta: "Section assignments", icon: Users, tone: "bg-slate-100 text-slate-800 border-slate-200" },
  ];
  const bars = programs.map((p) => ({ p: p.code, v: p.credits }));

  return (
    <div className="space-y-4 pb-6">
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <motion.div key={k.label} whileHover={{ y: -3 }} className="contents">
            <Card i={i} className="border border-slate-200/80 bg-white">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{k.label}</span>
                <span className={`grid size-9 place-items-center rounded-xl border ${k.tone}`}>
                  <k.icon className="size-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-black tracking-tight text-slate-900">{k.value}</p>
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                <TrendingUp className="size-3 text-primary" />{k.delta}
              </span>
            </Card>
          </motion.div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card i={4} className="lg:col-span-2 border border-slate-200/80 bg-white">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900">Applications Received</h3>
              <p className="text-xs text-slate-400">Applications grouped from the current workspace records</p>
            </div>
            <div className="flex rounded-xl bg-slate-100 p-1">
              {(["Week", "Month"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition ${range === r ? "bg-primary text-white shadow-xs" : "text-slate-500 hover:text-slate-900"}`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          {applicationChartData.length ? <div className="mt-5 h-64">
            <ResponsiveContainer>
              <AreaChart data={applicationChartData}>
                <defs>
                  <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--color-line)" />
                <XAxis dataKey="d" {...axis} />
                <YAxis {...axis} width={28} />
                <Tooltip {...tip} />
                <Area type="monotone" dataKey="v" name="Applications" stroke="var(--color-primary)" strokeWidth={2.5} fill="url(#g)" />
              </AreaChart>
            </ResponsiveContainer>
          </div> : <p className="py-16 text-center text-sm text-slate-500">Application records will appear here when available.</p>}
        </Card>
        <Card i={5} className="border border-slate-200/80 bg-white">
          <h3 className="font-bold text-slate-900">Academic Target Progress</h3>
          <p className="text-xs text-slate-400">Institutional milestones for current session</p>
          <div className="mt-5 space-y-4">
            {progress.map((g) => (
              <div key={g.l}>
                <div className="mb-1.5 flex justify-between text-xs font-semibold text-slate-700">
                  <span>{g.l}</span>
                  <span className="font-mono font-bold text-primary">{g.v.toFixed(0)}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${g.v}%` }} className="h-2 rounded-full bg-primary" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card i={6} className="border border-slate-200/80 bg-white">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900">Recent Applicants</h3>
            <ArrowUpRight className="size-4 text-slate-400" />
          </div>
          <ul className="mt-3">
            {list.length === 0 && <li className="py-6 text-xs text-slate-400">No applicants yet. Submissions appear here.</li>}
            {list.slice(0, 5).map((a) => (
              <li key={a.id} className="flex items-center justify-between border-b border-slate-100 py-2.5 last:border-0">
                <div>
                  <p className="text-xs font-bold text-slate-900">{a.name}</p>
                  <p className="text-[10px] text-slate-400">{a.programCode} · {a.admission}</p>
                </div>
                <span className="rounded-full bg-rose-50 border border-rose-200/60 px-2.5 py-0.5 text-[10px] font-bold text-primary">
                  {a.status}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card i={7} className="lg:col-span-2 border border-slate-200/80 bg-white">
          <h3 className="font-bold text-slate-900">Credit Hours by Degree Program</h3>
          <p className="text-xs text-slate-400">Curriculum credit structures</p>
          <div className="mt-5 h-56">
            <ResponsiveContainer>
              <BarChart data={bars}>
                <CartesianGrid vertical={false} stroke="var(--color-line)" />
                <XAxis dataKey="p" {...axis} />
                <YAxis {...axis} width={40} />
                <Tooltip {...tip} cursor={{ fill: "var(--color-primary-soft)" }} formatter={(v) => `${Number(v)} credits`} />
                <Bar dataKey="v" name="Credits" fill="var(--color-primary)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
