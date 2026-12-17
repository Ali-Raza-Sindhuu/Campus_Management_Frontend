import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, CircleAlert, Plus, Save, Trash2, Wand2 } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useAcademicPolicies, useAcademicPolicyMutations, useGradingSchemes } from '@/features/academic/queries';
import { Button, FormSection, PageHeader, Select, StatusBadge, Tabs } from '@/shared/ui';
import { Drawer } from '@/shared/ui/Drawer';
import { Field, Input } from '@/shared/ui/Field';
import { cn } from '@/shared/lib/cn';

/*
 * A-209 Grading & policies (docs/13 §4.1, rules G1–G6 and P1–P4). The band checks below mirror policies.service.js
 * checkBands so mistakes show while typing; the API enforces the same rules. A mark belongs to the highest band whose
 * minimum it reaches, so 84.5 % in a scale with A- 80–84 and A 85–100 is an A-.
 */

const HEC_PRESET = [['A', 85, 100, 4], ['A-', 80, 84, 3.66], ['B+', 75, 79, 3.33], ['B', 71, 74, 3], ['B-', 68, 70, 2.66], ['C+', 64, 67, 2.33],
  ['C', 61, 63, 2], ['C-', 58, 60, 1.66], ['D+', 54, 57, 1.3], ['D', 50, 53, 1], ['F', 0, 49, 0]]
  .map(([letter, minPercent, maxPercent, gradePoint]) => ({ letter, minPercent, maxPercent, gradePoint, isPassing: letter !== 'F' }));

export function bandProblems(bands) {
  const problems = [];
  if (!bands.length) return ['Add at least one band'];
  const letters = bands.map((band) => band.letter.trim().toUpperCase());
  if (letters.some((letter) => !letter)) problems.push('Every band needs a letter');
  letters.forEach((letter, index) => { if (letter && letters.indexOf(letter) !== index) problems.push(`${letter} is listed twice`); });
  const order = [...bands].sort((a, b) => b.minPercent - a.minPercent);
  order.forEach((band) => { if (band.minPercent > band.maxPercent) problems.push(`${band.letter}: minimum is above maximum`); });
  if (order[0].maxPercent !== 100) problems.push(`The top band (${order[0].letter}) must reach 100 %`);
  const last = order[order.length - 1];
  if (last.minPercent !== 0) problems.push(`The lowest band (${last.letter}) must start at 0 %`);
  for (let i = 1; i < order.length; i++) {
    const higher = order[i - 1];
    const lower = order[i];
    if (lower.maxPercent >= higher.minPercent) problems.push(`${lower.letter} overlaps ${higher.letter}`);
    else if (higher.minPercent - lower.maxPercent > 1) problems.push(`Marks between ${lower.maxPercent} and ${higher.minPercent} % have no grade`);
    if (lower.gradePoint >= higher.gradePoint) problems.push(`${lower.letter} must carry fewer grade points than ${higher.letter}`);
    if (lower.isPassing && !higher.isPassing) problems.push(`${lower.letter} passes but the higher ${higher.letter} fails`);
  }
  if (!order.some((band) => band.isPassing)) problems.push('At least one band must be a pass');
  if (last.isPassing || last.gradePoint !== 0) problems.push(`The lowest band (${last.letter}) must be a fail with 0.00 grade points`);
  return problems;
}

const gradeFor = (bands, mark) => [...bands].sort((a, b) => b.minPercent - a.minPercent).find((band) => mark >= band.minPercent);

