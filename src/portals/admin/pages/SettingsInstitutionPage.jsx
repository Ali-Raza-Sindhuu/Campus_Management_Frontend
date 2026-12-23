import { useState } from 'react';
import { toast } from 'sonner';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useInstitutionSettings, useSaveSettings } from '@/features/settings/admin';
import { errorsOf } from '@/features/website/api';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, Field, FormSection, Input, PageHeader, QueryState, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const PROFILE = ['name', 'shortName', 'motto', 'tagline', 'about', 'vision', 'mission', 'establishedYear', 'hecCode', 'address', 'city', 'phone', 'email', 'admissionsEmail', 'website', 'latitude', 'longitude'];
const SOCIAL = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn'], ['youtube', 'YouTube'], ['x', 'X']];
const text = (value) => (value === null || value === undefined ? '' : String(value));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** A-951 Institution — docs/13 §14.1, ST1. */
export default function SettingsInstitutionPage() {
  useDocumentTitle('Institution');
  const query = useInstitutionSettings(); const { data: me } = useMe(); const canEdit = hasPermission(me, 'settings.institution.update');
  return (
    <div>
      <PageHeader title="Institution" description="The name, contacts and facts shown on the website, vouchers, ID cards and other documents." />
      <QueryState query={query}>{(data) => <div className="space-y-6"><Profile key={`p${data.profile.version}`} profile={data.profile} canEdit={canEdit} /><Facts key={`s${data.versions.stats}`} data={data} canEdit={canEdit} /><Highlights key={`h${data.versions.highlights}`} data={data} canEdit={canEdit} /><Hours key={`l${data.versions.libraryHours}`} data={data} canEdit={canEdit} /></div>}</QueryState>
    </div>
  );
}

/** One card with its own Save: each part has its own version, so two people can work on different parts. */
function Part({ title, description, canEdit, changed, save, onSave, onReset, children }) {
  return (
    <form noValidate className="rounded-2xl border border-ink-200 bg-white shadow-xs" onSubmit={(event) => { event.preventDefault(); save.mutate(onSave(), { onSuccess: () => toast.success('Saved'), onError: (error) => toast.error(error.errors?.length ? 'Some fields need your attention.' : error.message) }); }}>
      <fieldset disabled={!canEdit} className="p-5 sm:p-7">{title ? <FormSection title={title} description={description}>{children}</FormSection> : children}</fieldset>
      {canEdit && changed && <div className="sticky bottom-0 flex justify-end gap-2 rounded-b-2xl border-t border-ink-200 bg-ink-50 px-5 py-3"><Button type="button" variant="secondary" onClick={onReset}>Undo changes</Button><Button type="submit" loading={save.isPending}>Save</Button></div>}
    </form>
  );
}

function Profile({ profile, canEdit }) {
  const start = { ...Object.fromEntries(PROFILE.map((key) => [key, text(profile[key])])), socialLinks: Object.fromEntries(SOCIAL.map(([key]) => [key, /^https?:/.test(profile.socialLinks?.[key] ?? '') ? profile.socialLinks[key] : ''])) };
  const [form, setForm] = useState(start); const save = useSaveSettings('institution'); const errors = errorsOf(save.error);
  const input = (key, label, { rows, ...rest } = {}) => <Field label={label} error={errors[key]} required={rest.required} helper={rest.helper} className={rest.className}>{(field) => (rows ? <Textarea {...field} rows={rows} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} maxLength={rest.maxLength} /> : <Input {...field} inputMode={rest.inputMode} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} maxLength={rest.maxLength} />)}</Field>;
  const pin = form.latitude && form.longitude;
  return (
    <Part canEdit={canEdit} changed={!same(start, form)} save={save} onReset={() => setForm(start)} onSave={() => ({ version: profile.version, ...form })}>
      <FormSection title="Name" description="On every page and document."><div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">{input('name', 'Full name', { required: true, maxLength: 190 })}{input('shortName', 'Short name', { required: true, maxLength: 40 })}{input('motto', 'Motto', { maxLength: 190 })}{input('establishedYear', 'Founded in', { inputMode: 'numeric' })}{input('tagline', 'One line about the university', { maxLength: 255, className: 'sm:col-span-2' })}{input('hecCode', 'HEC number', { maxLength: 40 })}</div></FormSection>
      <FormSection title="Contact" description="In the footer, on the contact page and on vouchers."><div className="grid gap-5 sm:grid-cols-2">{input('address', 'Address', { maxLength: 255 })}{input('city', 'City', { maxLength: 80 })}{input('phone', 'Phone', { maxLength: 40 })}{input('website', 'Website', { maxLength: 190 })}{input('email', 'Email', { maxLength: 190 })}{input('admissionsEmail', 'Admissions email', { maxLength: 190 })}{input('latitude', 'Latitude', { inputMode: 'decimal' })}{input('longitude', 'Longitude', { inputMode: 'decimal' })}</div>{pin && <a className="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-700 hover:underline" href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(form.latitude)}&mlon=${encodeURIComponent(form.longitude)}#map=16/${encodeURIComponent(form.latitude)}/${encodeURIComponent(form.longitude)}`} target="_blank" rel="noreferrer">Check this place on the map<ExternalLink className="size-3.5" /></a>}</FormSection>
      <FormSection title="About" description="On the About page.">{input('about', 'About the university', { rows: 5, maxLength: 6000 })}<div className="grid gap-5 sm:grid-cols-2">{input('vision', 'Vision', { rows: 4, maxLength: 3000 })}{input('mission', 'Mission', { rows: 4, maxLength: 3000 })}</div></FormSection>
      <FormSection title="Social pages" description="An empty one is not shown on the website."><div className="grid gap-5 sm:grid-cols-2">{SOCIAL.map(([key, label]) => <Field key={key} label={label} error={errors[`socialLinks.${key}`]}>{(field) => <Input {...field} value={form.socialLinks[key]} placeholder="https://" maxLength={190} onChange={(event) => setForm({ ...form, socialLinks: { ...form.socialLinks, [key]: event.target.value } })} />}</Field>)}</div></FormSection>
    </Part>
  );
}

