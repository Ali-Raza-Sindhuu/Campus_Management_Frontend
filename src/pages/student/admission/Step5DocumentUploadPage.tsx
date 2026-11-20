import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApplication, getStudentDocumentUrl, uploadApplicationDocument } from '@/services/studentAdmissionService';
import { getApiErrorMessage, isUnauthorizedError } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import type { AdmissionDocumentRequirement, ApplicationDocument } from '@/types/admission';
import { AdmissionStepCard, AdmissionStepper } from './AdmissionStepper';

const documentLabels: Record<string, string> = {
  PHOTOGRAPH: 'Photograph',
  SIGNATURE: 'Signature',
  CNIC: 'CNIC / B-Form',
  GUARDIAN_CNIC: "Father's / Guardian CNIC",
  MATRIC_CERTIFICATE: 'Matric Certificate',
  MATRIC_TRANSCRIPT: 'Matric Transcript',
  INTERMEDIATE_CERTIFICATE: 'Intermediate Certificate',
  INTERMEDIATE_TRANSCRIPT: 'Intermediate Transcript',
  PREVIOUS_DEGREE: 'Previous Degree Documents',
  ADDITIONAL: 'Additional document',
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const ACCEPTED_TYPES_LABEL = 'PDF, JPG or PNG';

interface RowState {
  file: File | null;
  previewUrl: string | null;
  uploaded: ApplicationDocument | null;
  uploading: boolean;
  error: string;
}

const emptyRow: RowState = { file: null, previewUrl: null, uploaded: null, uploading: false, error: '' };

interface PreviewState {
  url: string;
  name: string;
  mimeType: string;
}

function DocIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20V4a.5.5 0 0 1 .5-.5Z" />
      <path d="M13.5 3.5V8h4.5" />
      <path d="M9 12.5h6M9 15.5h6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d="M5 12.5 9.5 17 19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function EyeIcon() {
  return <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2.5 12s3.4-5 9.5-5 9.5 5 9.5 5-3.4 5-9.5 5-9.5-5-9.5-5Z" /><circle cx="12" cy="12" r="2.2" /></svg>;
}

function CloseIcon() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>;
}

