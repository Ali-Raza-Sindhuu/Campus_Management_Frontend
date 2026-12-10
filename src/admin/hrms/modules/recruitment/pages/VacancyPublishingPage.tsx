import { useEffect, useState } from 'react';
import { CheckCircle2, LoaderCircle, Megaphone } from 'lucide-react';
import { createVacancy, deleteVacancyAttachment, listApprovedRequisitions, listVacancies, updateVacancy, uploadVacancyAttachment, vacancyAction, type ApprovedRequisition, type Vacancy } from '../vacancyPublishingApi';
import { FileUpload } from '@/components/ui/file-upload';

const blank = { publicTitle: '', description: '', responsibilities: '', qualifications: '', experience: '', skills: '', salaryInformation: '', applicationInstructions: 'Apply through the university Careers page before the closing date.', requiredDocuments: 'Updated CV and supporting qualification documents.', openingDate: new Date().toISOString().slice(0, 10), closingDate: '' };
export default function VacancyPublishingPage() {
  const [approved, setApproved] = useState<ApprovedRequisition[]>([]); const [vacancies, setVacancies] = useState<Vacancy[]>([]); const [selected, setSelected] = useState<ApprovedRequisition | null>(null); const [editingId, setEditingId] = useState<number | null>(null); const [form, setForm] = useState(blank); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [uploading, setUploading] = useState(false); const [uploadProgress, setUploadProgress] = useState(0); const [attachmentFile, setAttachmentFile] = useState<File | null>(null); const [notice, setNotice] = useState(''); const [error, setError] = useState('');
  const refresh = async () => { setLoading(true); try { const [a, v] = await Promise.all([listApprovedRequisitions(), listVacancies()]); setApproved(a); setVacancies(v); } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load vacancies'); } finally { setLoading(false); } };
  useEffect(() => { void refresh(); }, []);
  const start = (req: ApprovedRequisition) => { setEditingId(null); setSelected(req); setForm({ ...blank, publicTitle: req.designation, closingDate: req.closingDate ?? '' }); setNotice(''); };
  const edit = (v: Vacancy) => { setEditingId(v.id); setSelected({ id: v.requisitionId, requisitionNumber: v.slug, requestedPositions: 0, designation: v.publicTitle, department: null, faculty: null, closingDate: v.closingDate }); setForm({ publicTitle: v.publicTitle, description: v.description, responsibilities: v.responsibilities, qualifications: v.qualifications, experience: v.experience, skills: v.skills, salaryInformation: v.salaryInformation ?? '', applicationInstructions: v.applicationInstructions, requiredDocuments: v.requiredDocuments, openingDate: v.openingDate, closingDate: v.closingDate }); setNotice(''); };
  const change = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const save = async () => { if (!selected) return; setSaving(true); setError(''); try { if (editingId) await updateVacancy(editingId, form); else await createVacancy(selected.id, form); setNotice('Vacancy draft saved. Publish it from the history list after review.'); setSelected(null); setEditingId(null); await refresh(); } catch (e) { setError(e instanceof Error ? e.message : 'Unable to save vacancy'); } finally { setSaving(false); } };
  const action = async (id: number, name: 'publish' | 'unpublish' | 'expire') => { if (!window.confirm(`Confirm ${name} vacancy?`)) return; setSaving(true); try { await vacancyAction(id, name); setNotice(`Vacancy ${name}d.`); await refresh(); } catch (e) { setError(e instanceof Error ? e.message : 'Unable to update vacancy'); } finally { setSaving(false); } };
  const upload = async (file: File | undefined, attachmentType: 'BANNER' | 'PUBLIC_DOCUMENT') => { if (!file || !editingId) return; const accepted = attachmentType === 'BANNER' ? ['image/jpeg', 'image/png'] : ['application/pdf', 'image/jpeg', 'image/png']; if (!accepted.includes(file.type) || file.size > 10 * 1024 * 1024) { setError('Use a valid PDF/JPEG/PNG file up to 10 MB; banners must be JPEG or PNG.'); setAttachmentFile(null); return; } setUploading(true); setUploadProgress(0); setError(''); if (attachmentType === 'PUBLIC_DOCUMENT') setAttachmentFile(file); try { await uploadVacancyAttachment(editingId, file, attachmentType, setUploadProgress); setNotice(`${attachmentType === 'BANNER' ? 'Banner' : 'Document'} uploaded.`); await refresh(); } catch (e) { setError(e instanceof Error ? e.message : 'Unable to upload attachment'); } finally { setUploading(false); setAttachmentFile(null); } };
  const removeAttachment = async (attachmentId: number) => { if (!editingId || !window.confirm('Remove this public attachment?')) return; setUploading(true); try { await deleteVacancyAttachment(editingId, attachmentId); setNotice('Attachment removed.'); await refresh(); } catch (e) { setError(e instanceof Error ? e.message : 'Unable to remove attachment'); } finally { setUploading(false); } };
  const fields = ['description', 'responsibilities', 'qualifications', 'experience', 'skills', 'salaryInformation', 'applicationInstructions', 'requiredDocuments'] as const;
  return <main className="space-y-5 pb-8"><header><p className="text-xs font-semibold uppercase tracking-wider text-primary">Recruitment</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Vacancy publishing</h1><p className="mt-1 text-sm text-slate-500">Prepare public content from approved staffing requisitions and control publication.</p></header>{error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}{notice && <p role="status" className="flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 size={17}/>{notice}</p>}
    {selected && (
      <section className="rounded-xl border bg-white p-5">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-semibold">Prepare vacancy · {selected.requisitionNumber}</h2>
            <p className="mt-1 text-sm text-slate-500">{selected.designation} · {selected.department ?? 'University'} · {selected.requestedPositions} position(s)</p>
          </div>
          <button type="button" onClick={() => setSelected(null)} className="text-sm text-slate-500">Cancel</button>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="text-sm font-semibold">Public title<input required value={form.publicTitle} onChange={(e) => change('publicTitle', e.target.value)} className="mt-2 h-10 w-full rounded-lg border px-3" /></label>
          <label className="text-sm font-semibold">Opening date<input type="date" value={form.openingDate} onChange={(e) => change('openingDate', e.target.value)} className="mt-2 h-10 w-full rounded-lg border px-3" /></label>
          <label className="text-sm font-semibold">Closing date<input required type="date" value={form.closingDate} onChange={(e) => change('closingDate', e.target.value)} className="mt-2 h-10 w-full rounded-lg border px-3" /></label>
          {fields.map((key) => <label key={key} className="text-sm font-semibold md:col-span-2">{key.replace(/[A-Z]/g, (x) => ` ${x}`).replace(/^./, (x) => x.toUpperCase())}<textarea required={!['salaryInformation'].includes(key)} rows={key === 'description' ? 4 : 3} value={form[key]} onChange={(e) => change(key, e.target.value)} className="mt-2 w-full rounded-lg border p-3 font-normal" /></label>)}
        </div>
        {editingId && (
          <div className="mt-5 rounded-lg border bg-slate-50 p-4">
            <h3 className="font-semibold">Public attachments</h3>
            <p className="mt-1 text-xs text-slate-500">JPEG/PNG banners and PDF/JPEG/PNG documents, maximum 10 MB each.</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <label className="cursor-pointer rounded-lg border bg-white px-3 py-2 text-sm font-semibold">
                {uploading ? `Uploading ${uploadProgress}%` : 'Upload banner'}
                <input type="file" accept="image/jpeg,image/png" className="sr-only" disabled={uploading} onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; void upload(file, 'BANNER'); }} />
              </label>
              <FileUpload
                ariaLabel="Public vacancy document"
                title={uploading ? `Uploading ${uploadProgress}%` : 'Upload public document'}
                description="PDF, JPEG or PNG · Maximum 10 MB"
                accept="application/pdf,image/jpeg,image/png"
                disabled={uploading}
                selectedFiles={attachmentFile ? [attachmentFile] : []}
                onFilesAccepted={(files) => { if (files[0]) void upload(files[0], 'PUBLIC_DOCUMENT'); }}
              />
            </div>
            <div className="mt-3 space-y-2">
              {(vacancies.find((v) => v.id === editingId)?.attachments ?? []).map((attachment) => (
                <div key={attachment.id} className="flex items-center justify-between rounded border bg-white px-3 py-2 text-sm">
                  <a href={attachment.url} target="_blank" rel="noreferrer" className="truncate text-primary underline">{attachment.originalName}</a>
                  <button type="button" disabled={uploading} onClick={() => void removeAttachment(attachment.id)} className="ml-3 text-rose-700">Remove</button>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="mt-5 flex justify-end">
          <button disabled={saving || uploading} onClick={() => void save()} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white">{saving ? 'Saving…' : 'Save draft'}</button>
        </div>
      </section>
    )}
    <section className="rounded-xl border bg-white"><div className="border-b p-5"><h2 className="font-semibold">Approved requisitions awaiting publication</h2></div>{loading ? <div className="grid min-h-24 place-items-center"><LoaderCircle className="animate-spin text-primary"/></div> : approved.length ? <div className="divide-y">{approved.map((req) => <div key={req.id} className="flex flex-wrap items-center justify-between gap-3 p-5"><div><p className="font-semibold">{req.requisitionNumber} · {req.designation}</p><p className="mt-1 text-sm text-slate-500">{req.department ?? 'University'} · {req.requestedPositions} position(s)</p></div><button onClick={() => start(req)} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">Prepare draft</button></div>)}</div> : <p className="p-5 text-sm text-slate-500">All approved requisitions have a vacancy record.</p>}</section>
    <section className="rounded-xl border bg-white"><div className="flex items-center gap-2 border-b p-5"><Megaphone size={18} className="text-primary"/><h2 className="font-semibold">Publication history</h2></div>{vacancies.length ? <div className="divide-y">{vacancies.map((v) => <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 p-5"><div><p className="font-semibold">{v.publicTitle}</p><p className="mt-1 text-sm text-slate-500">{v.status} · Closes {v.closingDate}</p></div><div className="flex gap-2">{['DRAFT', 'UNPUBLISHED'].includes(v.status) && <button disabled={saving} onClick={() => edit(v)} className="rounded-lg border px-3 py-2 text-sm font-semibold">Edit</button>}{v.status !== 'PUBLISHED' && v.status !== 'EXPIRED' && <button disabled={saving} onClick={() => void action(v.id, 'publish')} className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white">Publish</button>}{v.status === 'PUBLISHED' && <button disabled={saving} onClick={() => void action(v.id, 'unpublish')} className="rounded-lg border px-3 py-2 text-sm font-semibold">Unpublish</button>}</div></div>)}</div> : <p className="p-5 text-sm text-slate-500">No vacancy drafts yet.</p>}</section></main>;
}
