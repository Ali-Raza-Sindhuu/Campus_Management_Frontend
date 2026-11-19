import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownToLine,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  CirclePlus,
  Filter,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";

type EmployeeStatus = "Active" | "On Leave" | "Inactive" | "Resigned";

type Employee = {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  joiningDate: string;
  status: EmployeeStatus;
  initials: string;
  avatarColor: string;
};

const employees: Employee[] = [
  {
    id: "EMP-1001",
    employeeCode: "EMP-1001",
    name: "Ayesha Khan",
    email: "ayesha.khan@university.edu",
    phone: "+92 300 1234567",
    department: "Computer Science",
    designation: "Assistant Professor",
    joiningDate: "2021-08-16",
    status: "Active",
    initials: "AK",
    avatarColor: "bg-violet-100 text-violet-700",
  },
  {
    id: "EMP-1002",
    employeeCode: "EMP-1002",
    name: "Hamza Ahmed",
    email: "hamza.ahmed@university.edu",
    phone: "+92 301 2345678",
    department: "Human Resources",
    designation: "HR Officer",
    joiningDate: "2022-03-07",
    status: "Active",
    initials: "HA",
    avatarColor: "bg-sky-100 text-sky-700",
  },
  {
    id: "EMP-1003",
    employeeCode: "EMP-1003",
    name: "Fatima Noor",
    email: "fatima.noor@university.edu",
    phone: "+92 302 3456789",
    department: "Finance",
    designation: "Accounts Manager",
    joiningDate: "2019-11-21",
    status: "On Leave",
    initials: "FN",
    avatarColor: "bg-amber-100 text-amber-700",
  },
  {
    id: "EMP-1004",
    employeeCode: "EMP-1004",
    name: "Usman Tariq",
    email: "usman.tariq@university.edu",
    phone: "+92 303 4567890",
    department: "Information Technology",
    designation: "IT Support Engineer",
    joiningDate: "2023-01-10",
    status: "Active",
    initials: "UT",
    avatarColor: "bg-emerald-100 text-emerald-700",
  },
  {
    id: "EMP-1005",
    employeeCode: "EMP-1005",
    name: "Zainab Malik",
    email: "zainab.malik@university.edu",
    phone: "+92 304 5678901",
    department: "Admissions",
    designation: "Admissions Coordinator",
    joiningDate: "2020-06-01",
    status: "Inactive",
    initials: "ZM",
    avatarColor: "bg-rose-100 text-rose-700",
  },
  {
    id: "EMP-1006",
    employeeCode: "EMP-1006",
    name: "Bilal Hussain",
    email: "bilal.hussain@university.edu",
    phone: "+92 305 6789012",
    department: "Computer Science",
    designation: "Lab Engineer",
    joiningDate: "2024-02-12",
    status: "Active",
    initials: "BH",
    avatarColor: "bg-indigo-100 text-indigo-700",
  },
  {
    id: "EMP-1007",
    employeeCode: "EMP-1007",
    name: "Maryam Shah",
    email: "maryam.shah@university.edu",
    phone: "+92 306 7890123",
    department: "Student Affairs",
    designation: "Student Affairs Officer",
    joiningDate: "2022-09-19",
    status: "Resigned",
    initials: "MS",
    avatarColor: "bg-pink-100 text-pink-700",
  },
];

const departments = [
  "All Departments",
  "Admissions",
  "Computer Science",
  "Finance",
  "Human Resources",
  "Information Technology",
  "Student Affairs",
];

const statusStyles: Record<EmployeeStatus, string> = {
  Active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  "On Leave": "bg-amber-50 text-amber-700 ring-amber-600/20",
  Inactive: "bg-slate-100 text-slate-600 ring-slate-500/20",
  Resigned: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}

