import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiEndpoints } from '@/shared/api/endpoints';
import { apiDataClient } from '@/shared/api/httpClient';

type Envelope<T> = { success: boolean; message?: string; data: T };
type Employee = { id: number; fullName: string; employeeNumber: string; status: string; category: string; officialEmail?: string | null; userId?: number | null };

export default function FacultyProfilePage() {
  const { id = '' } = useParams();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { let active = true; setLoading(true); apiDataClient.get<Envelope<Employee>>(apiEndpoints.hr.employee(id)).then((response) => { if (active) setEmployee(response.data.data); }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : 'Unable to load employee.'); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [id]);
  async function createAccount() { setSaving(true); setError(''); try { const response = await apiDataClient.post<Envelope<unknown>>(apiEndpoints.hr.employeeTeacherAccount(id), {}); setNotice(response.data.message || 'Teacher account created.'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to create teacher account.'); } finally { setSaving(false); } }
  async function setStatus(active: boolean) { setSaving(true); setError(''); try { const response = await apiDataClient.patch<Envelope<unknown>>(apiEndpoints.hr.employeeTeacherAccountStatus(id), { active }); setNotice(response.data.message || 'Teacher account status updated.'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to update teacher account.'); } finally { setSaving(false); } }
  if (loading) return <main className="p-8 text-sm text-slate-500">Loading employee profile…</main>;
  if (error && !employee) return <main className="p-8 text-sm text-rose-700" role="alert">{error}</main>;
  if (!employee) return <main className="p-8 text-sm text-slate-500">No employee record was returned.</main>;
  return <main className="space-y-5 p-6"><header><h1 className="text-2xl font-bold text-slate-900">{employee.fullName}</h1><p className="text-sm text-slate-500">{employee.employeeNumber} · {employee.category} · {employee.status}</p></header>{error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}<section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Teacher login</h2><p className="mt-1 text-sm text-slate-500">Manage the real account linked to this HR employee.</p><div className="mt-4 flex flex-wrap gap-2">{employee.userId ? <><button disabled={saving} onClick={() => void setStatus(true)} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Activate login</button><button disabled={saving} onClick={() => void setStatus(false)} className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50">Deactivate login</button></> : <button disabled={saving} onClick={() => void createAccount()} className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Create teacher login</button>}</div></section></main>;
}
