import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { BriefcaseBusiness, CalendarClock, Copy, ExternalLink, GraduationCap, Link as LinkIcon, Mail, Phone, Plus, Star, UserPlus } from 'lucide-react';
import { useHrLookups, useHrMutation, useHrVacancies, usePipeline } from '@/features/hr/queries';
import { createOfferLink, hireCandidate, moveApplication, saveVacancy, setVacancyStatus } from '@/features/hr/api';
import { ActionDialog, Avatar, Section, rupees, typeLabel } from '@/features/hr/components/HrUi';
import { Badge, Button, Drawer, EmptyState, Field, Input, PageHeader, Select, Skeleton, StatusBadge, Textarea } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatDateTime, plural } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

const STAGES = [
  { key: 'applied', label: 'Applied' }, { key: 'shortlisted', label: 'Shortlisted' }, { key: 'interview', label: 'Interview' },
  { key: 'selected', label: 'Selected' }, { key: 'offered', label: 'Offered' }, { key: 'hired', label: 'Hired' },
];
const NEXT = { applied: 'shortlisted', shortlisted: 'interview', interview: 'selected', selected: 'offered' };

/** A-705 Recruitment — docs/13 §11.0 (design ref 04: ATS stage board, candidate drawer). HR16. */
export default function HrRecruitmentPage() {
  useDocumentTitle('Recruitment');
  const [params, setParams] = useSearchParams();
  const vacancies = useHrVacancies();
  const [editing, setEditing] = useState(null);
  const rows = vacancies.data ?? [];
  const selectedId = params.get('vacancy') ?? (rows.find((row) => row.status === 'published' && row.applicants > 0) ?? rows[0])?.id;
  const select = (id) => setParams((current) => { const next = new URLSearchParams(current); next.set('vacancy', String(id)); return next; }, { replace: true });
  const status = useHrMutation(({ id, value }) => setVacancyStatus(id, value));
  const changeStatus = (row, value) => status.mutate({ id: row.id, value }, { onSuccess: () => toast.success(value === 'published' ? 'Published on the careers page' : 'Vacancy closed'), onError: (error) => toast.error(error.message) });

  const columns = [
    { key: 'title', header: 'Vacancy', cell: (row) => <span><span className="block font-medium text-ink-900">{row.title}</span><span className="block text-[12px] text-ink-500">{row.departmentName ?? 'University office'} · {row.designationTitle}{row.bpsGrade ? ` (${row.bpsGrade})` : ''}</span></span> },
    { key: 'employmentType', header: 'Type', cell: (row) => typeLabel(row.employmentType) },
    { key: 'positions', header: 'Posts', align: 'right', cell: (row) => `${row.hired}/${row.positions}` },
    { key: 'applicants', header: 'Applicants', align: 'right' },
    { key: 'closesOn', header: 'Closes', cell: (row) => formatDate(row.closesOn) },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
    { key: 'actions', header: '', cell: (row) => (
      <span className="flex justify-end gap-1" onClick={(event) => event.stopPropagation()}>
        <Button can="hr.recruitment.update" size="sm" variant="ghost" onClick={() => setEditing(row)}>Edit</Button>
        {row.status === 'draft' && <Button can="hr.recruitment.publish" size="sm" variant="soft" onClick={() => changeStatus(row, 'published')}>Publish</Button>}
        {row.status === 'published' && <Button size="sm" variant="ghost" onClick={() => changeStatus(row, 'closed')}>Close</Button>}
      </span>
    ) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Recruitment"
        actions={<><Button asChild variant="secondary"><Link to="/careers" target="_blank"><ExternalLink className="size-4" />Careers page</Link></Button><Button can="hr.recruitment.create" onClick={() => setEditing({})}><Plus className="size-4" />New vacancy</Button></>} />
      <TableCard>
        <DataTable caption="Vacancies" columns={columns} rows={rows} loading={vacancies.isLoading} error={vacancies.error} onRetry={vacancies.refetch} onRowClick={(row) => select(row.id)}
          empty={<EmptyState icon={BriefcaseBusiness} title="No vacancies yet" description="Create a vacancy to advertise a post on the careers page." />} />
      </TableCard>
      {selectedId && <Pipeline vacancyId={selectedId} />}
      <VacancyDrawer vacancy={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function Pipeline({ vacancyId }) {
  const pipeline = usePipeline(vacancyId);
  const [openId, setOpenId] = useState(null);
  if (pipeline.isLoading) return <Skeleton className="h-80 rounded-2xl" />;
  if (!pipeline.data) return null;
  const { vacancy, applications } = pipeline.data;
  const rejected = applications.filter((row) => row.stage === 'rejected');
  const open = applications.find((row) => row.id === openId);
  return (
    <Section title={`Pipeline · ${vacancy.title}`} description={`${plural(vacancy.applicants, 'applicant')} · ${vacancy.hired} of ${plural(vacancy.positions, 'post')} filled · closes ${formatDate(vacancy.closesOn)}`}
      action={rejected.length ? <Badge intent="danger">{rejected.length} rejected</Badge> : null} bodyClassName="p-4">
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        {STAGES.map((stage) => {
          const items = applications.filter((row) => row.stage === stage.key);
          return (
            <section key={stage.key} aria-label={stage.label} className="flex min-h-56 flex-col rounded-xl bg-ink-50 p-2">
              <header className="px-2 pb-2.5 pt-1.5">
                <div className="flex items-baseline justify-between gap-2"><h3 className="text-[13px] font-semibold text-ink-900">{stage.label}</h3><span className="text-[13px] font-semibold tabular-nums text-ink-500">{items.length}</span></div>
                <div className={cn('mt-2 h-0.5 rounded-full', stage.key === 'hired' ? 'bg-brand-700' : 'bg-brand-400')} aria-hidden="true" />
              </header>
              <ul className="flex-1 space-y-2">
                {items.map((row) => (
                  <li key={row.id}>
                    <button type="button" onClick={() => setOpenId(row.id)} className="block w-full rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-left shadow-xs transition hover:border-brand-300 focus-visible:shadow-focus focus-visible:outline-none">
                      <span className="flex items-center gap-2"><Avatar name={row.fullName} size="sm" /><span className="min-w-0 truncate text-[13px] font-medium text-ink-900">{row.fullName}</span></span>
                      <span className="mt-1.5 block truncate text-[12px] text-ink-500">{row.highestQualification}</span>
                      <span className="mt-1.5 flex items-center justify-between text-[11.5px] text-ink-500">
                        <span>{Number(row.experienceYears)} yr exp.</span>
                        {row.panelScore ? <span className="inline-flex items-center gap-1 font-medium text-ink-700"><Star className="size-3 text-gold-500" aria-hidden="true" />{Number(row.panelScore)}</span> : row.interviewAt && stage.key === 'interview' ? <span>{formatDate(row.interviewAt)}</span> : null}
                      </span>
                    </button>
                  </li>
                ))}
                {!items.length && <li className="px-2 py-6 text-center text-[12px] text-ink-400">None</li>}
              </ul>
            </section>
          );
        })}
      </div>
      <CandidateDrawer application={open} vacancy={vacancy} onClose={() => setOpenId(null)} />
    </Section>
  );
}

function CandidateDrawer({ application, vacancy, onClose }) {
  const [form, setForm] = useState({});
  const [rejecting, setRejecting] = useState(false);
  const [hiring, setHiring] = useState(false);
  const move = useHrMutation((body) => moveApplication(application.id, body));
  useEffect(() => { setForm({}); setRejecting(false); }, [application?.id]);
  if (!application) return <Drawer open={false} onOpenChange={onClose} title="Candidate" />;
  const next = NEXT[application.stage];
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const send = (body, done) => move.mutate({ ...body, version: application.version }, {
    onSuccess: () => { toast.success(done); setForm({}); setRejecting(false); }, onError: (error) => toast.error(error.message),
  });
  return (
    <Drawer open onOpenChange={(value) => !value && onClose()} title={application.fullName} size="preview" saved={move.isSuccess && move.submittedAt} formTitle="Candidate" formHint={application.referenceNo}
      description={`${vacancy.title} · in ${application.stage} for ${plural(application.daysInStage, 'day')}`}
      footer={({ requestClose }) => <Button variant="secondary" onClick={requestClose}>Close</Button>}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={application.fullName} size="lg" />
          <div className="space-y-1 text-sm">
            <p className="flex items-center gap-2 text-ink-700"><Mail className="size-4 text-ink-400" aria-hidden="true" />{application.email}</p>
            <p className="flex items-center gap-2 text-ink-700"><Phone className="size-4 text-ink-400" aria-hidden="true" />{application.phone}</p>
            <p className="flex items-center gap-2 text-ink-700"><GraduationCap className="size-4 text-ink-400" aria-hidden="true" />{application.highestQualification} · {Number(application.experienceYears)} years’ experience</p>
          </div>
          <span className="ml-auto"><StatusBadge status={application.stage} /></span>
        </div>
        {application.coverLetter && <blockquote className="rounded-xl bg-ink-50 px-4 py-3 text-[13.5px] leading-6 text-ink-700">{application.coverLetter}</blockquote>}
        <dl className="grid gap-4 sm:grid-cols-3 text-sm">
          <div><dt className="text-[12.5px] text-ink-500">Interview</dt><dd className="mt-0.5 font-medium text-ink-900">{application.interviewAt ? formatDateTime(application.interviewAt) : '—'}</dd></div>
          <div><dt className="text-[12.5px] text-ink-500">Panel score</dt><dd className="mt-0.5 font-medium text-ink-900">{application.panelScore ? `${Number(application.panelScore)} / 10` : '—'}</dd></div>
          <div><dt className="text-[12.5px] text-ink-500">Offer</dt><dd className="mt-0.5 font-medium text-ink-900">{application.offeredSalary ? `${rupees(application.offeredSalary)} · joins ${formatDate(application.offeredJoiningDate)}` : '—'}</dd></div>
        </dl>
        {application.rejectionReason && <p className="rounded-xl bg-danger-50 px-4 py-3 text-[13px] text-danger-700">Rejected: {application.rejectionReason}</p>}

        {next && !rejecting && (
          <div className="rounded-xl border border-ink-200 p-4">
            <p className="text-sm font-semibold text-ink-900">Move to {next}</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {next === 'interview' && <Field label="Interview date and time" required>{(field) => <Input id={field.id} type="datetime-local" value={form.interviewAt ?? ''} onChange={set('interviewAt')} />}</Field>}
              {next === 'selected' && <>
                <Field label="Selection board score (0–10)" required>{(field) => <Input id={field.id} inputMode="decimal" value={form.panelScore ?? ''} onChange={set('panelScore')} />}</Field>
                <Field label="Board remarks">{(field) => <Input id={field.id} value={form.panelRemarks ?? ''} onChange={set('panelRemarks')} />}</Field>
              </>}
              {next === 'offered' && <>
                <Field label="Offered monthly salary (PKR)" required>{(field) => <Input id={field.id} inputMode="numeric" value={form.offeredSalary ?? ''} onChange={set('offeredSalary')} />}</Field>
                <Field label="Joining date" required>{(field) => <Input id={field.id} type="date" value={form.offeredJoiningDate ?? ''} onChange={set('offeredJoiningDate')} />}</Field>
              </>}
            </div>
            <div className="mt-4 flex flex-wrap justify-between gap-2">
              <Button can="hr.recruitment.update" variant="ghost" onClick={() => setRejecting(true)}>Reject</Button>
              <Button can="hr.recruitment.update" loading={move.isPending} onClick={() => send({ stage: next, ...(next === 'interview' ? { interviewAt: form.interviewAt } : {}), ...(next === 'selected' ? { panelScore: form.panelScore, panelRemarks: form.panelRemarks || undefined } : {}), ...(next === 'offered' ? { offeredSalary: form.offeredSalary, offeredJoiningDate: form.offeredJoiningDate } : {}) }, `Moved to ${next}`)}>
                <CalendarClock className="size-4" />Move to {next}
              </Button>
            </div>
          </div>
        )}
        {rejecting && (
          <div className="rounded-xl border border-danger-200 p-4">
            <Field label="Reason for rejection" required helper="Recorded on the application">{(field) => <Textarea id={field.id} rows={2} value={form.reason ?? ''} onChange={set('reason')} />}</Field>
            <div className="mt-3 flex justify-end gap-2"><Button variant="secondary" onClick={() => setRejecting(false)}>Cancel</Button><Button variant="danger" loading={move.isPending} onClick={() => send({ stage: 'rejected', reason: form.reason }, 'Candidate rejected')}>Reject candidate</Button></div>
          </div>
        )}
        {application.stage === 'offered' && <OfferBox key={application.id} application={application} onHire={() => setHiring(true)} />}
        {application.stage === 'hired' && application.employeeId && <Button can="hr.employees.view" asChild variant="secondary"><Link to={`/admin/hr/employees/${application.employeeId}`}>Open employee record</Link></Button>}
      </div>
      <HireDialog application={application} open={hiring} onOpenChange={setHiring} />
    </Drawer>
  );
}

const inDays = (count) => { const date = new Date(); date.setDate(date.getDate() + count); return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); };
const OFFER_TEXT = {
  open: (row) => `Waiting for the answer until ${formatDate(row.offerReplyBy)}.`,
  accepted: (row) => `Accepted on ${formatDate(row.offerDecidedAt)}. Hire creates the employee record.`,
};

/** HR22: the private link a candidate answers. It is shown once; a new link closes the old one. */
function OfferBox({ application, onHire }) {
  const [replyBy, setReplyBy] = useState(() => { const week = inDays(7); const joining = String(application.offeredJoiningDate).slice(0, 10); return week < joining ? week : joining; });
  const [link, setLink] = useState('');
  const make = useHrMutation((body) => createOfferLink(application.id, body));
  const accepted = application.offerStatus === 'accepted';
  const create = () => make.mutate({ replyBy }, { onSuccess: ({ path }) => setLink(`${window.location.origin}${path}`), onError: (error) => toast.error(error.message) });
  const copy = async () => { try { await navigator.clipboard.writeText(link); toast.success('Copied'); } catch { toast.error('Copy did not work. Select the link instead.'); } };
  return (
    <div className="rounded-xl border border-ink-200 p-4">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-sm font-semibold text-ink-900">Offer</p><p className="mt-0.5 text-[13.5px] text-ink-600">{OFFER_TEXT[application.offerStatus]?.(application) ?? 'Send the candidate a private link to answer.'}</p></div>
        <Button can="hr.employees.create" variant={accepted ? 'primary' : 'secondary'} onClick={onHire}><UserPlus className="size-4" />Hire</Button>
      </div>
      {!accepted && !link && (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <Field label="Reply by" className="w-52">{(field) => <Input id={field.id} type="date" value={replyBy} onChange={(event) => setReplyBy(event.target.value)} />}</Field>
          <Button can="hr.recruitment.update" loading={make.isPending} disabled={!replyBy} onClick={create}><LinkIcon className="size-4" />{application.offerStatus === 'open' ? 'New link' : 'Create link'}</Button>
        </div>
      )}
      {link && (
        <div className="mt-4">
          <Field label="Link for the candidate" helper="Shown only once. Copy it now.">{(field) => <Input id={field.id} readOnly value={link} onFocus={(event) => event.target.select()} />}</Field>
          <Button className="mt-3" onClick={copy}><Copy className="size-4" />Copy link</Button>
        </div>
      )}
    </div>
  );
}

function HireDialog({ application, open, onOpenChange }) {
  const lookups = useHrLookups();
  const [form, setForm] = useState({ fatherName: '', dob: '', gender: '', payScaleId: '', payStage: '0' });
  const hire = useHrMutation((body) => hireCandidate(application.id, body));
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const submit = () => hire.mutate({ version: application.version, fatherName: form.fatherName, dob: form.dob, gender: form.gender, payScaleId: form.payScaleId ? Number(form.payScaleId) : null, payStage: Number(form.payStage || 0) }, {
    onSuccess: (employee) => { toast.success(`${employee.fullName} hired as ${employee.employeeNo}`, { description: 'The joining checklist is open in Onboarding.' }); onOpenChange(false); },
    onError: (error) => toast.error(error.message),
  });
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} title={`Hire ${application.fullName}`} description="The rest comes from the application."
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button loading={hire.isPending} disabled={!form.fatherName || !form.dob || !form.gender} onClick={submit}>Create employee</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Father’s name" required>{(field) => <Input id={field.id} value={form.fatherName} onChange={set('fatherName')} />}</Field>
        <Field label="Date of birth" required>{(field) => <Input id={field.id} type="date" aroundYear={new Date().getFullYear() - 35} value={form.dob} onChange={set('dob')} />}</Field>
        <Field label="Gender" required>{(field) => <Select id={field.id} value={form.gender} onChange={set('gender')}><option value="">Choose</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></Select>}</Field>
        <Field label="Pay scale">{(field) => <Select id={field.id} value={form.payScaleId} onChange={set('payScaleId')}><option value="">Not set</option>{(lookups.data?.payScales ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.code}</option>)}</Select>}</Field>
      </div>
    </ActionDialog>
  );
}

