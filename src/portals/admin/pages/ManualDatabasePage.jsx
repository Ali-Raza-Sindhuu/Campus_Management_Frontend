import { useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { SearchInput } from '@/shared/ui/DataTable';
import { ManualShell } from '@/features/manual/components/ManualShell';
import { TableMap } from '@/features/manual/components/TableMap';
import { useManualUrl } from '@/features/manual/useManualUrl';
import { downloadXlsx } from '@/shared/lib/xlsx';

/** A-985 Database relationships — docs/13 §15: every table on one sheet, drawn from the real database. */
export default function ManualDatabasePage() {
  const { params, go } = useManualUrl();
  const [search, setSearch] = useState('');
  const look = (value) => { setSearch(value); if (value.trim() && (params.get('module') || params.get('table'))) go({ module: null, table: null }, { replace: true }); };
  const excel = ({ tables, links }) => downloadXlsx('northbridge-database.xlsx', 'Database', ['Module', 'Table', 'What it holds', 'Column', 'Type', 'Required', 'Points to'],
    tables.flatMap((table) => table.columns.map((column) => [table.group, table.id, table.text, column.name, column.type, column.required ? 'Yes' : 'No', links.find((link) => link.from === table.id && link.column === column.name)?.to ?? ''])), [20, 30, 50, 28, 24, 10, 28]);
  return (
    <ManualShell slug="database" tools={(data) => (
      <>
        <SearchInput value={search} onChange={look} placeholder={`Search ${data.tables.length} tables`} className="sm:w-64" />
        <Button variant="secondary" size="icon-md" aria-label="Excel" title="Excel" onClick={() => excel(data)}><FileSpreadsheet aria-hidden="true" /></Button>
      </>
    )}>
      {(data) => (
        <TableMap data={data} needle={search.trim().toLowerCase()} group={data.groups.find((name) => name === params.get('module'))} table={params.get('table')}
          onGroup={(module) => { setSearch(''); go({ module, table: null }); }} onTable={(table) => { setSearch(''); go({ table }); }} />
      )}
    </ManualShell>
  );
}
