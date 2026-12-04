import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AssessmentResultsWorkspace } from '../AssessmentResultsWorkspace';

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});
const term = { id: 8, name: 'Spring 2027', isCurrent: true, sequence: 1, academicYearId: 1, startDate: '2027-01-01', endDate: '2027-05-01', registrationStart: null, registrationEnd: null, addDropEnd: null, withdrawalDeadline: null, examStart: null, examEnd: null, resultPublishDate: null, status: 'GRADING', notes: null, offeringCount: 0 };

function renderWorkspace(mode: 'marks' | 'approval' | 'transcripts' = 'marks') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><AssessmentResultsWorkspace mode={mode} /></QueryClientProvider>);
}

function pathOf(input: RequestInfo | URL) {
  return new URL(String(input)).pathname;
}

describe('assessment results workspace', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('updates the displayed weight total live and blocks compilation unless saved weights total 100', async () => {
    fetchMock.mockImplementation(async (input) => {
      const path = pathOf(input);
      if (path.endsWith('/admin/academic/terms')) return json({ success: true, data: [term] });
      if (path.endsWith('/admin/academic/sections')) return json({ success: true, data: [{ id: 17, sectionCode: 'A', courseCode: 'CS1', semesterId: 8 }] });
      if (path.endsWith('/sections/17/assessment-components')) return json({ success: true, data: [
        { id: 1, component_type: 'QUIZ', title: 'Quiz', weight_percent: 40, max_marks: 20 },
        { id: 2, component_type: 'FINAL', title: 'Final', weight_percent: 40, max_marks: 100 },
      ] });
      return json({ success: true, data: [] });
    });
    renderWorkspace();
    await screen.findByRole('option', { name: /Spring 2027/ });
    const termSelect = await screen.findByRole('combobox', { name: 'Assessment term' });
    fireEvent.change(termSelect, { target: { value: '8' } });
    await waitFor(() => expect((termSelect as HTMLSelectElement).value).toBe('8'));
    await screen.findByRole('option', { name: /CS1/ });
    const sectionSelect = await screen.findByRole('combobox', { name: 'Assessment section' });
    fireEvent.change(sectionSelect, { target: { value: '17' } });
    await waitFor(() => expect((sectionSelect as HTMLSelectElement).value).toBe('17'));
    await waitFor(() => expect(fetchMock.mock.calls.some(([input]) => pathOf(input).endsWith('/sections/17/assessment-components'))).toBe(true));
    await screen.findByLabelText('Quiz weight');
    expect(screen.getByLabelText('Running weight total').textContent).toBe('80%');
    expect(screen.getByRole('button', { name: 'Compile draft results' })).toHaveProperty('disabled', true);
    fireEvent.change(screen.getByLabelText('Quiz weight'), { target: { value: '60' } });
    expect(screen.getByLabelText('Running weight total').textContent).toBe('100%');
    expect(screen.getByRole('button', { name: 'Compile draft results' })).toHaveProperty('disabled', false);
    expect(fetchMock.mock.calls.some(([input]) => pathOf(input).endsWith('/results/compute'))).toBe(false);
  });

  it('runs CSV validation without saving, then confirms a clean dry-run report', async () => {
    const uploads: Array<{ dryRun: string | null; bodyHasFile: boolean }> = [];
    fetchMock.mockImplementation(async (input, init) => {
      const path = pathOf(input);
      if (path.endsWith('/admin/academic/terms')) return json({ success: true, data: [term] });
      if (path.endsWith('/admin/academic/sections')) return json({ success: true, data: [{ id: 17, sectionCode: 'A', courseCode: 'CS1', semesterId: 8 }] });
      if (path.endsWith('/sections/17/assessment-components')) return json({ success: true, data: [{ id: 55, title: 'Final', weight_percent: 100, max_marks: 100 }] });
      if (path.endsWith('/assessment-components/55/marks/import')) {
        const url = new URL(String(input));
        uploads.push({ dryRun: url.searchParams.get('dryRun'), bodyHasFile: init?.body instanceof FormData && Boolean((init.body as FormData).get('file')) });
        const dryRun = url.searchParams.get('dryRun') === 'true';
        return json({ success: true, data: dryRun
          ? { totalRows: 2, validRows: 1, savedRows: 0, dryRun: true, errors: [{ rowNumber: 3, identifier: 'NOPE', message: 'Unknown student identifier' }] }
          : { totalRows: 1, validRows: 1, savedRows: 1, dryRun: false, errors: [] } });
      }
      return json({ success: true, data: [] });
    });
    renderWorkspace();
    await screen.findByRole('option', { name: /Spring 2027/ });
    const termSelect = await screen.findByRole('combobox', { name: 'Assessment term' });
    fireEvent.change(termSelect, { target: { value: '8' } });
    await waitFor(() => expect((termSelect as HTMLSelectElement).value).toBe('8'));
    await screen.findByRole('option', { name: /CS1/ });
    const sectionSelect = await screen.findByRole('combobox', { name: 'Assessment section' });
    fireEvent.change(sectionSelect, { target: { value: '17' } });
    await waitFor(() => expect((sectionSelect as HTMLSelectElement).value).toBe('17'));
    await waitFor(() => expect(fetchMock.mock.calls.some(([input]) => pathOf(input).endsWith('/sections/17/assessment-components'))).toBe(true));
    await screen.findByLabelText('Final weight');
    const importComponent = screen.getByRole('combobox', { name: 'Import component' });
    expect((importComponent as HTMLSelectElement).options[1]?.textContent).toBe('Final');
    fireEvent.change(importComponent, { target: { value: '55' } });
    const file = new File(['student_number,marks\nS-1,70\nNOPE,999'], 'marks.csv', { type: 'text/csv' });
    fireEvent.change(screen.getByLabelText('Marks CSV file'), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: 'Dry run' }));
    expect(await screen.findByText('Unknown student identifier')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Confirm import' })).toHaveProperty('disabled', true);
    expect(uploads).toEqual([{ dryRun: 'true', bodyHasFile: true }]);

    fetchMock.mockImplementation(async (input, init) => {
      const path = pathOf(input);
      if (path.endsWith('/assessment-components/55/marks/import')) {
        const url = new URL(String(input));
        uploads.push({ dryRun: url.searchParams.get('dryRun'), bodyHasFile: init?.body instanceof FormData && Boolean((init.body as FormData).get('file')) });
        const dryRun = url.searchParams.get('dryRun') === 'true';
        return json({ success: true, data: { totalRows: 1, validRows: 1, savedRows: dryRun ? 0 : 1, dryRun, errors: [] } });
      }
      if (path.endsWith('/admin/academic/terms')) return json({ success: true, data: [term] });
      if (path.endsWith('/admin/academic/sections')) return json({ success: true, data: [{ id: 17, sectionCode: 'A', courseCode: 'CS1', semesterId: 8 }] });
      if (path.endsWith('/sections/17/assessment-components')) return json({ success: true, data: [{ id: 55, title: 'Final', weight_percent: 100, max_marks: 100 }] });
      return json({ success: true, data: [] });
    });
    // The test confirms the clean-report flow in a fresh component so validation and save calls stay distinct.
    cleanup();
    renderWorkspace();
    await screen.findByRole('option', { name: /Spring 2027/ });
    const cleanTermSelect = await screen.findByRole('combobox', { name: 'Assessment term' });
    fireEvent.change(cleanTermSelect, { target: { value: '8' } });
    await waitFor(() => expect((cleanTermSelect as HTMLSelectElement).value).toBe('8'));
    await screen.findByRole('option', { name: /CS1/ });
    const cleanSectionSelect = await screen.findByRole('combobox', { name: 'Assessment section' });
    fireEvent.change(cleanSectionSelect, { target: { value: '17' } });
    await waitFor(() => expect((cleanSectionSelect as HTMLSelectElement).value).toBe('17'));
    await screen.findByLabelText('Final weight');
    const cleanImportComponent = screen.getByRole('combobox', { name: 'Import component' });
    expect((cleanImportComponent as HTMLSelectElement).options[1]?.textContent).toBe('Final');
    fireEvent.change(cleanImportComponent, { target: { value: '55' } });
    fireEvent.change(screen.getByLabelText('Marks CSV file'), { target: { files: [file] } });
    fireEvent.click(screen.getByRole('button', { name: 'Dry run' }));
    await screen.findByText('Rows: 1 · valid: 1 · saved: 0');
    fireEvent.click(screen.getByRole('button', { name: 'Confirm import' }));
    await waitFor(() => expect(uploads.slice(-2).map((upload) => upload.dryRun)).toEqual(['true', 'false']));
    expect(uploads.slice(-2).every((upload) => upload.bodyHasFile)).toBe(true);
    await screen.findByText('Rows: 1 · valid: 1 · saved: 1');
  });

  it('keeps marks editing, CSV import, and compilation closed outside the GRADING term', async () => {
    fetchMock.mockImplementation(async (input) => {
      const path = pathOf(input);
      if (path.endsWith('/admin/academic/terms')) return json({ success: true, data: [{ ...term, status: 'EXAMS' }] });
      if (path.endsWith('/admin/academic/sections')) return json({ success: true, data: [{ id: 17, sectionCode: 'A', courseCode: 'CS1', semesterId: 8 }] });
      if (path.endsWith('/sections/17/assessment-components')) return json({ success: true, data: [{ id: 55, title: 'Final', weight_percent: 100, max_marks: 100 }] });
      return json({ success: true, data: [] });
    });
    renderWorkspace();
    await screen.findByRole('option', { name: /Spring 2027/ });
    const termSelect = screen.getByRole('combobox', { name: 'Assessment term' });
    fireEvent.change(termSelect, { target: { value: '8' } });
    await waitFor(() => expect((termSelect as HTMLSelectElement).value).toBe('8'));
    await screen.findByRole('option', { name: /CS1/ });
    const sectionSelect = screen.getByRole('combobox', { name: 'Assessment section' });
    fireEvent.change(sectionSelect, { target: { value: '17' } });
    await waitFor(() => expect((sectionSelect as HTMLSelectElement).value).toBe('17'));
    await screen.findByLabelText('Final weight');
    expect(await screen.findByText(/selected term is not in GRADING status/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Compile draft results' }).hasAttribute('disabled')).toBe(true);
    const importSelect = screen.getByRole('combobox', { name: 'Import component' });
    fireEvent.change(importSelect, { target: { value: '55' } });
    fireEvent.change(screen.getByLabelText('Marks CSV file'), {
      target: { files: [new File(['student_number,marks\nS-1,70'], 'marks.csv', { type: 'text/csv' })] },
    });
    expect(screen.getByRole('button', { name: 'Dry run' }).hasAttribute('disabled')).toBe(true);
    expect(fetchMock.mock.calls.some(([input]) => pathOf(input).endsWith('/marks/import'))).toBe(false);
  });

  it('shows submitted result lock state and disables the corresponding mark input', async () => {
    fetchMock.mockImplementation(async (input) => {
      const path = pathOf(input);
      if (path.endsWith('/admin/academic/terms')) return json({ success: true, data: [term] });
      if (path.endsWith('/admin/academic/sections')) return json({ success: true, data: [{ id: 17, sectionCode: 'A', courseCode: 'CS1', semesterId: 8 }] });
      if (path.endsWith('/sections/17/assessment-components')) return json({ success: true, data: [{ id: 55, title: 'Final', weight_percent: 100, max_marks: 100 }] });
      if (path.endsWith('/sections/17/roster')) return json({ success: true, data: [{
        registrationId: 31, studentUserId: 42, studentName: 'Ada Student',
        resultStatus: 'SUBMITTED', marks: [{ componentId: 55, marks: 76 }],
      }] });
      if (path.endsWith('/sections/17/results')) return json({ success: true, data: [{ id: 91, registrationId: 31, status: 'SUBMITTED' }] });
      return json({ success: true, data: [] });
    });
    renderWorkspace();
    await screen.findByRole('option', { name: /Spring 2027/ });
    const termSelect = screen.getByRole('combobox', { name: 'Assessment term' });
    fireEvent.change(termSelect, { target: { value: '8' } });
    await waitFor(() => expect((termSelect as HTMLSelectElement).value).toBe('8'));
    await screen.findByRole('option', { name: /CS1/ });
    const sectionSelect = screen.getByRole('combobox', { name: 'Assessment section' });
    fireEvent.change(sectionSelect, { target: { value: '17' } });
    await waitFor(() => expect((sectionSelect as HTMLSelectElement).value).toBe('17'));
    expect(await screen.findByText('Locked · SUBMITTED')).toBeTruthy();
    const markInput = screen.getByLabelText('Ada Student Final marks') as HTMLInputElement;
    expect(markInput.value).toBe('76');
    expect(markInput.disabled).toBe(true);
    expect(fetchMock.mock.calls.some(([input]) => pathOf(input).endsWith('/sections/17/results'))).toBe(true);
  });

  it('shows the backend approver separation error without hiding attribution', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const path = pathOf(input);
      if (path.endsWith('/sections/17/results') && init?.method !== 'POST') return json({ success: true, data: [{ id: 91, status: 'SUBMITTED', compiledBy: 7, submittedBy: 7 }] });
      if (path.endsWith('/result-amendments')) return json({ success: true, data: [] });
      if (path.endsWith('/results/91/transition')) return json({ success: false, message: 'The result approver must differ from the submitter' }, 409);
      return json({ success: true, data: [] });
    });
    renderWorkspace('approval');
    fireEvent.change(screen.getByLabelText('Approval section ID'), { target: { value: '17' } });
    await screen.findByText('91');
    expect(screen.getAllByText('7', { exact: true })).toHaveLength(2);
    expect(screen.getByText('SUBMITTED')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect((await screen.findByRole('status')).textContent).toContain('The result approver must differ from the submitter');
  });

  it('loads audit blockers and eligible state, and downloads the backend PDF blob', async () => {
    const createObjectURL = vi.fn((_blob: Blob) => 'blob:transcript');
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const originalCreateObjectURL = URL.createObjectURL;
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    fetchMock.mockImplementation(async (input) => {
      const path = pathOf(input);
      if (path.endsWith('/academic/students/10/transcript')) return json({ success: true, data: { terms: [] } });
      if (path.endsWith('/academic/students/10/degree-audit')) return json({ success: true, data: { eligible: false, currentCgpa: 2.1, requiredCredits: 120, totalCreditsEarned: 90, missingCoreCourses: [{ courseId: 1, code: 'CS401', name: 'Capstone' }], unmetPrerequisites: [{ courseId: 2, courseCode: 'CS402', prerequisiteCourseCode: 'CS301', reason: 'Prerequisite course has not been passed' }] } });
      if (path.endsWith('/academic/students/11/transcript')) return json({ success: true, data: { terms: [] } });
      if (path.endsWith('/academic/students/11/degree-audit')) return json({ success: true, data: { eligible: true, currentCgpa: 3.2, requiredCredits: 120, totalCreditsEarned: 120, missingCoreCourses: [], unmetPrerequisites: [] } });
      if (path.endsWith('/transcript/pdf')) return new Response(new Blob(['%PDF'], { type: 'application/pdf' }), { status: 200, headers: { 'Content-Type': 'application/pdf' } });
      return json({ success: true, data: [] });
    });
    renderWorkspace('transcripts');
    fireEvent.change(screen.getByLabelText('Transcript student ID'), { target: { value: '10' } });
    expect(await screen.findByText('CS401 — Capstone')).toBeTruthy();
    expect(await screen.findByText(/CS402 requires CS301/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Transcript student ID'), { target: { value: '11' } });
    expect(await screen.findByText('No missing core courses or unmet prerequisites.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Download PDF' }));
    await waitFor(() => expect(createObjectURL).toHaveBeenCalledOnce());
    expect(createObjectURL.mock.calls[0][0]).toBeInstanceOf(Blob);
    expect((createObjectURL.mock.calls[0][0] as Blob).type).toBe('application/pdf');
    expect(click).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls.some(([input]) => pathOf(input).endsWith('/admin/students/11/academic/transcript/pdf'))).toBe(true);
    click.mockRestore();
    if (originalCreateObjectURL) Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: originalCreateObjectURL });
    else Reflect.deleteProperty(URL, 'createObjectURL');
  });
});
