import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, BadgeCheck, CreditCard, KeyRound, Lock, Pencil, Printer, RefreshCcw, ShieldAlert, Unlock } from 'lucide-react';
import { issueCard, releaseHold } from '@/features/students/api';
import { useStudent, useStudentMutation } from '@/features/students/queries';
import { ActionDialog, Section, StandingBadge, Tile } from '@/features/students/components/StudentUi';
import { EditableStudentPhoto } from '@/features/students/components/StudentPhoto';
import { EditStudentDrawer, HoldDialog, StandingDialog, StatusDialog } from '@/features/students/components/StudentActions';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, DescriptionList, EmptyState, ErrorState, Select, Skeleton, StatusBadge, Tabs } from '@/shared/ui';
import { DataTable } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatDateTime, formatMoney, humanize, plural } from '@/shared/lib/format';

/** A-402 Student 360 — docs/13 §8.0 ST17: reads every owning module, copies nothing. */
export default function StudentDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { data: me } = useMe();
  const query = useStudent(id);
  const [open, setOpen] = useState(null);
  const [cardReason, setCardReason] = useState('lost');
  const card = useStudentMutation(issueCard);
  const release = useStudentMutation(releaseHold);
  const s = query.data;
  useDocumentTitle(s ? s.fullName : 'Student');
  if (query.isLoading) return <div className="space-y-4"><Skeleton className="h-24" /><Skeleton className="h-64" /></div>;
  if (query.error) return <ErrorState error={query.error} onRetry={query.refetch} />;
  const can = (code) => hasPermission(me, code);
  const activeHolds = s.holds.filter((hold) => !hold.releasedAt);
  const liveCard = s.cards.find((item) => item.status === 'issued');
  const initialPassword = location.state?.initialPassword;

  return (
    <div>
      <Link to="/admin/students" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-500 hover:text-ink-900"><ArrowLeft className="size-4" />Students</Link>
      {initialPassword && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-gold-300 bg-gold-100 px-4 py-3 text-[13px] text-ink-800">
          <KeyRound className="size-4 text-gold-700" aria-hidden="true" />
          <span>Portal account created. Username <span className="font-mono font-semibold">{location.state.username}</span>, one-time password <span className="font-mono font-semibold">{initialPassword}</span> — give it to the student; they must change it at first sign-in. It is not shown again.</span>
          <Button size="sm" variant="secondary" onClick={() => navigator.clipboard.writeText(initialPassword).then(() => toast.success('Copied'))}>Copy</Button>
        </div>
      )}
      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <EditableStudentPhoto student={s} canEdit={can('students.students.update')} />
          <div>
            <h1 className="font-display text-2xl font-semibold text-ink-900">{s.fullName}</h1>
            <p className="mt-0.5 text-[13px] text-ink-500"><span className="font-mono">{s.registrationNo}</span> · {s.programCode} · {s.batchCode ?? 'No batch'}{s.sectionCode ? ` · ${s.sectionCode}` : ''} · Semester {s.currentSemester || '—'}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={s.status} /><StandingBadge standing={s.academicStanding} />
              <Badge intent="neutral">{humanize(s.admissionSource)}</Badge>
              {activeHolds.map((hold) => <Badge key={hold.id} intent="danger"><Lock className="size-3" aria-hidden="true" />{humanize(hold.holdType.toLowerCase())} hold</Badge>)}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {can('students.students.update') && <Button variant="secondary" onClick={() => setOpen('edit')}><Pencil className="size-4" />Edit</Button>}
          {can('students.students.update') && <Button variant="secondary" onClick={() => setOpen('status')}><RefreshCcw className="size-4" />Change status</Button>}
          {can('students.standing.update') && ['probation', 'dismissal_recommended'].includes(s.academicStanding) && <Button variant="secondary" onClick={() => setOpen('standing')}><ShieldAlert className="size-4" />Decide standing</Button>}
          {can('students.holds.create') && <Button variant="secondary" onClick={() => setOpen('hold')}><Lock className="size-4" />Place hold</Button>}
          {can('students.id-cards.create') && s.status === 'active' && (liveCard
            ? <Button variant="secondary" onClick={() => setOpen('reissue')}><CreditCard className="size-4" />Reissue card</Button>
            : <Button loading={card.isPending} onClick={() => card.mutate({ id: s.id }, { onSuccess: (result) => toast.success(`Card ${result.cardNo} issued`), onError: (error) => toast.error(error.message) })}><CreditCard className="size-4" />Issue ID card</Button>)}
          {liveCard && <Button variant="ghost" asChild><Link to={`/print/id-card/${s.id}`} target="_blank"><Printer className="size-4" />Print card</Link></Button>}
        </div>
      </header>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="CGPA" value={Number(s.cgpa).toFixed(2)} foot={`${s.earnedCredits} credits earned`} icon={BadgeCheck} />
        <Tile label="Semester" value={s.currentSemester || '—'} foot={`of ${s.totalSemesters} · ${s.frozenTerms} frozen`} />
        <Tile label="Outstanding fees" value={s.finance ? formatMoney(s.finance.outstanding) : '—'} foot={s.finance ? `${plural(s.finance.openVouchers, 'open voucher')}` : 'No finance account yet'} tone={s.finance?.overdue > 0 ? 'warn' : 'default'} />
        <Tile label="Active holds" value={activeHolds.length} foot={activeHolds.map((hold) => hold.holdType).join(', ') || 'None'} icon={Lock} tone={activeHolds.length ? 'warn' : 'default'} />
      </div>

      <Tabs className="mt-6" label="Student record" tabs={[
        { value: 'overview', label: 'Overview', content: <Overview s={s} /> },
        { value: 'academic', label: 'Academic', count: s.terms.length, content: <Academic s={s} /> },
        { value: 'attendance', label: 'Attendance', content: <Attendance s={s} /> },
        { value: 'finance', label: 'Finance', content: <Finance s={s} /> },
        { value: 'requests', label: 'Requests & discipline', count: s.requests.length + s.transfers.length + s.discipline.length, content: <Requests s={s} /> },
        { value: 'history', label: 'History', content: <History s={s} canRelease={can('students.holds.update')} release={(hold) => release.mutate({ id: hold.id }, { onSuccess: () => toast.success('Hold released'), onError: (error) => toast.error(error.message) })} /> },
      ]} />

      <EditStudentDrawer student={s} open={open === 'edit'} onOpenChange={(value) => setOpen(value ? 'edit' : null)} />
      <StatusDialog student={s} open={open === 'status'} onOpenChange={(value) => setOpen(value ? 'status' : null)} />
      <HoldDialog student={s} open={open === 'hold'} onOpenChange={(value) => setOpen(value ? 'hold' : null)} />
      <StandingDialog student={s} open={open === 'standing'} onOpenChange={(value) => setOpen(value ? 'standing' : null)} />
      <ActionDialog open={open === 'reissue'} onOpenChange={(value) => !value && setOpen(null)} title="Reissue ID card" description={`Card ${liveCard?.cardNo} will be marked and a duplicate-card fee raised in Finance.`}
        footer={<><Button variant="secondary" onClick={() => setOpen(null)}>Cancel</Button><Button loading={card.isPending} onClick={() => card.mutate({ id: s.id, reason: cardReason }, { onSuccess: (result) => { toast.success(`Card ${result.cardNo} issued`); setOpen(null); }, onError: (error) => toast.error(error.message) })}>Reissue</Button></>}>
        <Select aria-label="Reason" value={cardReason} onChange={(event) => setCardReason(event.target.value)}><option value="lost">Lost</option><option value="damaged">Damaged</option></Select>
      </ActionDialog>
    </div>
  );
}

