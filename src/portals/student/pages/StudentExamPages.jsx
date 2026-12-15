import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { FileText, GraduationCap, Printer } from 'lucide-react';
import { useStudentEnrollments, useStudentTerms } from '@/features/registration/queries';
import { useStudentAssessments, useStudentResults, useStudentTranscript } from '@/features/exams/queries';
import { Button, EmptyState, PageHeader, StatusBadge, Select } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

export default function StudentExamPages() {
  const resultsPage = useLocation().pathname.endsWith('/results');
  const title = resultsPage ? 'Results & transcript' : 'Assessments';
  useDocumentTitle(title);
  const terms = useStudentTerms();
  const termId = terms.data?.[0]?.id;
  const enrollments = useStudentEnrollments(termId);
  const [sectionId, setSectionId] = useState('');
  const assessments = useStudentAssessments(sectionId);
  const results = useStudentResults();
  const transcript = useStudentTranscript();
  const section = (enrollments.data ?? []).find((row) => String(row.classSectionId) === String(sectionId));
  const weighted = useMemo(() => {
    const rows = assessments.data ?? [];
    return rows
      .filter((row) => row.isPublished)
      .reduce(
        (sum, row) =>
          sum + (row.isAbsent ? 0 : (Number(row.obtainedMarks ?? 0) / Number(row.totalMarks)) * Number(row.weightPercent)),
        0,
      );
  }, [assessments.data]);
  const termGroups = useMemo(() => {
    const map = new Map();
    for (const row of results.data ?? []) {
      const group = map.get(row.termCode) ?? {
        termCode: row.termCode,
        termId: row.termId,
        sgpa: row.sgpa,
        cgpa: row.cgpa,
        attemptedCredits: row.attemptedCredits,
        earnedCredits: row.earnedCredits,
        courses: [],
      };
      if (row.resultId) group.courses.push(row);
      map.set(row.termCode, group);
    }
    return [...map.values()];
  }, [results.data]);
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={title}
        description="Published assessments and term results linked to your registered courses."
        actions={
          resultsPage && (
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="size-4" />
              Print / Save PDF
            </Button>
          )
        }
      />
      {!resultsPage && (
        <>
          <section className="rounded-xl border border-ink-200 bg-white p-5">
            <label className="text-sm font-medium">
              Course section
              <Select
                className="ml-2 w-auto max-w-full"
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
              >
                <option value="">Choose a registered course</option>
                {(enrollments.data ?? []).map((row) => (
                  <option key={row.classSectionId} value={row.classSectionId}>
                    {row.courseCode} · {row.sectionCode} — {row.courseTitle}
                  </option>
                ))}
              </Select>
            </label>
          </section>
          {!sectionId ? (
            <div className="mt-5">
              <EmptyState
                title="Choose a course"
                description="Select an enrolled course section to view its assessment components."
              />
            </div>
          ) : (
            <section className="mt-5 rounded-xl border border-ink-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold">
                    {section?.courseCode} · {section?.courseTitle}
                  </h2>
                  <p className="text-sm text-ink-500">Section {section?.sectionCode}</p>
                </div>
                <div className="rounded-lg bg-ink-50 px-4 py-2">
                  <p className="text-xs text-ink-500">Published weighted score</p>
                  <strong>{weighted.toFixed(1)}%</strong>
                </div>
              </div>
              {assessments.isLoading ? (
                <p className="mt-4 text-sm">Loading assessment components…</p>
              ) : assessments.error ? (
                <p role="alert" className="mt-4 text-sm text-danger-700">
                  {assessments.error.message}
                </p>
              ) : assessments.data?.length ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-ink-200 text-ink-500">
                        <th className="py-2">Assessment</th>
                        <th>Type</th>
                        <th>Due</th>
                        <th>Weight</th>
                        <th>Score</th>
                        <th>Weighted</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assessments.data.map((row) => (
                        <tr key={row.id} className="border-b border-ink-100">
                          <td className="py-3 font-medium">{row.name}</td>
                          <td className="capitalize">{row.componentType}</td>
                          <td>{row.dueOn ?? '—'}</td>
                          <td>{row.weightPercent}%</td>
                          <td>
                            {row.isPublished ? (
                              row.isAbsent ? (
                                'Absent'
                              ) : (
                                `${row.obtainedMarks ?? 0} / ${row.totalMarks}`
                              )
                            ) : (
                              <StatusBadge status="pending" />
                            )}
                          </td>
                          <td>
                            {row.isPublished
                              ? `${(row.isAbsent ? 0 : (Number(row.obtainedMarks ?? 0) / Number(row.totalMarks)) * Number(row.weightPercent)).toFixed(1)}%`
                              : 'Pending'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  title="No assessments published"
                  description="Your instructor will publish components and marks here."
                />
              )}
            </section>
          )}
        </>
      )}
      {resultsPage && (
        <>
          {results.isLoading ? (
            <section className="rounded-xl border border-ink-200 bg-white p-5">Loading published results…</section>
          ) : results.error ? (
            <section role="alert" className="rounded-xl border border-danger-200 bg-danger-50 p-5 text-danger-700">
              {results.error.message}
            </section>
          ) : termGroups.length ? (
            <div className="space-y-5">
              {termGroups.map((term) => (
                <section key={term.termId} className="rounded-xl border border-ink-200 bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-semibold">{term.termCode}</h2>
                      <p className="mt-1 text-sm text-ink-500">
                        Attempted {term.attemptedCredits} · earned {term.earnedCredits} credits
                      </p>
                    </div>
                    <div className="flex gap-4 text-sm">
                      <span>
                        SGPA <strong>{term.sgpa}</strong>
                      </span>
                      <span>
                        CGPA <strong>{term.cgpa}</strong>
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[580px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-ink-200 text-ink-500">
                          <th className="py-2">Course</th>
                          <th>Section</th>
                          <th>Credits</th>
                          <th>Grade</th>
                          <th>Grade points</th>
                          <th>Standing</th>
                        </tr>
                      </thead>
                      <tbody>
                        {term.courses.map((course) => (
                          <tr key={course.resultId} className="border-b border-ink-100">
                            <td className="py-3">
                              {course.courseCode} · {course.courseTitle}
                            </td>
                            <td>{course.sectionCode}</td>
                            <td>{course.creditHours}</td>
                            <td className="font-semibold">{course.letterGrade}</td>
                            <td>{course.gradePoint}</td>
                            <td>
                              <StatusBadge status={course.isPassed ? 'passed' : 'not_passed'} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No published results"
              description="Your term results will appear here after the Examination Controller publishes them."
            />
          )}
          <section className="mt-5 rounded-xl border border-ink-200 bg-white p-5">
            <div className="flex items-start gap-3">
              <GraduationCap className="mt-1 size-5 text-brand-600" />
              <div className="flex-1">
                <h2 className="font-display text-lg font-semibold">Transcript</h2>
                {transcript.isLoading ? (
                  <p className="mt-1 text-sm text-ink-500">Loading transcript…</p>
                ) : transcript.error ? (
                  <p role="alert" className="mt-1 text-sm text-danger-700">
                    {transcript.error.message}
                  </p>
                ) : (
                  <>
                    <p className="mt-1 text-sm text-ink-500">
                      Unofficial academic record for {transcript.data?.student?.registrationNo}. Print this page or use Save as
                      PDF.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(transcript.data?.issuedTranscripts ?? []).map((record) => (
                        <StatusBadge key={record.transcriptNo} status={`${record.transcriptType} · ${record.transcriptNo}`} />
                      ))}
                    </div>
                    <Button className="mt-4" variant="secondary" onClick={() => window.print()}>
                      <FileText className="size-4" />
                      Print unofficial transcript
                    </Button>
                  </>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
