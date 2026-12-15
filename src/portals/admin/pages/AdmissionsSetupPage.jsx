import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { FileCheck2, ListChecks, Pencil, Plus, Scale, ShieldCheck, Trash2 } from 'lucide-react';
import { useAdmissionsSetup, useAdmissionsSetupMutations } from '@/features/admissions/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Badge, Button, EmptyState, PageHeader, Select, Skeleton, StatusBadge, Tabs } from '@/shared/ui';
import { Checkbox, Field, Input } from '@/shared/ui/Field';

const RESOURCES = [
  {
    value: 'quota-types',
    label: 'Quota types',
    singular: 'quota type',
    description: 'Seat reservation categories applied across admission cycles and merit runs.',
    icon: ShieldCheck,
  },
  {
    value: 'eligibility-rule-sets',
    label: 'Eligibility rules',
    singular: 'eligibility rule set',
    description: 'Minimum qualification percentages, required subjects, and test thresholds.',
    icon: ListChecks,
  },
  {
    value: 'merit-formulas',
    label: 'Merit formulas',
    singular: 'merit formula',
    description: 'Weighted scoring across academic records, entry tests, and interviews.',
    icon: Scale,
  },
  {
    value: 'document-types',
    label: 'Document types',
    singular: 'document type',
    description: 'Required or optional applicant uploads and accepted file formats.',
    icon: FileCheck2,
  },
];

const DEFAULT_MIME = ['application/pdf', 'image/jpeg', 'image/png'];

const MIME_LABELS = {
  'application/pdf': 'PDF',
  'image/jpeg': 'JPEG',
  'image/png': 'PNG',
};

const emptyRule = () => ({
  qualificationLevel: 'intermediate',
  minPercent: 50,
  requiredSubjects: [],
  minTestScore: null,
  note: '',
});

function emptyForm(resource) {
  if (resource === 'quota-types') return { code: '', name: '', status: 'active' };
  if (resource === 'eligibility-rule-sets') return { name: '', summary: '', rules: [emptyRule()] };
  if (resource === 'merit-formulas') {
    return {
      name: '',
      weights: { matric: 10, intermediate: 40, test: 50, interview: 0 },
      tieBreakers: ['intermediate', 'test'],
      status: 'active',
    };
  }
  return { code: '', name: '', isMandatory: true, acceptedMime: [...DEFAULT_MIME], status: 'active' };
}

