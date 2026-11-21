import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldCheck } from 'lucide-react';
import { listHrEmployees, listHrEmployeeDocuments, verifyHrEmployeeDocument, type HrEmployeeDocumentApiRecord } from '../hrmsEmployeeApi';

type DocumentRow = HrEmployeeDocumentApiRecord & { employeeName: string; employeeCode: string };

export function HrmsEmployeeApiDocuments() {
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function reload() {
    const employees = await listHrEmployees();
    const perEmployee = await Promise.all(employees.map(async (employee) => ({
      employee,
      documents: await listHrEmployeeDocuments(employee.id),
    })));
    setDocuments(perEmployee.flatMap(({ employee, documents: employeeDocuments }) => employeeDocuments.map((document) => ({
      ...document,
      employeeName: employee.fullName,
      employeeCode: employee.employeeCode,
    }))));
  }

  useEffect(() => {
    let active = true;
    reload().catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Unable to load HRMS documents.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => documents.filter((document) =>
    `${document.employeeName} ${document.employeeCode} ${document.documentType} ${document.originalName} ${document.verificationStatus}`.toLowerCase().includes(query.toLowerCase()),
  ), [documents, query]);

  async function verify(document: DocumentRow) {
    setSavingId(document.id);
    setError('');
    setNotice('');
    try {
      await verifyHrEmployeeDocument(document.id, 'VERIFY');
      await reload();
      setNotice(`Document ${document.originalName} verified.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to verify this document.');
    } finally {
      setSavingId(null);
    }
  }

  return <main className="space-y-5 pb-8">
    <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">HRMS / Employee Management</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Employee documents</h1><p className="mt-1 text-sm text-slate-500">Document metadata and verification status loaded from the employee document API.</p></div><Link to="/admin/hrms/employees/employee-directory" className="text-sm font-semibold text-primary">Employee directory</Link></header>
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold text-slate-900">Backend document records</h2><p className="mt-1 text-xs text-slate-500">{loading ? 'Loading…' : `${filtered.length} documents`}</p></div><div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employee or document" className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm sm:w-72"/></div></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-sm"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr>{['S/N','Employee','Document','File','Submitted','Status','Action'].map((title)=><th key={title} className="px-4 py-3">{title}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((document,index)=><tr key={document.id}>
        <td className="px-4 py-3 tabular-nums text-slate-500">{index+1}</td><td className="px-4 py-3"><p className="font-semibold">{document.employeeName}</p><p className="text-xs text-slate-500">{document.employeeCode}</p></td><td className="px-4 py-3">{document.documentType}</td><td className="px-4 py-3">{document.originalName}<p className="text-xs text-slate-500">{Math.ceil(document.sizeBytes/1024)} KB · {document.mimeType}</p></td><td className="px-4 py-3 text-xs text-slate-500">{new Date(document.createdAt).toLocaleDateString()}</td><td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs">{document.verificationStatus.replaceAll('_',' ')}</span></td><td className="px-4 py-3">{document.verificationStatus==='PENDING' ? <button disabled={savingId===document.id} onClick={()=>void verify(document)} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"><ShieldCheck size={14}/>{savingId===document.id?'Saving…':'Verify'}</button> : '—'}</td>
      </tr>)}{!loading&&filtered.length===0&&<tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">No backend employee documents found.</td></tr>}</tbody></table></div>
    </section>
    <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">The backend provides document listing and verification, but no employee document upload or download endpoint. Those actions are disabled here instead of being simulated in browser storage.</p>
  </main>;
}
