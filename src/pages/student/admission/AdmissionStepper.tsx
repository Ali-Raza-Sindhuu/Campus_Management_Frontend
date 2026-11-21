import type { ReactNode } from 'react';

export interface AdmissionStep {
  id: number;
  title: string;
  description: string;
}

export const ADMISSION_STEPS: AdmissionStep[] = [
  { id: 1, title: 'Profile Information', description: 'Personal details' },
  { id: 2, title: 'Photo & Signature', description: 'Upload documents' },
  { id: 3, title: 'Academic Details', description: 'Educational background' },
  { id: 4, title: 'Programme & Fee', description: 'Select programme and review fee' },
  { id: 5, title: 'Document Upload', description: 'Supporting documents' },
  { id: 6, title: 'Review Application', description: 'Final review' },
  { id: 7, title: 'Submit Application', description: 'Complete submission' },
];

export const admissionFieldStyles = {
  control: 'admission-field',
  select: 'admission-field admission-field--select',
  textarea: 'admission-field admission-field--textarea',
  label: 'admission-field-label',
  shell: 'admission-field-shell',
} as const;

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d="M5 12.5 9.5 17 19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AdmissionStepper({ currentStep }: { currentStep: number }) {
  return (
    <nav aria-label="Application progress" className="w-full overflow-x-auto">
      <ol className="flex min-w-[640px] items-start justify-between gap-1 px-1 py-2 sm:min-w-0">
        {ADMISSION_STEPS.map((step, index) => {
          const isComplete = step.id < currentStep;
          const isCurrent = step.id === currentStep;
          const isLast = index === ADMISSION_STEPS.length - 1;

          return (
            <li key={step.id} className="flex flex-1 items-start">
              <div className="flex flex-col items-center text-center" style={{ minWidth: '6.5rem' }}>
                <span
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-medium transition-colors ${
                    isComplete
                      ? 'border-primary bg-primary text-white'
                      : isCurrent
                        ? 'border-primary bg-white text-primary'
                        : 'border-slate-300 bg-white text-slate-400'
                  }`}
                >
                  {isComplete ? <CheckIcon /> : step.id}
                </span>
                <p className={`mt-2 text-xs font-medium leading-tight ${isCurrent || isComplete ? 'text-slate-900' : 'text-slate-400'}`}>
                  {step.title}
                </p>
                <p className="mt-0.5 text-[11px] leading-tight text-slate-400">{step.description}</p>
              </div>
              {!isLast && (
                <div
                  className={`mt-4 h-px flex-1 ${step.id < currentStep ? 'bg-primary' : 'bg-slate-200'}`}
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function AdmissionStepCard({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-2.5">
        <span className="text-slate-700">{icon}</span>
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      </div>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}
