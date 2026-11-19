import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  Download,
  FileText,
  Mail,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";

type EmployeeStatus = "Active" | "On Leave" | "Inactive" | "Resigned";

type EmployeeProfile = {
  id: string;
  name: string;
  initials: string;
  employeeCode: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  employmentType: string;
  joiningDate: string;
  status: EmployeeStatus;
  gender: string;
  dateOfBirth: string;
  maritalStatus: string;
  nationality: string;
  nationalId: string;
  address: string;
  city: string;
  emergencyContact: string;
  emergencyPhone: string;
  manager: string;
  workLocation: string;
  avatarColor: string;
};

const employeeRecords: EmployeeProfile[] = [
  {
    id: "EMP-1001",
    name: "Ayesha Khan",
    initials: "AK",
    employeeCode: "EMP-1001",
    email: "ayesha.khan@university.edu",
    phone: "+92 300 1234567",
    department: "Computer Science",
    designation: "Assistant Professor",
    employmentType: "Full-time",
    joiningDate: "16 August 2021",
    status: "Active",
    gender: "Female",
    dateOfBirth: "12 March 1992",
    maritalStatus: "Single",
    nationality: "Pakistani",
    nationalId: "35202-1234567-8",
    address: "House 24, Model Town",
    city: "Lahore, Pakistan",
    emergencyContact: "Nadia Khan",
    emergencyPhone: "+92 321 7654321",
    manager: "Dr. Imran Siddiqui",
    workLocation: "Main Campus",
    avatarColor: "bg-violet-100 text-violet-700",
  },
  {
    id: "EMP-1002",
    name: "Hamza Ahmed",
    initials: "HA",
    employeeCode: "EMP-1002",
    email: "hamza.ahmed@university.edu",
    phone: "+92 301 2345678",
    department: "Human Resources",
    designation: "HR Officer",
    employmentType: "Full-time",
    joiningDate: "07 March 2022",
    status: "Active",
    gender: "Male",
    dateOfBirth: "24 July 1994",
    maritalStatus: "Married",
    nationality: "Pakistani",
    nationalId: "35202-2345678-9",
    address: "Street 8, Johar Town",
    city: "Lahore, Pakistan",
    emergencyContact: "Sara Ahmed",
    emergencyPhone: "+92 322 8765432",
    manager: "Ms. Sana Iqbal",
    workLocation: "Main Campus",
    avatarColor: "bg-sky-100 text-sky-700",
  },
  {
    id: "EMP-1003",
    name: "Fatima Noor",
    initials: "FN",
    employeeCode: "EMP-1003",
    email: "fatima.noor@university.edu",
    phone: "+92 302 3456789",
    department: "Finance",
    designation: "Accounts Manager",
    employmentType: "Full-time",
    joiningDate: "21 November 2019",
    status: "On Leave",
    gender: "Female",
    dateOfBirth: "05 May 1989",
    maritalStatus: "Married",
    nationality: "Pakistani",
    nationalId: "35202-3456789-0",
    address: "Apartment 12, Garden Town",
    city: "Lahore, Pakistan",
    emergencyContact: "Omar Noor",
    emergencyPhone: "+92 333 9876543",
    manager: "Mr. Kamran Ali",
    workLocation: "Finance Block",
    avatarColor: "bg-amber-100 text-amber-700",
  },
];

