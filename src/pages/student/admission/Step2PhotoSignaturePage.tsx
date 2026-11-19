import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApplication, uploadApplicationDocument } from '@/services/studentAdmissionService';
import { getApiErrorMessage, isUnauthorizedError } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import type { ApplicationDocument } from '@/types/admission';
import { AdmissionStepCard, AdmissionStepper } from './AdmissionStepper';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png'];
const ACCEPTED_TYPES_LABEL = 'JPG or PNG';

type SlotKey = 'photograph' | 'signature';

interface SlotState {
  file: File | null;
  previewUrl: string | null;
  uploaded: ApplicationDocument | null;
  error: string;
  uploading: boolean;
}

const emptySlot: SlotState = { file: null, previewUrl: null, uploaded: null, error: '', uploading: false };

function UploadIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M12 16V4M12 4 7.5 8.5M12 4l4.5 4.5" />
      <path d="M4.5 16v2.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V16" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="M5 17.5 9.5 13l3 3 3.5-4 3.5 4.5" />
    </svg>
  );
}

function SignatureIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M3.5 17c2-3.5 3.5-5.5 5-5.5s1.5 3 3 3 2-5 3.5-5 2 2.5 3.5 1" />
      <path d="M4 20.5h16" />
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

function formatBytes(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function UploadSlot({
  slotKey,
  label,
  required,
  helperText,
  icon,
  state,
  onSelect,
  onRemove,
  allowReplacement,
}: {
  slotKey: SlotKey;
  label: string;
  required: boolean;
  helperText: string;
  icon: React.ReactNode;
  state: SlotState;
  onSelect: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
  allowReplacement: boolean;
}) {
  const inputId = `${slotKey}-input`;

  return (
    <div>
      <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
        {icon}
        {label}
        {required && <span className="text-primary">*</span>}
      </div>
      <p className="mt-1 text-xs text-slate-500">{helperText}</p>

      <div
        className="mt-3 flex cursor-pointer flex-col items-center gap-4 rounded-lg border-2 border-dashed border-slate-300 px-4 py-6 text-center transition hover:border-primary hover:bg-primary-soft/40 sm:flex-row sm:text-left"
        role="button"
        tabIndex={0}
        aria-label={`Upload ${label}`}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('button,label')) return;
          document.getElementById(inputId)?.click();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') document.getElementById(inputId)?.click();
        }}
      >
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50">
          {state.previewUrl ? (
            <img src={state.previewUrl} alt={`${label} preview`} className="h-full w-full object-cover" />
          ) : state.uploaded ? (
            <p className="text-sm font-medium text-success">
              <span className="inline-flex items-center gap-1"><CheckIcon /> Previously uploaded · {state.uploaded.verificationStatus}</span>
            </p>
          ) : (
            <UploadIcon />
          )}
        </div>

        <div className="flex-1">
          {state.file ? (
            <>
              <p className="truncate text-sm font-medium text-slate-800">{state.file.name}</p>
              <p className="text-xs text-slate-500">{formatBytes(state.file.size)}</p>
              {state.uploaded && (
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-success">
                  <CheckIcon /> Uploaded · {state.uploaded.verificationStatus}
                </p>
              )}
              {state.uploading && <p className="mt-1 text-xs text-slate-500">Uploading…</p>}
              {state.error && <p className="mt-1 text-xs text-red-600">{state.error}</p>}
              {(!state.uploaded || allowReplacement) && <div className="mt-2 flex gap-3">
                <label htmlFor={inputId} className="cursor-pointer text-xs font-medium text-primary hover:underline">
                  Replace file
                </label>
                {!state.uploaded && <button type="button" onClick={onRemove} className="text-xs font-medium text-slate-500 hover:underline">
                  Remove
                </button>}
              </div>}
            </>
          ) : (
            <>
              <label htmlFor={inputId} className="cursor-pointer text-sm font-medium text-primary hover:underline">
                Choose file
              </label>
              <p className="mt-1 text-xs text-slate-400">
                {ACCEPTED_TYPES_LABEL}, up to {formatBytes(MAX_FILE_BYTES)}
              </p>
              {state.error && <p className="mt-1 text-xs text-red-600">{state.error}</p>}
            </>
          )}
        </div>

        <input
          id={inputId}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          onChange={onSelect}
          className="sr-only"
        />
      </div>
    </div>
  );
}

