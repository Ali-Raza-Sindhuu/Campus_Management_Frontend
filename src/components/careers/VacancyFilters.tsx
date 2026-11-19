import { Input } from '@/components/ui/input';

export interface VacancyFilterValues {
  query: string;
  department: string;
  positionType: string;
  employmentType: string;
}

interface VacancyFiltersProps {
  values: VacancyFilterValues;
  departments: string[];
  positionTypes: string[];
  employmentTypes: string[];
  onChange: (next: VacancyFilterValues) => void;
}

const selectClass =
  'h-11 w-full rounded-md border border-line bg-white px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export function VacancyFilters({
  values,
  departments,
  positionTypes,
  employmentTypes,
  onChange,
}: VacancyFiltersProps) {
  const update = (patch: Partial<VacancyFilterValues>) => onChange({ ...values, ...patch });

  return (
    <form role="search" aria-label="Search and filter vacancies" className="grid gap-4 md:grid-cols-2 xl:grid-cols-4" onSubmit={(event) => event.preventDefault()}>
      <div className="space-y-2 md:col-span-2 xl:col-span-1">
        <label htmlFor="vacancy-search" className="block text-sm font-medium">
          Search by title or department
        </label>
        <Input
          id="vacancy-search"
          type="search"
          value={values.query}
          onChange={(event) => update({ query: event.target.value })}
          placeholder="e.g. Lecturer or Chemistry"
          className="h-10 bg-white"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="filter-department" className="block text-sm font-medium">
          Department
        </label>
        <select id="filter-department" className={selectClass} value={values.department} onChange={(event) => update({ department: event.target.value })}>
          <option value="all">All departments</option>
          {departments.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label htmlFor="filter-position" className="block text-sm font-medium">
          Position type
        </label>
        <select id="filter-position" className={selectClass} value={values.positionType} onChange={(event) => update({ positionType: event.target.value })}>
          <option value="all">All position types</option>
          {positionTypes.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label htmlFor="filter-employment" className="block text-sm font-medium">
          Employment type
        </label>
        <select id="filter-employment" className={selectClass} value={values.employmentType} onChange={(event) => update({ employmentType: event.target.value })}>
          <option value="all">All employment types</option>
          {employmentTypes.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
    </form>
  );
}
