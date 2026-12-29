import { useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { FilterSelect, SearchInput } from '@/shared/ui/DataTable';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { TableMap } from '@/features/manual/components/TableMap';
import { useManualUrl } from '@/features/manual/useManualUrl';
import { downloadXlsx } from '@/shared/lib/xlsx';

const normalizeSchema = (data = {}) => ({
  ...data,
  groups: Array.isArray(data.groups) ? data.groups : [],
  tables: Array.isArray(data.tables) ? data.tables.map((table) => ({ ...table, columns: Array.isArray(table.columns) ? table.columns : [] })) : [],
  links: Array.isArray(data.links) ? data.links : [],
});

/** A-985 Database relationships — docs/13 §15: every table on one sheet, drawn from the real database. */
export default function ManualDatabasePage() {
  const { params, go } = useManualUrl();
  const [search, setSearch] = useState('');
  const look = (value) => { setSearch(value); if (value.trim() && (params.get('module') || params.get('table'))) go({ module: null, table: null }, { replace: true }); };
  const excel = ({ tables, links }) => downloadXlsx('northbridge-database.xlsx', 'Database', ['Module', 'Table', 'What it holds', 'Column', 'Type', 'Required', 'Points to'],
    tables.flatMap((table) => table.columns.map((column) => [table.group, table.id, table.text, column.name, column.type, column.required ? 'Yes' : 'No', links.find((link) => link.from === table.id && link.column === column.name)?.to ?? ''])), [20, 30, 50, 28, 24, 10, 28]);
  return (
    <ManualShell slug="database" tools={(raw) => { const data = normalizeSchema(raw); return (
      <>
        <SearchInput value={search} onChange={look} placeholder={`Search ${data.tables.length} tables`} className="sm:w-64" />
        <FilterSelect label="Module" value={params.get('module') ?? ''} onChange={(value) => { setSearch(''); go({ module: value || null, table: null }); }} options={data.groups.map((name) => ({ value: name, label: name }))} allLabel="All modules" />
        <Button variant="secondary" size="icon-md" aria-label="Excel" title="Excel" onClick={() => excel(data)}><FileSpreadsheet aria-hidden="true" /></Button>
      </>
    ); }}>
      {(raw) => { const data = normalizeSchema(raw); return <div className="manual-database-page"><div className="manual-database-summary"><p>{data.tables.length} tables · {data.links.length} foreign keys · {data.groups.length} modules</p><span>Drag to pan · Scroll to zoom · Select a table to inspect its relationships</span></div><TableMap data={data} needle={search.trim().toLowerCase()} group={data.groups.find((name) => name === params.get('module'))} table={params.get('table')}
        onGroup={(module) => { setSearch(''); go({ module, table: null }); }} onTable={(table) => { setSearch(''); go({ table }); }} /></div>}
      }
    </ManualShell>
  );
}
