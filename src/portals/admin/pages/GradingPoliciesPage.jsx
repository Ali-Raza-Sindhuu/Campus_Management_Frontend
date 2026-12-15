import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useAcademicPolicies, useAcademicPolicyMutations, useGradingSchemes } from '@/features/academic/queries';
import { Badge, Button, PageHeader, StatusBadge, Tabs } from '@/shared/ui';
import { DataTable } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { Field, Input, Textarea } from '@/shared/ui/Field';

const POLICY_LABELS = {
  PROBATION_CGPA: 'Probation CGPA',
  DISMISSAL_CGPA: 'Dismissal CGPA',
  MAX_CREDITS_PER_TERM: 'Maximum credits per term',
  MIN_CREDITS_PER_TERM: 'Minimum credits per term',
  MIN_ATTENDANCE_PERCENT: 'Minimum attendance for exam eligibility',
  REPEAT_RULES: 'Course repeat rules',
};
const emptyScheme = () => ({ code: '', name: '', isDefault: false, bands: [] });
export default function GradingPoliciesPage() {
  useDocumentTitle('Grading & policies — Admin');
  const schemesQuery = useGradingSchemes();
  const policiesQuery = useAcademicPolicies();
  const mutations = useAcademicPolicyMutations();
  const [scheme, setScheme] = useState(null);
  const [policyValues, setPolicyValues] = useState({});
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
  useEffect(() => {
    if (!policiesQuery.data) return;
    const next = Object.fromEntries(policiesQuery.data.map((item) => [item.code, item.value]));
    setPolicyValues(next);
  }, [policiesQuery.data]);
  const saveScheme = async () => {
    try {
      const { data } = scheme.id
        ? await mutations.updateScheme.mutateAsync({ id: scheme.id, body: { ...scheme, version: scheme.version } })
        : await mutations.createScheme.mutateAsync(scheme);
      toast.success('Grading scheme saved');
      setScheme(null);
    } catch (error) {
      toast.error(error.message);
    }
  };
  const savePolicies = async () => {
    const items = Object.entries(policyValues)
      .filter(([, value]) => value !== undefined && value !== '' && value !== null)
      .map(([code, value]) => ({ code, value, effectiveFrom }));
    try {
      await mutations.savePolicies.mutateAsync(items);
      toast.success('Academic policies saved');
    } catch (error) {
      toast.error(error.message);
    }
  };
  const schemes = schemesQuery.data ?? [];
  const bandColumns = [
    { key: 'letter', header: 'Letter', className: 'font-semibold text-ink-900' },
    { key: 'minPercent', header: 'Min %', align: 'right' },
    { key: 'maxPercent', header: 'Max %', align: 'right' },
    { key: 'gradePoint', header: 'Grade points', align: 'right' },
    {
      key: 'isPassing',
      header: 'Passing',
      cell: (band) => <Badge intent={band.isPassing ? 'success' : 'neutral'}>{band.isPassing ? 'Yes' : 'No'}</Badge>,
    },
  ];
  const schemePanel = (
    <section className="overflow-hidden rounded-lg border border-ink-200 bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-ink-200 p-4">
        <div>
          <h2 className="font-semibold">Grading schemes</h2>
          <p className="text-sm text-ink-500">Define score bands, grade points and passing thresholds.</p>
        </div>
        <Button onClick={() => setScheme(emptyScheme())}>
          <Plus className="size-4" />
          Add scheme
        </Button>
      </div>
      {schemesQuery.isLoading ? (
        <p className="p-6 text-sm text-ink-500">Loading grading schemes…</p>
      ) : schemesQuery.error ? (
        <p role="alert" className="p-6 text-sm text-danger-700">
          {schemesQuery.error.message}
        </p>
      ) : schemes.length === 0 ? (
        <p className="p-8 text-center text-sm text-ink-500">No grading schemes configured.</p>
      ) : (
        <div className="divide-y divide-ink-100">
          {schemes.map((item) => (
            <article key={item.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{item.name}</h3>
                    {item.isDefault && <StatusBadge status="active" />}
                  </div>
                  <p className="font-mono text-xs text-ink-500">{item.code}</p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setScheme({ ...item, bands: item.bands.map((band) => ({ ...band })) })}
                >
                  Edit bands
                </Button>
              </div>
              <div className="mt-4 overflow-hidden rounded-lg border border-ink-200">
                <DataTable caption={`${item.name} grade bands`} columns={bandColumns} rows={item.bands} />
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
  const policyPanel = (
    <section className="rounded-lg border border-ink-200 bg-white p-5 shadow-xs">
      <div className="mb-5">
        <h2 className="font-semibold">Academic policies</h2>
        <p className="text-sm text-ink-500">Set effective academic thresholds and repeat rules.</p>
      </div>
      {policiesQuery.isLoading ? (
        <p className="text-sm text-ink-500">Loading policies…</p>
      ) : policiesQuery.error ? (
        <p role="alert" className="text-sm text-danger-700">
          {policiesQuery.error.message}
        </p>
      ) : (
        <div className="space-y-4">
          {Object.entries(POLICY_LABELS).map(([code, label]) => (
            <Field
              key={code}
              label={label}
              helper={code === 'REPEAT_RULES' ? 'Enter a JSON value describing repeat and replacement rules.' : `Code: ${code}`}
            >
              {(props) =>
                code === 'REPEAT_RULES' ? (
                  <Textarea
                    {...props}
                    rows={3}
                    value={policyValues[code] === undefined ? '' : JSON.stringify(policyValues[code], null, 2)}
                    onChange={(event) => {
                      try {
                        setPolicyValues((values) => ({
                          ...values,
                          [code]: event.target.value ? JSON.parse(event.target.value) : '',
                        }));
                      } catch {
                        setPolicyValues((values) => ({ ...values, [code]: event.target.value }));
                      }
                    }}
                    placeholder="JSON value"
                  />
                ) : (
                  <Input
                    {...props}
                    type="number"
                    step={code.includes('CGPA') || code.includes('PERCENT') ? '0.01' : '1'}
                    value={policyValues[code] ?? ''}
                    onChange={(event) =>
                      setPolicyValues((values) => ({
                        ...values,
                        [code]: event.target.value === '' ? '' : Number(event.target.value),
                      }))
                    }
                  />
                )
              }
            </Field>
          ))}
          <Field label="Effective from" required>
            {(props) => (
              <Input {...props} type="date" value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} />
            )}
          </Field>
          <div className="flex justify-end">
            <Button onClick={savePolicies} loading={mutations.savePolicies.isPending}>
              <Save className="size-4" />
              Save policies
            </Button>
          </div>
        </div>
      )}
    </section>
  );
  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Curriculum' }, { label: 'Grading & policies' }]}
        title="Grading & policies"
        description="Manage grade bands and the academic rules used across programmes."
      />
      <div className="mt-6">
        <Tabs
          label="Grading and policies"
          tabs={[
            { value: 'schemes', label: 'Grading schemes', count: schemes.length, content: schemePanel },
            { value: 'policies', label: 'Academic policies', count: policiesQuery.data?.length ?? 0, content: policyPanel },
          ]}
        />
      </div>
      <Drawer
        open={Boolean(scheme)}
        onOpenChange={(open) => !open && setScheme(null)}
        title={scheme?.id ? `Edit ${scheme.name}` : 'Add grading scheme'}
        footer={() => (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setScheme(null)}>
              Cancel
            </Button>
            <Button onClick={saveScheme} loading={mutations.createScheme.isPending || mutations.updateScheme.isPending}>
              Save scheme
            </Button>
          </div>
        )}
      >
        {scheme && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Code" required>
                {(props) => (
                  <Input
                    {...props}
                    value={scheme.code}
                    disabled={Boolean(scheme.id)}
                    onChange={(event) => setScheme((value) => ({ ...value, code: event.target.value.toUpperCase() }))}
                  />
                )}
              </Field>
              <Field label="Name" required>
                {(props) => (
                  <Input
                    {...props}
                    value={scheme.name}
                    onChange={(event) => setScheme((value) => ({ ...value, name: event.target.value }))}
                  />
                )}
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={scheme.isDefault}
                onChange={(event) => setScheme((value) => ({ ...value, isDefault: event.target.checked }))}
              />
              Default scheme
            </label>
            <div className="space-y-2">
              {scheme.bands.map((band, index) => (
                <div key={`${band.letter}-${index}`} className="grid grid-cols-[70px_repeat(3,1fr)_60px_32px] items-end gap-2">
                  <Field label={index === 0 ? 'Letter' : undefined}>
                    {(props) => (
                      <Input
                        {...props}
                        value={band.letter}
                        onChange={(event) =>
                          setScheme((value) => ({
                            ...value,
                            bands: value.bands.map((item, i) =>
                              i === index ? { ...item, letter: event.target.value.toUpperCase() } : item,
                            ),
                          }))
                        }
                      />
                    )}
                  </Field>
                  {['minPercent', 'maxPercent', 'gradePoint'].map((key) => (
                    <Field
                      key={key}
                      label={index === 0 ? { minPercent: 'Min %', maxPercent: 'Max %', gradePoint: 'GP' }[key] : undefined}
                    >
                      {(props) => (
                        <Input
                          {...props}
                          type="number"
                          step="0.01"
                          value={band[key]}
                          onChange={(event) =>
                            setScheme((value) => ({
                              ...value,
                              bands: value.bands.map((item, i) =>
                                i === index ? { ...item, [key]: Number(event.target.value) } : item,
                              ),
                            }))
                          }
                        />
                      )}
                    </Field>
                  ))}
                  <Field label={index === 0 ? 'Pass' : undefined}>
                    {(props) => (
                      <input
                        {...props}
                        type="checkbox"
                        checked={band.isPassing}
                        onChange={(event) =>
                          setScheme((value) => ({
                            ...value,
                            bands: value.bands.map((item, i) =>
                              i === index ? { ...item, isPassing: event.target.checked } : item,
                            ),
                          }))
                        }
                      />
                    )}
                  </Field>
                  <Button
                    variant="ghost"
                    aria-label="Remove grade band"
                    onClick={() => setScheme((value) => ({ ...value, bands: value.bands.filter((_item, i) => i !== index) }))}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setScheme((value) => ({
                  ...value,
                  bands: [...value.bands, { letter: '', minPercent: 0, maxPercent: 0, gradePoint: 0, isPassing: true }],
                }))
              }
            >
              <Plus className="size-4" />
              Add grade band
            </Button>
          </div>
        )}
      </Drawer>
    </div>
  );
}
