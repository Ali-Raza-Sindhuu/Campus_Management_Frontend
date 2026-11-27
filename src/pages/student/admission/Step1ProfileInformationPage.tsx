import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAdmissionOptions, getApplication, saveApplicationDraft } from '@/services/studentAdmissionService';
import { getCurrentAdmission, logout } from '@/services/authService';
import { getApiErrorMessage, isUnauthorizedError } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import type { AdmissionOption, ApplicantProfile, Guardian } from '@/types/admission';
import { AdmissionStepCard, AdmissionStepper, admissionFieldStyles } from './AdmissionStepper';

interface AdditionalProfileFields {
  firstName: string;
  middleName: string;
  lastName: string;
  fatherName: string;
  email: string;
  phone: string;
  gender: string;
  nationality: string;
  permanentAddress: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  country: string;
}

const emptyAdditional: AdditionalProfileFields = {
  firstName: '',
  middleName: '',
  lastName: '',
  fatherName: '',
  email: '',
  phone: '',
  gender: '',
  nationality: '',
  permanentAddress: '',
  city: '',
  stateProvince: '',
  postalCode: '',
  country: '',
};

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="M4.5 7 12 12.5 19.5 7" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M6.5 3.5h3L11 8l-2 1.5c.8 2 2.2 3.4 4.2 4.2L14.7 11l4.5 1.5v3a2 2 0 0 1-2.2 2C10.9 16.9 7.1 13.1 6.5 7.7a2 2 0 0 1 0-4.2Z" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15" rx="1.5" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.4" />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 20c1.4-4 4.2-6 7.5-6s6.1 2 7.5 6" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M9 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H9" />
      <path d="M16 16l4-4-4-4M20 12H9" />
    </svg>
  );
}

const inputClass = admissionFieldStyles.control;
const labelClass = admissionFieldStyles.label;