export default function EmployeeDirectoryPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All Status");
  const [department, setDepartment] = useState("All Departments");
  const [showFilters, setShowFilters] = useState(false);

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();

    return employees.filter((employee) => {
      const matchesSearch =
        !query ||
        [
          employee.name,
          employee.employeeCode,
          employee.email,
          employee.designation,
          employee.department,
        ].some((value) => value.toLowerCase().includes(query));

      const matchesStatus = status === "All Status" || employee.status === status;
      const matchesDepartment =
        department === "All Departments" || employee.department === department;

      return matchesSearch && matchesStatus && matchesDepartment;
    });
  }, [search, status, department]);

  const activeCount = employees.filter((employee) => employee.status === "Active").length;
  const onLeaveCount = employees.filter((employee) => employee.status === "On Leave").length;
  const inactiveCount = employees.filter(
    (employee) => employee.status === "Inactive" || employee.status === "Resigned",
  ).length;

  const exportEmployees = () => {
    const headers = [
      "Employee ID",
      "Name",
      "Email",
      "Phone",
      "Department",
      "Designation",
      "Joining Date",
      "Status",
    ];

    const rows = filteredEmployees.map((employee) => [
      employee.employeeCode,
      employee.name,
      employee.email,
      employee.phone,
      employee.department,
      employee.designation,
      employee.joiningDate,
      employee.status,
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "employee-directory.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setSearch("");
    setStatus("All Status");
    setDepartment("All Departments");
  };

  return (
    <main className="min-h-screen space-y-6 bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
            <span>Human Resources</span>
            <span>/</span>
            <span className="font-medium text-slate-700">Employee Management</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Employee Directory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View, search, and manage your university workforce.
          </p>
        </div>

        <div className="flex flex-col gap-2 min-[420px]:flex-row">
          <button
            type="button"
            onClick={exportEmployees}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <ArrowDownToLine size={17} />
            Export
          </button>
          <Link
            to="/admin/hrms/employees/add-employee"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <CirclePlus size={17} />
            Add Employee
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
              <Users size={20} />
            </div>
            <span className="text-xs font-medium text-slate-400">All records</span>
          </div>
          <p className="mt-4 text-2xl font-bold text-slate-900">{employees.length}</p>
          <p className="mt-1 text-sm text-slate-500">Total employees</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
              <BriefcaseBusiness size={20} />
            </div>
            <span className="text-xs font-medium text-emerald-600">Currently working</span>
          </div>
          <p className="mt-4 text-2xl font-bold text-slate-900">{activeCount}</p>
          <p className="mt-1 text-sm text-slate-500">Active employees</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
              <Users size={20} />
            </div>
            <span className="text-xs font-medium text-amber-600">Temporary absence</span>
          </div>
          <p className="mt-4 text-2xl font-bold text-slate-900">{onLeaveCount}</p>
          <p className="mt-1 text-sm text-slate-500">Employees on leave</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
              <Building2 size={20} />
            </div>
            <span className="text-xs font-medium text-slate-400">Inactive or resigned</span>
          </div>
          <p className="mt-4 text-2xl font-bold text-slate-900">{inactiveCount}</p>
          <p className="mt-1 text-sm text-slate-500">Other employment statuses</p>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">All employees</h2>
              <p className="mt-1 text-sm text-slate-500">
                Showing {filteredEmployees.length} of {employees.length} employee records
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 sm:w-72">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, ID, department..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowFilters((current) => !current)}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
                  showFilters
                    ? "border-blue-200 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal size={16} />
                Filters
                <ChevronDown
                  size={15}
                  className={`transition-transform ${showFilters ? "rotate-180" : ""}`}
                />
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="mt-4 flex flex-col gap-3 rounded-xl bg-slate-50 p-3 sm:flex-row sm:items-end">
              <label className="flex-1 space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Department
                </span>
                <select
                  value={department}
                  onChange={(event) => setDepartment(event.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400"
                >
                  {departments.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex-1 space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Employment status
                </span>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400"
                >
                  {["All Status", "Active", "On Leave", "Inactive", "Resigned"].map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900"
              >
                <X size={15} />
                Clear filters
              </button>
            </div>
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-slate-50/80">
              <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3.5">Employee</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Designation</th>
                <th className="px-5 py-3.5">Joining date</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.map((employee) => (
                <tr key={employee.id} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${employee.avatarColor}`}
                      >
                        {employee.initials}
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/admin/hrms/employees/employee-profile/${employee.id}`}
                          className="font-semibold text-slate-800 transition hover:text-blue-600"
                        >
                          {employee.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500">{employee.employeeCode}</p>
                        <p className="text-xs text-slate-400">{employee.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-slate-600">{employee.department}</td>
                  <td className="px-5 py-4 text-sm text-slate-600">{employee.designation}</td>
                  <td className="px-5 py-4 text-sm text-slate-600">
                    {formatDate(employee.joiningDate)}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[employee.status]}`}
                    >
                      {employee.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      to={`/admin/hrms/employees/employee-profile/${employee.id}`}
                      aria-label={`View ${employee.name}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-50"
                    >
                      View
                      <ArrowUpRight size={15} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="divide-y divide-slate-100 md:hidden">
          {filteredEmployees.map((employee) => (
            <article key={employee.id} className="p-4">
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-bold ${employee.avatarColor}`}
                >
                  {employee.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Link
                        to={`/admin/hrms/employees/employee-profile/${employee.id}`}
                        className="font-semibold text-slate-900 hover:text-blue-600"
                      >
                        {employee.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">{employee.employeeCode}</p>
                    </div>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${statusStyles[employee.status]}`}
                    >
                      {employee.status}
                    </span>
                  </div>
                  <p className="mt-2 truncate text-sm text-slate-600">{employee.designation}</p>
                  <p className="mt-1 text-xs text-slate-500">{employee.department}</p>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-400">
                      Joined {formatDate(employee.joiningDate)}
                    </span>
                    <Link
                      to={`/admin/hrms/employees/employee-profile/${employee.id}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600"
                    >
                      View profile
                      <ArrowUpRight size={15} />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        {filteredEmployees.length === 0 && (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Filter size={21} />
            </div>
            <h3 className="mt-3 font-semibold text-slate-900">No employees found</h3>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or clearing the selected filters.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              Clear all filters
            </button>
          </div>
        )}

        <div className="flex flex-col gap-2 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <span>
            Displaying {filteredEmployees.length} employee
            {filteredEmployees.length === 1 ? "" : "s"}
          </span>
          <span>Demo data · Changes are not saved to a server</span>
        </div>
      </section>
    </main>
  );
}
