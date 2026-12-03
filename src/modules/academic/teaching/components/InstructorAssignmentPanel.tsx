import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Input, Select, Textarea } from '@/components/ui';
import { getApiErrorMessage } from '@/services/apiErrors';
import { assignSectionInstructor, listAcademicSections, searchFaculty, type InstructorRole } from '../api/teachingApi';

const roles: Array<{ value: InstructorRole; label: string }> = [
  { value: 'LEAD', label: 'Lead instructor' },
  { value: 'CO_INSTRUCTOR', label: 'Co-instructor' },
  { value: 'LAB_INSTRUCTOR', label: 'Lab instructor' },
  { value: 'TEACHING_ASSISTANT', label: 'Teaching assistant' },
];

export function InstructorAssignmentPanel() {
  const queryClient = useQueryClient();
  const [sectionSearch, setSectionSearch] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [role, setRole] = useState<InstructorRole>('LEAD');
  const [creditShare, setCreditShare] = useState('1');
  const [startDate, setStartDate] = useState('');
  const [contactHours, setContactHours] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const sectionsQuery = useQuery({
    queryKey: ['academic-sections', sectionSearch],
    queryFn: () => listAcademicSections(sectionSearch),
    retry: false,
  });
  const employeesQuery = useQuery({
    queryKey: ['teaching-faculty', employeeSearch],
    queryFn: () => searchFaculty(employeeSearch),
    enabled: employeeSearch.trim().length > 0,
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: () => assignSectionInstructor(Number(sectionId), {
      employeeId: Number(employeeId),
      role,
      creditShare: Number(creditShare),
      startDate,
      ...(contactHours ? { contactHoursPerWeek: Number(contactHours) } : {}),
      ...(overrideReason.trim() ? { overrideReason: overrideReason.trim() } : {}),
    }),
    onSuccess: async () => {
      setError('');
      setNotice('Instructor assignment saved.');
      await queryClient.invalidateQueries({ queryKey: ['section-instructors', sectionId] });
    },
    onError: (cause) => {
      setNotice('');
      setError(getApiErrorMessage(cause, 'Unable to assign this instructor. Review competency, workload and timetable overlap errors.'));
    },
  });
  const canSubmit = Boolean(sectionId && employeeId && startDate && Number(creditShare) > 0);

  return <section className="academic-card academic-card-content" aria-labelledby="instructor-assignment-title">
    <h2 id="instructor-assignment-title">Assign instructor to section</h2>
    <p className="academic-muted">Faculty choices are searched from active HR employees. Assignment validation and workload rules are enforced by the backend.</p>
    <form className="academic-resource-form" onSubmit={(event) => { event.preventDefault(); setError(''); setNotice(''); mutation.mutate(); }}>
      <label className="academic-field">
        <span>Search sections</span>
        <Input aria-label="Search sections" value={sectionSearch} onChange={(event) => { setSectionSearch(event.target.value); setSectionId(''); }} placeholder="Course or section code" />
      </label>
      <label className="academic-field">
        <span>Section</span>
        <Select aria-label="Section" value={sectionId} onChange={(event) => setSectionId(event.target.value)}>
          <option value="">Select section</option>
          {sectionsQuery.data?.items.map((section) => <option key={section.id} value={section.id}>{section.courseCode ? `${section.courseCode} · ` : ''}{section.sectionCode} ({section.status})</option>)}
        </Select>
      </label>
      <label className="academic-field">
        <span>Search active faculty</span>
        <Input aria-label="Search active faculty" value={employeeSearch} onChange={(event) => { setEmployeeSearch(event.target.value); setEmployeeId(''); }} placeholder="Name or employee number" />
      </label>
      <label className="academic-field">
        <span>HR employee</span>
        <Select aria-label="HR employee" value={employeeId} disabled={!employeeSearch.trim()} onChange={(event) => setEmployeeId(event.target.value)}>
          <option value="">Select employee</option>
          {employeesQuery.data?.items.map((employee) => <option key={employee.id} value={employee.id}>{employee.fullName}{employee.employeeNumber ? ` · ${employee.employeeNumber}` : ''}</option>)}
        </Select>
      </label>
      <label className="academic-field"><span>Role</span><Select aria-label="Instructor role" value={role} onChange={(event) => setRole(event.target.value as InstructorRole)}>{roles.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</Select></label>
      <label className="academic-field"><span>Credit share</span><Input aria-label="Credit share" type="number" min="0.01" step="0.01" value={creditShare} onChange={(event) => setCreditShare(event.target.value)} /></label>
      <label className="academic-field"><span>Assignment start date</span><Input aria-label="Assignment start date" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
      <label className="academic-field"><span>Contact hours per week (optional)</span><Input aria-label="Contact hours per week" type="number" min="0" step="0.5" value={contactHours} onChange={(event) => setContactHours(event.target.value)} /></label>
      <label className="academic-field"><span>Override reason (optional)</span><Textarea aria-label="Override reason" value={overrideReason} onChange={(event) => setOverrideReason(event.target.value)} /></label>
      {sectionsQuery.isError && <p role="alert">{getApiErrorMessage(sectionsQuery.error, 'Unable to load sections.')}</p>}
      {sectionsQuery.data?.items.length === 0 && !sectionsQuery.isPending && <p>No matching sections found.</p>}
      {employeesQuery.isError && <p role="alert">{getApiErrorMessage(employeesQuery.error, 'Unable to search active faculty.')}</p>}
      {employeeSearch.trim() && employeesQuery.data?.items.length === 0 && !employeesQuery.isPending && <p>No active faculty matched the search.</p>}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <Button type="submit" disabled={!canSubmit || mutation.isPending}>{mutation.isPending ? 'Saving assignment…' : 'Save assignment'}</Button>
    </form>
  </section>;
}
