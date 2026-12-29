import { useEffect, useRef, useState } from 'react';
import { Dialog as Primitive } from 'radix-ui';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Button } from './Button';

/**
 * FormPage (exported as `Drawer` for compatibility) — docs/10 §5.5 v2.5.
 *
 * Create / edit forms open over the page content only — the portal top bar, the module tabs and the sidebar all stay
 * where they are (the panel starts at `--app-chrome-h`), so the user never loses their place. The page heading and
 * the form box are SEPARATE: the heading sits on the white page with the actions aligned to it, outside the box,
 * and the box carries its own heading over the fields.
 *   [←] Title                                 ● Unsaved  [Cancel] [Save]   ← page heading, no box
 *       description
 *   ╭─────────────────────────────────────────────────────────╮
 *   │ Form heading · hint                                     │           ← the form box's own heading
 *   ├─────────────────────────────────────────────────────────┤
 *   │ fields …                                                │
 *   ╰─────────────────────────────────────────────────────────╯
 * There is no bottom footer. The card rises in (280 ms) and fades out on close; Ctrl/⌘+S submits.
 * Unsaved edits are detected automatically (any input inside the form) — or forced with `dirty`, cleared with `saved` — and leaving
 * then asks "Discard changes?" inline in the header instead of a blocking dialog.
 */
export function Drawer({ open, onOpenChange, title, description, children, footer, dirty = false, saved, size = 'form', formTitle, formHint }) {
  const [confirming, setConfirming] = useState(false);
  const [edited, setEdited] = useState(false);
  const actionsRef = useRef(null);
  const unsaved = dirty || edited;

  useEffect(() => { if (open) { setEdited(false); setConfirming(false); } }, [open]);
  // `saved` changes whenever the page persists its edits (e.g. a mutation's dataUpdatedAt), clearing the indicator.
  useEffect(() => { if (saved) setEdited(false); }, [saved]);

  const requestClose = (next) => {
    if (next) { onOpenChange(true); return; }
    if (unsaved) { setConfirming(true); return; }
    onOpenChange(false);
  };
  const discard = () => { setConfirming(false); onOpenChange(false); };
  const onKeyDown = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      // Header submit first; otherwise a body button marked data-save (e.g. a grid's "Save marks").
      (actionsRef.current?.querySelector('button[type="submit"]:not([disabled])') ?? event.currentTarget.querySelector('button[data-save]:not([disabled])'))?.click();
    }
  };
  const width = size === 'wide' ? 'max-w-[1120px]' : size === 'preview' ? 'max-w-[960px]' : 'max-w-[840px]';

  return (
    <Primitive.Root open={open} onOpenChange={requestClose}>
      <Primitive.Portal>
        <Primitive.Content
          onKeyDown={onKeyDown}
          onEscapeKeyDown={(event) => {
            // Escape that closes an open menu, calendar or picker must not also start closing the form.
            if (document.querySelector('[data-radix-popper-content-wrapper]')) { event.preventDefault(); return; }
            if (confirming) { event.preventDefault(); setConfirming(false); }
          }}
          style={{ top: 'var(--app-chrome-h, 0px)' }}
          className={cn(
            'fixed inset-x-0 bottom-0 z-30 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-white focus:outline-none lg:left-[var(--app-sidebar-w,0px)]',
            'data-[state=open]:animate-[form-in_280ms_var(--ease-out-soft)] data-[state=closed]:animate-[form-out_180ms_ease-in]',
          )}
        >
          <div className={cn('mx-auto w-full px-4 py-6 short:py-4 sm:px-6 lg:px-8', width)}>
            {/* Page heading — on the surface, not in the box. The actions align to it on the right. */}
            <header className="sticky top-0 z-10 -mx-4 mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 bg-white px-4 py-2 sm:-mx-6 sm:flex-nowrap sm:px-6 lg:-mx-8 lg:px-8">
              <button type="button" onClick={() => requestClose(false)} aria-label="Back to list"
                className="-ml-2 flex size-9 shrink-0 items-center justify-center rounded-lg border border-ink-300 bg-white text-ink-700 transition hover:border-ink-500 hover:text-ink-900 focus-visible:shadow-focus focus-visible:outline-none">
                <ArrowLeft className="size-[18px]" aria-hidden="true" />
              </button>
              <div className="min-w-0 flex-1">
                <Primitive.Title className="truncate text-[20px] font-semibold leading-7 tracking-tight text-ink-900">{title}</Primitive.Title>
                {description
                  ? <Primitive.Description className="truncate text-[12.5px] leading-4 text-ink-500">{description}</Primitive.Description>
                  : <Primitive.Description className="sr-only">{title}</Primitive.Description>}
              </div>

              {confirming ? (
                <div className="flex w-full shrink-0 animate-[fade-in_150ms_ease-out] items-center justify-end gap-2 sm:w-auto" role="alertdialog" aria-label="Discard changes?">
                  <span className="hidden text-[13px] font-medium text-ink-800 sm:inline">Discard unsaved changes?</span>
                  <Button variant="secondary" size="sm" onClick={() => setConfirming(false)} autoFocus>Keep editing</Button>
                  <Button variant="danger" size="sm" onClick={discard}>Discard</Button>
                </div>
              ) : (
                <div ref={actionsRef} className="flex w-full shrink-0 items-center justify-end gap-2.5 sm:w-auto sm:gap-3">
                  {unsaved && (
                    <span className="mr-auto hidden animate-[fade-in_200ms_ease-out] items-center gap-1.5 text-[12.5px] text-ink-500 sm:mr-0 md:flex">
                      <span className="size-1.5 rounded-full bg-brand-500" aria-hidden="true" />Unsaved changes
                    </span>
                  )}
                  {typeof footer === 'function' ? footer({ requestClose: () => requestClose(false) }) : footer || <Button variant="secondary" onClick={() => requestClose(false)}>Close</Button>}
                </div>
              )}
            </header>

            {/* The form box. Its own heading only when it says more than the page title. */}
            <div className="overflow-hidden rounded-2xl border border-ink-200 bg-white">
              {formTitle && (
                <div className="border-b border-ink-100 px-5 py-3.5 sm:px-7">
                  <h2 className="text-[15px] font-semibold text-ink-900">{formTitle}</h2>
                  {formHint && <p className="mt-0.5 text-[12.5px] text-ink-500">{formHint}</p>}
                </div>
              )}
              <div className="p-5 sm:p-7" onInput={() => setEdited(true)} onChange={() => setEdited(true)}>{children}</div>
            </div>
            <p className="mt-4 hidden text-center text-xs text-ink-400 sm:block">
              <Kbd>Ctrl</Kbd> + <Kbd>S</Kbd> to save · <Kbd>Esc</Kbd> to go back
            </p>
          </div>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}

