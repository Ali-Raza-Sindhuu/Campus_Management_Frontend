import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowRight, Clock3, GraduationCap, Layers3 } from "lucide-react";
import { PageHero } from "@/components/shared/PageHero";
import { UniversityImage } from "@/components/shared/UniversityImage";
import { publicImages } from "@/data/publicImages";
import { ApplyLink } from "@/components/shared/ApplyLink";
import { getApiErrorMessage } from "@/services/apiErrors";
import { ApiError } from "@/services/apiClient";
import { getPublicCurriculumOutline, getPublicPrograms, publicProgrammeLevel } from "@/services/publicContentService";
import { captureProgramLead, getPublicProgramBySlug } from "@/modules/academic/catalog/api/catalogApi";
import type { ApplyDisabledReason, PublicProgramDetail } from "@/modules/academic/catalog/types/catalog";
import { paths } from "@/routes/paths";
import { NotFoundPage } from "@/pages/public/NotFoundPage";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

const applyDisabledMessages: Record<ApplyDisabledReason, string> = {
  NO_PUBLISHED_INTAKE: "There is no published intake available for this programme.",
  APPLICATION_WINDOW_NOT_OPEN: "The application window has not opened yet.",
  APPLICATION_WINDOW_CLOSED: "The application window is closed.",
  NO_SEATS_AVAILABLE: "No seats are available in the current intake.",
  INTAKE_CLOSED: "There is no open intake for this programme.",
};

