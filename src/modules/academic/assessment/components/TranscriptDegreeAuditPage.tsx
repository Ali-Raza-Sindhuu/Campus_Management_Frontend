import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Input } from '@/components/ui';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getStudentAcademicRecords, searchAcademicStudents } from '../api/assessmentAdminApi';

type Row = Record<string, unknown>;

function rows(value: unknown): Row[] {
  return Array.isArray(value)
    ? value.filter((item): item is Row => typeof item === 'object' && item !== null && !Array.isArray(item))
    : [];
}

function objectOrNull(value: unknown): Row | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Row : null;
}

function display(value: unknown): string {
  return value === undefined || value === null || value === '' ? '—' : String(value);
}

function courseName(row: Row): string {
  return String(row.courseName ?? row.course_name ?? row.name ?? 'Course');
}

function courseCode(row: Row): string {
  return String(row.courseCode ?? row.course_code ?? row.code ?? '');
}

export function TranscriptDegreeAuditPage() {
  const [search, setSearch] = useState('');
  const [studentId, setStudentId] = useState<number | null>(null);
  const searchQuery = useQuery({
    queryKey: ['academic-transcript-student-search', search.trim()],
    queryFn: () => searchAcademicStudents(search.trim()),
    enabled: search.trim().length >= 2,
    retry: false,
  });
  const recordsQuery = useQuery({
    queryKey: ['academic-student-records', studentId],
    queryFn: () => {
      if (studentId === null) throw new Error('Select a student before loading academic records.');
      return getStudentAcademicRecords(studentId);
    },
    enabled: studentId !== null,
    retry: false,
  });
  const selectedStudent = searchQuery.data?.find((student) => student.id === studentId);
  const transcriptTerms = rows(recordsQuery.data?.transcript.terms);
  const missingCourses = rows(recordsQuery.data?.degreeAudit.missingCoreCourses);
  const unmetPrerequisites = rows(recordsQuery.data?.degreeAudit.unmetPrerequisites);
  const program = objectOrNull(recordsQuery.data?.degreeAudit.program);
  const degreeLevel = objectOrNull(recordsQuery.data?.degreeAudit.degreeLevel);

  return (
    <div className="academic-page-body academic-stack">
      <div className="academic-transcript-toolbar">
        <label className="academic-search academic-field">
          <span>Search student by name, ID, or student number</span>
          <Input
            aria-label="Search student by name or ID"
            className="academic-control"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setStudentId(null);
            }}
            placeholder="Enter at least 2 characters…"
          />
        </label>
        <Button size="sm" variant="outline" disabled={studentId === null} onClick={() => window.print()}>Download PDF</Button>
      </div>
      {searchQuery.isError && <div role="alert" className="academic-error-banner">
        {getApiErrorMessage(searchQuery.error, 'Unable to search students.')}
        <Button size="xs" variant="outline" onClick={() => void searchQuery.refetch()}>Retry</Button>
      </div>}
      {searchQuery.isPending && search.trim().length >= 2 && <p role="status" className="academic-muted">Searching students…</p>}
      {searchQuery.data && search.trim().length >= 2 && <div className="academic-card academic-stack">
        <h2 className="academic-card-title">Students</h2>
        {searchQuery.data.length === 0
          ? <p className="academic-muted">No students matched that search.</p>
          : <ul>{searchQuery.data.map((student) => <li key={student.id}>
            <Button
              type="button"
              size="sm"
              variant={student.id === studentId ? 'default' : 'outline'}
              onClick={() => setStudentId(student.id)}
            >
              {[student.name, student.studentNumber, student.rollNumber].filter(Boolean).join(' · ')}
            </Button>
          </li>)}</ul>}
      </div>}
      {recordsQuery.isError && <div role="alert" className="academic-error-banner">
        {getApiErrorMessage(recordsQuery.error, 'Unable to load this student’s academic records.')}
        <Button size="xs" variant="outline" onClick={() => void recordsQuery.refetch()}>Retry</Button>
      </div>}
      {recordsQuery.isPending && studentId !== null && <p role="status" className="academic-muted">Loading transcript and degree audit…</p>}
      {recordsQuery.data && <>
        <section className="academic-card academic-stack">
          <h2 className="academic-card-title">{selectedStudent?.name ?? `Student #${studentId}`}</h2>
          <dl className="academic-credit-list">
            <div><dt>Program</dt><dd>{display(program?.name)}</dd></div>
            <div><dt>Degree</dt><dd>{display(degreeLevel?.name)}</dd></div>
            <div><dt>Credits earned</dt><dd>{display(recordsQuery.data.degreeAudit.totalCreditsEarned)} / {display(recordsQuery.data.degreeAudit.requiredCredits)}</dd></div>
            <div><dt>CGPA</dt><dd>{display(recordsQuery.data.degreeAudit.currentCgpa)}</dd></div>
            <div><dt>Graduation eligibility</dt><dd>{recordsQuery.data.degreeAudit.isEligibleForGraduation === true ? 'Eligible' : 'Requirements incomplete'}</dd></div>
          </dl>
        </section>
        <section className="academic-card academic-stack">
          <h2 className="academic-card-title">Published transcript</h2>
          <div className="academic-table-scroll">
            <table className="academic-table">
              <thead><tr><th>Term</th><th>Course</th><th>Credits</th><th>Marks</th><th>Grade</th><th>Term GPA</th><th>CGPA</th></tr></thead>
              <tbody>
                {transcriptTerms.map((term, index) => <tr key={`${String(term.semesterId ?? term.semester_id ?? term.code ?? index)}-${String(term.courseCode ?? term.course_code ?? index)}`}>
                  <td>{display(term.name ?? term.termName ?? term.code)}</td>
                  <td>{[courseCode(term), courseName(term)].filter(Boolean).join(' · ')}</td>
                  <td>{display(term.credits)}</td>
                  <td>{display(term.totalMarks ?? term.total_marks)}</td>
                  <td>{display(term.letterGrade ?? term.letter_grade)}</td>
                  <td>{display(term.termGpa ?? term.term_gpa)}</td>
                  <td>{display(term.cgpa)}</td>
                </tr>)}
                {transcriptTerms.length === 0 && <tr><td className="academic-empty-cell" colSpan={7}>No published course results are available.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <div className="academic-two-column">
          <section className="academic-card academic-stack">
            <h2 className="academic-card-title">Missing core courses</h2>
            {missingCourses.length
              ? <ul>{missingCourses.map((course, index) => <li key={`${courseCode(course)}-${index}`}>{[courseCode(course), courseName(course)].filter(Boolean).join(' · ')}</li>)}</ul>
              : <p className="academic-muted">No missing core courses.</p>}
          </section>
          <section className="academic-card academic-stack">
            <h2 className="academic-card-title">Unmet prerequisites</h2>
            {unmetPrerequisites.length
              ? <ul>{unmetPrerequisites.map((item, index) => <li key={`${String(item.courseId ?? index)}-${index}`}>{display(item.courseCode ?? item.courseName)}: {display(item.reason)}</li>)}</ul>
              : <p className="academic-muted">No unmet prerequisites.</p>}
          </section>
        </div>
      </>}
    </div>
  );
}
