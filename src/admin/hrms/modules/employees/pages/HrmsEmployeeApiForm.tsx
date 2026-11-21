import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createHrEmployee, getHrEmployee, listHrDepartments, updateHrEmployee, type HrEmployeeInput } from '../hrmsEmployeeApi';

type FormValues = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: '' | 'MALE' | 'FEMALE' | 'OTHER';
  nationality: string;
  nationalId: string;
  category: HrEmployeeInput['category'];
  employmentType: HrEmployeeInput['employmentType'];
  joiningDate: string;
  primaryDepartmentId: string;
};

const initialValues: FormValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  gender: '',
  nationality: 'PK',
  nationalId: '',
  category: 'ADMINISTRATIVE',
  employmentType: 'CONTRACT',
  joiningDate: new Date().toISOString().slice(0, 10),
  primaryDepartmentId: '',
};

const inputClass = 'mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-primary';
const categories: HrEmployeeInput['category'][] = ['FACULTY', 'ADMINISTRATIVE', 'TECHNICAL', 'SUPPORT', 'MANAGEMENT'];
const employmentTypes: HrEmployeeInput['employmentType'][] = ['PERMANENT', 'TENURE_TRACK', 'CONTRACT', 'VISITING', 'ADJUNCT', 'PART_TIME', 'PROBATION', 'INTERN'];

