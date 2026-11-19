import { useMemo, useState } from "react";
import { ArrowLeft, BookOpen, Star, Save, CheckCircle2 } from "lucide-react";

const rubric = [
  ["Research contribution", "Originality, relevance, and significance of the research."],
  ["Methodology", "Appropriateness and rigor of the research methods."],
  ["Subject expertise", "Command of the research area and supporting literature."],
  ["Presentation quality", "Clarity, structure, and effective use of presentation material."],
  ["Discussion and responses", "Ability to address questions and defend research decisions."],
];

export default function ResearchSeminarEvaluationPage() {
  const [scores, setScores] = useState([4, 4, 5, 4, 4]);
  const [title, setTitle] = useState("Responsible AI for Higher Education");
  const [comments, setComments] = useState("");
  const [recommendation, setRecommendation] = useState("Recommend");
  const [saved, setSaved] = useState(false);
  const total = useMemo(() => scores.reduce((a, b) => a + b, 0), [scores]);

  return <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8"><div className="mx-auto max-w-5xl space-y-5">
    <div><button className="mb-3 inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft size={16}/> Interviews</button><p className="text-sm font-medium text-blue-600">Recruitment / Evaluation</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Research seminar evaluation</h1><p className="mt-1 text-sm text-slate-500">Assess research depth, academic contribution, and seminar delivery.</p></div>
    {saved && <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={17}/> Evaluation saved in this demo session.</div>}
    <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
      <section className="rounded-xl border bg-white p-5 sm:p-6">
        <div className="flex items-center gap-3 border-b pb-4"><div className="rounded-xl bg-blue-50 p-3 text-blue-700"><BookOpen size={22}/></div><div><h2 className="font-semibold text-slate-900">Dr. Ayesha Malik</h2><p className="text-sm text-slate-500">Assistant Professor · Computer Science · APP-2026-0148</p></div></div>
        <label className="mt-5 block text-sm font-semibold text-slate-700">Seminar title<input value={title} onChange={e=>setTitle(e.target.value)} className="mt-2 h-11 w-full rounded-lg border px-3 font-normal"/></label>
        <h3 className="mt-6 font-semibold text-slate-900">Evaluation rubric</h3>
        <div className="mt-4 space-y-5">{rubric.map(([name, desc], i) => <div key={name} className="border-b border-slate-100 pb-4 last:border-0"><div className="flex flex-wrap justify-between gap-2"><div><p className="text-sm font-semibold text-slate-800">{name}</p><p className="mt-1 text-xs text-slate-500">{desc}</p></div><span className="text-sm font-semibold">{scores[i]}/5</span></div><div className="mt-2 flex gap-2">{[1,2,3,4,5].map(n=><button key={n} onClick={()=>setScores(old=>old.map((v,j)=>i===j?n:v))} aria-label={`${name}: ${n} out of 5`} className={`rounded-lg p-2 ${scores[i]>=n?"text-amber-500":"text-slate-200"} hover:bg-amber-50`}><Star size={20} fill={scores[i]>=n?"currentColor":"none"}/></button>)}</div></div>)}</div>
        <label className="mt-5 block text-sm font-semibold text-slate-700">Evaluator comments<textarea value={comments} onChange={e=>setComments(e.target.value)} rows={4} placeholder="Document the candidate's research strengths, limitations, and responses..." className="mt-2 w-full rounded-lg border p-3 text-sm font-normal outline-none focus:border-blue-500"/></label>
        <label className="mt-5 block text-sm font-semibold text-slate-700">Recommendation<select value={recommendation} onChange={e=>setRecommendation(e.target.value)} className="mt-2 h-11 w-full rounded-lg border bg-white px-3 text-sm font-normal"><option>Strongly recommend</option><option>Recommend</option><option>Hold for discussion</option><option>Do not recommend</option></select></label>
        <button onClick={()=>setSaved(true)} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><Save size={16}/> Save evaluation</button>
      </section>
      <aside className="h-fit space-y-4"><div className="rounded-xl border bg-white p-5"><h2 className="font-semibold text-slate-900">Seminar score</h2><p className="mt-4 text-4xl font-bold text-slate-900">{total}<span className="text-base font-medium text-slate-400"> / 25</span></p><div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{width:`${total/25*100}%`}}/></div><p className="mt-3 text-sm text-slate-600">Average: <strong>{(total/5).toFixed(1)} / 5</strong></p></div><div className="rounded-xl border border-blue-100 bg-blue-50 p-4"><p className="text-sm font-semibold text-blue-900">Evaluation guidance</p><p className="mt-2 text-sm leading-6 text-blue-800/80">Use the approved academic rubric and record evidence from the seminar and question period.</p></div></aside>
    </div>
  </div></div>;
}
