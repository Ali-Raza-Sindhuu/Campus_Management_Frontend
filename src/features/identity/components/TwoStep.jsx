import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Copy, KeyRound, Printer, ShieldCheck, ShieldOff } from 'lucide-react';
import { useTwoStep, useTwoStepActions } from '@/features/identity/queries';
import { Button, Dialog, Field, Input, Skeleton } from '@/shared/ui';
import { qrMatrix } from '@/shared/lib/qr';

/** The 6 digits of the app, or a spare code. */
export function CodeInput({ field, value, onChange, spare = false, ...props }) {
  return <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} autoComplete="one-time-code" inputMode={spare ? 'text' : 'numeric'} maxLength={spare ? 12 : 7} placeholder={spare ? 'K7QM-29XT' : '000000'} className="h-12 text-center font-mono text-[22px] tracking-[0.3em]" value={value} onChange={(event) => onChange(event.target.value)} {...props} />;
}

function QrCode({ text }) {
  const grid = useMemo(() => qrMatrix(text), [text]);
  if (!grid) return null;
  const size = grid.length + 8; // 4 white modules on each side
  return <svg viewBox={`-4 -4 ${size} ${size}`} shapeRendering="crispEdges" role="img" aria-label="QR code for the authenticator app" className="size-48 shrink-0 rounded-xl border border-ink-200"><rect x="-4" y="-4" width={size} height={size} fill="white" /><path fill="black" d={grid.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join('')} /></svg>;
}

function SpareCodes({ codes, onClose }) {
  const copy = () => navigator.clipboard.writeText(codes.join('\n')).then(() => toast.success('Codes copied'), () => toast.error('Copying is not allowed here. Write the codes down.'));
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title="Your spare codes" description="Each one works once when your phone is not with you. You see them only now." className="max-w-md">
      <ul className="print-area grid grid-cols-2 gap-2 rounded-xl bg-ink-50 p-4 text-center font-mono text-[17px] font-semibold text-ink-900">{codes.map((code) => <li key={code}>{code}</li>)}</ul>
      <div className="mt-6 flex flex-wrap justify-end gap-2"><Button variant="secondary" onClick={copy}><Copy className="size-4" />Copy</Button><Button variant="secondary" onClick={() => window.print()}><Printer className="size-4" />Print</Button><Button onClick={onClose}>I saved them</Button></div>
    </Dialog>
  );
}

const fieldError = (error, path) => error?.errors?.find((row) => row.path === path)?.message;

