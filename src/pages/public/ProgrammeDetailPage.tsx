import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Clock3, GraduationCap, Layers3 } from "lucide-react";
import { PageHero } from "@/components/shared/PageHero";
import { UniversityImage } from "@/components/shared/UniversityImage";
import { publicImages } from "@/data/publicImages";
import { getApiErrorMessage } from "@/services/apiErrors";
import { getPublicCurriculumOutline, getPublicPrograms } from "@/services/publicContentService";
import { paths } from "@/routes/paths";
import { NotFoundPage } from "@/pages/public/NotFoundPage";

export function ProgrammeDetailPage() {
  const { id } = useParams();
  const programmeId = Number(id);
  const validProgrammeId = Number.isSafeInteger(programmeId) && programmeId > 0;
  const programmesQuery = useQuery({ queryKey: ["public-programmes"], queryFn: getPublicPrograms, retry: false });
  const outlineQuery = useQuery({
    queryKey: ["public-curriculum-outline", programmeId],
    queryFn: () => getPublicCurriculumOutline(programmeId),
    enabled: validProgrammeId,
    retry: false,
  });
  const programme = programmesQuery.data?.find((item) => item.id === id);

  if (programmesQuery.isPending) return <p role="status" className="p-8">Loading programme…</p>;
  if (programmesQuery.isError) return <p role="alert" className="p-8 text-rose-700">{getApiErrorMessage(programmesQuery.error, "Unable to load programmes.")}</p>;
  if (!programme) return <NotFoundPage />;

  const related = (programmesQuery.data ?? []).filter((item) => item.id !== programme.id && item.faculty === programme.faculty).slice(0, 3);
  const outline = outlineQuery.data;
  const selectedVersion = outline?.selectedVersion;

  return (
    <>
      <PageHero
        eyebrow={programme.faculty}
        title={programme.name}
        description={programme.summary}
        actions={<Link to={paths.admissionsApply} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover">Apply to this programme<ArrowRight className="h-4 w-4" /></Link>}
      />
      <section className="bg-white py-12 md:py-16">
        <div className="public-container grid gap-3 sm:grid-cols-3">
          {[
            { Icon: GraduationCap, label: "Study level", value: programme.level },
            { Icon: Clock3, label: "Typical duration", value: programme.duration },
            { Icon: Layers3, label: "Academic community", value: programme.faculty },
          ].map(({ Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3 rounded-xl bg-portal-paper p-5">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div><p className="text-xs text-ink-muted">{label}</p><p className="mt-1 text-sm font-semibold capitalize">{value || "Not specified"}</p></div>
            </div>
          ))}
        </div>
      </section>
      <section className="bg-white pb-20 md:pb-24">
        <div className="public-container grid gap-10 lg:grid-cols-[1fr_320px]">
          <div>
            <UniversityImage src={publicImages.laboratory} alt={`${programme.name} learning environment`} className="aspect-[16/7] rounded-2xl" />
            <h2 className="mt-9 text-2xl font-semibold">Overview</h2>
            <p className="mt-4 max-w-3xl leading-7 text-ink-muted">{programme.summary || "Programme information is not available."}</p>
            <div className="mt-12">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Explore the curriculum</p>
              <h2 className="mt-2 text-2xl font-semibold">Published course outline</h2>
              <p className="mt-2 text-sm text-ink-muted">Courses, credit hours, and prerequisites shown here come from the published curriculum.</p>
              {outlineQuery.isPending ? (
                <p role="status" className="mt-4 rounded-2xl border border-line bg-portal-paper p-6 text-sm text-ink-muted">Loading the published curriculum…</p>
              ) : outlineQuery.isError ? (
                <div role="alert" className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
                  {getApiErrorMessage(outlineQuery.error, "Unable to load the published curriculum outline.")}
                  <button type="button" className="ml-2 font-semibold underline" onClick={() => void outlineQuery.refetch()}>Retry</button>
                </div>
              ) : !selectedVersion ? (
                <div className="mt-4 rounded-2xl border border-line bg-portal-paper p-6 text-sm text-ink-muted">No published curriculum is available for this programme yet.</div>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="rounded-xl bg-primary-soft p-4 text-sm">
                    <p className="font-semibold">{selectedVersion.name} · Version {selectedVersion.versionNumber}</p>
                    <p className="mt-1 text-ink-muted">{outline.totals?.totalCredits ?? 0} total credit hours · Effective {selectedVersion.effectiveFrom}</p>
                  </div>
                  {selectedVersion.semesters.length === 0 ? (
                    <p className="rounded-xl border border-line p-5 text-sm text-ink-muted">This published curriculum has no semester outline.</p>
                  ) : selectedVersion.semesters.map((semester) => (
                    <section key={`${selectedVersion.id}-${semester.semesterNumber}`} className="rounded-2xl border border-line bg-white p-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-lg font-semibold">Semester {semester.semesterNumber}: {semester.name}</h3>
                        <p className="text-sm text-ink-muted">{semester.plannedCredits} credits planned{semester.typicalSeason ? ` · ${semester.typicalSeason}` : ""}</p>
                      </div>
                      {(semester.minimumCredits != null || semester.maximumCredits != null) && <p className="mt-1 text-xs text-ink-muted">Credit range: {semester.minimumCredits ?? "—"}–{semester.maximumCredits ?? "—"}</p>}
                      {semester.courses.length === 0 ? <p className="mt-4 text-sm text-ink-muted">No courses are listed for this semester.</p> : (
                        <ul className="mt-4 divide-y divide-line">
                          {semester.courses.map((course) => (
                            <li key={course.allocationId} className="py-4 first:pt-0 last:pb-0">
                              <div className="flex flex-wrap justify-between gap-2">
                                <div><p className="font-semibold">{course.code} · {course.name}</p><p className="mt-1 text-xs text-ink-muted">{course.classification}{course.isMandatory ? " · Required" : " · Elective"}{course.electiveGroup ? ` · ${course.electiveGroup.name}` : ""}</p></div>
                                <p className="text-sm font-medium">{course.credits} credits ({course.theoryCreditHours} theory + {course.practicalCreditHours} lab)</p>
                              </div>
                              {course.prerequisites.length > 0 && <p className="mt-2 text-xs text-ink-muted">Prerequisites: {course.prerequisites.map((item) => `${item.code}${item.minimumGrade ? ` (minimum ${item.minimumGrade})` : ""}`).join(", ")}</p>}
                              {course.corequisites.length > 0 && <p className="mt-1 text-xs text-ink-muted">Corequisites: {course.corequisites.map((item) => item.code).join(", ")}</p>}
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-12">
              <h2 className="text-xl font-semibold">Entry guidance</h2>
              <p className="mt-2 text-sm leading-6 text-ink-muted">Entry requirements depend on the programme and applicant background. Review the current admissions guidance and contact the university to confirm details.</p>
              <Link to={paths.admissions} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">Admissions guide<ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
          <aside className="h-fit rounded-2xl bg-primary-soft p-6 lg:sticky lg:top-24">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Take the next step</p>
            <h2 className="mt-3 text-xl font-semibold">Interested in {programme.name}?</h2>
            <p className="mt-3 text-sm leading-6 text-ink-muted">Start an application or contact admissions if you would like guidance before applying.</p>
            <Link to={paths.admissionsApply} className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">Apply now<ArrowRight className="h-4 w-4" /></Link>
            <Link to={paths.contact} className="mt-2 inline-flex min-h-11 w-full items-center justify-center text-sm font-medium text-ink hover:text-primary">Ask us a question</Link>
          </aside>
        </div>
      </section>
      {related.length > 0 && (
        <section className="bg-primary-soft py-20 md:py-24">
          <div className="public-container">
            <h2 className="text-2xl font-semibold">Related programmes</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {related.map((item) => <Link key={item.id} to={`${paths.programs}/${item.id}`} className="public-lift rounded-xl border border-white bg-white p-5"><p className="text-xs uppercase tracking-wider text-ink-muted">{item.duration}</p><h3 className="mt-2 font-semibold">{item.name}</h3><span className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">Explore<ArrowRight className="h-4 w-4" /></span></Link>)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
