import { plural } from '@/shared/lib/format';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { GraduationCap, Pencil, Plus, Trash2 } from 'lucide-react';
import { zodResolver, applyServerErrors } from '@/shared/lib/forms';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useAdminDegreeLevels, useDegreeLevelMutations } from '@/features/academic/queries';
import { Badge, Button, EmptyState, PageHeader, QueryState, Skeleton } from '@/shared/ui';
import { RowActions } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Field, Input } from '@/shared/ui/Field';

/** A-210 Degree levels — docs/13. The HEC level, duration window and credit minimum every programme of a level must meet. */
const schema = z
  .object({
    code: z.string().trim().min(2, 'At least 2 characters').max(20).regex(/^[A-Za-z0-9-]+$/, 'Letters, digits and hyphens only'),
    name: z.string().trim().min(3, 'At least 3 characters').max(120),
    hecLevel: z.union([z.literal(''), z.coerce.number().int().min(10).max(22)]),
    minYears: z.coerce.number().int().min(1, 'At least 1 year').max(10),
    maxYears: z.coerce.number().int().min(1).max(12),
    minCreditHours: z.coerce.number().int().min(1, 'Required').max(400),
  })
  .refine((value) => value.maxYears >= value.minYears, { path: ['maxYears'], message: 'Must be at least the minimum' });

const blank = { code: '', name: '', hecLevel: '', minYears: 4, maxYears: 6, minCreditHours: 124 };

function LevelForm({ level, onSubmit }) {
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: level
      ? { code: level.code, name: level.name, hecLevel: level.hecLevel ?? '', minYears: level.minYears, maxYears: level.maxYears, minCreditHours: level.minCreditHours }
      : blank,
  });
  const save = handleSubmit(async (values) => {
    try {
      await onSubmit({ ...values, code: values.code.toUpperCase(), hecLevel: values.hecLevel === '' ? null : values.hecLevel });
    } catch (error) {
      if (!applyServerErrors(error, setError)) toast.error(error.message);
    }
  });
  return (
    <form id="degree-level-form" onSubmit={save} className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-[200px_1fr]">
        <Field label="Code" required error={errors.code?.message} helper="e.g. BS, MS, PHD">
          {(props) => <Input {...register('code')} placeholder="BS" className="uppercase" {...props} />}
        </Field>
        <Field label="Name" required error={errors.name?.message}>
          {(props) => <Input {...register('name')} placeholder="Bachelor of Science (BS)" {...props} />}
        </Field>
      </section>
      <section className="space-y-3 border-t border-ink-100 pt-5">
        <div>
          <h3 className="text-sm font-semibold text-ink-900">Rules for programmes at this level</h3>
          <p className="text-[13px] text-ink-500">A programme cannot be saved outside this window, and changes are blocked if an existing programme would no longer fit.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="HEC level" error={errors.hecLevel?.message} helper="16 = BS, 18 = MS">
            {(props) => <Input type="number" min="10" max="22" {...register('hecLevel')} {...props} />}
          </Field>
          <Field label="Min. years" required error={errors.minYears?.message}>
            {(props) => <Input type="number" min="1" {...register('minYears')} {...props} />}
          </Field>
          <Field label="Max. years" required error={errors.maxYears?.message}>
            {(props) => <Input type="number" min="1" {...register('maxYears')} {...props} />}
          </Field>
          <Field label="Min. credit hours" required error={errors.minCreditHours?.message}>
            {(props) => <Input type="number" min="1" {...register('minCreditHours')} {...props} />}
          </Field>
        </div>
      </section>
    </form>
  );
}

