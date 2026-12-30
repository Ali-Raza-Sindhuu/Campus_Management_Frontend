import { useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { FilterSelect, SearchInput } from '@/shared/ui/DataTable';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { TableMap } from '@/features/manual/components/TableMap';
import { useManualUrl } from '@/features/manual/useManualUrl';
import { plural } from '@/shared/lib/format';
import { downloadXlsx } from '@/shared/lib/xlsx';

/** A-985 Database flow — docs/13 §15: every table on one sheet, drawn from the real database. */
export default function ManualDatabasePage() {
  const { params, go } = useManualUrl();
  const [search, setSearch] = useState('');
  const look = (value) => { setSearch(value); if (value.trim() && (params.get('module') || params.get('table'))) go({ module: null, table: null }, { replace: true }); };
  const excel = ({ tables, links }) => downloadXlsx('northbridge-database.xlsx', 'Database', ['Module', 'Table', 'What it holds', 'Column', 'Type', 'Required', 'Points to'],
    tables.flatMap((table) => table.columns.map((column) => [table.group, table.id, table.text, column.name, column.type, column.required ? 'Yes' : 'No', links.find((link) => link.from === table.id && link.column === column.name)?.to ?? ''])), [20, 30, 50, 28, 24, 10, 28]);
  const choices = (data) => {
    const group = data.groups.find((name) => name === params.get('module')) ?? data.tables.find((table) => table.id === params.get('table'))?.group;
    const count = (name) => plural(data.tables.filter((table) => !name || table.group === name).length, 'table');
    return [{ label: 'All modules', note: `${count()}, A3`, name: 'database-flow', options: {} }, ...(group ? [{ label: `Only ${group}`, note: `${count(group)}, A3`, name: `database-${group}`, options: { group } }] : [])];
  };
  return (
    <ManualShell slug="database" pdf={choices} tools={(data) => (
      <>
        <SearchInput value={search} onChange={look} placeholder={`Search ${data.tables.length} tables`} className="sm:w-60" />
        <FilterSelect label="Module" value={params.get('module') ?? ''} onChange={(value) => { setSearch(''); go({ module: value || null, table: null }); }} options={data.groups.map((name) => ({ value: name, label: name }))} allLabel="All modules" />
        <Button variant="secondary" onClick={() => excel(data)}><FileSpreadsheet aria-hidden="true" />Excel</Button>
      </>
    )}>
      {(data) => (
        <TableMap data={data} needle={search.trim().toLowerCase()} group={data.groups.find((name) => name === params.get('module'))} table={params.get('table')}
          onGroup={(module) => { setSearch(''); go({ module, table: null }); }} onTable={(table) => go({ table })} />
      )}
    </ManualShell>
  );
}
