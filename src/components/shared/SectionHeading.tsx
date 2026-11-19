import { displayFont } from '@/lib/theme';

interface SectionHeadingProps {
  title: string;
  description?: string;
  /** Small outlined pill label shown above the title, matching the home page sections. */
  eyebrow?: string;
}

export function SectionHeading({ title, description, eyebrow }: SectionHeadingProps) {
  return (
    <header className={`mb-10 max-w-2xl ${displayFont}`}>
      {eyebrow && (
        <span className="mb-4 inline-flex items-center rounded-full border border-slate-900/15 px-3 py-1 text-[0.65rem] font-medium uppercase tracking-[0.08em] text-slate-600">
          {eyebrow}
        </span>
      )}
      <h2 className="text-3xl font-semibold leading-tight tracking-[-0.02em] text-slate-950 md:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-base leading-relaxed text-slate-600">{description}</p>}
    </header>
  );
}
