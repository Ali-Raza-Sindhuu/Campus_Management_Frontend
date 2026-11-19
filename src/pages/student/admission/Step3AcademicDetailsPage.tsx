import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApplication, saveApplicationDraft } from '@/services/studentAdmissionService';
import { getApiErrorMessage, isUnauthorizedError } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import type { AcademicRecord } from '@/types/admission';
import { AdmissionStepCard, AdmissionStepper } from './AdmissionStepper';

const academicFields = [
  ['institutionName', 'Institution Name'],
  ['board', 'Board / University'],
  ['passingYear', 'Passing Year'],
  ['totalMarks', 'Total Marks'],
  ['obtainedMarks', 'Obtained Marks'],
] as const;

const numericFields = new Set<keyof AcademicRecord>(['passingYear', 'obtainedMarks', 'totalMarks']);
const qualificationTitles: Record<string, string> = {
  MATRIC: 'Matriculation / O-Level',
  INTERMEDIATE: 'Intermediate / A-Level',
  PREVIOUS: 'Previous Qualification',
};

type ExtraFields = { rollNumber: string; percentageOrGrade: string };

function calculateResult(obtained: string | number, total: string | number): string {
  const obtainedMarks = Number(obtained);
  const totalMarks = Number(total);
  if (!Number.isFinite(obtainedMarks) || !Number.isFinite(totalMarks) || totalMarks <= 0 || obtainedMarks < 0) return '';
  const percentage = Math.min(100, (obtainedMarks / totalMarks) * 100);
  const grade = percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 60 ? 'C' : percentage >= 50 ? 'D' : 'F';
  return `${percentage.toFixed(2)}% · ${grade}`;
}

const emptyAcademic = (qualificationLevel: string, title: string): AcademicRecord & { title: string } => ({
  qualificationLevel,
  institutionName: '',
  board: '',
  passingYear: '',
  obtainedMarks: '',
  totalMarks: '',
  title,
});

const baseRecords = () => [
  emptyAcademic('MATRIC', "Matriculation / O-Level"),
  emptyAcademic('INTERMEDIATE', "Intermediate / A-Level"),
];

function AcademicIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 4 3 8.5 12 13l9-4.5L12 4Z" />
      <path d="M6.5 10.7V15c0 1.7 2.5 3 5.5 3s5.5-1.3 5.5-3v-4.3" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M5 7h14M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7m-7 0 .6 11.4A1.5 1.5 0 0 0 10.1 20h3.8a1.5 1.5 0 0 0 1.5-1.6L16 7" />
    </svg>
  );
}

const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30';
const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700';

