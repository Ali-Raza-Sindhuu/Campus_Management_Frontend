import { Lock } from 'lucide-react';
import { lockReason } from '../termStage';

/** Stands where the page's buttons would be when the term's stage no longer allows a change (S1, S9). */
export function LockNote({ term }) {
  if (!term) return null;
  return <span className="inline-flex h-9 items-center gap-2 text-[13px] font-medium text-ink-600"><Lock className="size-4" aria-hidden="true" />{lockReason(term)}</span>;
}
