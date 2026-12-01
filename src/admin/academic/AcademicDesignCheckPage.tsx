import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownUp,
  CircleHelp,
  Download,
  Ellipsis,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DateInput } from '@/components/ui/date-input';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/data-table/Pagination';
import { Select } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Toast } from '@/components/ui/toast';
import { Tabs, TabsList, TabsTrigger } from '@/apps/campus-erp/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/apps/campus-erp/components/ui/table';
import { getApiErrorMessage } from '@/services/apiErrors';
import { listAcademicRecords } from '@/services/academicModuleService';
import type { AcademicRecord } from '@/types/academicModule';
import { Breadcrumbs } from './shared/Breadcrumbs';
import { ConfirmDialog } from './shared/ConfirmDialog';
import { EmptyState } from './shared/EmptyState';
import { ErrorState } from './shared/ErrorState';
import { LookupSelect } from './shared/LookupSelect';
import { StatusBadge } from './shared/StatusBadge';
import { TableSkeleton } from './shared/TableSkeleton';
import { facultiesConfig } from './shared/facultiesConfig';

type ToastVariant = 'success' | 'info' | 'warning' | 'error';

function displayValue(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  return '—';
}

export function AcademicDesignCheckPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [termLookupValue, setTermLookupValue] = useState('');
  const [programLookupValue, setProgramLookupValue] = useState('');
  const [date, setDate] = useState('');
  const [activeToastVariants, setActiveToastVariants] = useState<ToastVariant[]>(['success', 'info', 'warning', 'error']);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [switchOn, setSwitchOn] = useState(true);
  const [checkboxOn, setCheckboxOn] = useState(true);
  const [radioValue, setRadioValue] = useState('selected');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const facultyQuery = useQuery({
    queryKey: ['academic-design-check-faculties', page, pageSize, search, status],
    queryFn: () => listAcademicRecords<AcademicRecord>('faculties', {
      page,
      pageSize,
      search,
      status: status || undefined,
    }, facultiesConfig.api),
    retry: false,
  });
  const records = facultyQuery.data?.items ?? [];
  const total = facultyQuery.data?.meta.total ?? 0;
  const dismissToast = (variant: ToastVariant) => setActiveToastVariants((current) => current.filter((value) => value !== variant));

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <PageHeader
            title="Academic Design System Check"
            icon={CircleHelp}
            eyebrow="Temporary visual verification"
            description="This route is temporary and will be removed in P20. Records and lookup options below use the live academic APIs."
            breadcrumbs={[
              { label: 'Academic Structure', href: '/admin/academic/faculties' },
              { label: 'Design System Check' },
            ]}
            className="mb-0 border-0 pb-0"
          />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-4">
        <Card>
          <CardHeader><CardTitle>Buttons</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button><Plus />Primary Button</Button>
            <Button variant="secondary"><SlidersHorizontal />Secondary Button</Button>
            <Button variant="ghost"><RefreshCw />Ghost Button</Button>
            <Button variant="destructive"><Trash2 />Destructive</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Inputs &amp; Selects</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-ink-muted" />
              <Input className="pl-9" placeholder="Search programs, courses..." aria-label="Search programs and courses" />
            </label>
            <Select aria-label="Example select" defaultValue=""><option value="" disabled>Select an option</option><option value="active">Active</option><option value="draft">Draft</option></Select>
            <DateInput value={date} onChange={setDate} showCalendarIcon placeholder="Pick a date" aria-label="Pick a date" />
            <LookupSelect resource="terms" value={termLookupValue} onChange={setTermLookupValue} placeholder="Select term" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Status Badges</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {['Draft', 'Active', 'Pending', 'Approved', 'Published', 'Closed', 'Archived', 'Rejected'].map((value) => <StatusBadge key={value} status={value} />)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Tabs &amp; Breadcrumb</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <Tabs defaultValue="overview">
              <TabsList variant="line" className="w-full">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="curriculum">Curriculum</TabsTrigger>
                <TabsTrigger value="offerings">Offerings</TabsTrigger>
                <TabsTrigger value="results">Results</TabsTrigger>
              </TabsList>
            </Tabs>
            <Breadcrumbs items={[
              { label: 'Academic Structure', href: '/admin/academic/faculties' },
              { label: 'Programs', href: '/admin/academic/programs' },
              { label: 'Program Details' },
            ]} />
            <div className="flex items-center gap-2 text-sm text-ink-muted">
              <span className="rounded-md bg-primary px-2.5 py-1 text-white">1</span><span>2</span><span>3</span><span>4</span><span>…</span><span>10</span>
              <span className="ml-auto">Show 10</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-4">
        <Card className="xl:col-span-1">
          <CardHeader><CardTitle>Toast / Notification</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {activeToastVariants.map((variant) => (
              <Toast
                key={variant}
                variant={variant}
                title={variant === 'success' ? 'Changes saved successfully.' : variant === 'info' ? 'Curriculum cloned to a new version.' : variant === 'warning' ? 'Credit hours exceed the limit.' : 'Failed to publish. Please try again.'}
                onClose={() => dismissToast(variant)}
                className="p-3 [&>svg]:size-4 [&_p]:text-xs"
              />
            ))}
          </CardContent>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Live Data Table (Faculties)</CardTitle>
            <Button variant="secondary" size="sm"><Download />Export</Button>
          </CardHeader>
          <CardContent>
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <label className="relative block min-w-56 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-ink-muted" />
                <Input className="pl-9" placeholder="Search faculties..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} aria-label="Search faculties" />
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                Status
                <Select aria-label="Filter by status" className="h-9 w-32" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
                  <option value="">All Status</option><option value="ACTIVE">Active</option><option value="INACTIVE">Archived</option>
                </Select>
              </label>
            </div>
            {facultyQuery.isPending ? <TableSkeleton columns={5} rows={4} /> : null}
            {facultyQuery.isError ? <ErrorState message={getApiErrorMessage(facultyQuery.error, "We couldn't load the data. Please try again.")} onRetry={() => void facultyQuery.refetch()} /> : null}
            {!facultyQuery.isPending && !facultyQuery.isError ? (
              records.length ? (
                <Table>
                  <TableHeader><TableRow><TableHead className="w-10"><input type="checkbox" aria-label="Select all faculties" checked={records.length > 0 && selectedIds.length === records.length} onChange={(event) => setSelectedIds(event.target.checked ? records.map((record) => record.id) : [])} className="size-4 accent-primary" /></TableHead><TableHead><span className="inline-flex items-center gap-1">Code <ArrowDownUp className="size-3.5" /></span></TableHead><TableHead>Faculty Name</TableHead><TableHead>Short Name</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {records.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell><input type="checkbox" aria-label={`Select ${displayValue(record.name)}`} checked={selectedIds.includes(record.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...current, record.id] : current.filter((id) => id !== record.id))} className="size-4 accent-primary" /></TableCell>
                        <TableCell className="font-medium">{displayValue(record.code)}</TableCell>
                        <TableCell>{displayValue(record.name)}</TableCell>
                        <TableCell>{displayValue(record.shortName)}</TableCell>
                        <TableCell><StatusBadge status={record.isActive === true ? 'Active' : 'Archived'} /></TableCell>
                        <TableCell className="text-right"><button type="button" aria-label={`Actions for ${displayValue(record.name)}`} className="rounded-md p-1.5 text-ink-muted hover:bg-neutral-soft"><Ellipsis className="size-4" /></button></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState
                  title="No records found"
                  description="There are no faculties added yet."
                  action={<Button render={<Link to="/admin/academic/faculties" />}><Plus />Add Faculty</Button>}
                />
              )
            ) : null}
            <div className="mt-2">
              <Pagination page={page} pageSize={pageSize} totalCount={total} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-4">
        <Card>
          <CardHeader><CardTitle>Empty State</CardTitle></CardHeader>
          <CardContent><EmptyState title="No records found" description="There are no faculties added yet." action={<Button render={<Link to="/admin/academic/faculties" />}><Plus />Add Faculty</Button>} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Loading Skeleton</CardTitle></CardHeader>
          <CardContent><TableSkeleton columns={3} rows={3} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Error State</CardTitle></CardHeader>
          <CardContent><ErrorState message="We couldn't load the data. Please try again." onRetry={() => void facultyQuery.refetch()} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Dialog &amp; Drawer</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => setDialogOpen(true)}>Open Dialog</Button>
            <Sheet>
              <SheetTrigger render={<Button type="button" variant="secondary">Open Drawer</Button>} />
              <SheetContent className="nb-admin-sheet-content">
                <SheetHeader>
                  <SheetTitle>Course Details</SheetTitle>
                  <SheetDescription>Review the academic record details.</SheetDescription>
                </SheetHeader>
                <div className="border-b border-line px-4"><Tabs defaultValue="overview"><TabsList variant="line" className="w-full"><TabsTrigger value="overview">Overview</TabsTrigger><TabsTrigger value="outcomes">Learning Outcomes</TabsTrigger><TabsTrigger value="prerequisites">Prerequisites</TabsTrigger></TabsList></Tabs></div>
                <dl className="space-y-3 px-4 text-sm"><div className="flex justify-between border-b border-line pb-2"><dt className="text-ink-muted">Code</dt><dd className="font-medium text-ink">—</dd></div><div className="flex justify-between border-b border-line pb-2"><dt className="text-ink-muted">Title</dt><dd className="font-medium text-ink">—</dd></div></dl>
              </SheetContent>
            </Sheet>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Other Components</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={checkboxOn} onChange={(event) => setCheckboxOn(event.target.checked)} className="size-4 accent-primary" />Checkbox</label>
            <fieldset className="flex gap-4 text-sm text-ink"><legend className="mb-2">Radio</legend><label className="flex items-center gap-2"><input type="radio" name="design-radio" value="selected" checked={radioValue === 'selected'} onChange={(event) => setRadioValue(event.target.value)} className="size-4 accent-primary" />Selected</label><label className="flex items-center gap-2"><input type="radio" name="design-radio" value="unselected" checked={radioValue === 'unselected'} onChange={(event) => setRadioValue(event.target.value)} className="size-4 accent-primary" />Option</label></fieldset>
            <button type="button" role="switch" aria-checked={switchOn} onClick={() => setSwitchOn((current) => !current)} className={`relative h-6 w-11 rounded-full transition-colors ${switchOn ? 'bg-primary' : 'bg-slate-300'}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white transition-transform ${switchOn ? 'translate-x-5' : 'translate-x-0.5'}`} /></button>
            <div className="relative w-full max-w-xs">
              <label className="mb-1.5 block text-sm font-medium text-ink">Combobox</label>
              <LookupSelect resource="programs" value={programLookupValue} onChange={setProgramLookupValue} placeholder="Select program" />
            </div>
            <label className="space-y-1.5 text-sm font-medium text-ink">Calendar Popover<DateInput value={date} onChange={setDate} showCalendarIcon placeholder="Pick a date" /></label>
          </CardContent>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Form Controls</CardTitle>
            <Button variant="ghost" size="sm"><RefreshCw />Reset</Button>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm font-medium text-ink">Text Input<Input placeholder="Enter a value" /></label>
              <label className="space-y-1.5 text-sm font-medium text-ink">Number<Input type="number" placeholder="0" /></label>
              <label className="space-y-1.5 text-sm font-medium text-ink">Date<DateInput value={date} onChange={setDate} showCalendarIcon placeholder="Pick a date" /></label>
              <label className="space-y-1.5 text-sm font-medium text-ink">Time<Input type="time" /></label>
              <label className="space-y-1.5 text-sm font-medium text-ink">Select<Select defaultValue=""><option value="" disabled>Select an option</option><option value="one">Option 1</option></Select></label>
              <label className="space-y-1.5 text-sm font-medium text-ink">Textarea<textarea rows={2} placeholder="Enter details" className="w-full rounded-xl border border-input bg-surface px-3 py-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={dialogOpen}
        title="Publish Curriculum?"
        description="This will make the curriculum public and available for program offerings."
        confirmLabel="Publish"
        confirmVariant="primary"
        onConfirm={() => setDialogOpen(false)}
        onCancel={() => setDialogOpen(false)}
      />
      {facultyQuery.isError ? <p role="alert" className="sr-only">{getApiErrorMessage(facultyQuery.error, 'Unable to load faculties.')}</p> : null}
    </div>
  );
}