export function HrmsEmployeeApiForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const editing = Boolean(id);
  const [values, setValues] = useState<FormValues>(initialValues);
  const [departments, setDepartments] = useState<Array<{ id: number; name: string }>>([]);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([listHrDepartments(), editing && id ? getHrEmployee(id) : Promise.resolve(null)])
      .then(([loadedDepartments, employee]) => {
        if (!active) return;
        setDepartments(loadedDepartments);
        if (employee) {
          setValues({
            firstName: employee.firstName,
            lastName: employee.lastName,
            email: employee.email,
            phone: employee.phone,
            dateOfBirth: employee.dateOfBirth,
            gender: employee.gender as FormValues['gender'],
            nationality: employee.nationality || 'PK',
            nationalId: employee.nationalId,
            category: employee.category ?? 'ADMINISTRATIVE',
            employmentType: ['PERMANENT', 'TENURE_TRACK', 'CONTRACT', 'VISITING', 'ADJUNCT', 'PART_TIME', 'PROBATION', 'INTERN'].includes(employee.employmentType)
              ? employee.employmentType as FormValues['employmentType']
              : 'CONTRACT',
            joiningDate: employee.joiningDate || '',
            primaryDepartmentId: String(employee.primaryDepartmentId ?? loadedDepartments.find((department) => department.name === employee.department)?.id ?? ''),
          });
        }
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to load HR employee data.'))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [editing, id]);

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setError('');
    setNotice('');
  }

  function payload(): HrEmployeeInput {
    return {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      personalEmail: values.email.trim() || null,
      officialEmail: values.email.trim() || null,
      personalPhone: values.phone.trim() || null,
      dateOfBirth: values.dateOfBirth || null,
      gender: values.gender || null,
      nationality: values.nationality.trim().toUpperCase(),
      cnic: editing ? undefined : values.nationalId.trim() || null,
      category: values.category,
      employmentType: values.employmentType,
      joiningDate: values.joiningDate,
      primaryDepartmentId: values.primaryDepartmentId ? Number(values.primaryDepartmentId) : null,
    };
  }

  async function save(openDirectory = false) {
    setError('');
    setNotice('');
    if (!values.firstName.trim() || !values.lastName.trim() || !values.joiningDate) {
      setError('First name, last name, and joining date are required.');
      return;
    }
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!editing && values.nationalId && !/^\d{5}-?\d{7}-?\d$/.test(values.nationalId)) {
      setError('Enter a valid 13-digit CNIC, optionally using dashes.');
      return;
    }
    if (!/^[A-Z]{2}$/.test(values.nationality.trim().toUpperCase())) {
      setError('Nationality must be the two-letter ISO country code (for example, PK).');
      return;
    }
    setSaving(true);
    try {
      const saved = editing && id ? await updateHrEmployee(id, payload()) : await createHrEmployee(payload());
      if (openDirectory) navigate('/admin/hrms/employees/employee-directory');
      else if (editing) setNotice(`Employee ${saved.employeeCode} was updated.`);
      else navigate(`/admin/hrms/employees/edit-employee/${saved.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save the employee record.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="p-6 text-sm text-slate-500">Loading employee record…</p>;

  const labelClass = 'block text-xs font-semibold text-slate-700';
  return <main className="mx-auto max-w-5xl space-y-5 pb-8">
    <header>
      <Link to="/admin/hrms/employees/employee-directory" className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><ArrowLeft className="size-3.5" /> Employee directory</Link>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-primary">HRMS / Employee Management</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{editing ? 'Edit employee' : 'Create employee'}</h1>
      <p className="mt-1 text-sm text-slate-500">This form writes fields supported by the HR employee API. The backend generates employee numbers and starts new records in onboarding.</p>
    </header>
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
    <form onSubmit={(event) => { event.preventDefault(); void save(); }} className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <h2 className="text-base font-bold text-slate-900">Personal information</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className={labelClass}>First name<input required value={values.firstName} onChange={(event) => update('firstName', event.target.value)} className={inputClass} /></label>
          <label className={labelClass}>Last name<input required value={values.lastName} onChange={(event) => update('lastName', event.target.value)} className={inputClass} /></label>
          <label className={labelClass}>Official / contact email<input type="email" value={values.email} onChange={(event) => update('email', event.target.value)} className={inputClass} /></label>
          <label className={labelClass}>Phone<input value={values.phone} onChange={(event) => update('phone', event.target.value)} className={inputClass} /></label>
          <label className={labelClass}>Date of birth<input type="date" value={values.dateOfBirth} onChange={(event) => update('dateOfBirth', event.target.value)} className={inputClass} /></label>
          <label className={labelClass}>Gender<select value={values.gender} onChange={(event) => update('gender', event.target.value as FormValues['gender'])} className={inputClass}><option value="">Not specified</option><option value="FEMALE">Female</option><option value="MALE">Male</option><option value="OTHER">Other</option></select></label>
          <label className={labelClass}>Nationality (ISO 3166-1 alpha-2)<input required maxLength={2} value={values.nationality} onChange={(event) => update('nationality', event.target.value)} className={inputClass} placeholder="PK" /></label>
          {!editing && <label className={labelClass}>CNIC<input value={values.nationalId} onChange={(event) => update('nationalId', event.target.value)} className={inputClass} placeholder="12345-1234567-1" /></label>}
          {editing && <p className="self-center text-xs text-slate-500">CNIC and passport details remain masked and cannot be changed in this general edit form.</p>}
        </div>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <h2 className="text-base font-bold text-slate-900">Employment setup</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className={labelClass}>Employee category<select required value={values.category} onChange={(event) => update('category', event.target.value as FormValues['category'])} className={inputClass}>{categories.map((category) => <option key={category} value={category}>{category.replaceAll('_', ' ')}</option>)}</select></label>
          <label className={labelClass}>Employment type<select required value={values.employmentType} onChange={(event) => update('employmentType', event.target.value as FormValues['employmentType'])} className={inputClass}>{employmentTypes.map((type) => <option key={type} value={type}>{type.replaceAll('_', ' ')}</option>)}</select></label>
          <label className={labelClass}>Joining date<input required type="date" value={values.joiningDate} onChange={(event) => update('joiningDate', event.target.value)} className={inputClass} /></label>
          <label className={labelClass}>Department<select value={values.primaryDepartmentId} onChange={(event) => update('primaryDepartmentId', event.target.value)} className={inputClass}><option value="">Not assigned</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}</select></label>
          {editing && <p className="self-center text-xs text-slate-500">Employee number, lifecycle status, salary, designation, and documents are managed by their HRMS workflows.</p>}
        </div>
      </section>
      <div className="flex flex-wrap justify-end gap-2">
        <Link to="/admin/hrms/employees/employee-directory" className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">Cancel</Link>
        <button type="button" disabled={saving} onClick={() => void save(true)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50">Save &amp; return to directory</button>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"><Save className="size-4" />{saving ? 'Saving…' : editing ? 'Save changes' : 'Create employee'}</button>
      </div>
    </form>
  </main>;
}
