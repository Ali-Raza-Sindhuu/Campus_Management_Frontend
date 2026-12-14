import { useState } from 'react';
import { Dialog as Primitive } from 'radix-ui';
import { X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Button } from './Button';

/**
 * Drawer (Sheet) — docs/10 §5.5: right side, 560 px forms / 720 px previews, sticky header and footer.
 * When `dirty`, closing (Esc, overlay, ✕, Cancel) first asks to discard the unsaved changes.
 */
export function Drawer({ open, onOpenChange, title, description, children, footer, dirty = false, size = 'form' }) {
  const [confirming, setConfirming] = useState(false);
  const requestClose = (next) => {
    if (next) { onOpenChange(true); return; }
    if (dirty) { setConfirming(true); return; }
    onOpenChange(false);
  };
  const close = () => { setConfirming(false); onOpenChange(false); };

  return (
    <Primitive.Root open={open} onOpenChange={requestClose}>
      <Primitive.Portal>
        <Primitive.Overlay className="fixed inset-0 z-50 bg-ink-900/50 backdrop-blur-[2px] data-[state=open]:animate-[fade-in_200ms_ease-out]" />
        <Primitive.Content className={cn('fixed inset-y-0 right-0 z-50 flex w-full flex-col overflow-hidden rounded-l-2xl bg-white shadow-overlay focus:outline-none data-[state=open]:animate-[slide-in-right_280ms_var(--ease-out-soft)]', size === 'preview' ? 'sm:max-w-[720px]' : 'sm:max-w-[560px]')}>
          <header className="flex items-start gap-4 border-b border-ink-200 px-6 py-5">
            <div className="min-w-0 flex-1">
              <Primitive.Title className="font-display text-xl font-bold text-ink-900">{title}</Primitive.Title>
              {description ? <Primitive.Description className="mt-1 text-sm text-ink-500">{description}</Primitive.Description> : <Primitive.Description className="sr-only">{title}</Primitive.Description>}
            </div>
            <button type="button" onClick={() => requestClose(false)} className="-mr-2 flex size-9 shrink-0 items-center justify-center rounded-full text-ink-500 transition hover:bg-ink-100 hover:text-ink-900" aria-label="Close">
              <X className="size-5" aria-hidden="true" />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
          {(footer || confirming) && (
            <footer className="border-t border-ink-200 bg-ink-25 px-6 py-4">
              {confirming ? (
                <div className="flex flex-wrap items-center justify-between gap-3" role="alertdialog" aria-label="Discard changes?">
                  <p className="text-sm font-medium text-ink-800">Discard your unsaved changes?</p>
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setConfirming(false)} autoFocus>Keep editing</Button>
                    <Button variant="danger" size="sm" onClick={close}>Discard</Button>
                  </div>
                </div>
              ) : footer({ requestClose: () => requestClose(false) })}
            </footer>
          )}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
