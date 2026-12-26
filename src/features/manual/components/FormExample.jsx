import { Link } from 'react-router-dom';
import { CalendarDays, Check, ChevronDown, ExternalLink, Printer } from 'lucide-react';
import { Dialog } from '@/shared/ui/Dialog';
import { Button } from '@/shared/ui/Button';
import { ErrorState, Skeleton } from '@/shared/ui/States';
import { hasPermission, useMe } from '@/features/identity/queries';
import { cn } from '@/shared/lib/cn';
import { useManualForm } from '../api';

function DataTable({ columns, rows }) {
  return (
    <div className="manual-scroll rounded-xl border border-ink-200">
      <table className="manual-table">
        <thead><tr>{columns.map((column, n) => <th key={n}>{column}</th>)}</tr></thead>
        <tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, n) => <td key={n}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** A drawing of one control, filled in. Nothing here can be edited or saved. */
function Specimen({ item }) {
  const label = item.label.replace(/\s*\*$/, '');
  const required = item.label !== label;
  if (item.kind === 'check') {
    return (
      <div className="flex items-center gap-2 self-end py-2">
        <span className={cn('flex size-4 items-center justify-center rounded border', item.value === 'Yes' ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-300')}>{item.value === 'Yes' && <Check className="size-3" aria-hidden="true" />}</span>
        <span className="text-ink-800">{label}<span className="sr-only">: {item.value}</span></span>
      </div>
    );
  }
  return (
    <div className={cn('flex flex-col gap-1', item.kind === 'area' && 'sm:col-span-2')}>
      <span className="text-[13px] font-medium text-ink-700">{label}{required && <span className="ml-0.5 text-brand-600">*</span>}</span>
      <span className={cn('flex min-h-9 items-center justify-between gap-2 rounded-md border border-ink-200 px-3 py-1.5 text-ink-900', item.kind === 'readonly' ? 'bg-ink-50' : 'bg-white', item.kind === 'area' && 'min-h-16 items-start')}>
        {item.value || '—'}
        {item.kind === 'select' && <ChevronDown className="size-4 shrink-0 text-ink-400" aria-hidden="true" />}
        {item.kind === 'date' && <CalendarDays className="size-4 shrink-0 text-ink-400" aria-hidden="true" />}
      </span>
    </div>
  );
}

const Heading = ({ children }) => <h3 className="mb-2 mt-6 text-sm font-semibold text-ink-900">{children}</h3>;

export function FormExample({ id, onClose }) {
  const query = useManualForm(id);
  const { data: me } = useMe();
  const form = query.data;
  const guide = form ? form.sections.flatMap((section) => section.fields).filter((item) => item.help) : [];

  return (
    <Dialog open={Boolean(id)} onOpenChange={(open) => { if (!open) onClose(); }} title={form?.title ?? 'Form example'} description={form ? `${form.where} · example with fictional data` : undefined} className="manual-dialog max-w-3xl">
      {query.isPending && <Skeleton className="h-48" />}
      {query.isError && <ErrorState error={query.error} onRetry={() => query.refetch()} />}
      {form && (
        <>
          <p className="text-ink-700">{form.purpose}</p>
          <div className="mt-4 rounded-2xl border border-ink-200 bg-ink-25 p-4" aria-label="Example form">
            {form.sections.map((section) => (
              <section key={section.title} className="mb-4 last:mb-0">
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">{section.title}</h4>
                <div className="grid gap-3 sm:grid-cols-2">{section.fields.map((item, n) => <Specimen key={n} item={item} />)}</div>
              </section>
            ))}
            {form.actions.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-ink-200 pt-3" aria-label="Buttons on this form">
                {form.actions.map((action, i) => <span key={action} className={cn('rounded-md px-3 py-1.5 text-[13px] font-semibold', i === form.actions.length - 1 ? 'bg-brand-600 text-white' : 'border border-ink-300 bg-white text-ink-800')}>{action}</span>)}
              </div>
            )}
          </div>
          <Heading>Steps</Heading>
          <ol className="list-decimal space-y-1 pl-5 text-ink-700">{form.instructions.map((step) => <li key={step}>{step}</li>)}</ol>
          <Heading>Rules</Heading>
          <p className="text-ink-700">{form.rule}</p>
          {guide.length > 0 && <><Heading>Field guide</Heading><DataTable columns={['Field', 'Example', 'What to enter']} rows={guide.map((item) => [item.label, item.value, item.help])} /></>}
          {form.data?.rows.length > 0 && <><Heading>Sample data</Heading><DataTable {...form.data} /></>}
          <div className="manual-screen-only mt-6 flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => window.print()}><Printer aria-hidden="true" />Print</Button>
            {hasPermission(me, form.permission) && <Button asChild><Link to={form.path}>Open live screen<ExternalLink aria-hidden="true" /></Link></Button>}
          </div>
        </>
      )}
    </Dialog>
  );
}
