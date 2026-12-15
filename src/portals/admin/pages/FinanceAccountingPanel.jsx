import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post } from '@/shared/api/httpClient';
import { Button, Input, Select, StatusBadge } from '@/shared/ui';
const money = (value) => `PKR ${Number(value ?? 0).toLocaleString()}`;
export default function FinanceAccountingPanel() {
  const client = useQueryClient();
  const [account, setAccount] = useState({ code: '', name: '', accountType: 'expense' });
  const [year, setYear] = useState({ code: '', startsOn: '', endsOn: '' });
  const [period, setPeriod] = useState({ fiscalYearId: '', code: '', startsOn: '', endsOn: '' });
  const [entry, setEntry] = useState({
    entryDate: new Date().toISOString().slice(0, 10),
    fiscalPeriodId: '',
    narration: '',
    debitAccountId: '',
    creditAccountId: '',
    amount: '',
  });
  const accounts = useQuery({
    queryKey: ['finance', 'accounts'],
    queryFn: ({ signal }) => get('admin/finance/accounts', undefined, signal),
  });
  const years = useQuery({
    queryKey: ['finance', 'fiscal-years'],
    queryFn: ({ signal }) => get('admin/finance/fiscal-years', undefined, signal),
  });
  const periods = useQuery({
    queryKey: ['finance', 'periods'],
    queryFn: ({ signal }) => get('admin/finance/fiscal-periods', undefined, signal),
  });
  const journals = useQuery({
    queryKey: ['finance', 'accounting'],
    queryFn: ({ signal }) => get('admin/finance/journals', undefined, signal),
  });
  const refresh = () => {
    client.invalidateQueries({ queryKey: ['finance', 'accounts'] });
    client.invalidateQueries({ queryKey: ['finance', 'fiscal-years'] });
    client.invalidateQueries({ queryKey: ['finance', 'periods'] });
    client.invalidateQueries({ queryKey: ['finance', 'accounting'] });
  };
  const saveAccount = useMutation({
    mutationFn: () => post('admin/finance/accounts', { ...account, isPostable: true }),
    onSuccess: refresh,
  });
  const saveYear = useMutation({
    mutationFn: () => post('admin/finance/fiscal-years', year),
    onSuccess: () => {
      setYear({ code: '', startsOn: '', endsOn: '' });
      refresh();
    },
  });
  const savePeriod = useMutation({
    mutationFn: () => post('admin/finance/fiscal-periods', { ...period, fiscalYearId: Number(period.fiscalYearId) }),
    onSuccess: refresh,
  });
  const saveEntry = useMutation({
    mutationFn: () =>
      post('admin/finance/journals', {
        entryDate: entry.entryDate,
        fiscalPeriodId: Number(entry.fiscalPeriodId),
        narration: entry.narration,
        lines: [
          { accountId: Number(entry.debitAccountId), debit: Number(entry.amount), credit: 0 },
          { accountId: Number(entry.creditAccountId), debit: 0, credit: Number(entry.amount) },
        ],
      }),
    onSuccess: refresh,
  });
  const postEntry = useMutation({ mutationFn: (id) => post(`admin/finance/journals/${id}/post`, {}), onSuccess: refresh });
  const reverseEntry = useMutation({
    mutationFn: (id) => post(`admin/finance/journals/${id}/reverse`, { reason: 'Reversed after Finance review' }),
    onSuccess: refresh,
  });
  return (
    <div className="space-y-5">
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-xl border bg-white p-5">
          <h2 className="font-semibold">Chart of accounts</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Input
              aria-label="Account code"
              placeholder="Code"
              value={account.code}
              onChange={(e) => setAccount({ ...account, code: e.target.value.toUpperCase() })}
            />
            <Input
              aria-label="Account name"
              placeholder="Account name"
              value={account.name}
              onChange={(e) => setAccount({ ...account, name: e.target.value })}
            />
            <Select
              aria-label="Account type"
              value={account.accountType}
              onChange={(e) => setAccount({ ...account, accountType: e.target.value })}
            >
              {['asset', 'liability', 'equity', 'revenue', 'expense'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </Select>
          </div>
          <Button className="mt-3" disabled={!account.code || !account.name} onClick={() => saveAccount.mutate()}>
            Add postable account
          </Button>
          <div className="mt-4 max-h-40 space-y-1 overflow-auto text-sm">
            {(accounts.data ?? []).map((a) => (
              <p key={a.id}>
                {a.code} · {a.name} · {a.accountType}
              </p>
            ))}
          </div>
        </section>
        <section className="rounded-xl border bg-white p-5">
          <h2 className="font-semibold">Fiscal years &amp; periods</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <Input
              aria-label="Year code"
              placeholder="Year code"
              value={year.code}
              onChange={(e) => setYear({ ...year, code: e.target.value })}
            />
            <Input
              aria-label="Year starts"
              type="date"
              value={year.startsOn}
              onChange={(e) => setYear({ ...year, startsOn: e.target.value })}
            />
            <Input
              aria-label="Year ends"
              type="date"
              value={year.endsOn}
              onChange={(e) => setYear({ ...year, endsOn: e.target.value })}
            />
          </div>
          <Button
            className="mt-2"
            variant="secondary"
            disabled={!year.code || !year.startsOn || !year.endsOn}
            onClick={() => saveYear.mutate()}
          >
            Create fiscal year
          </Button>
          <div className="mt-4 grid gap-2 sm:grid-cols-4">
            <Select
              aria-label="Fiscal year"
              value={period.fiscalYearId}
              onChange={(e) => setPeriod({ ...period, fiscalYearId: e.target.value })}
            >
              <option value="">Choose year</option>
              {(years.data ?? []).map((y) => (
                <option value={y.id} key={y.id}>
                  {y.code}
                </option>
              ))}
            </Select>
            <Input
              aria-label="Period code"
              placeholder="Period code"
              value={period.code}
              onChange={(e) => setPeriod({ ...period, code: e.target.value })}
            />
            <Input
              aria-label="Period starts"
              type="date"
              value={period.startsOn}
              onChange={(e) => setPeriod({ ...period, startsOn: e.target.value })}
            />
            <Input
              aria-label="Period ends"
              type="date"
              value={period.endsOn}
              onChange={(e) => setPeriod({ ...period, endsOn: e.target.value })}
            />
          </div>
          <Button
            className="mt-2"
            variant="secondary"
            disabled={!period.fiscalYearId || !period.code || !period.startsOn || !period.endsOn}
            onClick={() => savePeriod.mutate()}
          >
            Add open period
          </Button>
          <div className="mt-3 max-h-32 space-y-1 overflow-auto text-sm">
            {(periods.data ?? []).map((p) => (
              <p key={p.id}>
                {p.fiscalYearCode} · {p.code} · {p.startsOn}–{p.endsOn} · {p.status}
              </p>
            ))}
          </div>
        </section>
      </div>
      <section className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Create balanced journal</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <Input
            aria-label="Entry date"
            type="date"
            value={entry.entryDate}
            onChange={(e) => setEntry({ ...entry, entryDate: e.target.value })}
          />
          <Select
            aria-label="Open period"
            value={entry.fiscalPeriodId}
            onChange={(e) => setEntry({ ...entry, fiscalPeriodId: e.target.value })}
          >
            <option value="">Choose open period</option>
            {(periods.data ?? [])
              .filter((p) => p.status === 'open')
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fiscalYearCode} · {p.code}
                </option>
              ))}
          </Select>
          <Input
            aria-label="Narration"
            placeholder="Narration"
            value={entry.narration}
            onChange={(e) => setEntry({ ...entry, narration: e.target.value })}
          />
          <Select
            aria-label="Debit account"
            value={entry.debitAccountId}
            onChange={(e) => setEntry({ ...entry, debitAccountId: e.target.value })}
          >
            <option value="">Debit account</option>
            {(accounts.data ?? [])
              .filter((a) => a.isPostable)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} · {a.name}
                </option>
              ))}
          </Select>
          <Select
            aria-label="Credit account"
            value={entry.creditAccountId}
            onChange={(e) => setEntry({ ...entry, creditAccountId: e.target.value })}
          >
            <option value="">Credit account</option>
            {(accounts.data ?? [])
              .filter((a) => a.isPostable)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} · {a.name}
                </option>
              ))}
          </Select>
          <Input
            aria-label="Journal amount"
            type="number"
            min="0.01"
            value={entry.amount}
            onChange={(e) => setEntry({ ...entry, amount: e.target.value })}
          />
        </div>
        <Button
          className="mt-3"
          disabled={
            !entry.fiscalPeriodId ||
            !entry.narration ||
            !entry.debitAccountId ||
            !entry.creditAccountId ||
            !entry.amount ||
            entry.debitAccountId === entry.creditAccountId
          }
          onClick={() => saveEntry.mutate()}
        >
          Save balanced draft
        </Button>
      </section>
      <section className="overflow-auto rounded-xl border bg-white">
        <h2 className="border-b p-4 font-semibold">Journal entries</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              {['Entry', 'Date', 'Source', 'Narration', 'Debit', 'Credit', 'Status', 'Action'].map((x) => (
                <th className="p-3" key={x}>
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(journals.data ?? []).map((j) => (
              <tr className="border-t" key={j.id}>
                <td className="p-3">{j.entryNo}</td>
                <td>{j.entryDate}</td>
                <td>{j.sourceType ?? 'Manual'}</td>
                <td>{j.narration}</td>
                <td>{money(j.debitTotal)}</td>
                <td>{money(j.creditTotal)}</td>
                <td>
                  <StatusBadge status={j.status} />
                </td>
                <td>
                  {j.status === 'draft' && (
                    <Button size="sm" onClick={() => postEntry.mutate(j.id)}>
                      Post
                    </Button>
                  )}
                  {j.status === 'posted' && (
                    <Button size="sm" variant="secondary" onClick={() => reverseEntry.mutate(j.id)}>
                      Reverse
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