export function ProgrammeDetailPage() {
  const { id } = useParams();
  const programmeId = Number(id);
  const validProgrammeId = Number.isSafeInteger(programmeId) && programmeId > 0;
  const isSlugRoute = Boolean(id) && !validProgrammeId;
  const catalogQuery = useQuery({
    queryKey: ["public-program-catalog-detail", id],
    queryFn: () => getPublicProgramBySlug(id!),
    enabled: Boolean(id),
    retry: false,
  });
  const outlineQuery = useQuery({
    queryKey: ["public-curriculum-outline", programmeId],
    queryFn: () => getPublicCurriculumOutline(programmeId),
    enabled: validProgrammeId && catalogQuery.isError,
    retry: false,
  });
  const relatedQuery = useQuery({
    queryKey: ["public-programmes", "related"],
    queryFn: () => getPublicPrograms(1, 100),
    retry: false,
  });

  if (!id) return <NotFoundPage />;
  if (isSlugRoute || validProgrammeId) {
    if (catalogQuery.isPending) return <p role="status" className="p-8">Loading programme…</p>;
    if (catalogQuery.data && "redirectTo" in catalogQuery.data) {
      return <Navigate to={`${paths.programs}/${catalogQuery.data.redirectTo}`} replace />;
    }
    if (catalogQuery.data) return <CatalogProgrammeDetail program={catalogQuery.data} />;
    if (isSlugRoute && catalogQuery.isError && catalogQuery.error instanceof ApiError && catalogQuery.error.status === 404) return <NotFoundPage />;
    if (isSlugRoute && catalogQuery.isError) return <p role="alert" className="p-8 text-rose-700">{getApiErrorMessage(catalogQuery.error, "Unable to load programme information.")}</p>;
    if (isSlugRoute) return <NotFoundPage />;
  }
  if (!validProgrammeId) return <NotFoundPage />;
  if (outlineQuery.isPending) return <p role="status" className="p-8">Loading programme…</p>;
  if (outlineQuery.isError && outlineQuery.error instanceof ApiError && outlineQuery.error.status === 404) return <NotFoundPage />;
  if (outlineQuery.isError) return <p role="alert" className="p-8 text-rose-700">{getApiErrorMessage(outlineQuery.error, "Unable to load programme information.")}</p>;

  const outline = outlineQuery.data;
  if (!outline) return <NotFoundPage />;
  const rawProgramme = outline.program;
  const programme = {
    id: String(rawProgramme.id),
    name: rawProgramme.name,
    level: publicProgrammeLevel(rawProgramme.degreeType?.awardLevel ?? rawProgramme.academicLevel),
    faculty: rawProgramme.faculty?.name ?? "Not specified",
    duration: rawProgramme.duration ?? "Not specified",
    summary: rawProgramme.description ?? "",
  };
  const related = (relatedQuery.data?.rows ?? []).filter((item) => item.id !== programme.id && item.faculty === programme.faculty).slice(0, 3);
  const selectedVersion = outline?.selectedVersion;

  return (
    <>
      <PageHero
        eyebrow={programme.faculty}
        title={programme.name}
        description={programme.summary || "Programme overview has not been published."}
        actions={<ApplyLink href={null} disabledReason="Application availability cannot be verified from this programme link." className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover" label="Apply to this programme" />}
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
            <UniversityImage src={publicImages.laboratory} alt="Campus learning environment" className="aspect-[16/7] rounded-2xl" />
            <h2 className="mt-9 text-2xl font-semibold">Overview</h2>
            <p className="mt-4 max-w-3xl leading-7 text-ink-muted">{programme.summary || "Programme information is not available."}</p>
            <div className="mt-12">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Explore the curriculum</p>
              <h2 className="mt-2 text-2xl font-semibold">Published course outline</h2>
              <p className="mt-2 text-sm text-ink-muted">Courses, credit hours, and prerequisites shown here come from the published curriculum.</p>
              {!selectedVersion ? (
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
            <ApplyLink href={null} disabledReason="Application availability cannot be verified from this programme link." className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover" label="Apply now" />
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

function CatalogProgrammeDetail({ program }: { program: PublicProgramDetail }) {
  const [intakeId, setIntakeId] = useState<number | ''>(program.applyTarget?.intakeId ?? program.intakes[0]?.id ?? '');
  const [lead, setLead] = useState({ name: '', email: '', message: '' });
  useEffect(() => {
    setIntakeId(program.applyTarget?.intakeId ?? program.intakes[0]?.id ?? '');
    document.title = program.seo_title || `${program.name} | NorthBridge University`;
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.append(description);
    }
    description.content = program.seo_description || program.summary || program.description || '';
  }, [program]);
  const leadMutation = useMutation({
    mutationFn: () => captureProgramLead({
      ...lead,
      programId: program.programId,
      intakeId: Number(intakeId),
    }),
  });
  const relatedQuery = useQuery({
    queryKey: ["public-programmes", "related"],
    queryFn: () => getPublicPrograms(1, 100),
    retry: false,
  });
  const related = (relatedQuery.data?.rows ?? []).filter((item) => item.id !== String(program.applyTarget?.programId)).slice(0, 3);
  const coursesBySemester = new Map<number, PublicProgramDetail["curriculum"]>();
  for (const course of program.curriculum) {
    coursesBySemester.set(course.semester_number, [...(coursesBySemester.get(course.semester_number) ?? []), course]);
  }
  const disabledReason = program.applyDisabledReason
    ? applyDisabledMessages[program.applyDisabledReason]
    : program.applyTarget ? undefined : "Applications are currently unavailable.";
  const academicLevel = program.degree_level_name ?? program.academic_level ?? "Not specified";
  const mode = program.study_mode ?? "Not specified";

  return (
    <>
      <PageHero
        eyebrow={program.code}
        title={program.title || program.name}
        description={program.summary || program.description || "Programme overview has not been published."}
        actions={
          <ApplyLink
            href={program.applyTarget?.url ?? null}
            disabledReason={disabledReason}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover"
            label="Apply to this programme"
          />
        }
      />
      <section className="bg-white py-12 md:py-16">
        <div className="public-container grid gap-3 sm:grid-cols-3">
          {[
            { Icon: GraduationCap, label: "Study level", value: academicLevel },
            { Icon: Clock3, label: "Study mode", value: mode },
            { Icon: Layers3, label: "Courses in published curriculum", value: String(program.curriculum.length) },
          ].map(({ Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3 rounded-xl bg-portal-paper p-5">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div><p className="text-xs text-ink-muted">{label}</p><p className="mt-1 text-sm font-semibold capitalize">{value}</p></div>
            </div>
          ))}
        </div>
      </section>
      <section className="bg-white pb-20 md:pb-24">
        <div className="public-container grid gap-10 lg:grid-cols-[1fr_320px]">
          <div>
            <UniversityImage src={program.bannerUrl ?? publicImages.laboratory} alt="Campus learning environment" className="aspect-[16/7] rounded-2xl" />
            <h2 className="mt-9 text-2xl font-semibold">Overview</h2>
            <p className="mt-4 max-w-3xl leading-7 text-ink-muted">{program.description || program.summary || "Programme information is not available."}</p>
            {program.highlights?.length ? <section className="mt-8"><h2 className="text-xl font-semibold">Programme highlights</h2><ul className="mt-3 list-disc space-y-2 pl-6">{program.highlights.map((item) => <li key={item.title}><strong>{item.title}:</strong> {item.text}</li>)}</ul></section> : null}
            {program.career_outcomes?.length ? <section className="mt-8"><h2 className="text-xl font-semibold">Career outcomes</h2><ul className="mt-3 list-disc space-y-2 pl-6">{program.career_outcomes.map((item) => <li key={item}>{item}</li>)}</ul></section> : null}
            {program.faqs?.length ? <section className="mt-8"><h2 className="text-xl font-semibold">Frequently asked questions</h2>{program.faqs.map((faq) => <details key={faq.position} className="border-b border-line py-4"><summary className="cursor-pointer font-medium">{faq.question}</summary><p className="mt-3 text-sm leading-6 text-ink-muted">{faq.answer}</p></details>)}</section> : null}
            <div className="mt-12">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Explore the curriculum</p>
              <h2 className="mt-2 text-2xl font-semibold">Published course outline</h2>
              <p className="mt-2 text-sm text-ink-muted">Courses and credit hours shown here come from the published curriculum.</p>
              {coursesBySemester.size === 0 ? (
                <div className="mt-4 rounded-2xl border border-line bg-portal-paper p-6 text-sm text-ink-muted">No published curriculum is available for this programme yet.</div>
              ) : (
                <div className="mt-4 space-y-4">
                  {[...coursesBySemester.entries()].map(([semesterNumber, courses]) => (
                    <section key={semesterNumber} className="rounded-2xl border border-line bg-white p-5">
                      <h3 className="text-lg font-semibold">Semester {semesterNumber}</h3>
                      <ul className="mt-4 divide-y divide-line">
                        {courses.map((course) => (
                          <li key={`${course.course_code}-${semesterNumber}`} className="flex flex-wrap justify-between gap-2 py-4 first:pt-0 last:pb-0">
                            <div>
                              <p className="font-semibold">{course.course_code} · {course.course_name}</p>
                              <p className="mt-1 text-xs text-ink-muted">{course.classification}</p>
                            </div>
                            <p className="text-sm font-medium">{course.credit_hours} credits</p>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </div>
          </div>
          <aside className="h-fit rounded-2xl bg-primary-soft p-6 lg:sticky lg:top-24">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Take the next step</p>
            <h2 className="mt-3 text-xl font-semibold">Interested in {program.name}?</h2>
            <p className="mt-3 text-sm leading-6 text-ink-muted">Start an application or contact admissions if you would like guidance before applying.</p>
            <ApplyLink
              href={program.applyTarget?.url ?? null}
              disabledReason={disabledReason}
              className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover"
              label="Apply now"
            />
            {program.intakes.length > 0 ? (
              <form className="mt-6 space-y-3 border-t border-primary/15 pt-5" onSubmit={(event) => { event.preventDefault(); leadMutation.mutate(); }}>
                <h3 className="font-semibold">Ask about this programme</h3>
                <label htmlFor="programme-enquiry-intake" className="block text-sm font-medium">Intake</label>
                <select id="programme-enquiry-intake" value={intakeId} onChange={(event) => setIntakeId(Number(event.target.value))} className="h-10 w-full rounded-md border border-line bg-white px-3 text-sm">
                  {program.intakes.map((intake) => <option key={intake.id} value={intake.id}>{intake.name}</option>)}
                </select>
                <Input aria-label="Your name" required minLength={2} value={lead.name} onChange={(event) => setLead({ ...lead, name: event.target.value })} placeholder="Full name" />
                <Input aria-label="Your email" type="email" required value={lead.email} onChange={(event) => setLead({ ...lead, email: event.target.value })} placeholder="Email address" />
                <Textarea aria-label="Your enquiry" required minLength={10} value={lead.message} onChange={(event) => setLead({ ...lead, message: event.target.value })} placeholder="How can we help?" />
                <Button type="submit" disabled={leadMutation.isPending || intakeId === ''} className="w-full">{leadMutation.isPending ? 'Sending…' : 'Send enquiry'}</Button>
                {leadMutation.isSuccess && <p role="status" className="text-sm text-ink-muted">Enquiry received. Reference: {leadMutation.data.reference}</p>}
                {leadMutation.isError && <p role="alert" className="text-sm text-danger">{getApiErrorMessage(leadMutation.error, 'Unable to send your enquiry.')}</p>}
              </form>
            ) : <Link to={paths.contact} className="mt-2 inline-flex min-h-11 w-full items-center justify-center text-sm font-medium text-ink hover:text-primary">Ask us a question</Link>}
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