const EMPTY_VACANCY = { title: '', departmentId: '', designationId: '', employmentType: 'permanent', positions: '1', summary: '', description: '', requirements: '', closesOn: '' };

function VacancyDrawer({ vacancy, onClose }) {
  const lookups = useHrLookups();
  const [form, setForm] = useState(EMPTY_VACANCY);
  const save = useHrMutation(saveVacancy);
  useEffect(() => {
    if (!vacancy) return;
    setForm(vacancy.id ? { ...EMPTY_VACANCY, ...vacancy, departmentId: String(vacancy.departmentId ?? ''), designationId: String(vacancy.designationId), positions: String(vacancy.positions), summary: vacancy.summary ?? '', requirements: (vacancy.requirements ?? []).join('\n') } : EMPTY_VACANCY);
  }, [vacancy]);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const submit = (event) => {
    event.preventDefault();
    save.mutate({ id: vacancy?.id, title: form.title, departmentId: Number(form.departmentId), designationId: Number(form.designationId), employmentType: form.employmentType, positions: Number(form.positions), summary: form.summary || null, description: form.description, requirements: form.requirements.split('\n').map((line) => line.trim()).filter(Boolean), closesOn: form.closesOn }, {
      onSuccess: () => { toast.success(vacancy?.id ? 'Vacancy updated' : 'Vacancy saved as draft', { description: vacancy?.id ? undefined : 'Publish it to show it on the careers page.' }); onClose(); },
      onError: (error) => toast.error(error.message),
    });
  };
  return (
    <Drawer open={Boolean(vacancy)} onOpenChange={(value) => !value && onClose()} title={vacancy?.id ? 'Edit vacancy' : 'New vacancy'} description="The advertised post (the requisition). Applicants apply from the careers page." formTitle="Vacancy"
      footer={({ requestClose }) => <div className="flex gap-2"><Button variant="secondary" onClick={requestClose}>Cancel</Button><Button type="submit" form="vacancy-form" loading={save.isPending}>Save</Button></div>}>
      <form id="vacancy-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" required className="sm:col-span-2">{(field) => <Input id={field.id} value={form.title} onChange={set('title')} placeholder="Lecturer — Software Engineering" />}</Field>
        <Field label="Department" required>{(field) => <Select id={field.id} value={form.departmentId} onChange={set('departmentId')}><option value="">Choose</option>{(lookups.data?.departments ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.code} · {row.name}</option>)}</Select>}</Field>
        <Field label="Designation" required>{(field) => <Select id={field.id} value={form.designationId} onChange={set('designationId')}><option value="">Choose</option>{(lookups.data?.designations ?? []).map((row) => <option key={row.id} value={String(row.id)}>{row.title}{row.bpsGrade ? ` (${row.bpsGrade})` : ''}</option>)}</Select>}</Field>
        <Field label="Employment type" required>{(field) => <Select id={field.id} value={form.employmentType} onChange={set('employmentType')}>{['permanent', 'tenure_track', 'contract', 'visiting', 'daily_wage'].map((value) => <option key={value} value={value}>{typeLabel(value)}</option>)}</Select>}</Field>
        <Field label="Posts" required>{(field) => <Input id={field.id} inputMode="numeric" value={form.positions} onChange={set('positions')} />}</Field>
        <Field label="Closing date" required>{(field) => <Input id={field.id} type="date" value={form.closesOn} onChange={set('closesOn')} />}</Field>
        <Field label="Summary" helper="One line for the careers list">{(field) => <Input id={field.id} value={form.summary} onChange={set('summary')} />}</Field>
        <Field label="Description" required className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={4} value={form.description} onChange={set('description')} />}</Field>
        <Field label="Requirements" helper="One per line" className="sm:col-span-2">{(field) => <Textarea id={field.id} rows={4} value={form.requirements} onChange={set('requirements')} />}</Field>
      </form>
    </Drawer>
  );
}
