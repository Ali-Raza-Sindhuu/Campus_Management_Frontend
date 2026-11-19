import type { ProcessStep } from '@/types/university';
import { displayFont } from '@/lib/theme';

/** Numbered because the content is an ordered sequence. */
export function ProcessSteps({ steps }: { steps: ProcessStep[] }) {
  return (
    <ol className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${displayFont}`}>
      {steps.map((step, index) => (
        <li key={step.title} className="rounded-xl bg-slate-50 p-6 ring-1 ring-slate-900/5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
            {index + 1}
          </span>
          <h3 className="mt-4 text-lg font-semibold text-slate-950">{step.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.description}</p>
        </li>
      ))}
    </ol>
  );
}
