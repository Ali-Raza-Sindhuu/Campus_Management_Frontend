import { useState } from 'react';
import { Dialog as Primitive } from 'radix-ui';
import { cn } from '@/shared/lib/cn';
import { Button } from './Button';

/**
 * Drawer (Sheet) — docs/10 §5.5: right side, 560 px forms / 720 px previews, smooth rounded corners,
 * clean header without divider/cross icon, and actions directly below the form.
 * When `dirty`, closing (Esc, overlay, Cancel) first asks to discard the unsaved changes.
 */
export function Drawer({ open, onOpenChange, title, description, children, footer, dirty = false, size = 'form' }) {
  const [confirming, setConfirming] = useState(false);
  const requestClose = (next) => {
    if (next) {
      onOpenChange(true);
      return;
    }
    if (dirty) {
      setConfirming(true);
      return;
    }
    onOpenChange(false);
  };
  const close = () => {
    setConfirming(false);
    onOpenChange(false);
  };

  return (
    <Primitive.Root open={open} onOpenChange={requestClose} modal={false}>
      <Primitive.Portal>
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none fixed inset-0 z-40 bg-ink-900/20 backdrop-blur-[2px] transition-opacity duration-300 ease-out',
            open ? 'opacity-100' : 'opacity-0',
          )}
        />
        <Primitive.Content
          forceMount
          className={cn(
            'fixed inset-y-2 right-2 z-50 flex w-[calc(100%-1rem)] flex-col overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-overlay focus:outline-none sm:inset-y-3 sm:right-3 sm:w-full data-[state=open]:animate-[slide-in-right_280ms_var(--ease-out-soft)] data-[state=closed]:pointer-events-none data-[state=closed]:animate-[slide-out-right_220ms_ease-in]',
            size === 'wide' ? 'sm:max-w-[960px]' : size === 'preview' ? 'sm:max-w-[720px]' : 'sm:max-w-[560px]',
          )}
        >
          <header className="px-6 pt-6 pb-4">
            <Primitive.Title className="font-display text-xl font-semibold text-ink-900">{title}</Primitive.Title>
            {description ? (
              <Primitive.Description className="mt-1 text-sm text-ink-500">{description}</Primitive.Description>
            ) : (
              <Primitive.Description className="sr-only">{title}</Primitive.Description>
            )}
          </header>

          <div className="flex-1 overflow-y-auto px-6 pb-6">
            {children}
            {(footer || confirming) && (
              <div className="mt-6">
                {confirming ? (
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-ink-200 bg-ink-25 p-3"
                    role="alertdialog"
                    aria-label="Discard changes?"
                  >
                    <p className="text-sm font-medium text-ink-800">Discard your unsaved changes?</p>
                    <div className="flex gap-2">
                      <Button variant="secondary" size="sm" onClick={() => setConfirming(false)} autoFocus>
                        Keep editing
                      </Button>
                      <Button variant="danger" size="sm" onClick={close}>
                        Discard
                      </Button>
                    </div>
                  </div>
                ) : (
                  footer({ requestClose: () => requestClose(false) })
                )}
              </div>
            )}
          </div>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