const statusStyles: Record<EmployeeStatus, string> = {
  Active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  "On Leave": "bg-amber-50 text-amber-700 ring-amber-600/20",
  Inactive: "bg-slate-100 text-slate-600 ring-slate-500/20",
  Resigned: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

const tabs = ["Overview", "Employment", "Documents", "Emergency Contact"];

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-slate-800">{value || "Not provided"}</p>
    </div>
  );
}

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export default function EmployeeProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState("Overview");
  const [menuOpen, setMenuOpen] = useState(false);

  const employee = useMemo(
    () => employeeRecords.find((record) => record.id === id) ?? employeeRecords[0],
    [id],
  );

  const downloadSummary = () => {
    const summary = [
      `Employee Profile: ${employee.name}`,
      `Employee ID: ${employee.employeeCode}`,
      `Email: ${employee.email}`,
      `Phone: ${employee.phone}`,
      `Department: ${employee.department}`,
      `Designation: ${employee.designation}`,
      `Employment Type: ${employee.employmentType}`,
      `Joining Date: ${employee.joiningDate}`,
      `Status: ${employee.status}`,
      `Manager: ${employee.manager}`,
      `Work Location: ${employee.workLocation}`,
    ].join("\n");

    const blob = new Blob([summary], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${employee.employeeCode}-profile.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen space-y-6 bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Link to="/admin/hrms/employees/employee-directory" className="inline-flex items-center gap-1.5 transition hover:text-blue-600">
            <ArrowLeft size={16} />
            Employee Directory
          </Link>
          <span>/</span>
          <span className="font-medium text-slate-700">Employee Profile</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={downloadSummary}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Download size={16} />
            <span className="hidden sm:inline">Download summary</span>
            <span className="sm:hidden">Download</span>
          </button>
          <Link
            to={`/admin/hrms/employees/edit-employee/${employee.id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Pencil size={16} />
            Edit profile
          </Link>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-28 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-500 sm:h-36" />
        <div className="px-5 pb-5 sm:px-7 sm:pb-7">
          <div className="-mt-10 flex flex-col gap-4 sm:-mt-12 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div
                className={`flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white text-xl font-bold shadow-sm sm:h-24 sm:w-24 ${employee.avatarColor}`}
              >
                {employee.initials}
              </div>
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                    {employee.name}
                  </h1>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[employee.status]}`}
                  >
                    {employee.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {employee.designation} · {employee.department}
                </p>
                <p className="mt-1 text-xs text-slate-400">{employee.employeeCode}</p>
              </div>
            </div>

            <div className="relative self-start sm:self-end">
              <button
                type="button"
                onClick={() => setMenuOpen((current) => !current)}
                aria-expanded={menuOpen}
                aria-label="More employee actions"
                className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50"
              >
                <MoreHorizontal size={19} />
              </button>
              {menuOpen && (
                <div className="absolute right-0 z-10 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      downloadSummary();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Download size={15} />
                    Download profile
                  </button>
                  <Link
                    to={`/admin/hrms/employees/edit-employee/${employee.id}`}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil size={15} />
                    Edit employee
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                <Mail size={17} />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-slate-400">Work email</p>
                <p className="truncate text-sm font-medium text-slate-700">{employee.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                <Phone size={17} />
              </div>
              <div>
                <p className="text-xs text-slate-400">Phone number</p>
                <p className="text-sm font-medium text-slate-700">{employee.phone}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
                <MapPin size={17} />
              </div>
              <div>
                <p className="text-xs text-slate-400">Work location</p>
                <p className="text-sm font-medium text-slate-700">{employee.workLocation}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <nav className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`shrink-0 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === tab
                ? "bg-blue-50 text-blue-700"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
            }`}
          >
            {tab}
          </button>
        ))}
      </nav>

      {activeTab === "Overview" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="space-y-5 xl:col-span-2">
            <SectionCard title="Personal information" description="Basic identity and personal details.">
              <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                <Detail label="Full name" value={employee.name} />
                <Detail label="Gender" value={employee.gender} />
                <Detail label="Date of birth" value={employee.dateOfBirth} />
                <Detail label="Marital status" value={employee.maritalStatus} />
                <Detail label="Nationality" value={employee.nationality} />
                <Detail label="National ID" value={employee.nationalId} />
                <Detail label="Residential address" value={employee.address} />
                <Detail label="City" value={employee.city} />
              </div>
            </SectionCard>

            <SectionCard title="Employment information" description="Current role and university placement.">
              <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                <Detail label="Employee ID" value={employee.employeeCode} />
                <Detail label="Department" value={employee.department} />
                <Detail label="Designation" value={employee.designation} />
                <Detail label="Employment type" value={employee.employmentType} />
                <Detail label="Joining date" value={employee.joiningDate} />
                <Detail label="Reporting manager" value={employee.manager} />
              </div>
            </SectionCard>
          </div>

          <div className="space-y-5">
            <SectionCard title="Employment snapshot">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-500">Employment status</span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[employee.status]}`}>
                    {employee.status}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-500">Employee type</span>
                  <span className="text-sm font-semibold text-slate-800">{employee.employmentType}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-500">Department</span>
                  <span className="text-right text-sm font-semibold text-slate-800">{employee.department}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-500">Joining date</span>
                  <span className="text-sm font-semibold text-slate-800">{employee.joiningDate}</span>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Quick links">
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("Employment")}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-100 p-3 text-left transition hover:border-blue-100 hover:bg-blue-50/50"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <BriefcaseBusiness size={16} className="text-blue-600" />
                    Employment details
                  </span>
                  <ArrowUpRight size={15} className="text-slate-400" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("Documents")}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-100 p-3 text-left transition hover:border-blue-100 hover:bg-blue-50/50"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <FileText size={16} className="text-blue-600" />
                    Employee documents
                  </span>
                  <ArrowUpRight size={15} className="text-slate-400" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("Emergency Contact")}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-100 p-3 text-left transition hover:border-blue-100 hover:bg-blue-50/50"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <ShieldCheck size={16} className="text-blue-600" />
                    Emergency contact
                  </span>
                  <ArrowUpRight size={15} className="text-slate-400" />
                </button>
              </div>
            </SectionCard>
          </div>
        </div>
      )}

      {activeTab === "Employment" && (
        <SectionCard title="Employment details" description="Current employment assignment and reporting information.">
          <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Employee code" value={employee.employeeCode} />
            <Detail label="Department" value={employee.department} />
            <Detail label="Designation" value={employee.designation} />
            <Detail label="Employment type" value={employee.employmentType} />
            <Detail label="Joining date" value={employee.joiningDate} />
            <Detail label="Employment status" value={employee.status} />
            <Detail label="Reporting manager" value={employee.manager} />
            <Detail label="Work location" value={employee.workLocation} />
          </div>
          <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4">
            <div className="flex items-start gap-3">
              <CalendarDays size={18} className="mt-0.5 text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-slate-800">Employment timeline</p>
                <p className="mt-1 text-sm text-slate-500">
                  This demo profile currently shows the employee's joining information. Transfers,
                  promotions, and contract changes will appear here when the employment history page is connected.
                </p>
              </div>
            </div>
          </div>
        </SectionCard>
      )}

      {activeTab === "Documents" && (
        <SectionCard title="Employee documents" description="Sample document records for this employee.">
          <div className="space-y-3">
            {[
              ["Appointment Letter", "PDF document", "Verified"],
              ["National ID Copy", "PDF document", "Verified"],
              ["Academic Certificates", "PDF document", "Pending review"],
            ].map(([name, type, state]) => (
              <div key={name} className="flex flex-col gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                    <FileText size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{type}</p>
                  </div>
                </div>
                <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${state === "Verified" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                  {state}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-400">These are illustrative records. File preview and upload are not connected in demo mode.</p>
        </SectionCard>
      )}

      {activeTab === "Emergency Contact" && (
        <SectionCard title="Emergency contact" description="Person to contact if an urgent situation occurs.">
          <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
            <Detail label="Contact person" value={employee.emergencyContact} />
            <Detail label="Contact phone" value={employee.emergencyPhone} />
            <Detail label="Employee phone" value={employee.phone} />
            <Detail label="Employee email" value={employee.email} />
          </div>
        </SectionCard>
      )}

      <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs text-blue-800">
        <UserRound size={16} />
        <span>Demo profile · Data is sample content and is not connected to a backend.</span>
      </div>
    </main>
  );
}
