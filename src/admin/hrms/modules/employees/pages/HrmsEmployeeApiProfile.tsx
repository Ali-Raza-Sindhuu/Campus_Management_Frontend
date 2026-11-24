import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  createHrEmployeeDependant,
  createHrEmployeeEmergencyContact,
  getHrEmployee,
  listHrEmployeeAddresses,
  listHrEmployeeDependants,
  listHrEmployeeEmergencyContacts,
  saveHrEmployeeAddresses,
  type HrDependantApiRecord,
  type HrEmployeeAddressApiRecord,
  type HrEmergencyContactApiRecord,
} from '../hrmsEmployeeApi';
import type { EmployeeRecord } from '../employeeStore';

export function HrmsEmployeeApiProfile() {
  const { id } = useParams<{ id: string }>();
  const [employee, setEmployee] = useState<EmployeeRecord | null>(null);
  const [addresses, setAddresses] = useState<HrEmployeeAddressApiRecord[]>([]);
  const [contacts, setContacts] = useState<HrEmergencyContactApiRecord[]>([]);
  const [dependants, setDependants] = useState<HrDependantApiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [contact, setContact] = useState({ name: '', relationship: '', phone: '' });
  const [dependant, setDependant] = useState<{ name: string; relationship: 'SPOUSE' | 'CHILD' | 'PARENT' | 'SIBLING' | 'OTHER'; dateOfBirth: string }>({ name: '', relationship: 'CHILD', dateOfBirth: '' });
  const [address, setAddress] = useState({ addressType: 'CURRENT' as 'CURRENT' | 'PERMANENT', line1: '', city: '', country: 'PK' });
  useEffect(() => {
    if (!id) {
      setLoading(false);
      setError('Employee ID is required.');
      return;
    }
    let active = true;
    Promise.all([
      getHrEmployee(id),
      listHrEmployeeAddresses(id),
      listHrEmployeeEmergencyContacts(id),
      listHrEmployeeDependants(id),
    ]).then(([record, loadedAddresses, loadedContacts, loadedDependants]) => {
      if (!active) return;
      setEmployee(record);
      setAddresses(loadedAddresses);
      setContacts(loadedContacts);
      setDependants(loadedDependants);
    })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Unable to load employee profile.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  async function refreshDetails() {
    if (!id) return;
    const [loadedAddresses, loadedContacts, loadedDependants] = await Promise.all([
      listHrEmployeeAddresses(id),
      listHrEmployeeEmergencyContacts(id),
      listHrEmployeeDependants(id),
    ]);
    setAddresses(loadedAddresses);
    setContacts(loadedContacts);
    setDependants(loadedDependants);
  }

  async function addContact(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!id) return;
    setSaving(true); setError(''); setNotice('');
    try {
      await createHrEmployeeEmergencyContact(id, contact);
      await refreshDetails();
      setContact({ name: '', relationship: '', phone: '' });
      setNotice('Emergency contact saved to the HRMS backend.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to save emergency contact.'); }
    finally { setSaving(false); }
  }

  async function addDependant(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!id) return;
    setSaving(true); setError(''); setNotice('');
    try {
      await createHrEmployeeDependant(id, { ...dependant, ...(dependant.dateOfBirth ? { dateOfBirth: dependant.dateOfBirth } : {}) });
      await refreshDetails();
      setDependant({ name: '', relationship: 'CHILD', dateOfBirth: '' });
      setNotice('Dependant saved to the HRMS backend.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to save dependant.'); }
    finally { setSaving(false); }
  }

  async function saveAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!id) return;
    setSaving(true); setError(''); setNotice('');
    try {
      const addressData = [
        ...addresses.filter((item) => item.addressType !== address.addressType).map((item) => ({
          addressType: item.addressType,
          line1: item.line1,
          ...(item.line2 ? { line2: item.line2 } : {}),
          city: item.city,
          ...(item.district ? { district: item.district } : {}),
          ...(item.province ? { province: item.province } : {}),
          ...(item.postalCode ? { postalCode: item.postalCode } : {}),
          country: item.country,
        })),
        address,
      ];
      await saveHrEmployeeAddresses(id, addressData);
      await refreshDetails();
      setNotice(`${address.addressType.toLowerCase()} address saved to the HRMS backend.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to save address.'); }
    finally { setSaving(false); }
  }

  if (loading) return <p className="p-6 text-sm text-slate-500">Loading employee profile…</p>;
  if (error || !employee) return <section className="rounded-2xl border border-slate-200 bg-white p-6"><p role="alert" className="text-sm text-rose-700">{error || 'Employee not found.'}</p><Link to="/admin/hrms/employees/employee-directory" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="size-4"/> Employee directory</Link></section>;

  const fields: Array<[string, string]> = [
    ['Employee number', employee.employeeCode],
    ['Email', employee.email || '—'],
    ['Phone', employee.phone || '—'],
    ['Date of birth', employee.dateOfBirth || '—'],
    ['Gender', employee.gender || '—'],
    ['Nationality', employee.nationality || '—'],
    ['Department', employee.department],
    [employee.isTemporaryDemo ? 'Demo role / position' : 'Designation', employee.designation],
    ['Employment type', employee.employmentType],
    ['Joining date', employee.joiningDate || '—'],
    ['Lifecycle status', employee.status],
  ];
  return <main className="mx-auto max-w-5xl space-y-5 pb-8">
    <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div><Link to="/admin/hrms/employees/employee-directory" className="inline-flex items-center gap-2 text-xs font-semibold text-primary"><ArrowLeft className="size-3.5"/> Employee directory</Link><p className="mt-3 text-xs font-semibold uppercase tracking-wider text-primary">HRMS / Employee Profile</p><h1 className="mt-1 text-2xl font-bold text-slate-900">{employee.fullName}</h1><p className="mt-1 text-sm text-slate-500">Live backend employee record · {employee.employeeCode}</p>{employee.isTemporaryDemo && <span className="mt-2 inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">Temporary Demo · {employee.recruitmentRole}</span>}</div>
      <Link to={`/admin/hrms/employees/edit-employee/${employee.id}`} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover">Edit supported fields</Link>
    </header>
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {fields.map(([label, value]) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 text-sm font-medium text-slate-900">{value}</p></div>)}
    </section>
    <section className="grid gap-4 lg:grid-cols-2">
      <article className="rounded-2xl border border-slate-200 bg-white p-4"><h2 className="font-semibold text-slate-900">Addresses</h2><div className="mt-3 space-y-2">{addresses.map((item)=><p key={item.id} className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700"><strong>{item.addressType.replaceAll('_',' ')}:</strong> {item.line1}, {item.city}, {item.country}</p>)}{!addresses.length&&<p className="text-sm text-slate-500">No backend address on file.</p>}</div><form onSubmit={(event)=>void saveAddress(event)} className="mt-4 grid gap-2 sm:grid-cols-2"><select value={address.addressType} onChange={(event)=>setAddress((value)=>({...value,addressType:event.target.value as 'CURRENT'|'PERMANENT'}))} className="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option value="CURRENT">Current</option><option value="PERMANENT">Permanent</option></select><input required value={address.line1} onChange={(event)=>setAddress((value)=>({...value,line1:event.target.value}))} placeholder="Address line" className="h-10 rounded-lg border border-slate-200 px-3 text-sm"/><input required value={address.city} onChange={(event)=>setAddress((value)=>({...value,city:event.target.value}))} placeholder="City" className="h-10 rounded-lg border border-slate-200 px-3 text-sm"/><input required maxLength={2} value={address.country} onChange={(event)=>setAddress((value)=>({...value,country:event.target.value.toUpperCase()}))} placeholder="Country code" className="h-10 rounded-lg border border-slate-200 px-3 text-sm"/><button disabled={saving} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50 sm:col-span-2">Save address</button></form></article>
      <article className="rounded-2xl border border-slate-200 bg-white p-4"><h2 className="font-semibold text-slate-900">Emergency contacts</h2><div className="mt-3 space-y-2">{contacts.map((item)=><p key={item.id} className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{item.name} · {item.relationship} · {item.phone}</p>)}{!contacts.length&&<p className="text-sm text-slate-500">No backend emergency contact on file.</p>}</div><form onSubmit={(event)=>void addContact(event)} className="mt-4 grid gap-2 sm:grid-cols-2"><input required value={contact.name} onChange={(event)=>setContact((value)=>({...value,name:event.target.value}))} placeholder="Contact name" className="h-10 rounded-lg border border-slate-200 px-3 text-sm"/><input required value={contact.relationship} onChange={(event)=>setContact((value)=>({...value,relationship:event.target.value}))} placeholder="Relationship" className="h-10 rounded-lg border border-slate-200 px-3 text-sm"/><input required value={contact.phone} onChange={(event)=>setContact((value)=>({...value,phone:event.target.value}))} placeholder="Phone" className="h-10 rounded-lg border border-slate-200 px-3 text-sm sm:col-span-2"/><button disabled={saving} className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white disabled:opacity-50 sm:col-span-2">Add emergency contact</button></form></article>
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-4"><h2 className="font-semibold text-slate-900">Dependants</h2><div className="mt-3 grid gap-2 sm:grid-cols-2">{dependants.map((item)=><p key={item.id} className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{item.name} · {item.relationship.replaceAll('_',' ')}{item.isNominee?' · Nominee':''}</p>)}{!dependants.length&&<p className="text-sm text-slate-500">No backend dependants on file.</p>}</div><form onSubmit={(event)=>void addDependant(event)} className="mt-4 grid gap-2 sm:grid-cols-3"><input required value={dependant.name} onChange={(event)=>setDependant((value)=>({...value,name:event.target.value}))} placeholder="Dependant name" className="h-10 rounded-lg border border-slate-200 px-3 text-sm"/><select value={dependant.relationship} onChange={(event)=>setDependant((value)=>({...value,relationship:event.target.value as typeof value.relationship}))} className="h-10 rounded-lg border border-slate-200 px-3 text-sm">{['SPOUSE','CHILD','PARENT','SIBLING','OTHER'].map((value)=><option key={value}>{value}</option>)}</select><input type="date" value={dependant.dateOfBirth} onChange={(event)=>setDependant((value)=>({...value,dateOfBirth:event.target.value}))} className="h-10 rounded-lg border border-slate-200 px-3 text-sm"/><button disabled={saving} className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white disabled:opacity-50 sm:col-span-3">Add dependant</button></form></section>
    <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">Identity numbers are masked by the backend. Designation, compensation, and documents are managed by separate HR workflows and are not included in this employee-profile response.</p>
  </main>;
}
