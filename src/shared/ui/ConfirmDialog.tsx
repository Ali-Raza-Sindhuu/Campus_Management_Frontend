import type { ReactNode } from 'react';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title" className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <h2 id="confirm-dialog-title" className="text-lg font-semibold">{title}</h2>
        {description ? <p className="mt-2 text-sm text-slate-600">{description}</p> : null}
        {children}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="rounded-md border px-3 py-2" onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className="rounded-md bg-primary px-3 py-2 text-primary-foreground" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </section>
    </div>
  );
}
