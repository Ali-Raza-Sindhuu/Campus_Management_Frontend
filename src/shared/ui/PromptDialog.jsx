import { useCallback, useRef, useState } from 'react';
import { Dialog } from './Dialog';
import { Button } from './Button';
import { Field, Input, Select, Textarea } from './Field';
import { AsyncSelect } from './AsyncSelect';
import { DateTimePicker } from './DateTimePicker';

/**
 * usePrompt — docs/10 §5.5. Replaces window.prompt / window.alert with an in-app dialog that matches the design system.
 *
 *   const [ask, promptDialog] = usePrompt();
 *   const values = await ask({ title, description, submitLabel, fields: [{ name, label, type, options, defaultValue, required, helper }] });
 *   // values === null when cancelled. Render {promptDialog} once in the page.
 *
 * Field types: text · number · date · datetime · textarea · select (options [{ value, label }]) · lookup (load, queryKey) · info (read-only text).
 */
export function usePrompt() {
  const [request, setRequest] = useState(null);
  const resolver = useRef(null);
  const ask = useCallback((config) => new Promise((resolve) => { resolver.current = resolve; setRequest(config); }), []);
  const close = (result) => { resolver.current?.(result); resolver.current = null; setRequest(null); };
  const element = request ? <PromptDialog key={request.title} config={request} onClose={close} /> : null;
  return [ask, element];
}

function PromptDialog({ config, onClose }) {
  const fields = config.fields ?? [];
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((field) => [field.name, field.defaultValue ?? ''])));
  const [errors, setErrors] = useState({});
  const set = (name, value) => { setValues((current) => ({ ...current, [name]: value })); setErrors((current) => ({ ...current, [name]: undefined })); };
  const submit = (event) => {
    event.preventDefault();
    const missing = Object.fromEntries(fields.filter((field) => field.required && String(values[field.name] ?? '').trim() === '').map((field) => [field.name, `${field.label} is required`]));
    if (Object.keys(missing).length) { setErrors(missing); return; }
    onClose(Object.fromEntries(fields.filter((field) => field.type !== 'info').map((field) => [field.name, field.type === 'number' ? Number(values[field.name]) : values[field.name]])));
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose(null)} title={config.title} description={config.description} className="max-w-lg">
      <form onSubmit={submit} noValidate className="space-y-4">
        {fields.map((field) => (field.type === 'info' ? (
          <div key={field.name} className="rounded-lg bg-ink-25 px-4 py-3">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-500">{field.label}</p>
            <p className="mt-1 select-all break-all font-mono text-sm text-ink-900">{field.defaultValue}</p>
          </div>
        ) : (
          <Field key={field.name} label={field.label} required={field.required} helper={field.helper} error={errors[field.name]}>
            {(control) => {
              const common = { id: control.id, 'aria-describedby': control.describedBy, invalid: control.invalid };
              if (field.type === 'textarea') return <Textarea {...common} rows={3} value={values[field.name]} onChange={(event) => set(field.name, event.target.value)} />;
              if (field.type === 'select') return (
                <Select {...common} value={String(values[field.name] ?? '')} onValueChange={(value) => set(field.name, value)}>
                  <option value="">Choose…</option>
                  {field.options.map((option) => <option key={option.value} value={String(option.value)}>{option.label}</option>)}
                </Select>
              );
              if (field.type === 'lookup') return <AsyncSelect id={control.id} describedBy={control.describedBy} invalid={control.invalid} value={values[field.name] || null} onChange={(id) => set(field.name, id ?? '')} load={field.load} queryKey={field.queryKey} placeholder={field.placeholder} />;
              if (field.type === 'datetime') return <DateTimePicker id={control.id} aria-describedby={control.describedBy} value={values[field.name]} onChange={(event) => set(field.name, event.target.value)} />;
              return <Input {...common} type={field.type ?? 'text'} value={values[field.name]} onChange={(event) => set(field.name, event.target.value)} />;
            }}
          </Field>
        )))}
        <div className="flex justify-end gap-2 pt-2">
          {config.cancelLabel !== false && <Button type="button" variant="secondary" onClick={() => onClose(null)}>{config.cancelLabel ?? 'Cancel'}</Button>}
          <Button type="submit" variant={config.danger ? 'danger' : 'primary'}>{config.submitLabel ?? 'Save'}</Button>
        </div>
      </form>
    </Dialog>
  );
}
