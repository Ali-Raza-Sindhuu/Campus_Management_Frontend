import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Info,
  Save,
  ShieldAlert,
  UserRound,
} from "lucide-react";

type EmployeeStatus = "Active" | "On Leave" | "Inactive" | "Resigned";

type EmployeeForm = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  maritalStatus: string;
  nationality: string;
  nationalId: string;
  address: string;
  city: string;
  emergencyName: string;
  emergencyRelationship: string;
  emergencyPhone: string;
  employeeCode: string;
  department: string;
  designation: string;
  employmentType: string;
  joiningDate: string;
  workLocation: string;
  manager: string;
  status: EmployeeStatus;
  basicSalary: string;
};

type StoredEmployee = Partial<EmployeeForm> & {
  id?: string;
  employeeCode?: string;
  fullName?: string;
  name?: string;
  email?: string;
  phone?: string;
  department?: string;
  designation?: string;
  status?: EmployeeStatus;
  joiningDate?: string;
  updatedAt?: string;
};

const departments = [
  "Computer Science",
  "Human Resources",
  "Finance",
  "Information Technology",
  "Admissions",
  "Student Affairs",
  "Business Administration",
  "Electrical Engineering",
  "Registrar Office",
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50";

const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

const emptyForm: EmployeeForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  dateOfBirth: "",
  gender: "",
  maritalStatus: "",
  nationality: "Pakistani",
  nationalId: "",
  address: "",
  city: "",
  emergencyName: "",
  emergencyRelationship: "",
  emergencyPhone: "",
  employeeCode: "",
  department: "",
  designation: "",
  employmentType: "Full-time",
  joiningDate: "",
  workLocation: "Main Campus",
  manager: "",
  status: "Active",
  basicSalary: "",
};

function toDateInput(value?: string) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

function normalizeEmployee(record: StoredEmployee): EmployeeForm {
  const fullName = record.fullName || record.name || "";
  const parts = fullName.trim().split(/\s+/);
  const firstName = record.firstName || parts.shift() || "";
  const lastName = record.lastName || parts.join(" ");

  return {
    ...emptyForm,
    ...record,
    firstName,
    lastName,
    email: record.email || "",
    phone: record.phone || "",
    employeeCode: record.employeeCode || record.id || "",
    department: record.department || "",
    designation: record.designation || "",
    joiningDate: toDateInput(record.joiningDate),
    status: record.status || "Active",
  };
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className={labelClass}>
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs text-rose-600">{error}</span>}
    </label>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-6">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      {children}
    </section>
  );
}