const address = (value) => (value && typeof value === 'object' ? value.current ?? Object.values(value).filter(Boolean).join(', ') : value);

function Overview({ s }) {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Section title="Personal and contact" className="lg:col-span-2" bodyClassName="p-5">
        <DescriptionList items={[
          { label: 'Father’s name', value: s.fatherName }, { label: 'CNIC / B-form', value: s.cnicMasked ?? '—' }, { label: 'Date of birth', value: formatDate(s.dob) },
          { label: 'Gender', value: humanize(s.gender) || '—' }, { label: 'Blood group', value: s.bloodGroup ?? '—' }, { label: 'Domicile', value: s.domicile ?? '—' },
          { label: 'Mobile', value: s.phone ?? '—' }, { label: 'Personal email', value: s.personalEmail ?? '—' }, { label: 'Portal username', value: <span className="font-mono">{s.username}</span> },
          { label: 'Address', value: address(s.address) ?? '—' }, { label: 'Intake', value: `${s.admissionTermCode} · ${s.admissionTermName}` },
          { label: 'Came from', value: s.application ? <Link className="text-brand-700 hover:underline" to={`/admin/admissions/applications/${s.application.id}`}>{s.application.applicationNo}</Link> : humanize(s.admissionSource) },
        ]} />
      </Section>
      <Section title="Guardians" bodyClassName="p-0 divide-y divide-ink-100">
        {s.guardians.length === 0 ? <p className="p-5 text-[13px] text-ink-500">No guardian on record.</p> : s.guardians.map((guardian) => (
          <div key={guardian.id} className="px-5 py-3 text-[13px]">
            <p className="font-semibold text-ink-900">{guardian.fullName} <span className="font-normal text-ink-500">· {humanize(guardian.relation)}</span></p>
            <p className="text-ink-600">{guardian.phone ?? 'No phone'}{guardian.occupation ? ` · ${guardian.occupation}` : ''}</p>
            <div className="mt-1 flex gap-1.5">{guardian.isPrimary && <Badge intent="brand">Primary</Badge>}{guardian.isEmergencyContact && <Badge intent="warning">Emergency</Badge>}</div>
          </div>
        ))}
      </Section>
    </div>
  );
}

