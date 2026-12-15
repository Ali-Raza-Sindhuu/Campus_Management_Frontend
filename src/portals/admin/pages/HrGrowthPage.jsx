import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { get, post } from '@/shared/api/httpClient';
import { Button, Field, Input, PageHeader, Select, StatusBadge, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

export default function HrGrowthPage() {
  useDocumentTitle('Growth & performance — Admin');
  const training = useLocation().pathname.endsWith('/training');
  const client = useQueryClient();
  const [cycle, setCycle] = useState({ code: '', name: '', year: new Date().getFullYear(), startsOn: '', endsOn: '' });
  const [review, setReview] = useState({
    cycleId: '',
    employeeId: '',
    reviewerEmployeeId: '',
    rating: 3,
    comments: '',
    outcome: '',
  });
  const [program, setProgram] = useState({
    code: '',
    name: '',
    provider: '',
    description: '',
    startsOn: '',
    endsOn: '',
    capacity: 30,
    budget: 0,
  });
  const [nomination, setNomination] = useState({ programId: '', employeeId: '', note: '' });
  const data = useQuery({
    queryKey: ['hr', 'growth'],
    queryFn: ({ signal }) => get('admin/hr/growth', undefined, signal).then((r) => r.data),
  });
  const refresh = () => client.invalidateQueries({ queryKey: ['hr', 'growth'] });
  const addCycle = useMutation({
    mutationFn: () => post('admin/hr/appraisal-cycles', { ...cycle, year: Number(cycle.year) }),
    onSuccess: () => {
      toast.success('Appraisal cycle created');
      refresh();
    },
  });
  const submitReview = useMutation({
    mutationFn: () =>
      post('admin/hr/appraisals', {
        ...review,
        cycleId: Number(review.cycleId),
        employeeId: Number(review.employeeId),
        reviewerEmployeeId: Number(review.reviewerEmployeeId),
        scores: [{ criterion: 'Overall performance', rating: Number(review.rating) }],
      }),
    onSuccess: () => {
      toast.success('Appraisal submitted');
      refresh();
    },
  });
  const approveReview = useMutation({
    mutationFn: ({ id, version }) => post(`admin/hr/appraisals/${id}/approve`, { version }),
    onSuccess: refresh,
  });
  const addProgram = useMutation({
    mutationFn: () =>
      post('admin/hr/training-programs', { ...program, capacity: Number(program.capacity), budget: Number(program.budget) }),
    onSuccess: () => {
      toast.success('Training programme created');
      refresh();
    },
  });
  const nominate = useMutation({
    mutationFn: () =>
      post('admin/hr/training-nominations', {
        ...nomination,
        programId: Number(nomination.programId),
        employeeId: Number(nomination.employeeId),
      }),
    onSuccess: () => {
      toast.success('Employee nominated');
      refresh();
    },
  });
  const changeNomination = useMutation({
    mutationFn: ({ id, status, version }) => post(`admin/hr/training-nominations/${id}/status`, { status, version }),
    onSuccess: refresh,
  });
  const people = data.data?.employees ?? [];
  return (
    <div className="space-y-5">
      <PageHeader
        title={training ? 'Training programmes' : 'Appraisals'}
        description={
          training
            ? 'Schedule staff development and manage employee nominations.'
            : 'Open appraisal cycles, submit employee ratings and approve reviews.'
        }
      />
      {data.isError && <p className="rounded-lg bg-danger-50 p-4 text-danger-800">{data.error.message}</p>}
      {!training ? (
        <>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Create appraisal cycle</h2>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              {[
                ['code', 'Cycle code', 'text'],
                ['name', 'Name', 'text'],
                ['year', 'Year', 'number'],
                ['startsOn', 'Starts', 'date'],
                ['endsOn', 'Ends', 'date'],
              ].map(([key, label, type]) => (
                <Field key={key} label={label}>
                  <Input type={type} value={cycle[key]} onChange={(e) => setCycle({ ...cycle, [key]: e.target.value })} />
                </Field>
              ))}
            </div>
            <Button className="mt-3" onClick={() => addCycle.mutate()}>
              Open cycle
            </Button>
          </section>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Submit appraisal</h2>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              <Field label="Cycle">
                <Select value={review.cycleId} onChange={(e) => setReview({ ...review, cycleId: e.target.value })}>
                  <option value="">Choose</option>
                  {(data.data?.cycles ?? [])
                    .filter((c) => c.status === 'open')
                    .map((c) => (
                      <option value={c.id} key={c.id}>
                        {c.code} · {c.name}
                      </option>
                    ))}
                </Select>
              </Field>
              <Field label="Employee">
                <Select value={review.employeeId} onChange={(e) => setReview({ ...review, employeeId: e.target.value })}>
                  <option value="">Choose</option>
                  {people.map((e) => (
                    <option value={e.id} key={e.id}>
                      {e.employeeNo} · {e.fullName}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Reviewer employee">
                <Select
                  value={review.reviewerEmployeeId}
                  onChange={(e) => setReview({ ...review, reviewerEmployeeId: e.target.value })}
                >
                  <option value="">Choose</option>
                  {people.map((e) => (
                    <option value={e.id} key={e.id}>
                      {e.employeeNo} · {e.fullName}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Overall rating · 1–5">
                <Input
                  type="number"
                  min="1"
                  max="5"
                  value={review.rating}
                  onChange={(e) => setReview({ ...review, rating: e.target.value })}
                />
              </Field>
              <Field label="Outcome">
                <Input value={review.outcome} onChange={(e) => setReview({ ...review, outcome: e.target.value })} />
              </Field>
              <Field label="Comments">
                <Textarea value={review.comments} onChange={(e) => setReview({ ...review, comments: e.target.value })} />
              </Field>
            </div>
            <Button
              className="mt-3"
              disabled={!review.cycleId || !review.employeeId || !review.reviewerEmployeeId}
              onClick={() => submitReview.mutate()}
            >
              Submit review
            </Button>
          </section>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="mb-3 font-semibold">Appraisal records</h2>
            {(data.data?.appraisals ?? []).map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-t py-3">
                <div>
                  <b>
                    {a.employeeNo} · {a.fullName}
                  </b>
                  <p className="text-sm text-ink-500">
                    {a.cycleName} · Reviewer {a.reviewerName} · Rating {a.totalRating}
                  </p>
                  <p className="text-sm">{a.outcome ?? a.comments}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={a.status} />
                  {a.status === 'submitted' && (
                    <Button size="sm" onClick={() => approveReview.mutate({ id: a.id, version: a.version })}>
                      Approve
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </section>
        </>
      ) : (
        <>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Create training programme</h2>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              {[
                ['code', 'Code', 'text'],
                ['name', 'Name', 'text'],
                ['provider', 'Provider', 'text'],
                ['startsOn', 'Starts', 'date'],
                ['endsOn', 'Ends', 'date'],
                ['capacity', 'Capacity', 'number'],
                ['budget', 'Budget', 'number'],
              ].map(([key, label, type]) => (
                <Field key={key} label={label}>
                  <Input type={type} value={program[key]} onChange={(e) => setProgram({ ...program, [key]: e.target.value })} />
                </Field>
              ))}
            </div>
            <Button className="mt-3" onClick={() => addProgram.mutate()}>
              Create programme
            </Button>
          </section>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Nominate an employee</h2>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              <Field label="Programme">
                <Select
                  value={nomination.programId}
                  onChange={(e) => setNomination({ ...nomination, programId: e.target.value })}
                >
                  <option value="">Choose</option>
                  {(data.data?.programs ?? [])
                    .filter((p) => p.status === 'open')
                    .map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.code} · {p.name}
                      </option>
                    ))}
                </Select>
              </Field>
              <Field label="Employee">
                <Select
                  value={nomination.employeeId}
                  onChange={(e) => setNomination({ ...nomination, employeeId: e.target.value })}
                >
                  <option value="">Choose</option>
                  {people.map((e) => (
                    <option value={e.id} key={e.id}>
                      {e.employeeNo} · {e.fullName}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Note">
                <Input value={nomination.note} onChange={(e) => setNomination({ ...nomination, note: e.target.value })} />
              </Field>
            </div>
            <Button className="mt-3" disabled={!nomination.programId || !nomination.employeeId} onClick={() => nominate.mutate()}>
              Nominate
            </Button>
          </section>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="mb-3 font-semibold">Programmes & nominations</h2>
            {(data.data?.programs ?? []).map((p) => (
              <div key={p.id} className="border-t py-3">
                <div className="flex justify-between">
                  <b>
                    {p.code} · {p.name}
                  </b>
                  <StatusBadge status={p.status} />
                </div>
                <p className="text-sm text-ink-500">
                  {p.startsOn}–{p.endsOn} · Capacity {p.capacity} · Budget {p.budget}
                </p>
                {(data.data?.nominations ?? [])
                  .filter((n) => n.programId === p.id)
                  .map((n) => (
                    <div className="mt-2 flex items-center justify-between border-t pl-3 pt-2 text-sm" key={n.id}>
                      <span>
                        {n.employeeNo} · {n.fullName} · {n.note}
                      </span>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={n.status} />
                        {n.status === 'nominated' && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => changeNomination.mutate({ id: n.id, status: 'approved', version: n.version })}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => changeNomination.mutate({ id: n.id, status: 'rejected', version: n.version })}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                        {n.status === 'approved' && (
                          <Button
                            size="sm"
                            onClick={() => changeNomination.mutate({ id: n.id, status: 'completed', version: n.version })}
                          >
                            Complete
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