export default function EditEmployeePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [values, setValues] = useState<EmployeeForm>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem("hrms-demo-employees") || "[]") as StoredEmployee[];
    const match = stored.find((employee) => employee.employeeCode === id || employee.id === id);

    if (match) {
      setValues(normalizeEmployee(match));
      setLoaded(true);
      return;
    }

    const demoRecords: StoredEmployee[] = [
      {
        id: "EMP-1001",
        name: "Ayesha Khan",
        email: "ayesha.khan@university.edu",
        phone: "+92 300 1234567",
        department: "Computer Science",
        designation: "Assistant Professor",
        joiningDate: "2021-08-16",
        status: "Active",
        gender: "Female",
        nationality: "Pakistani",
        nationalId: "35202-1234567-8",
        employmentType: "Full-time",
        workLocation: "Main Campus",
      },
      {
        id: "EMP-1002",
        name: "Hamza Ahmed",
        email: "hamza.ahmed@university.edu",
        phone: "+92 301 2345678",
        department: "Human Resources",
        designation: "HR Officer",
        joiningDate: "2022-03-07",
        status: "Active",
        gender: "Male",
        nationality: "Pakistani",
        nationalId: "35202-2345678-9",
        employmentType: "Full-time",
        workLocation: "Main Campus",
      },
      {
        id: "EMP-1003",
        name: "Fatima Noor",
        email: "fatima.noor@university.edu",
        phone: "+92 302 3456789",
        department: "Finance",
        designation: "Accounts Manager",
        joiningDate: "2019-11-21",
        status: "On Leave",
        gender: "Female",
        nationality: "Pakistani",
        nationalId: "35202-3456789-0",
        employmentType: "Full-time",
        workLocation: "Finance Block",
      },
    ];

    const demoMatch = demoRecords.find((employee) => employee.id === id);
    if (demoMatch) {
      setValues(normalizeEmployee(demoMatch));
      setLoaded(true);
    } else {
      setNotFound(true);
      setLoaded(true);
    }
  }, [id]);

  const updateField = (field: keyof EmployeeForm, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setSaved(false);
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    const requiredFields: (keyof EmployeeForm)[] = [
      "firstName",
      "lastName",
      "email",
      "phone",
      "gender",
      "nationalId",
      "employeeCode",
      "department",
      "designation",
      "joiningDate",
    ];

    requiredFields.forEach((field) => {
      if (!values[field].trim()) nextErrors[field] = "This field is required.";
    });

    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (values.nationalId && !/^\d{5}-\d{7}-\d$/.test(values.nationalId)) {
      nextErrors.nationalId = "Use the format 12345-1234567-1.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const saveChanges = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;

    const existing = JSON.parse(localStorage.getItem("hrms-demo-employees") || "[]") as StoredEmployee[];
    const updated: StoredEmployee = {
      ...values,
      fullName: `${values.firstName} ${values.lastName}`.trim(),
      id: values.employeeCode,
      updatedAt: new Date().toISOString(),
    };

    const index = existing.findIndex(
      (employee) => employee.employeeCode === id || employee.id === id,
    );

    if (index >= 0) {
      existing[index] = { ...existing[index], ...updated };
    } else {
      existing.push(updated);
    }

    localStorage.setItem("hrms-demo-employees", JSON.stringify(existing));
    setSaved(true);
  };

  const titleName = useMemo(
    () => `${values.firstName} ${values.lastName}`.trim(),
    [values.firstName, values.lastName],
  );

  if (!loaded) {
    return (
      <main className="min-h-screen bg-slate-50/70 p-8">
        <div className="mx-auto max-w-3xl animate-pulse rounded-2xl border border-slate-200 bg-white p-8">
          <div className="h-6 w-48 rounded bg-slate-100" />
          <div className="mt-6 h-32 rounded-xl bg-slate-100" />
          <div className="mt-4 h-32 rounded-xl bg-slate-100" />
        </div>
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-slate-50/70 p-5">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <ShieldAlert size={22} />
          </div>
          <h1 className="mt-4 text-lg font-bold text-slate-900">Employee not found</h1>
          <p className="mt-2 text-sm text-slate-500">
            No demo employee with ID {id} was found. Open an employee from the directory or create a new record.
          </p>
          <Link
            to="/admin/hrms/employees/employee-directory"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Return to directory
          </Link>
        </div>
      </main>
    );
  }

  const renderInput = (
    field: keyof EmployeeForm,
    placeholder: string,
    type = "text",
  ) => (
    <input
      type={type}
      value={values[field]}
      onChange={(event) => updateField(field, event.target.value)}
      placeholder={placeholder}
      className={`${inputClass} ${errors[field] ? "border-rose-300 focus:border-rose-400 focus:ring-rose-50" : ""}`}
    />
  );

  const renderSelect = (
    field: keyof EmployeeForm,
    options: string[],
    placeholder: string,
  ) => (
    <div className="relative">
      <select
        value={values[field]}
        onChange={(event) => updateField(field, event.target.value)}
        className={`${inputClass} appearance-none pr-10`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </div>
  );

  return (
    <main className="min-h-screen space-y-6 bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <Link to="/admin/hrms/employees/employee-directory" className="inline-flex items-center gap-1.5 transition hover:text-blue-600">
          <ArrowLeft size={16} />
          Employee Directory
        </Link>
        <span>/</span>
        <Link to={`/admin/hrms/employees/employee-profile/${id}`} className="transition hover:text-blue-600">
          {titleName || id}
        </Link>
        <span>/</span>
        <span className="font-medium text-slate-700">Edit</span>
      </div>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Edit Employee
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Update personal, contact, and employment information for {titleName || id}.
        </p>
      </div>

      {saved && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="rounded-full bg-emerald-100 p-1 text-emerald-700">
            <Check size={16} />
          </div>
          <div>
            <p className="text-sm font-semibold text-emerald-900">Changes saved</p>
            <p className="mt-0.5 text-sm text-emerald-700">
              The employee record has been updated in this browser's demo storage.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={saveChanges} className="space-y-5">
        <Section title="Personal information" description="Edit the employee's identity and personal details.">
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="First name" required error={errors.firstName}>{renderInput("firstName", "First name")}</Field>
            <Field label="Last name" required error={errors.lastName}>{renderInput("lastName", "Last name")}</Field>
            <Field label="Date of birth">{renderInput("dateOfBirth", "", "date")}</Field>
            <Field label="Gender" required error={errors.gender}>
              {renderSelect("gender", ["Female", "Male", "Other", "Prefer not to say"], "Select gender")}
            </Field>
            <Field label="Marital status">
              {renderSelect("maritalStatus", ["Single", "Married", "Divorced", "Widowed"], "Select status")}
            </Field>
            <Field label="Nationality">{renderInput("nationality", "Nationality")}</Field>
            <Field label="National ID / CNIC" required error={errors.nationalId}>{renderInput("nationalId", "12345-1234567-1")}</Field>
            <Field label="Residential address">{renderInput("address", "Residential address")}</Field>
            <Field label="City">{renderInput("city", "City")}</Field>
          </div>
        </Section>

        <Section title="Contact information" description="Update official and emergency contact details.">
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Work email" required error={errors.email}>{renderInput("email", "name@university.edu", "email")}</Field>
            <Field label="Phone number" required error={errors.phone}>{renderInput("phone", "+92 300 0000000", "tel")}</Field>
            <Field label="Emergency contact name">{renderInput("emergencyName", "Contact name")}</Field>
            <Field label="Relationship">
              {renderSelect("emergencyRelationship", ["Parent", "Spouse", "Sibling", "Child", "Other"], "Select relationship")}
            </Field>
            <Field label="Emergency contact phone">{renderInput("emergencyPhone", "+92 300 0000000", "tel")}</Field>
          </div>
        </Section>

        <Section title="Employment details" description="Update the employee's role, department, and university assignment.">
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Employee ID" required error={errors.employeeCode}>{renderInput("employeeCode", "Employee ID")}</Field>
            <Field label="Department" required error={errors.department}>
              {renderSelect("department", departments, "Select department")}
            </Field>
            <Field label="Designation" required error={errors.designation}>{renderInput("designation", "Designation")}</Field>
            <Field label="Employment type">
              {renderSelect("employmentType", ["Full-time", "Part-time", "Contract", "Visiting", "Temporary"], "Select type")}
            </Field>
            <Field label="Joining date" required error={errors.joiningDate}>{renderInput("joiningDate", "", "date")}</Field>
            <Field label="Work location">
              {renderSelect("workLocation", ["Main Campus", "City Campus", "Administration Block", "Remote"], "Select location")}
            </Field>
            <Field label="Reporting manager">{renderInput("manager", "Manager name")}</Field>
            <Field label="Employment status">
              {renderSelect("status", ["Active", "On Leave", "Inactive", "Resigned"], "Select status")}
            </Field>
            <Field label="Basic monthly salary (PKR)">{renderInput("basicSalary", "Monthly salary", "number")}</Field>
          </div>
        </Section>

        <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
          <div className="flex items-start gap-2.5">
            <Info size={17} className="mt-0.5 shrink-0 text-blue-600" />
            <p className="text-sm text-blue-800">
              Updating an employee ID changes the identifier used by this demo record. Keep it unique to avoid duplicate employee records.
            </p>
          </div>
        </div>

        <div className="sticky bottom-3 z-10 flex flex-col-reverse gap-2 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <Link
            to={`/admin/hrms/employees/employee-profile/${id}`}
            className="inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Save size={17} />
            Save changes
          </button>
        </div>
      </form>
    </main>
  );
}