function ResourceRowMeta({ resource, row }) {
  if (resource === 'quota-types') {
    return <StatusBadge status={row.status} />;
  }

  if (resource === 'eligibility-rule-sets') {
    const rules = row.rules ?? [];
    return (
      <div className="mt-1.5 space-y-1.5">
        {row.summary ? <p className="text-xs text-ink-500">{row.summary}</p> : null}
        <div className="flex flex-wrap gap-1.5">
          {rules.map((r, i) => (
            <Badge key={i} intent="neutral">
              <span className="capitalize">{r.qualificationLevel || 'Qualification'}</span>
              {' ≥ '}
              {r.minPercent ?? 0}%
              {r.minTestScore ? ` · Test ≥ ${r.minTestScore}` : ''}
            </Badge>
          ))}
        </div>
      </div>
    );
  }

  if (resource === 'merit-formulas') {
    const entries = Object.entries(row.weights ?? {});
    return (
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <StatusBadge status={row.status ?? 'active'} />
        {entries.map(([key, val]) => (
          <Badge key={key} intent="brand">
            <span className="capitalize">{key}</span>: {val}%
          </Badge>
        ))}
        {row.tieBreakers?.length ? (
          <span className="text-xs text-ink-500">Tie-break: {row.tieBreakers.join(' → ')}</span>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
      <Badge intent={row.isMandatory ? 'brand' : 'neutral'} dot>
        {row.isMandatory ? 'Mandatory' : 'Optional'}
      </Badge>
      {(row.acceptedMime ?? []).map((mime) => (
        <Badge key={mime} intent="info">
          {MIME_LABELS[mime] ?? mime}
        </Badge>
      ))}
    </div>
  );
}

function ResourcePanel({ resource }) {
  const meta = RESOURCES.find((item) => item.value === resource) ?? RESOURCES[0];
  const Icon = meta.icon;
  const query = useAdmissionsSetup(resource);
  const mutations = useAdmissionsSetupMutations(resource);
  const [form, setForm] = useState(() => emptyForm(resource));
  const [mimeText, setMimeText] = useState(DEFAULT_MIME.join(', '));
  const [tieText, setTieText] = useState('intermediate, test');

  useEffect(() => {
    setForm(emptyForm(resource));
    setMimeText(DEFAULT_MIME.join(', '));
    setTieText('intermediate, test');
  }, [resource]);

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const edit = (row) => {
    if (resource === 'quota-types') {
      setForm({ id: row.id, version: row.version, code: row.code, name: row.name, status: row.status });
    } else if (resource === 'eligibility-rule-sets') {
      setForm({
        id: row.id,
        name: row.name,
        summary: row.summary ?? '',
        rules: (row.rules?.length ? row.rules : [emptyRule()]).map((r) => ({
          qualificationLevel: r.qualificationLevel ?? 'intermediate',
          minPercent: r.minPercent ?? 50,
          requiredSubjects: Array.isArray(r.requiredSubjects) ? r.requiredSubjects : [],
          minTestScore: r.minTestScore ?? null,
          note: r.note ?? '',
        })),
      });
    } else if (resource === 'merit-formulas') {
      const tb = Array.isArray(row.tieBreakers) ? row.tieBreakers : [];
      setForm({
        id: row.id,
        version: row.version,
        name: row.name,
        weights: {
          matric: row.weights?.matric ?? 0,
          intermediate: row.weights?.intermediate ?? 0,
          test: row.weights?.test ?? 0,
          interview: row.weights?.interview ?? 0,
        },
        tieBreakers: tb,
        status: row.status ?? 'active',
      });
      setTieText(tb.join(', '));
    } else if (resource === 'document-types') {
      const mimes = Array.isArray(row.acceptedMime) ? row.acceptedMime : DEFAULT_MIME;
      setForm({
        id: row.id,
        version: row.version,
        code: row.code,
        name: row.name,
        isMandatory: Boolean(row.isMandatory),
        status: row.status ?? 'active',
        acceptedMime: mimes,
      });
      setMimeText(mimes.join(', '));
    }
  };

  const reset = () => {
    setForm(emptyForm(resource));
    setMimeText(DEFAULT_MIME.join(', '));
    setTieText('intermediate, test');
  };

  const save = async (event) => {
    event.preventDefault();
    try {
      const body = { ...form, resource };
      if (resource === 'quota-types') {
        body.code = body.code.trim().toUpperCase();
      }
      if (resource === 'document-types') {
        body.code = body.code.trim().toUpperCase();
        body.acceptedMime = mimeText
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);
      }
      if (resource === 'eligibility-rule-sets') {
        body.rules = (form.rules ?? []).map((r) => ({
          qualificationLevel: r.qualificationLevel,
          minPercent: Number(r.minPercent) || 0,
          requiredSubjects: Array.isArray(r.requiredSubjects)
            ? r.requiredSubjects
            : String(r.requiredSubjects || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
          minTestScore: r.minTestScore === '' || r.minTestScore === null ? null : Number(r.minTestScore),
          note: r.note || '',
        }));
      }
      if (resource === 'merit-formulas') {
        body.tieBreakers = tieText
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);
      }
      await mutations.save.mutateAsync(body);
      toast.success(form.id ? 'Setup updated' : 'Setup created');
      reset();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const remove = async (id) => {
    try {
      await mutations.remove.mutateAsync({ id });
      toast.success('Quota type deleted');
      if (form.id === id) reset();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const items = query.data ?? [];

  const weightTotal =
    resource === 'merit-formulas'
      ? Object.values(form.weights ?? {}).reduce((sum, v) => sum + (Number(v) || 0), 0)
      : 100;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <section className="overflow-hidden rounded-md border border-ink-200 bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 bg-ink-25 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-md bg-brand-50 text-brand-700">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-ink-900">{meta.label}</h2>
              <p className="text-xs text-ink-500">{meta.description}</p>
            </div>
          </div>
          <span className="rounded-md border border-ink-200 bg-white px-2.5 py-1 text-xs font-semibold tabular-nums text-ink-700">
            {items.length} {items.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        <div className="divide-y divide-ink-100 px-5">
          {query.isLoading ? (
            <div className="space-y-3 py-5">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : query.error ? (
            <p className="py-5 text-sm text-danger-700">{query.error.message}</p>
          ) : !items.length ? (
            <div className="py-8">
              <EmptyState
                icon={Icon}
                title={`No ${meta.label.toLowerCase()}`}
                description={`Add the first ${meta.singular} using the form on the right.`}
              />
            </div>
          ) : (
            items.map((row) => {
              const isEditing = form.id === row.id;
              return (
                <div
                  key={row.id}
                  className={`-mx-5 flex items-start justify-between gap-4 px-5 py-3.5 transition-colors ${
                    isEditing ? 'bg-brand-50/50' : 'hover:bg-ink-25'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {row.code ? (
                        <span className="rounded-sm bg-ink-100 px-2 py-0.5 font-mono text-xs font-semibold text-ink-700">
                          {row.code}
                        </span>
                      ) : null}
                      <p className="font-semibold text-ink-900">{row.name}</p>
                    </div>
                    <ResourceRowMeta resource={resource} row={row} />
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button size="sm" variant="secondary" onClick={() => edit(row)}>
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>
                    {resource === 'quota-types' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-ink-500 hover:bg-danger-50 hover:text-danger-700"
                        onClick={() => remove(row.id)}
                      >
                        <Trash2 className="size-3.5" />
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <form
        onSubmit={save}
        className="h-fit space-y-4 rounded-md border border-ink-200 bg-white p-5 shadow-card"
      >
        <div className="border-b border-ink-100 pb-3">
          <h2 className="font-display text-base font-semibold text-ink-900">
            {form.id ? `Edit ${meta.singular}` : `Add ${meta.singular}`}
          </h2>
          <p className="mt-0.5 text-xs text-ink-500">Changes are used by cycle setup and application review.</p>
        </div>

        {resource === 'quota-types' && (
          <>
            <Field label="Code" required>
              {(props) => (
                <Input
                  required
                  maxLength={30}
                  placeholder="e.g. OPEN, SPORTS"
                  value={form.code}
                  onChange={(e) => set('code', e.target.value)}
                  {...props}
                />
              )}
            </Field>
            <Field label="Name" required>
              {(props) => (
                <Input
                  required
                  maxLength={120}
                  placeholder="e.g. Open merit"
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  {...props}
                />
              )}
            </Field>
            <Checkbox
              label="Active"
              checked={form.status === 'active'}
              onChange={(e) => set('status', e.target.checked ? 'active' : 'inactive')}
            />
          </>
        )}

        {resource === 'eligibility-rule-sets' && (
          <>
            <Field label="Rule set name" required>
              {(props) => (
                <Input
                  required
                  maxLength={150}
                  placeholder="e.g. Undergraduate — science & computing"
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  {...props}
                />
              )}
            </Field>
            <Field label="Summary">
              {(props) => (
                <Input
                  maxLength={400}
                  placeholder="Brief note shown to reviewers"
                  value={form.summary}
                  onChange={(e) => set('summary', e.target.value)}
                  {...props}
                />
              )}
            </Field>

            <div className="space-y-3 border-t border-ink-100 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-ink-700">Qualification rules</span>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => set('rules', [...(form.rules ?? []), emptyRule()])}
                >
                  <Plus className="size-3.5" />
                  Add rule
                </Button>
              </div>

              {(form.rules ?? []).map((rule, idx) => {
                const updateRule = (key, val) =>
                  set(
                    'rules',
                    form.rules.map((r, i) => (i === idx ? { ...r, [key]: val } : r)),
                  );
                return (
                  <div key={idx} className="space-y-2.5 rounded-md border border-ink-200 bg-ink-25 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink-600">Rule #{idx + 1}</span>
                      {form.rules.length > 1 && (
                        <button
                          type="button"
                          onClick={() => set('rules', form.rules.filter((_, i) => i !== idx))}
                          className="text-xs font-medium text-danger-700 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-ink-700">Level</span>
                        <Select
                          aria-label="Qualification level"
                          value={rule.qualificationLevel}
                          onValueChange={(val) => updateRule('qualificationLevel', val)}
                          className="h-9 text-sm"
                        >
                          <option value="matric">Matric / O-Level</option>
                          <option value="intermediate">Intermediate / A-Level</option>
                          <option value="bachelor">Bachelor</option>
                          <option value="master">Master</option>
                        </Select>
                      </label>
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-ink-700">Min %</span>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={rule.minPercent}
                          onChange={(e) => updateRule('minPercent', e.target.value)}
                          className="h-9 text-sm"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-ink-700">Min test score</span>
                        <Input
                          type="number"
                          min="0"
                          placeholder="Optional"
                          value={rule.minTestScore ?? ''}
                          onChange={(e) => updateRule('minTestScore', e.target.value)}
                          className="h-9 text-sm"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-ink-700">Subjects</span>
                        <Input
                          placeholder="Math, Physics"
                          value={
                            Array.isArray(rule.requiredSubjects)
                              ? rule.requiredSubjects.join(', ')
                              : rule.requiredSubjects
                          }
                          onChange={(e) => updateRule('requiredSubjects', e.target.value)}
                          className="h-9 text-sm"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {resource === 'merit-formulas' && (
          <>
            <Field label="Formula name" required>
              {(props) => (
                <Input
                  required
                  maxLength={150}
                  placeholder="e.g. Standard undergraduate merit"
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  {...props}
                />
              )}
            </Field>

            <div className="space-y-2.5 border-t border-ink-100 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-ink-700">Component weights (%)</span>
                <Badge intent={weightTotal === 100 ? 'success' : 'warning'}>
                  Total: {weightTotal}%
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  ['matric', 'Matric %'],
                  ['intermediate', 'Intermediate %'],
                  ['test', 'Entry test %'],
                  ['interview', 'Interview %'],
                ].map(([key, label]) => (
                  <label key={key} className="block">
                    <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={form.weights?.[key] ?? 0}
                      onChange={(e) =>
                        set('weights', {
                          ...form.weights,
                          [key]: Number(e.target.value) || 0,
                        })
                      }
                      className="h-9 text-sm"
                    />
                  </label>
                ))}
              </div>
            </div>

            <Field label="Tie breakers" helper="Comma-separated priority order (e.g. intermediate, test)">
              {(props) => (
                <Input value={tieText} onChange={(e) => setTieText(e.target.value)} {...props} />
              )}
            </Field>
            <Checkbox
              label="Active"
              checked={form.status === 'active'}
              onChange={(e) => set('status', e.target.checked ? 'active' : 'inactive')}
            />
          </>
        )}

        {resource === 'document-types' && (
          <>
            <Field label="Code" required>
              {(props) => (
                <Input
                  required
                  maxLength={30}
                  placeholder="e.g. CNIC, TRANSCRIPT"
                  value={form.code}
                  onChange={(e) => set('code', e.target.value)}
                  {...props}
                />
              )}
            </Field>
            <Field label="Name" required>
              {(props) => (
                <Input
                  required
                  maxLength={120}
                  placeholder="e.g. National ID / B-Form"
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  {...props}
                />
              )}
            </Field>
            <Field label="Accepted MIME types" helper="Comma-separated MIME types">
              {(props) => (
                <Input value={mimeText} onChange={(e) => setMimeText(e.target.value)} {...props} />
              )}
            </Field>
            <Checkbox
              label="Mandatory for submission"
              checked={Boolean(form.isMandatory)}
              onChange={(e) => set('isMandatory', e.target.checked)}
            />
          </>
        )}

        <div className="flex justify-end gap-2 border-t border-ink-100 pt-3">
          <Button type="button" variant="secondary" onClick={reset}>
            {form.id ? 'Cancel edit' : 'Clear'}
          </Button>
          <Button type="submit" loading={mutations.save.isPending}>
            {form.id ? 'Update' : 'Save'}
          </Button>
        </div>
      </form>
    </div>
  );
}

/** A-303 Quotas, eligibility rule sets, merit formulas and required document types. */
export default function AdmissionsSetupPage() {
  useDocumentTitle('Admissions setup');
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = RESOURCES.some((r) => r.value === tabParam) ? tabParam : 'quota-types';

  const setTab = (next) => {
    setSearchParams({ tab: next }, { replace: true });
  };

  const tabs = RESOURCES.map(({ value, label, icon }) => ({
    value,
    label,
    icon,
    content: <ResourcePanel key={value} resource={value} />,
  }));

  return (
    <div>
      <PageHeader
        title="Admissions setup"
        description="Configure quota types, qualification rules, merit scoring and required documents."
      />
      <div className="mt-6">
        <Tabs value={activeTab} onValueChange={setTab} tabs={tabs} label="Admissions setup" />
      </div>
    </div>
  );
}