function Academic({ s }) {
  return (
    <div className="space-y-5">
      {s.legacySummary && <p className="rounded-lg bg-ink-50 px-4 py-3 text-[13px] text-ink-700">Imported record: {plural(s.legacySummary.semestersCompleted, 'semester')} completed in the previous system, CGPA {Number(s.legacySummary.cgpa).toFixed(2)}, {s.legacySummary.earnedCredits} credits.</p>}
      {s.terms.length === 0 && <EmptyState title="No terms yet" description="Terms appear after term activation." />}
      {s.terms.map((term) => (
        <Section key={term.id} title={`${term.termCode} · ${term.termName}`} bodyClassName="p-0" description={term.status === 'frozen' ? 'Frozen — does not count as a semester' : `Semester ${term.semesterNo ?? '—'}`}
          action={<div className="flex items-center gap-2 text-[13px]">{term.sgpa !== null && term.sgpa !== undefined && <span>SGPA <b>{Number(term.sgpa).toFixed(2)}</b> · CGPA <b>{Number(term.cgpa).toFixed(2)}</b></span>}<StatusBadge status={term.status === 'activated' ? 'active' : term.status} label={humanize(term.status)} /></div>}>
          {term.courses.length === 0 ? <p className="px-5 py-4 text-[13px] text-ink-500">No courses registered.</p> : (
            <DataTable caption={`Courses ${term.termCode}`} rows={term.courses} columns={[
              { key: 'courseCode', header: 'Course', cell: (row) => <span><span className="font-mono text-[12.5px]">{row.courseCode}</span> {row.courseTitle}</span> },
              { key: 'sectionCode', header: 'Section' }, { key: 'credits', header: 'Cr', align: 'right' },
              { key: 'enrollmentType', header: 'Type', cell: (row) => humanize(row.enrollmentType) },
              { key: 'letterGrade', header: 'Grade', cell: (row) => row.letterGrade ?? '—' },
              { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status === 'registered' ? 'enrolled' : row.status} label={humanize(row.status)} /> },
            ]} />
          )}
        </Section>
      ))}
      <Section title="Academic standing history" bodyClassName="p-0">
        {s.standingHistory.length === 0 ? <p className="px-5 py-4 text-[13px] text-ink-500">No standing decisions yet — they follow published results.</p> : (
          <DataTable caption="Standing history" rows={s.standingHistory.map((row, index) => ({ ...row, id: index }))} columns={[
            { key: 'createdAt', header: 'When', cell: (row) => formatDate(row.createdAt) }, { key: 'termCode', header: 'Term', cell: (row) => row.termCode ?? '—' },
            { key: 'cgpa', header: 'CGPA', align: 'right', cell: (row) => (row.cgpa === null ? '—' : Number(row.cgpa).toFixed(2)) },
            { key: 'standing', header: 'Standing', cell: (row) => <StandingBadge standing={row.standing} /> },
            { key: 'note', header: 'Decided by', cell: (row) => <span className="text-[12.5px]">{row.source === 'registrar' ? `${row.decidedByName}: ${row.note}` : 'Results'}</span> },
          ]} />
        )}
      </Section>
    </div>
  );
}

function Attendance({ s }) {
  const rows = s.terms.flatMap((term) => term.courses.map((course) => ({ ...course, termCode: term.termCode })));
  return (
    <Section title="Attendance by course" description="75% is required to sit the final examination." bodyClassName="p-0">
      {rows.length === 0 ? <p className="px-5 py-4 text-[13px] text-ink-500">No courses yet.</p> : (
        <DataTable caption="Attendance" rows={rows} columns={[
          { key: 'termCode', header: 'Term' }, { key: 'courseCode', header: 'Course', cell: (row) => <span className="font-mono text-[12.5px]">{row.courseCode}</span> },
          { key: 'courseTitle', header: 'Title' },
          { key: 'attendancePercent', header: 'Attendance', align: 'right', cell: (row) => (row.attendancePercent === null ? <span className="text-ink-400">No classes marked</span> : <span className={row.attendancePercent < 75 ? 'font-semibold text-danger-700' : ''}>{row.attendancePercent}%</span>) },
        ]} />
      )}
    </Section>
  );
}