export function Step3AcademicDetailsPage({ draftId }: { draftId: number | undefined }) {
  const navigate = useNavigate();
  const [records, setRecords] = useState<(AcademicRecord & { title: string })[]>(baseRecords);
  const [requiredQualifications, setRequiredQualifications] = useState<string[]>([]);
  const [minimumPercentage, setMinimumPercentage] = useState<number | null>(null);
  const [extras, setExtras] = useState<ExtraFields[]>([{ rollNumber: '', percentageOrGrade: '' }, { rollNumber: '', percentageOrGrade: '' }]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!draftId) return;
    getApplication(draftId).then((application) => {
      const required = application.programAdmissionSession?.requiredQualifications ?? [];
      setRequiredQualifications(required);
      setMinimumPercentage(application.programAdmissionSession?.minimumPercentage == null
        ? null
        : Number(application.programAdmissionSession.minimumPercentage));
      if (!application.academicRecords?.length) {
        const configuredRecords = required.map((level) => emptyAcademic(level, qualificationTitles[level] ?? level));
        if (configuredRecords.length) {
          setRecords(configuredRecords);
          setExtras(configuredRecords.map(() => ({ rollNumber: '', percentageOrGrade: '' })));
        }
        return;
      }
      const savedRecords = application.academicRecords.map((record) => ({
        qualificationLevel: record.qualificationLevel,
        institutionName: record.institutionName,
        board: record.board ?? '',
        rollNumber: record.rollNumber ?? '',
        passingYear: String(record.passingYear),
        obtainedMarks: String(record.obtainedMarks),
        totalMarks: String(record.totalMarks),
        grade: record.grade ?? '',
        title: record.qualificationLevel,
      }));
      setRecords(savedRecords);
      setExtras(savedRecords.map((record) => ({
        rollNumber: record.rollNumber ?? '',
        percentageOrGrade: calculateResult(record.obtainedMarks, record.totalMarks) || (record.grade ?? ''),
      })));
    }).catch((requestError: unknown) => {
      if (isUnauthorizedError(requestError)) navigate(paths.student.login);
      else setFormError(getApiErrorMessage(requestError, 'Saved academic records could not be loaded.'));
    });
  }, [draftId, navigate]);

  function updateRecord(index: number, key: keyof AcademicRecord, value: string) {
    setRecords((current) => current.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
    if (key === 'obtainedMarks' || key === 'totalMarks') {
      const current = records[index];
      const nextObtained = key === 'obtainedMarks' ? value : current?.obtainedMarks ?? '';
      const nextTotal = key === 'totalMarks' ? value : current?.totalMarks ?? '';
      updateExtra(index, 'percentageOrGrade', calculateResult(nextObtained, nextTotal));
    }
  }

  function updateExtra(index: number, key: keyof ExtraFields, value: string) {
    setExtras((current) => current.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  }

  function addPreviousQualification() {
    if (records.some((record) => record.qualificationLevel === 'PREVIOUS')) return;
    setRecords((current) => [...current, emptyAcademic('PREVIOUS', 'Previous Qualification')]);
    setExtras((current) => [...current, { rollNumber: '', percentageOrGrade: '' }]);
  }

  function removeRecord(index: number) {
    setRecords((current) => current.filter((_, i) => i !== index));
    setExtras((current) => current.filter((_, i) => i !== index));
  }

  function validate(): boolean {
    if (!requiredQualifications.length) {
      setFormError('Academic requirements are not configured for this programme and session. Contact admissions before continuing.');
      return false;
    }
    const representedQualifications = new Set(records.map((record) => record.qualificationLevel));
    const missingQualifications = requiredQualifications.filter((level) => !representedQualifications.has(level));
    if (missingQualifications.length) {
      setFormError(`Add the required qualification records: ${missingQualifications.join(', ')}.`);
      return false;
    }
    for (const record of records) {
      const isRequired = requiredQualifications.includes(record.qualificationLevel);
      const hasAnyValue = [record.institutionName, record.board, record.passingYear, record.totalMarks, record.obtainedMarks]
        .some((value) => String(value ?? '').trim() !== '');
      if (!isRequired && !hasAnyValue) continue;
      if (
        !record.institutionName.trim() ||
        !record.board.trim() ||
        !String(record.passingYear).trim() ||
        !String(record.totalMarks).trim() ||
        !String(record.obtainedMarks).trim()
      ) {
        setFormError(`Please complete all required fields for ${record.title}.`);
        return false;
      }
      if (Number(record.obtainedMarks) > Number(record.totalMarks)) {
        setFormError(`Obtained marks cannot exceed total marks for ${record.title}.`);
        return false;
      }
      if (isRequired && minimumPercentage !== null
        && (Number(record.obtainedMarks) / Number(record.totalMarks)) * 100 < minimumPercentage) {
        setFormError(`${record.title} must meet the configured minimum of ${minimumPercentage}%.`);
        return false;
      }
    }
    setFormError('');
    return true;
  }

  async function handleContinue() {
    if (!validate()) return;
    if (!draftId) {
      setFormError('Save your profile draft (Step 1) before saving academic details.');
      return;
    }
    setSaving(true);
    try {
      const academics: AcademicRecord[] = records.map((record, index) => { const { title, ...values } = record; void title; return { ...values, rollNumber: extras[index]?.rollNumber ?? '', grade: extras[index]?.percentageOrGrade ?? '' }; });
      await saveApplicationDraft({ id: draftId, academics });
      navigate(paths.student.applicationStep(4, draftId));
    } catch (requestError) {
      if (isUnauthorizedError(requestError)) {
        navigate(paths.student.login);
        return;
      }
      setFormError(getApiErrorMessage(requestError, 'Academic details could not be saved.'));
    } finally {
      setSaving(false);
    }
  }

  async function saveDraftOnly() {
    if (!draftId) {
      setFormError('Save your profile draft (Step 1) first.');
      return;
    }
    if (!validate()) return;
    setSaving(true);
    setFormError('');
    try {
      const academics: AcademicRecord[] = records.map((record, index) => { const { title, ...values } = record; void title; return { ...values, rollNumber: extras[index]?.rollNumber ?? '', grade: extras[index]?.percentageOrGrade ?? '' }; });
      await saveApplicationDraft({ id: draftId, academics });
    } catch (requestError) {
      if (isUnauthorizedError(requestError)) navigate(paths.student.login);
      else setFormError(getApiErrorMessage(requestError, 'The draft could not be saved.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="mx-auto max-w-5xl px-6 pt-8 sm:px-10">
        <h1 className="text-3xl font-bold text-slate-900">Admission Portal</h1>
        <p className="mt-1 text-sm text-slate-500">Complete your application step by step</p>
        <div className="mt-6">
          <AdmissionStepper currentStep={3} />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 pb-16 pt-8 sm:px-10">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-slate-900">Academic Details</h2>
          <p className="mt-1 text-sm text-slate-500">Enter your educational background</p>
        </div>

        {formError && (
          <div role="alert" className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {formError}
          </div>
        )}

        {!draftId && (
          <div role="alert" className="mb-5 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            No saved draft found yet. Go back and save Step 1 first.
          </div>
        )}
        {draftId && !requiredQualifications.length && (
          <div role="alert" className="mb-5 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Academic requirements are not configured for this programme and session. Contact admissions before continuing.
          </div>
        )}

        <div className="space-y-6">
          {records.map((record, index) => (
            <AdmissionStepCard
              key={`${record.qualificationLevel}-${index}`}
              icon={<AcademicIcon />}
              title={record.title}
              description={requiredQualifications.includes(record.qualificationLevel) ? 'Required for this programme' : 'Optional additional qualification'}
            >
              {record.qualificationLevel === 'PREVIOUS' && !requiredQualifications.includes(record.qualificationLevel) && (
                <div className="mb-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeRecord(index)}
                    className="flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                  >
                    <TrashIcon /> Remove
                  </button>
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                {academicFields.map(([key, label]) => (
                  <div key={key}>
                    <label className={labelClass}>
                      {label} <span className="text-primary">*</span>
                    </label>
                    <input
                      className={inputClass}
                      type={numericFields.has(key) ? 'number' : 'text'}
                      min={key === 'passingYear' ? 1900 : numericFields.has(key) ? 0 : undefined}
                      value={record[key]}
                      onChange={(e) => updateRecord(index, key, e.target.value)}
                    />
                  </div>
                ))}
                <div>
                  <label className={labelClass}>Roll Number</label>
                  <input
                    className={inputClass}
                    value={extras[index]?.rollNumber ?? ''}
                    onChange={(e) => updateExtra(index, 'rollNumber', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>Calculated Percentage / Grade</label>
                  <input
                    className={inputClass}
                    value={extras[index]?.percentageOrGrade ?? ''}
                    readOnly
                    aria-readonly="true"
                    placeholder="Enter obtained and total marks"
                  />
                </div>
              </div>
            </AdmissionStepCard>
          ))}

          <button
            type="button"
            onClick={addPreviousQualification}
            disabled={records.some((record) => record.qualificationLevel === 'PREVIOUS')}
            className="w-full rounded-lg border-2 border-dashed border-slate-300 py-4 text-sm font-medium text-slate-500 hover:border-primary hover:text-primary"
          >
            + Add previous qualification
          </button>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={() => navigate(paths.student.applicationStep(2, draftId))}
            className="rounded-md border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Previous
          </button>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => void saveDraftOnly()}
              disabled={saving}
              className="rounded-md border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={() => void handleContinue()}
              disabled={saving || !requiredQualifications.length}
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-70"
            >
              {saving ? 'Saving…' : 'Save & Continue'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