/** SE10, SE11 — the own two-step sign-in: password, scan, one code, spare codes. */
export function TwoStep() {
  const state = useTwoStep(); const { start, confirm, renew, stop } = useTwoStepActions();
  const [open, setOpen] = useState(null); const [password, setPassword] = useState(''); const [code, setCode] = useState(''); const [codes, setCodes] = useState(null);
  const close = () => { setOpen(null); setPassword(''); setCode(''); [start, confirm, renew, stop].forEach((action) => action.reset()); };
  const other = (error) => { if (!error.errors?.length) toast.error(error.message); };
  const done = (list) => { close(); setCodes(list); };
  const submit = (event) => {
    event.preventDefault();
    if (open === 'start') start.mutate(password, { onSuccess: () => { setPassword(''); setOpen('scan'); }, onError: other });
    if (open === 'scan') confirm.mutate(code, { onSuccess: (data) => { toast.success('Two-step sign-in is on'); done(data.codes); }, onError: other });
    if (open === 'renew') renew.mutate(password, { onSuccess: (data) => done(data.codes), onError: other });
    if (open === 'stop') stop.mutate({ password, code }, { onSuccess: () => { toast.success('Two-step sign-in is off'); close(); }, onError: other });
  };
  const action = { start, scan: confirm, renew, stop }[open];
  if (state.isPending) return <Skeleton className="h-16" />;
  if (state.isError) return <p className="text-[14px] text-danger-700">{state.error.message}</p>;
  const { enabled, codesLeft } = state.data;
  const words = { start: ['Switch on two-step sign-in', 'Enter your password first.', 'Next'], scan: ['Scan with your phone', 'Open Google Authenticator, Microsoft Authenticator or a similar app and add an account.', 'Switch on'], renew: ['New spare codes', 'Your old spare codes stop working.', 'Make new codes'], stop: ['Switch off two-step sign-in', 'Your password alone opens the account again.', 'Switch off'] }[open];
  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        {enabled ? <ShieldCheck className="size-8 text-success-700" aria-hidden="true" /> : <ShieldOff className="size-8 text-ink-400" aria-hidden="true" />}
        <div className="min-w-44 flex-1"><p className="font-semibold text-ink-900">{enabled ? 'On' : 'Off'}</p><p className="text-[14px] text-ink-600">{enabled ? `${codesLeft} of 8 spare codes left` : 'Sign in with your password and a code from your phone.'}</p></div>
        <div className="flex flex-wrap gap-2">{enabled ? <><Button variant="secondary" onClick={() => setOpen('renew')}>New spare codes</Button><Button variant="secondary" onClick={() => setOpen('stop')}>Switch off</Button></> : <Button onClick={() => setOpen('start')}><KeyRound className="size-4" />Switch on</Button>}</div>
      </div>
      {open && (
        <Dialog open onOpenChange={(value) => !value && close()} title={words[0]} description={words[1]} className={open === 'scan' ? 'max-w-lg' : 'max-w-md'}>
          <form noValidate className="space-y-5" onSubmit={submit}>
            {open === 'scan' && <div className="flex flex-wrap items-center gap-5"><QrCode text={start.data.uri} /><div className="min-w-40 flex-1 text-[14px] text-ink-700"><p>No camera? Type this key in the app:</p><p className="mt-2 select-all break-all font-mono text-[14px] font-semibold text-ink-900">{start.data.secret.match(/.{4}/g).join(' ')}</p></div></div>}
            {open !== 'scan' && <Field label="Password" error={fieldError(action.error, 'password') ?? (open !== 'stop' ? fieldError(action.error, '') : undefined)}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="password" autoComplete="current-password" autoFocus value={password} onChange={(event) => setPassword(event.target.value)} />}</Field>}
            {(open === 'scan' || open === 'stop') && <Field label={open === 'scan' ? 'The 6 digits the app shows' : 'Code from the app, or a spare code'} error={fieldError(action.error, 'code')}>{(field) => <CodeInput field={field} spare={open === 'stop'} value={code} onChange={setCode} autoFocus={open === 'scan'} />}</Field>}
            <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={close}>Cancel</Button><Button type="submit" variant={open === 'stop' ? 'danger' : 'primary'} loading={action.isPending} disabled={(open !== 'scan' && !password) || ((open === 'scan' || open === 'stop') && code.replace(/\s/g, '').length < 6)}>{words[2]}</Button></div>
          </form>
        </Dialog>
      )}
      {codes && <SpareCodes codes={codes} onClose={() => setCodes(null)} />}
    </>
  );
}

/** The second step of every sign-in page. `login` is the mutation, `send(code)` repeats the sign-in with the code. */
export const needsCode = (error) => ['TWO_STEP_REQUIRED', 'TWO_STEP_WRONG'].includes(error?.code);
export function CodeStep({ login, send, onBack }) {
  const [code, setCode] = useState(''); const [spare, setSpare] = useState(false);
  return (
    <form noValidate className="space-y-5" onSubmit={(event) => { event.preventDefault(); if (code.trim().length >= 6) send(code); }}>
      <Field label={spare ? 'Spare code' : 'The 6 digits from your authenticator app'} error={login.error?.code === 'TWO_STEP_WRONG' ? login.error.message : undefined}>{(field) => <CodeInput key={String(spare)} field={field} spare={spare} autoFocus value={code} onChange={setCode} />}</Field>
      <Button type="submit" size="lg" className="h-12 w-full text-[15px]" loading={login.isPending} disabled={code.trim().length < 6}>Sign in</Button>
      <div className="flex justify-between text-sm font-medium"><button type="button" className="text-brand-700 hover:underline" onClick={() => { setSpare(!spare); setCode(''); }}>{spare ? 'Use the app' : 'Phone not here?'}</button><button type="button" className="text-ink-600 hover:text-ink-900" onClick={onBack}>Back</button></div>
    </form>
  );
}