export function Step1ProfileInformationPage({ draftId: existingDraftId }: { draftId?: number }) {
  const navigate = useNavigate();
  const [draftId, setDraftId] = useState<number | undefined>(existingDraftId);
  const [profile, setProfile] = useState<ApplicantProfile>({ dateOfBirth: '', cnic: '', address: '' });
  const [extra, setExtra] = useState<AdditionalProfileFields>(emptyAdditional);
  const [guardian, setGuardian] = useState<Guardian>({ guardianName: '', relationship: '', phone: '', address: '' });
  const [options, setOptions] = useState<AdmissionOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState('');
  const [admissionSessionId, setAdmissionSessionId] = useState('');
  const [programAdmissionSessionId, setProgramAdmissionSessionId] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<string, string>>>({});
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    setFormError('');
    try {
      await logout('ADMISSION');
      navigate(paths.student.login);
    } catch (requestError) {
      if (isUnauthorizedError(requestError)) navigate(paths.student.login);
      else setFormError(getApiErrorMessage(requestError, 'You could not be signed out. Please try again.'));
    } finally {
      setSigningOut(false);
    }
  }

  useEffect(() => {
    getAdmissionOptions().then((items) => {
      setOptions(items);
      if (!existingDraftId && items[0]) {
        setAdmissionSessionId(String(items[0].id));
        setProgramAdmissionSessionId(String(items[0].programs[0]?.id ?? ''));
      }
    }).catch((requestError) => {
      if (isUnauthorizedError(requestError)) navigate(paths.student.login);
      else setOptionsError(getApiErrorMessage(requestError, 'Admission options could not be loaded.'));
    }).finally(() => setOptionsLoading(false));
    getCurrentAdmission().then(({ account }) => {
      const nameParts = account.name.trim().split(/\s+/).filter(Boolean);
      setExtra((current) => ({
        ...current,
        firstName: current.firstName || nameParts[0] || '',
        middleName: current.middleName || (nameParts.length > 2 ? nameParts.slice(1, -1).join(' ') : ''),
        lastName: current.lastName || (nameParts.length > 1 ? nameParts.at(-1) ?? '' : ''),
        email: current.email || '',
        phone: current.phone || '',
      }));
    }).catch((requestError: unknown) => {
      if (isUnauthorizedError(requestError)) navigate(paths.student.login);
      else setFormError(getApiErrorMessage(requestError, 'Applicant account details could not be loaded.'));
    });
    if (existingDraftId) {
      getApplication(existingDraftId).then((application) => {
        // Draft values are the source of truth while an application is in
        // progress. The shared student profile may exist as an empty legacy
        // record, so it must not hide the saved application fields.
        const savedProfile = {
          ...(application.student?.studentProfile ?? {}),
          ...(application.applicantProfile ?? {}),
        };
        const savedGuardian = application.applicantGuardian ?? application.student?.guardians?.[0] ?? undefined;
        setProfile({
          dateOfBirth: savedProfile.dateOfBirth ?? '',
          cnic: savedProfile.cnic ?? '',
          address: savedProfile.address ?? '',
          permanentAddress: savedProfile.permanentAddress ?? '',
          city: savedProfile.city ?? '',
          stateProvince: savedProfile.stateProvince ?? '',
          postalCode: savedProfile.postalCode ?? '',
          country: savedProfile.country ?? '',
        });
        setExtra({
          firstName: savedProfile.firstName ?? '',
          middleName: savedProfile.middleName ?? '',
          lastName: savedProfile.lastName ?? '',
          fatherName: savedProfile.fatherName ?? '',
          email: savedProfile.email ?? application.student?.email ?? '',
          phone: savedProfile.phone ?? application.student?.phone ?? '',
          gender: savedProfile.gender ?? '',
          nationality: savedProfile.nationality ?? '',
          permanentAddress: savedProfile.permanentAddress ?? '',
          city: savedProfile.city ?? '',
          stateProvince: savedProfile.stateProvince ?? '',
          postalCode: savedProfile.postalCode ?? '',
          country: savedProfile.country ?? '',
        });
        if (savedGuardian) setGuardian({
          guardianName: savedGuardian.guardianName ?? '',
          relationship: savedGuardian.relationship ?? '',
          phone: savedGuardian.phone ?? '',
          address: savedGuardian.address ?? '',
        });
        setAdmissionSessionId(String(application.admissionSessionId));
        setProgramAdmissionSessionId(String(application.programAdmissionSessionId));
      }).catch((requestError: unknown) => {
        if (isUnauthorizedError(requestError)) navigate(paths.student.login);
        else setFormError(getApiErrorMessage(requestError, 'The saved application draft could not be loaded.'));
      });
    }
  }, [existingDraftId, navigate]);

  const selectedSession = options.find((item) => String(item.id) === admissionSessionId);

  function updateProfile<K extends keyof ApplicantProfile>(key: K, value: ApplicantProfile[K]) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  function updateExtra<K extends keyof AdditionalProfileFields>(key: K, value: string) {
    setExtra((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    setFormSuccess('');

    const errors: Record<string, string> = {};
    if (!extra.firstName.trim()) errors.firstName = 'First name is required.';
    if (!extra.lastName.trim()) errors.lastName = 'Last name is required.';
    if (!extra.email.trim()) errors.email = 'Email address is required.';
    if (!extra.phone.trim()) errors.phone = 'Phone number is required.';
    if (!profile.dateOfBirth) errors.dateOfBirth = 'Date of birth is required.';
    if (!extra.gender) errors.gender = 'Please select a gender.';
    if (!extra.nationality.trim()) errors.nationality = 'Nationality is required.';
    if (!profile.cnic.trim()) errors.cnic = 'CNIC / B-Form number is required.';
    if (!profile.address.trim()) errors.address = 'Present address is required.';
    if (!extra.city.trim()) errors.city = 'City is required.';
    if (!extra.stateProvince.trim()) errors.stateProvince = 'State/Province is required.';
    if (!extra.postalCode.trim()) errors.postalCode = 'Postal code is required.';
    if (!extra.country.trim()) errors.country = 'Country is required.';
    if (!admissionSessionId) errors.admissionSessionId = 'Select an admission session.';
    if (!programAdmissionSessionId) errors.programAdmissionSessionId = 'Select a programme.';
    if (!guardian.guardianName.trim()) errors.guardianName = 'Guardian name is required.';
    if (!guardian.relationship.trim()) errors.relationship = 'Guardian relationship is required.';
    if (!guardian.phone.trim()) errors.guardianPhone = 'Guardian phone is required.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const saved = await saveApplicationDraft({
        ...(draftId ? { id: draftId } : {}),
        admissionSessionId: Number(admissionSessionId),
        programAdmissionSessionId: Number(programAdmissionSessionId),
        profile: { ...profile, ...extra },
        guardian,
      });
      setDraftId(saved.id);
      navigate(paths.student.applicationStep(2, saved.id));
    } catch (requestError) {
      if (isUnauthorizedError(requestError)) {
        navigate(paths.student.login);
        return;
      }
      setFormError(getApiErrorMessage(requestError, 'Your profile could not be saved. Please try again.'));
    } finally {
      setSaving(false);
    }
  }

  async function saveDraftOnly() {
    if (!admissionSessionId || !programAdmissionSessionId) {
      setFormError('Select an admission session and programme before saving a draft.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const profileValues = { ...profile, ...extra };
      const profilePayload: Partial<ApplicantProfile> = {};
      for (const [key, value] of Object.entries(profileValues)) {
        if (value.trim()) Object.assign(profilePayload, { [key]: value });
      }
      const guardianPayload = guardian.guardianName.trim() && guardian.relationship.trim() && guardian.phone.trim()
        ? guardian
        : undefined;
      const saved = await saveApplicationDraft({
        ...(draftId ? { id: draftId } : {}),
        admissionSessionId: Number(admissionSessionId),
        programAdmissionSessionId: Number(programAdmissionSessionId),
        ...(Object.keys(profilePayload).length ? { profile: profilePayload } : {}),
        ...(guardianPayload ? { guardian: guardianPayload } : {}),
      });
      setDraftId(saved.id);
      setFormSuccess('Draft saved.');
    } catch (requestError) {
      if (isUnauthorizedError(requestError)) navigate(paths.student.login);
      else setFormError(getApiErrorMessage(requestError, 'The draft could not be saved.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="mx-auto max-w-5xl px-6 pt-8 sm:px-10">
        <h1 className="text-3xl font-bold text-slate-900">Admission Portal</h1>
        <p className="mt-1 text-sm text-slate-500">Complete your application step by step</p>
        <div className="mt-6">
          <AdmissionStepper currentStep={1} />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 pb-16 pt-8 sm:px-10">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">Profile Information</h2>
            <p className="mt-1 text-sm text-slate-500">Please provide your personal details</p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={signingOut}
            className="flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
          >
            <LogoutIcon />
            {signingOut ? 'Signing out…' : 'Logout'}
          </button>
        </div>

        {formError && (
          <div role="alert" className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {formError}
          </div>
        )}
        {formSuccess && <p role="status" className="mb-5 rounded-md bg-success-soft px-4 py-3 text-sm text-success">{formSuccess}</p>}

        <AdmissionStepCard icon={<PersonIcon />} title="Personal Information" description="All fields are required for your application">
          {optionsLoading ? <p role="status" className="rounded-md bg-slate-100 px-4 py-3 text-sm text-slate-700">Checking currently available admission sessions…</p>
            : optionsError ? <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{optionsError}</p>
              : options.length === 0 && !existingDraftId ? <p role="status" className="rounded-md bg-slate-100 px-4 py-3 text-sm text-slate-700">No admission sessions with published programmes are currently accepting applications. You can begin an application when an available session is published.</p>
                : <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="grid gap-5 border-b border-slate-200 pb-5 sm:grid-cols-2">
              <div>
                <label htmlFor="admissionSession" className={labelClass}>Admission Session *</label>
                <select id="admissionSession" className={admissionFieldStyles.select} value={admissionSessionId} onChange={(event) => { setAdmissionSessionId(event.target.value); setProgramAdmissionSessionId(''); }}>
                  <option value="">Select session</option>
                  {options.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
                {fieldErrors.admissionSessionId && <p className="mt-1 text-xs text-red-600">{fieldErrors.admissionSessionId}</p>}
              </div>
              <div>
                <label htmlFor="programme" className={labelClass}>Programme *</label>
                <select id="programme" className={admissionFieldStyles.select} value={programAdmissionSessionId} onChange={(event) => setProgramAdmissionSessionId(event.target.value)} disabled={!selectedSession}>
                  <option value="">Select programme</option>
                  {selectedSession?.programs.map((item) => <option key={item.id} value={item.id}>{item.program?.name ?? `Programme ${item.id}`}</option>)}
                </select>
                {fieldErrors.programAdmissionSessionId && <p className="mt-1 text-xs text-red-600">{fieldErrors.programAdmissionSessionId}</p>}
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="firstName" className={labelClass}>
                  First Name <span className="text-primary">*</span>
                </label>
                <input
                  id="firstName"
                  className={inputClass}
                  value={extra.firstName}
                  onChange={(e) => updateExtra('firstName', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.firstName)}
                />
                {fieldErrors.firstName && <p className="mt-1 text-xs text-red-600">{fieldErrors.firstName}</p>}
              </div>
              <div>
                <label htmlFor="lastName" className={labelClass}>
                  Last Name <span className="text-primary">*</span>
                </label>
                <input
                  id="lastName"
                  className={inputClass}
                  value={extra.lastName}
                  onChange={(e) => updateExtra('lastName', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.lastName)}
                />
                {fieldErrors.lastName && <p className="mt-1 text-xs text-red-600">{fieldErrors.lastName}</p>}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="middleName" className={labelClass}>
                  Middle Name
                </label>
                <input id="middleName" className={inputClass} value={extra.middleName} onChange={(e) => updateExtra('middleName', e.target.value)} />
              </div>
              <div>
                <label htmlFor="fatherName" className={labelClass}>
                  Father's Name <span className="text-primary">*</span>
                </label>
                <input id="fatherName" className={inputClass} value={extra.fatherName} onChange={(e) => updateExtra('fatherName', e.target.value)} />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="email" className={labelClass}>
                  Email Address <span className="text-primary">*</span>
                </label>
                <div className={admissionFieldStyles.shell} aria-invalid={Boolean(fieldErrors.email)}>
                  <MailIcon />
                  <input
                    id="email"
                    type="email"
                    className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    value={extra.email}
                    onChange={(e) => updateExtra('email', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.email)}
                  />
                </div>
                {fieldErrors.email && <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>}
              </div>
              <div>
                <label htmlFor="phone" className={labelClass}>
                  Phone Number <span className="text-primary">*</span>
                </label>
                <div className={admissionFieldStyles.shell} aria-invalid={Boolean(fieldErrors.phone)}>
                  <PhoneIcon />
                  <input
                    id="phone"
                    type="tel"
                    className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    value={extra.phone}
                    onChange={(e) => updateExtra('phone', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.phone)}
                  />
                </div>
                {fieldErrors.phone && <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p>}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <label htmlFor="dateOfBirth" className={labelClass}>
                  Date of Birth <span className="text-primary">*</span>
                </label>
                <div className={admissionFieldStyles.shell} aria-invalid={Boolean(fieldErrors.dateOfBirth)}>
                  <CalendarIcon />
                  <input
                    id="dateOfBirth"
                    type="date"
                    className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 focus:outline-none"
                    value={profile.dateOfBirth}
                    onChange={(e) => updateProfile('dateOfBirth', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.dateOfBirth)}
                  />
                </div>
                {fieldErrors.dateOfBirth && <p className="mt-1 text-xs text-red-600">{fieldErrors.dateOfBirth}</p>}
              </div>
              <div>
                <label htmlFor="gender" className={labelClass}>
                  Gender <span className="text-primary">*</span>
                </label>
                <select
                  id="gender"
                  className={admissionFieldStyles.select}
                  value={extra.gender}
                  onChange={(e) => updateExtra('gender', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.gender)}
                >
                  <option value="">Select gender</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                  <option value="prefer-not-to-say">Prefer not to say</option>
                </select>
                {fieldErrors.gender && <p className="mt-1 text-xs text-red-600">{fieldErrors.gender}</p>}
              </div>
              <div>
                <label htmlFor="nationality" className={labelClass}>
                  Nationality <span className="text-primary">*</span>
                </label>
                <input
                  id="nationality"
                  className={inputClass}
                  value={extra.nationality}
                  onChange={(e) => updateExtra('nationality', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.nationality)}
                />
                {fieldErrors.nationality && <p className="mt-1 text-xs text-red-600">{fieldErrors.nationality}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="cnic" className={labelClass}>
                CNIC / B-Form Number <span className="text-primary">*</span>
              </label>
              <input
                id="cnic"
                className={inputClass}
                placeholder="xxxxx-xxxxxxx-x"
                value={profile.cnic}
                onChange={(e) => updateProfile('cnic', e.target.value)}
                aria-invalid={Boolean(fieldErrors.cnic)}
              />
              {fieldErrors.cnic && <p className="mt-1 text-xs text-red-600">{fieldErrors.cnic}</p>}
            </div>

            <div>
              <label htmlFor="address" className={labelClass}>
                Present Address <span className="text-primary">*</span>
              </label>
              <div className={`${admissionFieldStyles.shell} items-start`} aria-invalid={Boolean(fieldErrors.address)}>
                <span className="mt-0.5">
                  <PinIcon />
                </span>
                <textarea
                  id="address"
                  rows={2}
                  className="min-w-0 flex-1 resize-y bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  value={profile.address}
                  onChange={(e) => updateProfile('address', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.address)}
                />
              </div>
              {fieldErrors.address && <p className="mt-1 text-xs text-red-600">{fieldErrors.address}</p>}
            </div>

            <div>
              <label htmlFor="permanentAddress" className={labelClass}>
                Permanent Address
              </label>
              <textarea
                id="permanentAddress"
                rows={2}
                className={`${admissionFieldStyles.textarea}`}
                value={extra.permanentAddress}
                onChange={(e) => updateExtra('permanentAddress', e.target.value)}
                placeholder="Leave blank if same as present address"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <label htmlFor="city" className={labelClass}>
                  City <span className="text-primary">*</span>
                </label>
                <input id="city" className={inputClass} value={extra.city} onChange={(e) => updateExtra('city', e.target.value)} aria-invalid={Boolean(fieldErrors.city)} />
                {fieldErrors.city && <p className="mt-1 text-xs text-red-600">{fieldErrors.city}</p>}
              </div>
              <div>
                <label htmlFor="stateProvince" className={labelClass}>
                  State/Province <span className="text-primary">*</span>
                </label>
                <input
                  id="stateProvince"
                  className={inputClass}
                  value={extra.stateProvince}
                  onChange={(e) => updateExtra('stateProvince', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.stateProvince)}
                />
                {fieldErrors.stateProvince && <p className="mt-1 text-xs text-red-600">{fieldErrors.stateProvince}</p>}
              </div>
              <div>
                <label htmlFor="postalCode" className={labelClass}>
                  Postal Code <span className="text-primary">*</span>
                </label>
                <input
                  id="postalCode"
                  className={inputClass}
                  value={extra.postalCode}
                  onChange={(e) => updateExtra('postalCode', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.postalCode)}
                />
                {fieldErrors.postalCode && <p className="mt-1 text-xs text-red-600">{fieldErrors.postalCode}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="country" className={labelClass}>
                Country <span className="text-primary">*</span>
              </label>
              <input
                id="country"
                className={inputClass}
                value={extra.country}
                onChange={(e) => updateExtra('country', e.target.value)}
                aria-invalid={Boolean(fieldErrors.country)}
              />
              {fieldErrors.country && <p className="mt-1 text-xs text-red-600">{fieldErrors.country}</p>}
            </div>

            <div className="border-t border-slate-200 pt-5">
              <h3 className="mb-4 text-base font-semibold text-slate-900">Guardian Information</h3>
              <div className="grid gap-5 sm:grid-cols-2">
                <div><label htmlFor="guardianName" className={labelClass}>Guardian Name *</label><input id="guardianName" className={inputClass} value={guardian.guardianName} onChange={(e) => setGuardian({ ...guardian, guardianName: e.target.value })} />{fieldErrors.guardianName && <p className="mt-1 text-xs text-red-600">{fieldErrors.guardianName}</p>}</div>
                <div><label htmlFor="relationship" className={labelClass}>Relationship *</label><input id="relationship" className={inputClass} value={guardian.relationship} onChange={(e) => setGuardian({ ...guardian, relationship: e.target.value })} />{fieldErrors.relationship && <p className="mt-1 text-xs text-red-600">{fieldErrors.relationship}</p>}</div>
                <div><label htmlFor="guardianPhone" className={labelClass}>Phone *</label><input id="guardianPhone" className={inputClass} value={guardian.phone} onChange={(e) => setGuardian({ ...guardian, phone: e.target.value })} />{fieldErrors.guardianPhone && <p className="mt-1 text-xs text-red-600">{fieldErrors.guardianPhone}</p>}</div>
                <div><label htmlFor="guardianAddress" className={labelClass}>Address</label><input id="guardianAddress" className={inputClass} value={guardian.address} onChange={(e) => setGuardian({ ...guardian, address: e.target.value })} /></div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => void saveDraftOnly()}
                disabled={saving}
                className="rounded-md border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Save Draft
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-70"
              >
                {saving ? 'Saving…' : 'Save & Continue'}
              </button>
            </div>
          </form>}
        </AdmissionStepCard>
      </main>
    </div>
  );
}