function formatBytes(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function Step5DocumentUploadPage({ draftId }: { draftId: number | undefined }) {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Record<string, RowState>>({});
  const [requirements, setRequirements] = useState<AdmissionDocumentRequirement[]>([]);
  const [requirementsConfigured, setRequirementsConfigured] = useState(false);
  const [allowReplacement, setAllowReplacement] = useState(false);
  const [formError, setFormError] = useState('');
  const [continuing, setContinuing] = useState(false);
  const [preview, setPreview] = useState<PreviewState | null>(null);

  useEffect(() => {
    if (!draftId) return;
    getApplication(draftId).then((application) => {
      setAllowReplacement(application.applicationStatus === 'NEEDS_CORRECTION');
      const qualificationRequirements = application.programAdmissionSession?.requiredQualifications ?? [];
      setRequirementsConfigured(qualificationRequirements.length > 0);
      setRequirements(application.programAdmissionSession?.requiredDocuments ?? []);
      setRows((current) => {
        const next = { ...current };
        for (const requirement of application.programAdmissionSession?.requiredDocuments ?? []) {
          next[requirement.documentType] ??= { ...emptyRow };
        }
        const savedDocuments = [...(application.documents ?? [])].sort((a, b) =>
          new Date(a.uploadedAt ?? 0).getTime() - new Date(b.uploadedAt ?? 0).getTime(),
        );
        for (const document of savedDocuments) {
          if (document.documentType in next) {
            next[document.documentType] = { ...emptyRow, previewUrl: document.previewDataUrl ?? document.fileUrl ?? getStudentDocumentUrl(document.id), uploaded: document };
          }
        }
        return next;
      });
    }).catch((requestError: unknown) => {
      if (isUnauthorizedError(requestError)) navigate(paths.student.login);
      else setFormError(getApiErrorMessage(requestError, 'Previously uploaded documents could not be loaded.'));
    });
  }, [draftId, navigate]);

  function validateFile(file: File): string {
    if (!ACCEPTED_TYPES.includes(file.type)) return `Only ${ACCEPTED_TYPES_LABEL} files are accepted.`;
    if (file.size > MAX_FILE_BYTES) return `File is too large. Maximum size is ${formatBytes(MAX_FILE_BYTES)}.`;
    return '';
  }

  async function handleSelect(documentType: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationError = validateFile(file);
    const previewUrl = validationError ? null : URL.createObjectURL(file);
    setRows((current) => ({ ...current, [documentType]: { file, previewUrl, uploaded: null, uploading: false, error: validationError } }));
    if (validationError) return;

    if (!draftId) {
      setRows((current) => ({
        ...current,
        [documentType]: { ...current[documentType], error: 'Save your profile draft (Step 1) before uploading documents.' },
      }));
      return;
    }

    setRows((current) => ({ ...current, [documentType]: { ...current[documentType], uploading: true } }));
    try {
      const uploaded = await uploadApplicationDocument(draftId, file, documentType);
      setRows((current) => ({ ...current, [documentType]: { ...current[documentType], uploaded, uploading: false } }));
    } catch (requestError) {
      if (isUnauthorizedError(requestError)) {
        navigate(paths.student.login);
        return;
      }
      setRows((current) => ({
        ...current,
        [documentType]: {
          ...current[documentType],
          uploading: false,
          error: getApiErrorMessage(requestError, 'The document could not be uploaded.'),
        },
      }));
    }
  }

  function handleRemove(documentType: string) {
    setRows((current) => ({ ...current, [documentType]: { ...emptyRow } }));
  }

  function openPreview(documentType: string, document?: ApplicationDocument | null) {
    const row = rows[documentType];
    if (!row?.previewUrl) return;
    setPreview({
      url: row.previewUrl,
      name: row.file?.name ?? document?.originalFilename ?? documentLabels[documentType] ?? documentType,
      mimeType: row.file?.type ?? document?.mimeType ?? '',
    });
  }

  function handleContinue() {
    setFormError('');
    if (!requirementsConfigured) {
      setFormError('Admission requirements are not configured for this programme and session. Contact admissions before continuing.');
      return;
    }
    const missing = requirements
      .filter((requirement) => requirement.required && requirement.documentType !== 'PHOTOGRAPH' && requirement.documentType !== 'SIGNATURE')
      .filter((requirement) => !rows[requirement.documentType]?.uploaded
        || rows[requirement.documentType]?.uploaded?.verificationStatus === 'REJECTED');
    if (missing.length) {
      setFormError(`Upload the required documents: ${missing.map((item) => documentLabels[item.documentType] ?? item.documentType).join(', ')}.`);
      return;
    }
    setContinuing(true);
    navigate(paths.student.applicationStep(6, draftId));
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="mx-auto max-w-5xl px-6 pt-8 sm:px-10">
        <h1 className="text-3xl font-bold text-slate-900">Admission Portal</h1>
        <p className="mt-1 text-sm text-slate-500">Complete your application step by step</p>
        <div className="mt-6">
          <AdmissionStepper currentStep={5} />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 pb-16 pt-8 sm:px-10">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-slate-900">Document Upload</h2>
          <p className="mt-1 text-sm text-slate-500">Upload the documents required for your selected programme</p>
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
        {draftId && !requirementsConfigured && (
          <div role="alert" className="mb-5 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Admission requirements are not configured for this programme and session. Contact admissions before continuing.
          </div>
        )}

        <AdmissionStepCard icon={<DocIcon />} title="Supporting Documents" description="PDF, JPG or PNG — maximum 5 MB each">
          <ul className="divide-y divide-slate-200">
            {requirements
              .filter((requirement) => requirement.documentType !== 'PHOTOGRAPH' && requirement.documentType !== 'SIGNATURE')
              .map((doc) => {
              const row = rows[doc.documentType] ?? emptyRow;
              const inputId = `doc-${doc.documentType}`;
              return (
                <li key={doc.documentType} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-800">{documentLabels[doc.documentType] ?? doc.documentType}</span>
                    {doc.required ? (
                      <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary">Required</span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">Optional</span>
                    )}
                  </div>

                  <div className="flex flex-1 items-center justify-end gap-3 sm:max-w-md">
                    {(row.file || row.uploaded) && row.previewUrl && (
                      <button type="button" onClick={() => openPreview(doc.documentType, row.uploaded)} className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50 text-slate-600 hover:border-primary hover:text-primary" aria-label={`Preview ${documentLabels[doc.documentType] ?? doc.documentType}`} title="Preview document">
                        {row.uploaded?.mimeType === 'application/pdf' || row.file?.type === 'application/pdf' ? <DocIcon /> : <img src={row.previewUrl} alt="" className="h-full w-full object-cover" />}
                      </button>
                    )}
                    {row.file ? (
                      <div className="min-w-0 flex-1 text-right">
                        <p className="truncate text-xs font-medium text-slate-700">{row.file.name}</p>
                        {row.uploading && <p className="text-xs text-slate-400">Uploading…</p>}
                        {row.uploaded && (
                          <p className="inline-flex items-center gap-1 text-xs font-medium text-success">
                            <CheckIcon /> Uploaded · {row.uploaded.verificationStatus}
                          </p>
                        )}
                        {row.error && <p className="text-xs text-red-600">{row.error}</p>}
                      </div>
                    ) : row.uploaded ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                        <CheckIcon /> Uploaded · {row.uploaded.verificationStatus}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">No file selected</span>
                    )}

                    {(!row.uploaded || allowReplacement) && <label
                      htmlFor={inputId}
                      className="shrink-0 cursor-pointer rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {row.file ? 'Replace' : 'Choose file'}
                    </label>}
                    {row.file && !row.uploaded && (
                      <button
                        type="button"
                        onClick={() => handleRemove(doc.documentType)}
                        className="shrink-0 text-xs font-medium text-slate-500 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                    {(row.file || row.uploaded) && row.previewUrl && (
                      <button type="button" onClick={() => openPreview(doc.documentType, row.uploaded)} className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline" aria-label={`Open preview for ${documentLabels[doc.documentType] ?? doc.documentType}`}><EyeIcon /> View</button>
                    )}
                    <input
                      id={inputId}
                      type="file"
                      accept={ACCEPTED_TYPES.join(',')}
                      onChange={(e) => void handleSelect(doc.documentType, e)}
                      className="sr-only"
                      disabled={Boolean(row.uploaded && !allowReplacement && !row.file)}
                    />
                  </div>
                </li>
              );
              })}
          </ul>
          {requirementsConfigured && requirements.every((requirement) => requirement.documentType === 'PHOTOGRAPH' || requirement.documentType === 'SIGNATURE') && (
            <p className="py-4 text-sm text-slate-500">No additional supporting documents are configured for this programme.</p>
          )}
        </AdmissionStepCard>

        {preview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label={`Preview ${preview.name}`} onClick={() => setPreview(null)}>
            <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><div className="min-w-0"><h3 className="truncate text-sm font-semibold text-slate-900">{preview.name}</h3><p className="text-xs text-slate-500">Document preview</p></div><button type="button" onClick={() => setPreview(null)} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="Close preview"><CloseIcon /></button></div>
              <div className="flex min-h-[55vh] items-center justify-center overflow-auto bg-slate-100 p-4">
                {preview.mimeType === 'application/pdf' ? <iframe src={preview.url} title={preview.name} className="h-[70vh] w-full rounded border border-slate-200 bg-white" /> : <img src={preview.url} alt={preview.name} className="max-h-[70vh] max-w-full rounded object-contain shadow" />}
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={() => navigate(paths.student.applicationStep(4, draftId))}
            className="rounded-md border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={handleContinue}
            disabled={continuing}
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-70"
          >
            Save & Continue
          </button>
        </div>
      </main>
    </div>
  );
}