/** The 0–100 % scale as one bar: each band's width is its share of the marks; failing bands are tinted red. */
function ScaleBar({ bands }) {
  const order = [...bands].filter((band) => band.maxPercent >= band.minPercent).sort((a, b) => a.minPercent - b.minPercent);
  return (
    <div>
      <div className="flex h-9 overflow-hidden rounded-lg border border-ink-200" role="img" aria-label={`Grade scale: ${order.map((band) => `${band.letter} from ${band.minPercent}%`).join(', ')}`}>
        {order.map((band, index) => (
          <div key={`${band.letter}-${index}`} style={{ width: `${Math.max(2.5, band.maxPercent - band.minPercent + 1)}%` }}
            className={cn('flex items-center justify-center border-r border-white text-[11.5px] font-semibold last:border-r-0',
              band.isPassing ? (index % 2 ? 'bg-ink-100 text-ink-800' : 'bg-ink-50 text-ink-800') : 'bg-danger-50 text-danger-700')}
            title={`${band.letter}: ${band.minPercent}–${band.maxPercent} % · ${Number(band.gradePoint).toFixed(2)}`}>
            {band.letter}
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] tabular-nums text-ink-400"><span>0 %</span><span>50 %</span><span>100 %</span></div>
    </div>
  );
}

function SchemeForm({ scheme, setScheme }) {
  const [mark, setMark] = useState('84.5');
  const problems = bandProblems(scheme.bands);
  const hit = gradeFor(scheme.bands, Number(mark));
  const setBand = (index, patch) => setScheme((value) => ({ ...value, bands: value.bands.map((item, i) => (i === index ? { ...item, ...patch } : item)) }));
  return (
    <div>
      <FormSection title="Scheme" description="The default scheme is used for every class section that does not name another.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Code" required helper="Permanent, e.g. UG-HEC">{(props) => <Input {...props} value={scheme.code} disabled={Boolean(scheme.id)} className="uppercase" onChange={(event) => setScheme((value) => ({ ...value, code: event.target.value.toUpperCase() }))} />}</Field>
          <Field label="Name" required>{(props) => <Input {...props} value={scheme.name} onChange={(event) => setScheme((value) => ({ ...value, name: event.target.value }))} />}</Field>
        </div>
        <label className="flex items-center gap-2 text-[13.5px] text-ink-800">
          <input type="checkbox" className="size-4 accent-brand-600" checked={scheme.isDefault} disabled={scheme.wasDefault} onChange={(event) => setScheme((value) => ({ ...value, isDefault: event.target.checked }))} />
          Default scheme {scheme.wasDefault && <span className="text-ink-500">— make another scheme the default to change this</span>}
        </label>
      </FormSection>
      <FormSection title="Bands" description="From the top band down. A mark gets the highest band whose minimum it reaches.">
        {!scheme.id && !scheme.bands.length && <Button variant="secondary" size="sm" onClick={() => setScheme((value) => ({ ...value, bands: HEC_PRESET.map((band) => ({ ...band })) }))}><Wand2 className="size-3.5" aria-hidden="true" />Start from the HEC 4.00 table</Button>}
        {scheme.bands.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[13.5px]">
              <thead><tr className="text-left text-xs text-ink-500"><th className="pb-2 font-medium">Letter</th><th className="pb-2 font-medium">Min %</th><th className="pb-2 font-medium">Max %</th><th className="pb-2 font-medium">Grade points</th><th className="pb-2 font-medium">Pass</th><th /></tr></thead>
              <tbody>
                {scheme.bands.map((band, index) => (
                  <tr key={index}>
                    <td className="py-1 pr-2"><Input aria-label={`Band ${index + 1} letter`} value={band.letter} className="w-20 uppercase" onChange={(event) => setBand(index, { letter: event.target.value.toUpperCase() })} /></td>
                    {['minPercent', 'maxPercent', 'gradePoint'].map((key) => (
                      <td key={key} className="py-1 pr-2"><Input aria-label={`Band ${index + 1} ${key}`} type="number" step="0.01" value={band[key]} onChange={(event) => setBand(index, { [key]: Number(event.target.value) })} /></td>
                    ))}
                    <td className="py-1 pr-2"><input aria-label={`Band ${index + 1} passes`} type="checkbox" className="size-4 accent-brand-600" checked={band.isPassing} onChange={(event) => setBand(index, { isPassing: event.target.checked })} /></td>
                    <td className="py-1"><Button variant="ghost" size="sm" aria-label={`Remove band ${band.letter || index + 1}`} onClick={() => setScheme((value) => ({ ...value, bands: value.bands.filter((_item, i) => i !== index) }))}><Trash2 className="size-4" aria-hidden="true" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Button variant="secondary" size="sm" onClick={() => setScheme((value) => ({ ...value, bands: [...value.bands, { letter: '', minPercent: 0, maxPercent: 0, gradePoint: 0, isPassing: true }] }))}><Plus className="size-3.5" aria-hidden="true" />Add band</Button>
      </FormSection>
      <FormSection title="Check" description="The scale as students will meet it, and what a mark would earn.">
        {scheme.bands.length > 0 && <ScaleBar bands={scheme.bands} />}
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Test a mark (%)">{(props) => <Input {...props} type="number" step="0.01" className="w-32" value={mark} onChange={(event) => setMark(event.target.value)} />}</Field>
          <p className="pb-2 text-[13.5px] text-ink-700" aria-live="polite">{hit ? <>{mark} % → <b>{hit.letter}</b> · {Number(hit.gradePoint).toFixed(2)} points · {hit.isPassing ? 'pass' : 'fail'}</> : 'No band covers this mark'}</p>
        </div>
        <ul className="space-y-1.5" aria-live="polite">
          {problems.length ? problems.map((problem) => <li key={problem} className="flex gap-2 text-[13px] text-danger-700"><CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />{problem}</li>)
            : <li className="flex gap-2 text-[13px] text-success-700"><CheckCircle2 className="mt-0.5 size-3.5" aria-hidden="true" />Bands cover 0–100 % with no overlaps, and grade points fall with the marks.</li>}
        </ul>
      </FormSection>
    </div>
  );
}

const POLICY_FIELDS = [
  { code: 'PROBATION_CGPA', label: 'Probation below CGPA', helper: 'A student under this CGPA goes on probation', step: '0.01' },
  { code: 'DISMISSAL_CGPA', label: 'Dismissal below CGPA', helper: 'Must be lower than the probation line', step: '0.01' },
  { code: 'MIN_CREDITS_PER_TERM', label: 'Minimum credits per term', helper: 'Full-time load floor', step: '1' },
  { code: 'MAX_CREDITS_PER_TERM', label: 'Maximum credits per term', helper: 'Also the semester limit in the curriculum builder', step: '1' },
  { code: 'MIN_ATTENDANCE_PERCENT', label: 'Attendance needed to sit the final (%)', helper: 'HEC practice is 75 %', step: '1' },
];

function PolicyPanel({ policies, letters, onSave, saving }) {
  const [values, setValues] = useState({});
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [errors, setErrors] = useState({});
  useEffect(() => {
    const current = Object.fromEntries(policies.map((item) => [item.code, item.value]));
    setValues({ REPEAT_RULES: { maxAttempts: 3, repeatBelowGrade: 'C', gradeCounted: 'best' }, ...current });
    const latest = policies.map((item) => String(item.effectiveFrom).slice(0, 10)).sort().pop();
    const today = new Date();
    setEffectiveFrom(latest ?? `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`);
  }, [policies]);
  const live = [];
  if (values.DISMISSAL_CGPA !== undefined && values.PROBATION_CGPA !== undefined && values.DISMISSAL_CGPA >= values.PROBATION_CGPA) live.push(['DISMISSAL_CGPA', 'Dismissal CGPA must be below probation CGPA']);
  if (values.MIN_CREDITS_PER_TERM !== undefined && values.MAX_CREDITS_PER_TERM !== undefined && values.MIN_CREDITS_PER_TERM > values.MAX_CREDITS_PER_TERM) live.push(['MIN_CREDITS_PER_TERM', 'Minimum credits cannot exceed the maximum']);
  const fieldError = (code) => errors[code] ?? live.find(([key]) => key === code)?.[1];
  const repeat = values.REPEAT_RULES ?? {};
  const setRepeat = (patch) => setValues((current) => ({ ...current, REPEAT_RULES: { ...current.REPEAT_RULES, ...patch } }));
  const save = async () => {
    setErrors({});
    const items = Object.entries(values).filter(([, value]) => value !== undefined && value !== '').map(([code, value]) => ({ code, value, effectiveFrom }));
    try { await onSave(items); toast.success('Academic policies saved'); } catch (error) {
      const map = Object.fromEntries((error.errors ?? error.details ?? []).map((item) => [String(item.path).split('.')[0], item.message]));
      setErrors(map);
      if (!Object.keys(map).length) toast.error(error.message);
    }
  };
  return (
    <section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs sm:p-7">
      <FormSection title="Academic standing" description="Applied when results are published each term.">
        <div className="grid gap-5 sm:grid-cols-2">
          {POLICY_FIELDS.slice(0, 2).map((field) => (
            <Field key={field.code} label={field.label} helper={field.helper} error={fieldError(field.code)}>{(props) => <Input {...props} type="number" step={field.step} value={values[field.code] ?? ''} onChange={(event) => setValues((current) => ({ ...current, [field.code]: event.target.value === '' ? undefined : Number(event.target.value) }))} />}</Field>
          ))}
        </div>
      </FormSection>
      <FormSection title="Load and attendance" description="Registration and exam eligibility read these.">
        <div className="grid gap-5 sm:grid-cols-3">
          {POLICY_FIELDS.slice(2).map((field) => (
            <Field key={field.code} label={field.label} helper={field.helper} error={fieldError(field.code)}>{(props) => <Input {...props} type="number" step={field.step} value={values[field.code] ?? ''} onChange={(event) => setValues((current) => ({ ...current, [field.code]: event.target.value === '' ? undefined : Number(event.target.value) }))} />}</Field>
          ))}
        </div>
      </FormSection>
      <FormSection title="Repeating a course" description="How often a course may be taken and which grade counts in the CGPA.">
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Attempts allowed" error={errors.REPEAT_RULES}>{(props) => <Input {...props} type="number" min="1" max="5" value={repeat.maxAttempts ?? ''} onChange={(event) => setRepeat({ maxAttempts: Number(event.target.value) })} />}</Field>
          <Field label="May repeat below grade">{(props) => <Select {...props} value={repeat.repeatBelowGrade ?? ''} onChange={(event) => setRepeat({ repeatBelowGrade: event.target.value })}>{letters.map((letter) => <option key={letter} value={letter}>{letter}</option>)}</Select>}</Field>
          <Field label="Grade that counts">{(props) => <Select {...props} value={repeat.gradeCounted ?? 'best'} onChange={(event) => setRepeat({ gradeCounted: event.target.value })}><option value="best">Best attempt</option><option value="latest">Latest attempt</option></Select>}</Field>
        </div>
      </FormSection>
      <FormSection title="Effective from" description="The date these values start to apply.">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Field label="Effective from" required>{(props) => <Input {...props} type="date" className="w-48" value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} />}</Field>
          <Button onClick={save} loading={saving} disabled={live.length > 0}><Save className="size-4" aria-hidden="true" />Save policies</Button>
        </div>
      </FormSection>
    </section>
  );
}

export default function GradingPoliciesPage() {
  useDocumentTitle('Grading & policies — Admin');
  const schemesQuery = useGradingSchemes();
  const policiesQuery = useAcademicPolicies();
  const mutations = useAcademicPolicyMutations();
  const [scheme, setScheme] = useState(null);
  const schemes = schemesQuery.data ?? [];
  const letters = useMemo(() => (schemes.find((item) => item.isDefault)?.bands ?? HEC_PRESET).map((band) => band.letter), [schemes]);

  const saveScheme = async () => {
    const problems = bandProblems(scheme.bands);
    if (problems.length) { toast.error(problems[0]); return; }
    const body = { code: scheme.code, name: scheme.name, isDefault: scheme.isDefault, bands: scheme.bands.map(({ letter, minPercent, maxPercent, gradePoint, isPassing }) => ({ letter, minPercent, maxPercent, gradePoint, isPassing })) };
    try {
      if (scheme.id) await mutations.updateScheme.mutateAsync({ id: scheme.id, body: { ...body, version: scheme.version } });
      else await mutations.createScheme.mutateAsync(body);
      toast.success(`${scheme.code} saved`);
      setScheme(null);
    } catch (error) { toast.error(error.errors?.[0]?.message ?? error.message); }
  };

  const schemePanel = (
    <div className="space-y-4">
      <div className="flex justify-end"><Button onClick={() => setScheme({ code: '', name: '', isDefault: schemes.length === 0, bands: [] })}><Plus className="size-4" aria-hidden="true" />Add scheme</Button></div>
      {schemesQuery.isLoading && <p className="text-sm text-ink-500">Loading grading schemes…</p>}
      {!schemesQuery.isLoading && !schemes.length && <p className="rounded-2xl border border-dashed border-ink-300 p-8 text-center text-sm text-ink-500">No grading scheme yet. Add one — results cannot be graded without it.</p>}
      {schemes.map((item) => (
        <article key={item.id} className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2"><h2 className="text-[15px] font-semibold text-ink-900">{item.name}</h2>{item.isDefault && <StatusBadge status="active" label="Default" />}</div>
              <p className="text-xs text-ink-500">{item.code} · {item.bands.length} bands · pass from {Math.min(...item.bands.filter((band) => band.isPassing).map((band) => band.minPercent))} %</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setScheme({ ...item, wasDefault: item.isDefault, bands: item.bands.map((band) => ({ ...band })) })}>Edit</Button>
          </div>
          <div className="mt-4"><ScaleBar bands={item.bands} /></div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {item.bands.map((band) => <span key={band.letter} className="rounded-md bg-ink-50 px-2 py-1 text-xs text-ink-700"><b>{band.letter}</b> {band.minPercent}–{band.maxPercent} · {Number(band.gradePoint).toFixed(2)}</span>)}
          </div>
        </article>
      ))}
    </div>
  );

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Curriculum' }, { label: 'Grading & policies' }]}
        title="Grading & policies"
        description="Grade scales and the academic rules every programme follows."
      />
      <div className="mt-6">
        <Tabs label="Grading and policies" tabs={[
          { value: 'schemes', label: 'Grading schemes', count: schemes.length, content: schemePanel },
          { value: 'policies', label: 'Academic policies', count: policiesQuery.data?.length ?? 0, content: policiesQuery.isLoading ? <p className="text-sm text-ink-500">Loading policies…</p>
            : <PolicyPanel policies={policiesQuery.data ?? []} letters={letters} saving={mutations.savePolicies.isPending} onSave={(items) => mutations.savePolicies.mutateAsync(items)} /> },
        ]} />
      </div>
      <Drawer open={Boolean(scheme)} onOpenChange={(open) => !open && setScheme(null)} title={scheme?.id ? `Edit ${scheme.code}` : 'Add grading scheme'} formTitle="Grading scheme"
        description="Bands are locked once results have been graded with the scheme." size="preview"
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={requestClose}>Cancel</Button>
            <Button onClick={saveScheme} loading={mutations.createScheme.isPending || mutations.updateScheme.isPending}>Save scheme</Button>
          </div>
        )}>
        {scheme && <SchemeForm scheme={scheme} setScheme={setScheme} />}
      </Drawer>
    </div>
  );
}