function LevelCard({ level, onEdit, onDelete }) {
  return (
    <article className="flex flex-col rounded-xl border border-ink-200 bg-white p-5 transition hover:border-ink-300">
      <header className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><GraduationCap className="size-5" aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink-900" title={level.name}>{level.name}</h2>
          <p className="text-[13px] text-ink-500"><span className="font-semibold text-brand-700">{level.code}</span> · {level.hecLevel ? `HEC level ${level.hecLevel}` : 'No HEC level set'}</p>
        </div>
        <RowActions label={`Actions for ${level.code}`} items={[
          { label: 'Edit', icon: Pencil, onSelect: onEdit },
          { label: 'Delete', icon: Trash2, danger: true, onSelect: onDelete },
        ]} />
      </header>
      <dl className="mt-4 grid grid-cols-3 divide-x divide-ink-100 rounded-lg bg-ink-25 py-2.5 text-center">
        <div><dt className="text-xs font-medium text-ink-700">Duration</dt><dd className="text-sm font-normal text-ink-900">{level.minYears === level.maxYears ? level.minYears : `${level.minYears}–${level.maxYears}`} yrs</dd></div>
        <div><dt className="text-xs font-medium text-ink-700">Min. credits</dt><dd className="text-sm font-normal text-ink-900">{level.minCreditHours}</dd></div>
        <div><dt className="text-xs font-medium text-ink-700">Students</dt><dd className="text-sm font-normal text-ink-900">{level.studentCount}</dd></div>
      </dl>
      <div className="mt-4 flex-1">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-500">{level.programCount} {level.programCount === 1 ? 'programme' : 'programmes'}</p>
        {level.programs.length ? (
          <ul className="flex flex-wrap gap-1.5">
            {level.programs.map((program) => (
              <li key={program.id}>
                <Link to={`/admin/academic/programs/${program.id}`} title={program.name} className="inline-flex items-center rounded-md border border-ink-200 px-2 py-0.5 text-xs font-medium text-ink-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700">
                  {program.code}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-ink-500">No programmes yet.</p>
        )}
      </div>
      {level.programCount > 0 && (
        <Link to={`/admin/academic/programs?filter[level]=${encodeURIComponent(level.code)}`} className="mt-4 text-[13px] font-medium text-brand-700 hover:underline">
          View {level.code} programmes →
        </Link>
      )}
    </article>
  );
}

export default function DegreeLevelsPage() {
  useDocumentTitle('Degree levels — Admin');
  const query = useAdminDegreeLevels();
  const mutations = useDegreeLevelMutations();
  const [form, setForm] = useState({ open: false, level: null });
  const [deleting, setDeleting] = useState(null);
  const close = () => setForm({ open: false, level: null });

  const save = async (body) => {
    if (form.level) {
      const saved = await mutations.update.mutateAsync({ id: form.level.id, body });
      toast.success(`${saved.code} updated`);
    } else {
      const saved = await mutations.create.mutateAsync(body);
      toast.success(`${saved.code} added`);
    }
    close();
  };
  const remove = async () => {
    try {
      await mutations.remove.mutateAsync(deleting.id);
      toast.success(`${deleting.code} deleted`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Degree levels"
        description="Award levels, their HEC level, duration and minimum credit hours, with the programmes offered at each."
        actions={<Button onClick={() => setForm({ open: true, level: null })}><Plus aria-hidden="true" />Add degree level</Button>}
      />
      <QueryState query={query} loading={<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((key) => <Skeleton key={key} className="h-64 rounded-xl" />)}</div>}>
        {(levels) =>
          levels.length ? (
            <>
              <div className="mb-4 flex flex-wrap gap-2 text-[13px] text-ink-500">
                <Badge>{levels.length} levels</Badge>
                <Badge>{levels.reduce((sum, level) => sum + level.programCount, 0)} programmes</Badge>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {levels.map((level) => (
                  <LevelCard key={level.id} level={level} onEdit={() => setForm({ open: true, level })} onDelete={() => setDeleting(level)} />
                ))}
              </div>
            </>
          ) : (
            <EmptyState icon={GraduationCap} title="No degree levels" description="Add BS, MS and PhD before creating programmes." action={<Button onClick={() => setForm({ open: true, level: null })}><Plus aria-hidden="true" />Add degree level</Button>} />
          )
        }
      </QueryState>
      <Drawer
        open={form.open}
        onOpenChange={(open) => !open && close()}
        title={form.level ? `Edit ${form.level.code}` : 'Add degree level'}
        description="Programmes at this level must fit these rules."
        footer={({ requestClose }) => (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={requestClose}>Cancel</Button>
            <Button type="submit" form="degree-level-form" loading={mutations.create.isPending || mutations.update.isPending}>{form.level ? 'Save changes' : 'Add level'}</Button>
          </div>
        )}
      >
        {form.open && <LevelForm key={form.level?.id ?? 'new'} level={form.level} onSubmit={save} />}
      </Drawer>
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.code}?`}
        description={deleting?.programCount ? `${plural(deleting.programCount, 'programme')} use this level, so it cannot be deleted. Move them to another level first.` : 'This degree level is not used by any programme.'}
        confirmLabel="Delete level"
        loading={mutations.remove.isPending}
        onConfirm={remove}
      />
    </div>
  );
}
