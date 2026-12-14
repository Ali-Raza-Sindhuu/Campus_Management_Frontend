import { useEffect, useState } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Input } from './Field';

/**
 * ConfirmDialog — docs/10 §5.5: icon tile, title naming the object, consequence text.
 * `confirmText` turns on type-to-confirm (the user types the code) for irreversible actions.
 */
export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel = 'Confirm', intent = 'danger', confirmText, loading, onConfirm, children }) {
  const [typed, setTyped] = useState('');
  useEffect(() => { if (!open) setTyped(''); }, [open]);
  const blocked = Boolean(confirmText) && typed.trim().toUpperCase() !== confirmText.toUpperCase();
  const Icon = intent === 'danger' || intent === 'warning' ? AlertTriangle : Info;
  return (
    <Dialog open={open} onOpenChange={(next) => !loading && onOpenChange(next)} title={title} className="max-w-[480px] sm:p-7">
      <div className="-mt-2 flex gap-4">
        <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-xl', intent === 'danger' ? 'bg-danger-50 text-danger-700' : intent === 'warning' ? 'bg-warning-50 text-warning-700' : 'bg-info-50 text-info-700')}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="space-y-3 text-sm text-ink-600">
          {description && <p>{description}</p>}
          {children}
          {confirmText && (
            <label className="block">
              <span className="text-ink-700">Type <strong className="font-mono text-ink-900">{confirmText}</strong> to confirm</span>
              <Input value={typed} onChange={(event) => setTyped(event.target.value)} className="mt-1.5 h-10 font-mono" autoComplete="off" autoFocus />
            </label>
          )}
        </div>
      </div>
      <div className="mt-7 flex justify-end gap-2.5">
        <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={loading}>Cancel</Button>
        <Button variant={intent === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={loading} disabled={blocked}>{confirmLabel}</Button>
      </div>
    </Dialog>
  );
}
