/**
 * Thin white outline in the centre of the hero: a large rounded shape with
 * one inner square offset to the lower-left. Coordinates are in a 338 x 335
 * viewBox matching the reference proportions.
 */
export function CampusOutlineMark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 338 335"
      fill="none"
      stroke="rgba(255,255,255,0.9)"
      strokeWidth="1.25"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M0 110 A110 110 0 0 1 110 0 L338 0 L338 225 A110 110 0 0 1 228 335 L0 335 Z" />
      <rect x="34" y="32" width="270" height="271" rx="12" />
    </svg>
  );
}