function Finance({ s }) {
  if (!s.finance) return <EmptyState title="No finance account" description="Vouchers appear once Finance bills the student." />;
  return (
    <Section title="Fee account" action={<Button variant="secondary" size="sm" asChild><Link to={`/admin/finance/accounts?studentId=${s.id}`}>Open in Finance</Link></Button>} bodyClassName="p-5">
      <DescriptionList columns={4} items={[{ label: 'Billed', value: formatMoney(s.finance.billed) }, { label: 'Received', value: formatMoney(s.finance.received) }, { label: 'Outstanding', value: formatMoney(s.finance.outstanding) }, { label: 'Overdue', value: formatMoney(s.finance.overdue) }]} />
    </Section>
  );
}

function Requests({ s }) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Section title="Status requests and transfers" bodyClassName="p-0 divide-y divide-ink-100">
        {[...s.requests.map((row) => ({ ...row, kind: humanize(row.requestType) + (row.termCode ? ` · ${row.termCode}` : '') })), ...s.transfers.map((row) => ({ ...row, kind: `Transfer ${row.fromProgramCode} → ${row.toProgramCode}` }))]
          .map((row) => <div key={`${row.kind}-${row.id}`} className="flex items-start justify-between gap-3 px-5 py-3 text-[13px]"><span><span className="font-semibold">{row.kind}</span><span className="block text-ink-500">{formatDate(row.createdAt)} · {row.reason}</span></span><StatusBadge status={row.status} /></div>)}
        {s.requests.length + s.transfers.length === 0 && <p className="px-5 py-4 text-[13px] text-ink-500">No requests.</p>}
      </Section>
      <Section title="Discipline, ID cards and clearance" bodyClassName="p-0 divide-y divide-ink-100">
        {s.discipline.map((row) => <div key={`d${row.id}`} className="flex justify-between px-5 py-3 text-[13px]"><span><span className="font-mono">{row.caseNo}</span> · {formatDate(row.incidentDate)}{row.penaltyType && ` · ${humanize(row.penaltyType)}`}</span><StatusBadge status={row.status} /></div>)}
        {s.cards.map((row) => <div key={`c${row.id}`} className="flex justify-between px-5 py-3 text-[13px]"><span>Card <span className="font-mono">{row.cardNo}</span> · {formatDate(row.issuedOn)}</span><StatusBadge status={row.status} /></div>)}
        {s.clearance.map((row) => <div key={`k${row.id}`} className="flex justify-between px-5 py-3 text-[13px]"><span>{humanize(row.purpose)} clearance · {formatDate(row.createdAt)}</span><StatusBadge status={row.status} /></div>)}
        {s.discipline.length + s.cards.length + s.clearance.length === 0 && <p className="px-5 py-4 text-[13px] text-ink-500">Nothing recorded.</p>}
      </Section>
    </div>
  );
}

function History({ s, canRelease, release }) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Section title="Status history" bodyClassName="p-0 divide-y divide-ink-100">
        {s.statusHistory.map((row, index) => <div key={index} className="px-5 py-3 text-[13px]"><p><span className="font-semibold">{row.fromStatus ? `${humanize(row.fromStatus)} → ` : ''}{humanize(row.toStatus)}</span> <span className="text-ink-500">· {formatDate(row.effectiveOn)}{row.approvedByName ? ` · ${row.approvedByName}` : ''}</span></p><p className="text-ink-600">{row.reason}</p></div>)}
      </Section>
      <Section title="Holds" bodyClassName="p-0 divide-y divide-ink-100">
        {s.holds.length === 0 && <p className="px-5 py-4 text-[13px] text-ink-500">No holds.</p>}
        {s.holds.map((hold) => (
          <div key={hold.id} className="flex items-start justify-between gap-3 px-5 py-3 text-[13px]">
            <span><span className="font-semibold">{humanize(hold.holdType.toLowerCase())}</span> <span className="text-ink-500">· blocks {hold.blocks.join(', ')}</span><span className="block text-ink-600">{hold.reason}</span><span className="block text-ink-500">{formatDateTime(hold.placedAt)}{hold.placedByName ? ` · ${hold.placedByName}` : ''}{hold.releasedAt ? ` · released ${formatDate(hold.releasedAt)}` : ''}</span></span>
            {!hold.releasedAt && canRelease && <Button size="sm" variant="secondary" onClick={() => release(hold)}><Unlock className="size-4" />Release</Button>}
          </div>
        ))}
      </Section>
    </div>
  );
}
