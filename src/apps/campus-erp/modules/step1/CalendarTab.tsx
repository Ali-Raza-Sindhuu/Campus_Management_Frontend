import { Input } from "@/apps/campus-erp/components/ui/input";
import { Calendar, setCalendar, setPolicy } from "@/apps/campus-erp/store/erpSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { Field } from "./common";

const dates: [keyof Calendar, string][] = [
  ["admissionsOpen", "Admissions open"], ["classesCommence", "Classes commence"], ["addDropDeadline", "Add/Drop deadline"],
  ["midtermWeek", "Midterm week begins"], ["finalExams", "Final exams begin"],
];

export default function CalendarTab() {
  const { calendar, policy, session } = useAppSelector((s) => s.erp);
  const dispatch = useAppDispatch(); const ro = useReadOnly();
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5 p-4">
        <h3 className="mb-3 font-semibold">{session} key dates</h3>
        <div className="space-y-3">{dates.map(([k, l]) => (
          <Field key={k} l={l}><Input type="date" disabled={ro} value={calendar[k]} onChange={(e) => dispatch(setCalendar({ [k]: e.target.value }))} /></Field>))}</div>
      </section>
      <section className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5 p-4">
        <h3 className="mb-3 font-semibold">Institutional policy rules</h3>
        <div className="space-y-3">
          <Field l="Minimum attendance % required for exams">
            <Input type="number" disabled={ro} value={policy.minAttendance} onChange={(e) => dispatch(setPolicy({ minAttendance: +e.target.value }))} /></Field>
          <Field l="Probation CGPA threshold">
            <Input type="number" step="0.01" disabled={ro} value={policy.probationCGPA} onChange={(e) => dispatch(setPolicy({ probationCGPA: +e.target.value }))} /></Field>
        </div>
      </section>
    </div>
  );
}
