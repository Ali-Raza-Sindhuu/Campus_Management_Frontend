import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Input, Select } from '@/components/ui';
import { getApiErrorMessage } from '@/services/apiErrors';
import {
  generateOfferings,
  listProgramCurricula,
  listTeachingPrograms,
  listTeachingTerms,
  type OfferingGenerationInput,
  type OfferingGenerationResult,
} from '../api/teachingApi';

export function OfferingGenerationPanel({ onGenerated }: { onGenerated: () => void }) {
  const queryClient = useQueryClient();
  const termsQuery = useQuery({ queryKey: ['teaching-terms'], queryFn: listTeachingTerms, retry: false });
  const programsQuery = useQuery({ queryKey: ['teaching-programs'], queryFn: listTeachingPrograms, retry: false });
  const [termId, setTermId] = useState('');
  const [programId, setProgramId] = useState('');
  const [curriculumId, setCurriculumId] = useState('');
  const [semesterNumber, setSemesterNumber] = useState('1');
  const [preview, setPreview] = useState<OfferingGenerationResult | null>(null);
  const [mutationError, setMutationError] = useState('');
  const curriculaQuery = useQuery({
    queryKey: ['teaching-curricula', programId],
    queryFn: () => listProgramCurricula(Number(programId)),
    enabled: Boolean(programId),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: generateOfferings,
    onSuccess: async (result, input) => {
      if (input.dryRun) {
        setPreview(result);
      } else {
        setPreview(null);
        await queryClient.invalidateQueries({ queryKey: ['academic-offerings'] });
        onGenerated();
      }
      setMutationError('');
    },
    onError: (error) => setMutationError(getApiErrorMessage(error, 'Unable to generate course offerings.')),
  });

  const selectedProgram = programsQuery.data?.items.find((program) => String(program.id) === programId);
  const disabled = !termId || !curriculumId || !Number.isInteger(Number(semesterNumber)) || Number(semesterNumber) < 1;
  const request = (dryRun: boolean): OfferingGenerationInput => ({
    termId: Number(termId),
    curriculumId: Number(curriculumId),
    semesterNumber: Number(semesterNumber),
    dryRun,
  });
  const updateSelection = (update: () => void) => {
    setPreview(null);
    setMutationError('');
    update();
  };

  return (
    <section aria-labelledby="offering-generation-title" className="academic-card academic-card-content">
      <h2 id="offering-generation-title">Generate offerings from curriculum</h2>
      <div className="academic-toolbar-filters">
        <label className="academic-field"><span>Term</span><Select aria-label="Generation term" value={termId} onChange={(event) => updateSelection(() => setTermId(event.target.value))}>
          <option value="">Select term</option>
          {termsQuery.data?.items.map((term) => <option key={term.id} value={term.id}>{term.name}{term.academicYear?.name ? ` · ${term.academicYear.name}` : ''}</option>)}
        </Select></label>
        <label className="academic-field"><span>Program</span><Select aria-label="Generation program" value={programId} onChange={(event) => updateSelection(() => { setProgramId(event.target.value); setCurriculumId(''); })}>
          <option value="">Select program</option>
          {programsQuery.data?.items.filter((program) => program.isActive !== false).map((program) => <option key={program.id} value={program.id}>{program.code ? `${program.code} · ` : ''}{program.name}</option>)}
        </Select></label>
        <label className="academic-field"><span>Curriculum</span><Select aria-label="Generation curriculum" value={curriculumId} disabled={!programId} onChange={(event) => updateSelection(() => setCurriculumId(event.target.value))}>
          <option value="">Select curriculum</option>
          {curriculaQuery.data?.items.filter((curriculum) => curriculum.isActive !== false).map((curriculum) => <option key={curriculum.id} value={curriculum.id}>{curriculum.code ? `${curriculum.code} · ` : ''}{curriculum.name}</option>)}
        </Select></label>
        <label className="academic-field"><span>Semester number</span><Input aria-label="Semester number" type="number" min="1" step="1" value={semesterNumber} onChange={(event) => updateSelection(() => setSemesterNumber(event.target.value))} /></label>
      </div>
      {termsQuery.isError && <p role="alert">{getApiErrorMessage(termsQuery.error, 'Unable to load terms.')}</p>}
      {programsQuery.isError && <p role="alert">{getApiErrorMessage(programsQuery.error, 'Unable to load programs.')}</p>}
      {curriculaQuery.isError && <p role="alert">{getApiErrorMessage(curriculaQuery.error, 'Unable to load curricula.')}</p>}
      {(termsQuery.isPending || programsQuery.isPending || (Boolean(programId) && curriculaQuery.isPending)) && <p role="status">Loading term, program and curriculum options…</p>}
      {!termsQuery.isPending && !termsQuery.isError && termsQuery.data?.items.length === 0 && <p>No terms are available.</p>}
      {programId && !curriculaQuery.isPending && !curriculaQuery.isError && curriculaQuery.data?.items.length === 0 && <p>No curricula are available for this program.</p>}
      <p className="academic-muted">The backend selects the approved or published curriculum version effective on the term start date; the preview identifies that version.</p>
      {mutationError && <p role="alert">{mutationError}</p>}
      <div className="academic-button-row">
        <Button type="button" disabled={disabled || mutation.isPending} onClick={() => mutation.mutate(request(true))}>
          {mutation.isPending && mutation.variables?.dryRun ? 'Previewing…' : 'Preview generation'}
        </Button>
        <Button type="button" variant="outline" disabled={!preview || disabled || mutation.isPending} onClick={() => mutation.mutate(request(false))}>
          {mutation.isPending && mutation.variables?.dryRun === false ? 'Generating…' : 'Confirm generation'}
        </Button>
      </div>
      {preview && <div aria-label="Generation preview" className="academic-stack">
        <p>Effective curriculum version ID: {preview.curriculumVersionId}{preview.versionNumber ? ` · Version ${preview.versionNumber}` : ''}</p>
        {([
          ['Would create', preview.created],
          ['Already exists', preview.skipped],
          ['Failed', preview.failed],
        ] as const).map(([label, items]) => <section key={label}>
          <h3>{label} ({items.length})</h3>
          {items.length ? <ul>{items.map((item) => <li key={`${label}-${item.courseId}`}>{item.courseCode} — {item.courseTitle}{item.message ? `: ${item.message}` : ''}</li>)}</ul> : <p>None</p>}
        </section>)}
      </div>}
      {selectedProgram && <span className="sr-only">Selected program {selectedProgram.name}</span>}
    </section>
  );
}
