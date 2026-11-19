interface ImagePlaceholderProps {
  label: string;
  className?: string;
}

/** Stands in for campus photography until approved images are supplied. */
export function ImagePlaceholder({ label, className = '' }: ImagePlaceholderProps) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`flex items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500 ${className}`}
    >
      {label}
    </div>
  );
}