export function Step2PhotoSignaturePage({ draftId }: { draftId: number | undefined }) {
  const navigate = useNavigate();
  const [slots, setSlots] = useState<Record<SlotKey, SlotState>>({
    photograph: { ...emptySlot },
    signature: { ...emptySlot },
  });
  const [formError, setFormError] = useState('');
  const [continuing, setContinuing] = useState(false);
  const [allowReplacement, setAllowReplacement] = useState(false);
  const [requiredTypes, setRequiredTypes] = useState<string[]>([]);
  const [requirementsConfigured, setRequirementsConfigured] = useState(false);
  const [requirementsLoaded, setRequirementsLoaded] = useState(false);
  const objectUrls = useRef<string[]>([]);

  useEffect(() => {
    if (!draftId) return;
    getApplication(draftId).then((application) => {
      setAllowReplacement(application.applicationStatus === 'NEEDS_CORRECTION');
      // Photograph and signature are mandatory for every online application;
      // they are not academic programme requirements and must not be gated by
      // the qualification configuration used by Step 3.
      setRequirementsConfigured(true);
      setRequiredTypes(Array.from(new Set([
        'PHOTOGRAPH',
        'SIGNATURE',
        ...(application.programAdmissionSession?.requiredDocuments ?? [])
          .filter((requirement) => requirement.required)
          .map((requirement) => requirement.documentType),
      ])));
      const documents = [...(application.documents ?? [])].sort((a, b) =>
        new Date(b.uploadedAt ?? 0).getTime() - new Date(a.uploadedAt ?? 0).getTime(),
      );
      const photograph = documents.find((doc) => doc.documentType === 'PHOTOGRAPH') ?? null;
      setSlots((current) => ({
        photograph: {
          ...current.photograph,
          uploaded: photograph,
          previewUrl: photograph?.previewDataUrl ?? photograph?.fileUrl ?? null,
        },
        signature: { ...current.signature, uploaded: documents.find((doc) => doc.documentType === 'SIGNATURE') ?? null },
      }));
      setRequirementsLoaded(true);
    }).catch((requestError: unknown) => {
      if (isUnauthorizedError(requestError)) navigate(paths.student.login);
      else setFormError(getApiErrorMessage(requestError, 'Previously uploaded files could not be loaded.'));
    });
  }, [draftId, navigate]);

  useEffect(() => () => objectUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  function validateFile(file: File): string {
    if (!ACCEPTED_TYPES.includes(file.type)) return `Only ${ACCEPTED_TYPES_LABEL} files are accepted.`;
    if (file.size > MAX_FILE_BYTES) return `File is too large. Maximum size is ${formatBytes(MAX_FILE_BYTES)}.`;
    return '';
  }

  async function handleSelect(slotKey: SlotKey, documentType: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationError = validateFile(file);
    const previewUrl = validationError ? null : URL.createObjectURL(file);
    if (previewUrl) objectUrls.current.push(previewUrl);

    setSlots((current) => ({
      ...current,
      [slotKey]: { file, previewUrl, uploaded: null, error: validationError, uploading: false },
    }));

    if (validationError) return;
    if (!draftId) {
      setSlots((current) => ({
        ...current,
        [slotKey]: { ...current[slotKey], error: 'Save your profile draft (Step 1) before uploading files.' },
      }));
      return;
    }

    setSlots((current) => ({ ...current, [slotKey]: { ...current[slotKey], uploading: true } }));
    try {
      const uploaded = await uploadApplicationDocument(draftId, file, documentType);
      setSlots((current) => ({ ...current, [slotKey]: { ...current[slotKey], uploaded, uploading: false } }));
    } catch (requestError) {
      if (isUnauthorizedError(requestError)) {
        navigate(paths.student.login);
        return;
      }
      setSlots((current) => ({
        ...current,
        [slotKey]: {
          ...current[slotKey],
          uploading: false,
          error: getApiErrorMessage(requestError, 'The file could not be uploaded.'),
        },
      }));
    }
  }

  function handleRemove(slotKey: SlotKey) {
    setSlots((current) => ({ ...current, [slotKey]: { ...emptySlot } }));
  }

  function goBack() {
    navigate(paths.student.applicationStep(1, draftId));
  }

  function handleContinue() {
    setFormError('');
    if (!requirementsLoaded) {
      setFormError('Admission requirements are still loading. Please wait and try again.');
      return;
    }
    if (!requirementsConfigured) {
      setFormError('Admission requirements are not configured for this programme and session. Contact admissions before continuing.');
      return;
    }
    const missing: string[] = [];
    if (requiredTypes.includes('PHOTOGRAPH') && (!slots.photograph.uploaded || slots.photograph.uploaded.verificationStatus === 'REJECTED')) {
      missing.push('passport-size photograph');
    }
    if (requiredTypes.includes('SIGNATURE') && (!slots.signature.uploaded || slots.signature.uploaded.verificationStatus === 'REJECTED')) {
      missing.push('signature');
    }
    if (missing.length > 0) {
      setFormError(`Please upload your ${missing.join(' and ')} before continuing.`);
      return;
    }
    setContinuing(true);
    navigate(paths.student.applicationStep(3, draftId));
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="mx-auto max-w-5xl px-6 pt-8 sm:px-10">
        <h1 className="text-3xl font-bold text-slate-900">Admission Portal</h1>
        <p className="mt-1 text-sm text-slate-500">Complete your application step by step</p>
        <div className="mt-6">
          <AdmissionStepper currentStep={2} />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 pb-16 pt-8 sm:px-10">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-slate-900">Photo & Signature Upload</h2>
          <p className="mt-1 text-sm text-slate-500">Upload a recent photograph and your signature</p>
        </div>

        {formError && (
          <div role="alert" className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {formError}
          </div>
        )}

        {!draftId && (
          <div role="alert" className="mb-5 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            No saved draft found yet. Go back and save Step 1 first — uploads need a draft application to attach to.
          </div>
        )}

        <AdmissionStepCard icon={<ImageIcon />} title="Required Uploads" description="Files are reviewed by the admissions office after submission">
          <div className="space-y-8">
            <UploadSlot
              slotKey="photograph"
              label="Passport-size Photograph"
              required={requiredTypes.includes('PHOTOGRAPH')}
              helperText="Recent, plain background, face clearly visible."
              icon={<ImageIcon />}
              state={slots.photograph}
              onSelect={(e) => void handleSelect('photograph', 'PHOTOGRAPH', e)}
              onRemove={() => handleRemove('photograph')}
              allowReplacement={allowReplacement}
            />
            <UploadSlot
              slotKey="signature"
              label="Signature"
              required={requiredTypes.includes('SIGNATURE')}
              helperText="A clear photo or scan of your handwritten signature on plain paper."
              icon={<SignatureIcon />}
              state={slots.signature}
              onSelect={(e) => void handleSelect('signature', 'SIGNATURE', e)}
              onRemove={() => handleRemove('signature')}
              allowReplacement={allowReplacement}
            />
          </div>

          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={goBack}
              className="rounded-md border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={handleContinue}
              disabled={continuing || !requirementsLoaded || !requirementsConfigured || slots.photograph.uploading || slots.signature.uploading}
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-70"
            >
              Save & Continue
            </button>
          </div>
        </AdmissionStepCard>
      </main>
    </div>
  );
}
