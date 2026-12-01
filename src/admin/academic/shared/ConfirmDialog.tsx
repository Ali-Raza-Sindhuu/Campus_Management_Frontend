import { LoaderCircle, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  confirmVariant?: 'default' | 'primary' | 'destructive';
  busy?: boolean;
  error?: string;
  archiveLabel?: string;
  onConfirm: () => void;
  onArchive?: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  confirmVariant = 'destructive',
  busy = false,
  error,
  archiveLabel,
  onConfirm,
  onArchive,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="academic-confirm-title" className="w-full max-w-md rounded-xl border border-line bg-surface p-5 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="academic-confirm-title" className="text-lg font-semibold text-ink">{title}</h2>
            <p className="mt-2 text-sm text-ink-muted">{description}</p>
          </div>
          <button type="button" onClick={onCancel} aria-label="Close dialog" className="rounded-md p-1 text-ink-muted hover:bg-neutral-soft hover:text-ink"><X className="size-4" /></button>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Cancel</Button>
          {onArchive && archiveLabel && (
            <Button type="button" variant="secondary" disabled={busy} onClick={onArchive}>{archiveLabel}</Button>
          )}
          <Button type="button" variant={confirmVariant} disabled={busy} onClick={onConfirm}>
            {busy ? <LoaderCircle className="size-4 animate-spin" /> : confirmVariant === 'destructive' ? <Trash2 className="size-4" /> : null}
            {busy ? 'Working…' : confirmLabel}
          </Button>
        </div>
      </section>
    </div>
  );
}
