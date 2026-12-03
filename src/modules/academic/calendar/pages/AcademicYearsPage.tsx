import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { ApiError } from '@/shared/api/errors';
import {
  createAcademicYear,
  listAcademicYears,
  setCurrentAcademicYear,
  updateAcademicYear,
  type AcademicYear,
  type AcademicYearInput,
} from '../api/calendarApi';

const initialForm = (): AcademicYearInput => ({ name: '', startDate: '', endDate: '', notes: '' });

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) return 'You do not have permission to manage academic years.';
  if (error instanceof ApiError) return error.apiMessage;
  return error instanceof Error ? error.message : 'The request could not be completed.';
}

export function AcademicYearsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<AcademicYearInput | null>(null);
  const [editing, setEditing] = useState<AcademicYear | null>(null);
  const [error, setError] = useState<unknown>(null);
  const yearsQuery = useQuery({ queryKey: ['academic-years'], queryFn: listAcademicYears });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['academic-years'] });
  const saveMutation = useMutation({
    mutationFn: () => {
      if (!form) throw new Error('Enter academic year details before saving.');
      return editing ? updateAcademicYear(editing.id, form) : createAcademicYear(form);
    },
    onSuccess: async () => { setError(null); setForm(null); setEditing(null); await refresh(); },
    onError: setError,
  });
  const currentMutation = useMutation({
    mutationFn: setCurrentAcademicYear,
    onSuccess: async () => { setError(null); await refresh(); },
    onError: setError,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || !form.name.trim() || !form.startDate || !form.endDate) {
      setError(new Error('Year name, start date, and end date are required.'));
      return;
    }
    if (form.startDate >= form.endDate) {
      setError(new Error('Start date must be before end date.'));
      return;
    }
    saveMutation.mutate();
  }

  function beginEdit(year: AcademicYear) {
    setEditing(year);
    setForm({ name: year.name, startDate: year.startDate.slice(0, 10), endDate: year.endDate.slice(0, 10), notes: year.notes });
    setError(null);
  }

  const fieldErrors = error instanceof ApiError ? error.fieldErrors : {};
  const years = yearsQuery.data?.items ?? [];

  return (
    <main className="space-y-5">
      <PageHeader title="Academic Years" subtitle="Manage year ranges and set the single current academic year." />
      {error !== null && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{errorMessage(error)}</p>}
      {yearsQuery.isPending && <p role="status">Loading academic years…</p>}
      {yearsQuery.isError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{errorMessage(yearsQuery.error)}</p>}
      {!yearsQuery.isPending && !yearsQuery.isError && years.length === 0 && <p className="rounded-lg border bg-white p-5 text-sm text-slate-600">No academic years have been configured.</p>}

      <section className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50"><tr>{['Academic year', 'Start', 'End', 'Terms', 'Status', 'Actions'].map((label) => <th className="px-4 py-3 font-semibold" key={label}>{label}</th>)}</tr></thead>
          <tbody>
            {years.map((year) => <tr className="border-b last:border-0" key={year.id}>
              <td className="px-4 py-3 font-medium">{year.name}{year.isCurrent && <Badge className="ml-2" variant="success">Current</Badge>}</td>
              <td className="px-4 py-3">{year.startDate.slice(0, 10)}</td>
              <td className="px-4 py-3">{year.endDate.slice(0, 10)}</td>
              <td className="px-4 py-3">{year.termCount}</td>
              <td className="px-4 py-3 capitalize">{year.status}</td>
              <td className="px-4 py-3"><div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => beginEdit(year)}>Edit</Button>
                {!year.isCurrent && year.status !== 'closed' && <Button size="sm" disabled={currentMutation.isPending} onClick={() => currentMutation.mutate(year.id)}>Set as current</Button>}
              </div></td>
            </tr>)}
          </tbody>
        </table>
      </section>

      <section className="rounded-xl border bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-2"><h2 className="font-semibold">{editing ? `Edit ${editing.name}` : 'Add academic year'}</h2><Button type="button" variant="outline" onClick={() => { setForm(form ? null : initialForm()); setEditing(null); setError(null); }}>{form ? 'Cancel' : 'New academic year'}</Button></div>
        {form && <form className="grid gap-3 md:grid-cols-4" onSubmit={submit}>
          <label className="text-sm">Year name<Input required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />{fieldErrors.name?.map((message) => <span className="mt-1 block text-xs text-rose-700" key={message}>{message}</span>)}</label>
          <label className="text-sm">Start date<Input required type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} />{fieldErrors.startDate?.map((message) => <span className="mt-1 block text-xs text-rose-700" key={message}>{message}</span>)}</label>
          <label className="text-sm">End date<Input required type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} />{fieldErrors.endDate?.map((message) => <span className="mt-1 block text-xs text-rose-700" key={message}>{message}</span>)}</label>
          <Button className="self-end" type="submit" disabled={saveMutation.isPending || currentMutation.isPending}>{saveMutation.isPending ? 'Saving…' : editing ? 'Save changes' : 'Create year'}</Button>
          <p className="text-xs text-slate-500 md:col-span-4">The current year is selected with “Set as current”; it is not a freely editable status.</p>
        </form>}
      </section>
    </main>
  );
}
