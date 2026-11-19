import { ReactNode, useState } from "react";
import { motion } from "framer-motion";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowUpRight, BookOpen, GraduationCap, Layers, TrendingUp, Users } from "lucide-react";
import { useAppSelector } from "@/apps/campus-erp/store";

const Card = ({ i, dark, className = "", children }: { i: number; dark?: boolean; className?: string; children: ReactNode }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
    className={`rounded-3xl p-5 shadow-sm ring-1 ring-ink/5 ${dark ? "bg-ink text-white" : "bg-white"} ${className}`}>{children}</motion.div>
);
const tip = { contentStyle: { background: "#1f2023", border: 0, borderRadius: 12, color: "#fff", fontSize: 12 }, labelStyle: { color: "#fff" }, itemStyle: { color: "#fff" }, cursor: { stroke: "#ff474d", strokeOpacity: 0.3 } };
const axis = { tick: { fill: "rgb(31 32 35 / 0.5)", fontSize: 12 }, axisLine: false, tickLine: false } as const;
const SERIES = { Week: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => ({ d, v: [4, 7, 5, 9, 6, 11][i] })), Month: ["W1", "W2", "W3", "W4"].map((d, i) => ({ d, v: [28, 41, 35, 52][i] })) };

export default function Dashboard() {
  const st = useAppSelector((s) => s);
  const [range, setRange] = useState<"Week" | "Month">("Week");
  const { programs } = st.erp, list = st.admissions.list, sis = st.sis;
  const admitted = list.filter((a) => a.status === "Admitted");
  const sectioned = admitted.filter((a) => sis.section[a.id]).length;
  const kpis = [
    { label: "Degree programmes", value: String(programs.length), delta: "Configured programmes", icon: Layers },
    { label: "Enrolled students", value: String(admitted.length), delta: `${list.length} applicants`, icon: GraduationCap },
    { label: "Course catalogue", value: String(st.erp.courses.length), delta: "Academic course records", icon: BookOpen },
    { label: "Students in sections", value: String(sectioned), delta: "Section assignments", icon: Users },
  ];
  const goals = [
    { l: "Admissions target (120)", v: Math.min(100, (admitted.length / 120) * 100) },
    { l: "Students placed in sections", v: admitted.length ? (sectioned / admitted.length) * 100 : 0 },
    { l: "Programs configured", v: Math.min(100, (programs.length / 10) * 100) },
  ];
  const bars = programs.map((p) => ({ p: p.code, v: p.credits }));

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <motion.div key={k.label} whileHover={{ y: -3 }} className="contents">
            <Card i={i} dark={i === 0}>
              <div className="flex items-center justify-between"><span className={`text-sm ${i === 0 ? "text-white/60" : "text-ink/60"}`}>{k.label}</span>
                <span className="grid size-9 place-items-center rounded-full bg-brand text-white"><k.icon className="size-4" /></span></div>
              <p className="mt-4 text-3xl font-semibold tracking-tight">{k.value}</p>
              <span className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${i === 0 ? "bg-white/10 text-white" : "bg-brand-soft text-brand"}`}><TrendingUp className="size-3" />{k.delta}</span>
            </Card>
          </motion.div>))}
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <Card i={4} className="lg:col-span-2">
          <div className="flex items-center justify-between"><div><h3 className="font-semibold">Applications received</h3><p className="text-xs text-ink/60">Sample trend data</p></div>
            <div className="flex rounded-full bg-ink/5 p-1">{(["Week", "Month"] as const).map((r) => (
              <button key={r} onClick={() => setRange(r)} className={`rounded-full px-3 py-1 text-xs font-medium transition ${range === r ? "bg-ink text-white" : "text-ink/60"}`}>{r}</button>))}</div></div>
          <div className="mt-4 h-64"><ResponsiveContainer>
            <AreaChart data={SERIES[range]}>
              <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ff474d" stopOpacity={0.4} /><stop offset="100%" stopColor="#ff474d" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="rgb(31 32 35 / 0.06)" /><XAxis dataKey="d" {...axis} /><YAxis {...axis} width={28} /><Tooltip {...tip} />
              <Area type="monotone" dataKey="v" name="Applications" stroke="#ff474d" strokeWidth={2.5} fill="url(#g)" />
            </AreaChart></ResponsiveContainer></div>
        </Card>
        <Card i={5}>
          <h3 className="font-semibold">Goals progress</h3>
          <div className="mt-4 space-y-4">{goals.map((g) => (
            <div key={g.l}><div className="mb-1 flex justify-between text-sm"><span>{g.l}</span><span className="text-ink/60">{g.v.toFixed(0)}%</span></div>
              <div className="h-2 rounded-full bg-ink/10"><motion.div initial={{ width: 0 }} animate={{ width: `${g.v}%` }} className="h-2 rounded-full bg-brand" /></div></div>))}</div>
        </Card>
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <Card i={6}>
          <div className="flex items-center justify-between"><h3 className="font-semibold">Recent applicants</h3><ArrowUpRight className="size-4 text-ink/60" /></div>
          <ul className="mt-3">{list.length === 0 && <li className="py-6 text-sm text-ink/60">No walk-ins yet. New applications appear here.</li>}
            {list.slice(0, 5).map((a) => (
              <li key={a.id} className="flex items-center justify-between border-b border-ink/5 py-2.5 last:border-0">
                <div><p className="text-sm font-medium">{a.name}</p><p className="text-xs text-ink/60">{a.programCode} · {a.admission}</p></div>
                <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand">{a.status}</span></li>))}</ul>
        </Card>
        <Card i={7} className="lg:col-span-2">
          <h3 className="font-semibold">Credit hours by program</h3><p className="text-xs text-ink/60">Academic program structure</p>
          <div className="mt-4 h-56"><ResponsiveContainer>
            <BarChart data={bars}><CartesianGrid vertical={false} stroke="rgb(31 32 35 / 0.06)" /><XAxis dataKey="p" {...axis} /><YAxis {...axis} width={40} />
              <Tooltip {...tip} cursor={{ fill: "rgb(31 32 35 / 0.04)" }} formatter={(v) => `${Number(v)} credits`} /><Bar dataKey="v" name="Rate" fill="#ff474d" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </Card>
      </div>
    </div>
  );
}
