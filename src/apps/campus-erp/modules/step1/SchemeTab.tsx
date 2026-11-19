import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, X } from "lucide-react";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/apps/campus-erp/components/ui/select";
import { assignCourse, crHrs, unassignCourse } from "@/apps/campus-erp/store/erpSlice";
import type { Course } from "@/apps/campus-erp/store/erpSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { Pick } from "./common";

export default function SchemeTab() {
  const programs = useAppSelector((s) => s.programMaster.list);
  const { courses, scheme } = useAppSelector((s) => s.erp);
  const dispatch = useAppDispatch();
  const readOnly = useReadOnly();
  const [programCode, setProgramCode] = useState(programs[0]?.code ?? "");
  const selectedProgram = programs.find((program) => program.code === programCode) ?? programs[0];
  const activeCode = selectedProgram?.code ?? "";
  const plan = scheme[activeCode] ?? {};
  const semesterCount = selectedProgram?.totalSemesters ?? 0;
  const courseByCode = useMemo(() => new Map(courses.map((course) => [course.code, course])), [courses]);
  const semesterByCourse: Record<string, number> = {};
  Object.entries(plan).forEach(([semester, codes]) => codes.forEach((code) => { semesterByCourse[code] = Number(semester); }));
  const assignedCodes = new Set(Object.values(plan).flat());
  const freeCourses = courses.filter((course) => !assignedCodes.has(course.code));
  const scheduledCourses = Object.values(plan).flat().map((code) => courseByCode.get(code)).filter((course): course is Course => !!course);
  const scheduledCredits = scheduledCourses.reduce((sum, course) => sum + crHrs(course), 0);
  const targetCredits = selectedProgram?.totalCreditHours ?? 0;
  const creditDifference = targetCredits - scheduledCredits;
  const categoryTotals = ["Core", "Major Elective", "General Education", "Supporting"].map((category) => ({
    category,
    count: scheduledCourses.filter((course) => course.type === category).length,
    credits: scheduledCourses.filter((course) => course.type === category).reduce((sum, course) => sum + crHrs(course), 0),
  }));
  const issues = useMemo(() => {
    const result: string[] = [];
    if (!selectedProgram) return result;
    Object.entries(plan).forEach(([semesterText, codes]) => {
      const semester = Number(semesterText);
      if (semester < 1 || semester > semesterCount) result.push(`Semester ${semester} is outside this program's ${semesterCount}-semester structure.`);
      const credits = codes.reduce((sum, code) => sum + (courseByCode.has(code) ? crHrs(courseByCode.get(code)!) : 0), 0);
      if (credits > 21) result.push(`Semester ${semester} has ${credits} credit hours, above the 21-credit maximum configured for this planner.`);
      else if (credits > 18) result.push(`Semester ${semester} has ${credits} credit hours, above the standard 18-credit load.`);
      codes.forEach((code) => {
        const course = courseByCode.get(code);
        if (!course) {
          result.push(`${code} is assigned but no longer exists in the course catalogue.`);
          return;
        }
        const missingPrerequisites = course.prereqs.filter((prerequisite) => {
          const prerequisiteSemester = semesterByCourse[prerequisite];
          return prerequisiteSemester === undefined || prerequisiteSemester >= semester;
        });
        if (missingPrerequisites.length) result.push(`${code} requires ${missingPrerequisites.join(", ")} in an earlier semester.`);
        const missingCorequisites = course.coreqs.filter((corequisite) => semesterByCourse[corequisite] !== semester);
        if (missingCorequisites.length) result.push(`${code} should be scheduled with co-requisite ${missingCorequisites.join(", ")} in the same semester.`);
        if (course.minCredits && course.minCredits > 0) {
          const earlierCredits = scheduledCourses.filter((candidate) => semesterByCourse[candidate.code] < semester).reduce((sum, candidate) => sum + crHrs(candidate), 0);
          if (earlierCredits < course.minCredits) result.push(`${code} requires ${course.minCredits} previously scheduled credit hours; this plan has ${earlierCredits} before it.`);
        }
      });
    });
    if (scheduledCredits > targetCredits) result.push(`The curriculum schedules ${scheduledCredits - targetCredits} more credit hours than the program's ${targetCredits}-credit requirement.`);
    return [...new Set(result)];
  }, [selectedProgram, plan, semesterCount, courseByCode, semesterByCourse, scheduledCourses, scheduledCredits, targetCredits]);
  const completedSemesters = Array.from({ length: semesterCount }, (_, index) => index + 1).filter((semester) => (plan[semester] ?? []).length > 0).length;

  if (!selectedProgram) {
    return <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-ink/60">Create an academic program before designing its curriculum.</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/5 lg:flex-row lg:items-end lg:justify-between">
        <div className="w-full lg:max-w-sm">
          <label className="mb-1 block text-xs font-medium text-ink/60">Academic Program</label>
          <Pick v={activeCode} set={setProgramCode} opts={programs.map((program) => program.code)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Metric label="Scheduled Credits" value={`${scheduledCredits} / ${targetCredits}`} />
          <Metric label="Courses" value={String(scheduledCourses.length)} />
          <Metric label="Semesters" value={`${completedSemesters} / ${semesterCount}`} />
          <Metric label="Remaining Credits" value={String(Math.max(0, creditDifference))} />
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div><h3 className="font-semibold">Credit-hour progress</h3><p className="text-xs text-ink/50">{selectedProgram.name} · {selectedProgram.durationYears} years · {selectedProgram.studyMode}</p></div>
          <Badge variant={creditDifference === 0 ? "default" : "secondary"}>{targetCredits ? Math.round((scheduledCredits / targetCredits) * 100) : 0}%</Badge>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.min(100, targetCredits ? (scheduledCredits / targetCredits) * 100 : 0)}%` }} /></div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {categoryTotals.map((item) => <div key={item.category} className="rounded-xl bg-ink/[0.03] p-3"><p className="text-xs text-ink/50">{item.category}</p><p className="text-lg font-semibold">{item.credits} Cr. Hrs</p><p className="text-xs text-ink/50">{item.count} courses</p></div>)}
        </div>
      </div>

      <div className={`rounded-2xl p-4 ${issues.length ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-900"}`}>
        <div className="flex items-center gap-2 font-semibold">{issues.length ? <AlertTriangle className="size-4" /> : <CheckCircle2 className="size-4" />}{issues.length ? `${issues.length} curriculum validation ${issues.length === 1 ? "issue" : "issues"}` : "No curriculum validation issues detected"}</div>
        {issues.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}
        {creditDifference > 0 && <p className="mt-2 text-sm">The curriculum still needs {creditDifference} credit hours to meet the program requirement.</p>}
        {creditDifference < 0 && <p className="mt-2 text-sm">The curriculum exceeds the program requirement by {Math.abs(creditDifference)} credit hours.</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: semesterCount }, (_, index) => index + 1).map((semester) => {
          const codes = plan[semester] ?? [];
          const semesterCourses = codes.map((code) => courseByCode.get(code)).filter((course): course is Course => !!course);
          const credits = semesterCourses.reduce((sum, course) => sum + crHrs(course), 0);
          return (
            <section key={semester} className="min-w-0 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-ink/5">
              <div className="mb-3 flex items-center justify-between gap-2"><div><h4 className="font-semibold">Semester {semester}</h4><p className="text-xs text-ink/50">{codes.length} courses</p></div><Badge className={credits > 21 ? "bg-rose-600" : credits > 18 ? "bg-amber-600" : "bg-emerald-600"}>{credits} Cr. Hrs</Badge></div>
              {credits > 18 && <p className="mb-2 text-xs text-amber-700">{credits > 21 ? "Above 21 credit hours." : "Above the standard 18-credit load."}</p>}
              <ul className="space-y-2">
                {codes.map((code) => {
                  const course = courseByCode.get(code);
                  if (!course) return <li key={code} className="rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{code} · Missing from catalogue</li>;
                  const prerequisiteWarning = course.prereqs.some((prerequisite) => semesterByCourse[prerequisite] === undefined || semesterByCourse[prerequisite] >= semester);
                  const corequisiteWarning = course.coreqs.some((corequisite) => semesterByCourse[corequisite] !== semester);
                  return <li key={code} className="flex items-start justify-between gap-2 rounded-xl bg-ink/[0.03] p-2">
                    <div className="min-w-0"><p className="break-words text-sm font-medium">{course.code} · {course.title}</p><p className="text-xs text-ink/50">{course.theory} theory + {course.lab} lab · {crHrs(course)} credits</p>{prerequisiteWarning && <p className="mt-1 text-xs text-amber-700">Prerequisite sequencing issue</p>}{corequisiteWarning && <p className="mt-1 text-xs text-amber-700">Co-requisite should be in this semester</p>}</div>
                    <Button size="icon" variant="ghost" className="size-7 shrink-0" aria-label={`Remove ${code} from semester ${semester}`} disabled={readOnly} onClick={() => dispatch(unassignCourse({ prog: activeCode, sem: semester, code }))}><X className="size-3" /></Button>
                  </li>;
                })}
              </ul>
              <div className="mt-3">
                <Select value="" onValueChange={(code) => dispatch(assignCourse({ prog: activeCode, sem: semester, code }))} disabled={readOnly || freeCourses.length === 0}>
                  <SelectTrigger><SelectValue placeholder="Assign a course" /></SelectTrigger>
                  <SelectContent>{freeCourses.map((course) => <SelectItem key={course.code} value={course.code}>{course.code} · {course.title}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </section>
          );
        })}
      </div>
      <p className="flex items-center gap-1 text-xs text-ink/50"><ChevronDown className="size-3" /> Course assignment is program-specific. A course may be used in more than one program, but only once within each program curriculum.</p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-ink/[0.03] px-3 py-2"><p className="text-[11px] text-ink/50">{label}</p><p className="font-semibold tabular-nums">{value}</p></div>;
}