function Facts({ data, canEdit }) {
  const start = Object.fromEntries(['students', 'alumni', 'faculty', 'internationalPartners'].map((key) => [key, text(data.facts.stats?.[key])]));
  const [form, setForm] = useState(start); const save = useSaveSettings('facts/stats'); const errors = errorsOf(save.error);
  return <Part title="Numbers on the website" description="Written by hand, so keep them true. Programmes and faculties are counted by the system." canEdit={canEdit} changed={!same(start, form)} save={save} onReset={() => setForm(start)} onSave={() => ({ version: data.versions.stats, value: form })}><div className="grid gap-5 sm:grid-cols-2">{[['students', 'Students'], ['alumni', 'Graduates'], ['faculty', 'Teachers'], ['internationalPartners', 'Partner universities']].map(([key, label]) => <Field key={key} label={label} error={errors[`value.${key}`]}>{(field) => <Input {...field} inputMode="numeric" value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value.replace(/\D/g, '') })} />}</Field>)}</div></Part>;
}

function Highlights({ data, canEdit }) {
  const start = data.facts.highlights ?? []; const [list, setList] = useState(start); const save = useSaveSettings('facts/highlights'); const errors = errorsOf(save.error);
  const set = (index, key, value) => setList(list.map((item, at) => (at === index ? { ...item, [key]: value } : item)));
  return (
    <Part title="Reasons to choose us" description="Short facts on the home page, up to four." canEdit={canEdit} changed={!same(start, list)} save={save} onReset={() => setList(start)} onSave={() => ({ version: data.versions.highlights, value: list })}>
      <ul className="space-y-4">{list.map((item, index) => <li key={index} className="grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]"><Field label="Title" error={errors[`value.${index}.title`]}>{(field) => <Input {...field} value={item.title} onChange={(event) => set(index, 'title', event.target.value)} maxLength={60} />}</Field><Field label="Text" error={errors[`value.${index}.text`]}>{(field) => <Input {...field} value={item.text} onChange={(event) => set(index, 'text', event.target.value)} maxLength={200} />}</Field>{canEdit && <Button type="button" size="icon" variant="ghost" className="sm:mt-7" aria-label={`Remove ${item.title || 'this one'}`} disabled={list.length === 1} onClick={() => setList(list.filter((_, at) => at !== index))}><Trash2 /></Button>}</li>)}</ul>
      {canEdit && list.length < 4 && <Button type="button" variant="secondary" size="sm" onClick={() => setList([...list, { title: '', text: '' }])}><Plus className="size-4" />Add one</Button>}
    </Part>
  );
}

function Hours({ data, canEdit }) {
  const start = { weekdays: '', saturday: '', sunday: '', ...data.facts.libraryHours }; const [form, setForm] = useState(start); const save = useSaveSettings('facts/libraryHours'); const errors = errorsOf(save.error);
  return <Part title="Library hours" description="On the library page." canEdit={canEdit} changed={!same(start, form)} save={save} onReset={() => setForm(start)} onSave={() => ({ version: data.versions.libraryHours, value: form })}><div className="grid gap-5 sm:grid-cols-3">{[['weekdays', 'Monday to Friday'], ['saturday', 'Saturday'], ['sunday', 'Sunday']].map(([key, label]) => <Field key={key} label={label} error={errors[`value.${key}`]}>{(field) => <Input {...field} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} maxLength={60} />}</Field>)}</div></Part>;
}
