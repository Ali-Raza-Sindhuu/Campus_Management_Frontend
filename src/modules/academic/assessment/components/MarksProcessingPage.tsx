import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Input, Select } from '@/components/ui';
import { getApiErrorMessage } from '@/services/apiErrors';
import { listAcademicSections, listTeachingTerms } from '@/modules/academic/teaching/api/teachingApi';
import {
  computeSectionResults,
  getSectionAssessmentWorkspace,
  saveAssessmentMark,
  type AssessmentWorkspace,
} from '../api/assessmentResultsApi';

interface MarkDraft {
  componentId: number;
  registrationId: number;
  value: string;
  maxMarks: number;
}

function markKey(registrationId: number, componentId: number): string {
  return `${registrationId}:${componentId}`;
}

export function MarksProcessingPage() {
  const queryClient = useQueryClient();
  const [termId, setTermId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [draftMarks, setDraftMarks] = useState<Record<string, MarkDraft>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const termsQuery = useQuery({ queryKey: ['marks-processing-terms'], queryFn: listTeachingTerms, retry: false });
  const sectionsQuery = useQuery({
    queryKey: ['marks-processing-sections', termId],
    queryFn: () => listAcademicSections('', 1, 100),
    enabled: Boolean(termId),
    retry: false,
  });
  const sections = useMemo(
    () => (sectionsQuery.data?.items ?? []).filter((section) => String(section.termId) === termId),
    [sectionsQuery.data, termId],
  );
  const workspaceQuery = useQuery({
    queryKey: ['section-assessment-workspace', sectionId],
    queryFn: () => getSectionAssessmentWorkspace(Number(sectionId)),
    enabled: Boolean(sectionId),
    retry: false,
  });
  const saveMutation = useMutation({
    mutationFn: async (drafts: MarkDraft[]) => {
      for (const draft of drafts) {
        const value = draft.value.trim() === '' ? null : Number(draft.value);
        if (value !== null && (!Number.isFinite(value) || value < 0 || value > draft.maxMarks)) {
          throw new Error(`Marks must be between 0 and ${draft.maxMarks}.`);
        }
        await saveAssessmentMark(draft.componentId, draft.registrationId, value);
      }
    },
    onSuccess: async () => {
      setDraftMarks({});
      setError('');
      setNotice('Assessment marks saved.');
      await queryClient.invalidateQueries({ queryKey: ['section-assessment-workspace', sectionId] });
    },
    onError: (cause) => setError(getApiErrorMessage(cause, 'Unable to save assessment marks. Some earlier marks may already have been saved.')),
  });
  const computeMutation = useMutation({
    mutationFn: () => computeSectionResults(Number(sectionId)),
    onSuccess: async () => {
      setError('');
      setNotice('Results computed.');
      await queryClient.invalidateQueries({ queryKey: ['section-assessment-workspace', sectionId] });
    },
    onError: (cause) => setError(getApiErrorMessage(cause, 'Unable to compute results.')),
  });

  const workspace: AssessmentWorkspace | undefined = workspaceQuery.data;
  const resultsByRegistration = new Map((workspace?.results ?? []).map((result) => [result.registrationId, result]));

  return (
    <div className="academic-page-body academic-stack">
      <div className="academic-toolbar-filters">
        <label className="academic-field">
          <span>Term</span>
          <Select aria-label="Marks term" value={termId} onChange={(event) => {
            setTermId(event.target.value);
            setSectionId('');
            setDraftMarks({});
            setError('');
            setNotice('');
          }}>
            <option value="">Select term</option>
            {(termsQuery.data?.items ?? []).map((term) => <option key={term.id} value={term.id}>{term.name}</option>)}
          </Select>
        </label>
        <label className="academic-field">
          <span>Section</span>
          <Select aria-label="Marks section" value={sectionId} disabled={!termId || sectionsQuery.isPending} onChange={(event) => {
            setSectionId(event.target.value);
            setDraftMarks({});
            setError('');
            setNotice('');
          }}>
            <option value="">Select section</option>
            {sections.map((section) => <option key={section.id} value={section.id}>
              {[section.courseCode, section.sectionCode].filter(Boolean).join(' · ') || `Section ${section.id}`}
              {section.courseTitle ? ` — ${section.courseTitle}` : ''}
            </option>)}
          </Select>
        </label>
      </div>
      {termsQuery.isError && <p role="alert">{getApiErrorMessage(termsQuery.error, 'Unable to load terms.')}</p>}
      {sectionsQuery.isError && <p role="alert">{getApiErrorMessage(sectionsQuery.error, 'Unable to load sections.')}</p>}
      {workspaceQuery.isError && <p role="alert">{getApiErrorMessage(workspaceQuery.error, 'Unable to load assessment data.')}</p>}
      {sectionsQuery.isPending && termId && <p role="status">Loading sections…</p>}
      {workspaceQuery.isPending && sectionId && <p role="status">Loading assessment data…</p>}
      {notice && <p role="status" className="academic-success-banner">{notice}</p>}
      {error && <p role="alert" className="academic-inline-error">{error}</p>}
      {!sectionId && <p className="academic-muted">Select a term and section to load its roster and assessment marks.</p>}
      {sectionId && workspace && (
        <>
          {workspace.components.length === 0
            ? <p className="academic-muted">No assessment components are configured for this section.</p>
            : workspace.roster.length === 0
              ? <p className="academic-muted">No registered students are available for this section.</p>
              : <div className="academic-table-scroll">
                <table className="academic-table">
                  <thead><tr>
                    <th>Student</th>
                    {workspace.components.map((component) => <th key={component.id}>{component.title} ({component.weightPercent}%)</th>)}
                    <th>Total</th>
                    <th>Grade</th>
                  </tr></thead>
                  <tbody>
                    {workspace.roster.map((student) => {
                      const result = resultsByRegistration.get(student.registrationId);
                      return <tr key={student.registrationId}>
                        <td>{student.studentName}{student.studentNumber ? ` · ${student.studentNumber}` : ''}</td>
                        {workspace.components.map((component) => {
                          const key = markKey(student.registrationId, component.id);
                          const savedMark = student.marks.find((mark) => mark.componentId === component.id)?.marks;
                          return <td key={component.id}>
                            <Input
                              aria-label={`${student.studentName} ${component.title} marks`}
                              type="number"
                              min="0"
                              max={component.maxMarks}
                              step="any"
                              value={draftMarks[key]?.value ?? (savedMark == null ? '' : String(savedMark))}
                              onChange={(event) => setDraftMarks((current) => ({
                                ...current,
                                [key]: {
                                  componentId: component.id,
                                  registrationId: student.registrationId,
                                  value: event.target.value,
                                  maxMarks: component.maxMarks,
                                },
                              }))}
                            />
                          </td>;
                        })}
                        <td>{result?.totalMarks ?? '—'}</td>
                        <td>{result?.letterGrade ?? '—'}</td>
                      </tr>;
                    })}
                  </tbody>
                </table>
              </div>}
          <div className="academic-button-row">
            <Button
              type="button"
              variant="outline"
              disabled={!Object.keys(draftMarks).length || saveMutation.isPending || workspace.components.length === 0}
              onClick={() => saveMutation.mutate(Object.values(draftMarks))}
            >
              {saveMutation.isPending ? 'Saving marks…' : 'Save marks'}
            </Button>
            <Button
              type="button"
              disabled={computeMutation.isPending || workspace.components.length === 0 || workspace.roster.length === 0}
              onClick={() => computeMutation.mutate()}
            >
              {computeMutation.isPending ? 'Computing…' : 'Compute results'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