const Kbd = ({ children }) => <kbd className="rounded border border-ink-200 bg-white px-1.5 py-0.5 font-sans text-[11px] text-ink-500">{children}</kbd>;

/** Explicit name for new code: a full-page create/edit form. */
export const FormPage = Drawer;

/**
 * FormBar — the same one-line form header for forms that are their own route (e.g. A-313 walk-in, A-703 new employee).
 * Sticks under the portal top bar + module bar; holds back link, title, unsaved state and the actions together.
 */
export function FormBar({ title, description, backTo, backLabel = 'Back', unsaved = false, children, className }) {
  return (
    <div data-form-page className={cn('sticky top-[var(--app-chrome-h,56px)] z-10 -mx-4 mb-5 bg-white px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8', className)}>
      <div className="flex min-h-16 items-center gap-3 py-2">
        {backTo && (
          <Link to={backTo} aria-label={backLabel}
            className="-ml-2 flex size-9 shrink-0 items-center justify-center rounded-lg border border-ink-300 bg-white text-ink-700 transition hover:border-ink-500 hover:text-ink-900 focus-visible:shadow-focus focus-visible:outline-none">
            <ArrowLeft className="size-[18px]" aria-hidden="true" />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[20px] font-semibold leading-7 tracking-tight text-ink-900">{title}</h1>
          {description && <p className="truncate text-[12.5px] text-ink-500">{description}</p>}
        </div>
        {unsaved && (
          <span className="hidden animate-[fade-in_200ms_ease-out] items-center gap-1.5 text-[12.5px] text-ink-500 md:flex">
            <span className="size-1.5 rounded-full bg-brand-500" aria-hidden="true" />Unsaved changes
          </span>
        )}
        <div className="flex shrink-0 items-center gap-2">{children}</div>
      </div>
    </div>
  );
}
