import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  FileText,
  Plus,
  Trash2,
  UploadCloud,
  UserRound,
} from "lucide-react";
import { getEmployeeDocuments, saveEmployeeDocuments, saveEmployeeRecord, type EmployeeStatus } from "../employeeStore";
import { isHrmsApiEnabled } from "@/lib/dataMode";
import { HrmsEmployeeApiForm } from "./HrmsEmployeeApiForm";

type FormValues = {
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

type UploadedDocument = {
  id: string;
  name: string;
  size: string;
  file: File;
};

const initialValues: FormValues = {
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

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className={labelClass}>
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </span>
      {children}
    </label>
  );
}

function Section({
  number,
  title,
  description,
  children,
}: {
  number: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-6 flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-bold text-blue-700">
          {number}
        </div>
        <div>
          <h2 className="font-semibold text-slate-900">{title}</h2>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function DemoAddEmployeePage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<FormValues>(initialValues);
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const updateField = <K extends keyof FormValues>(field: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setSaved(false);
  };

  const addFiles = (files: FileList | null) => {
    if (!files) return;

    const accepted = Array.from(files).filter((file) => {
      const validType =
        file.type === "application/pdf" ||
        file.type.startsWith("image/") ||
        file.type.includes("word");
      return validType && file.size <= 10 * 1024 * 1024;
    });

    setDocuments((current) => [
      ...current,
      ...accepted.map((file) => ({
        id: `${file.name}-${file.lastModified}-${Math.random()}`,
        name: file.name,
        size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
        file,
      })),
    ]);

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeDocument = (id: string) => {
    setDocuments((current) => current.filter((document) => document.id !== id));
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    const requiredFields: (keyof FormValues)[] = [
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
      if (!values[field].trim()) {
        nextErrors[field] = "This field is required.";
      }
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

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validate()) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const employee = {
      ...values,
      id: values.employeeCode,
      fullName: `${values.firstName} ${values.lastName}`.trim(),
      createdAt: new Date().toISOString(),
    };
    saveEmployeeRecord(employee);
    if (documents.length) {
      const savedDocuments = documents.map((document) => ({
        id: document.id,
        employeeId: employee.id,
        employeeName: employee.fullName,
        employeeCode: employee.employeeCode,
        department: employee.department,
        documentName: document.name,
        category: "Employment",
        uploadedAt: new Date().toISOString().slice(0, 10),
        fileName: document.name,
        fileSize: document.size,
        mimeType: document.file.type,
        status: "Pending Review" as const,
        notes: "",
      }));
      saveEmployeeDocuments([...getEmployeeDocuments(), ...savedDocuments]);
    }
    setSaved(true);
  };

  const saveAndOpenDirectory = () => {
    if (!validate()) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const employee = {
      ...values,
      id: values.employeeCode,
      fullName: `${values.firstName} ${values.lastName}`.trim(),
      createdAt: new Date().toISOString(),
    };
    saveEmployeeRecord(employee);
    if (documents.length) {
      const savedDocuments = documents.map((document) => ({
        id: document.id,
        employeeId: employee.id,
        employeeName: employee.fullName,
        employeeCode: employee.employeeCode,
        department: employee.department,
        documentName: document.name,
        category: "Employment" as const,
        uploadedAt: new Date().toISOString().slice(0, 10),
        fileName: document.name,
        fileSize: document.size,
        mimeType: document.file.type,
        status: "Pending Review" as const,
        notes: "",
      }));
      saveEmployeeDocuments([...getEmployeeDocuments(), ...savedDocuments]);
    }
    navigate("/admin/hrms/employees/employee-directory");
  };

  const renderInput = (
    field: keyof FormValues,
    placeholder: string,
    type = "text",
  ) => (
    <>
      <input
        type={type}
        value={values[field]}
        onChange={(event) => updateField(field, event.target.value)}
        placeholder={placeholder}
        className={`${inputClass} ${errors[field] ? "border-rose-300 focus:border-rose-400 focus:ring-rose-50" : ""}`}
      />
      {errors[field] && <span className="mt-1 block text-xs text-rose-600">{errors[field]}</span>}
    </>
  );

  const renderSelect = (
    field: keyof FormValues,
    options: string[],
    placeholder: string,
  ) => (
    <div className="relative">
      <select
        value={values[field]}
        onChange={(event) => updateField(field, event.target.value)}
        className={`${inputClass} appearance-none pr-10 ${errors[field] ? "border-rose-300" : ""}`}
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
      {errors[field] && <span className="mt-1 block text-xs text-rose-600">{errors[field]}</span>}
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
        <span className="font-medium text-slate-700">Add Employee</span>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Add New Employee
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create an employee record and add their university employment details.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="text-rose-500">*</span>
          Required fields
        </div>
      </div>

      {saved && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <div className="rounded-full bg-emerald-100 p-1 text-emerald-700">
              <Check size={16} />
            </div>
            <div>
              <p className="text-sm font-semibold text-emerald-900">Employee record created</p>
              <p className="mt-0.5 text-sm text-emerald-700">
                {values.firstName} {values.lastName} has been saved in this browser's demo storage.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate("/admin/hrms/employees/employee-directory")}
              className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              View directory
            </button>
            <button
              type="button"
              onClick={() => {
                setValues(initialValues);
                setDocuments([]);
                setErrors({});
                setSaved(false);
              }}
              className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Add another
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <Section
          number="01"
          title="Personal information"
          description="Enter the employee's identity and basic personal details."
        >
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="First name" required>{renderInput("firstName", "e.g. Ayesha")}</Field>
            <Field label="Last name" required>{renderInput("lastName", "e.g. Khan")}</Field>
            <Field label="Date of birth">{renderInput("dateOfBirth", "", "date")}</Field>
            <Field label="Gender" required>
              {renderSelect("gender", ["Female", "Male", "Other", "Prefer not to say"], "Select gender")}
            </Field>
            <Field label="Marital status">
              {renderSelect("maritalStatus", ["Single", "Married", "Divorced", "Widowed"], "Select status")}
            </Field>
            <Field label="Nationality">{renderInput("nationality", "e.g. Pakistani")}</Field>
            <Field label="National ID / CNIC" required>
              {renderInput("nationalId", "12345-1234567-1")}
            </Field>
            <Field label="Residential address">{renderInput("address", "House / street address")}</Field>
            <Field label="City">{renderInput("city", "e.g. Lahore")}</Field>
          </div>
        </Section>

        <Section
          number="02"
          title="Contact information"
          description="Add official contact details and an emergency contact person."
        >
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Work email" required>{renderInput("email", "name@university.edu", "email")}</Field>
            <Field label="Phone number" required>{renderInput("phone", "+92 300 0000000", "tel")}</Field>
            <Field label="Emergency contact name">{renderInput("emergencyName", "Contact person's name")}</Field>
            <Field label="Relationship">
              {renderSelect("emergencyRelationship", ["Parent", "Spouse", "Sibling", "Child", "Other"], "Select relationship")}
            </Field>
            <Field label="Emergency contact phone">{renderInput("emergencyPhone", "+92 300 0000000", "tel")}</Field>
          </div>
        </Section>

        <Section
          number="03"
          title="Employment details"
          description="Define the employee's university role, placement, and employment status."
        >
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Employee ID" required>{renderInput("employeeCode", "e.g. EMP-1008")}</Field>
            <Field label="Department" required>
              {renderSelect("department", departments, "Select department")}
            </Field>
            <Field label="Designation" required>{renderInput("designation", "e.g. HR Officer")}</Field>
            <Field label="Employment type">
              {renderSelect("employmentType", ["Full-time", "Part-time", "Contract", "Visiting", "Temporary"], "Select type")}
            </Field>
            <Field label="Joining date" required>{renderInput("joiningDate", "", "date")}</Field>
            <Field label="Work location">
              {renderSelect("workLocation", ["Main Campus", "City Campus", "Administration Block", "Remote"], "Select location")}
            </Field>
            <Field label="Reporting manager">{renderInput("manager", "Manager's full name")}</Field>
            <Field label="Employment status">
              {renderSelect("status", ["Active", "On Leave", "Inactive"], "Select status")}
            </Field>
            <Field label="Basic monthly salary (PKR)">{renderInput("basicSalary", "e.g. 85000", "number")}</Field>
          </div>
        </Section>

        <Section
          number="04"
          title="Employee documents"
          description="Attach identity, academic, and appointment documents. PDF and image files up to 10 MB each."
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
            multiple
            onChange={(event) => addFiles(event.target.files)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center transition hover:border-blue-300 hover:bg-blue-50/40"
          >
            <div className="rounded-xl bg-white p-3 text-blue-600 shadow-sm">
              <UploadCloud size={23} />
            </div>
            <span className="mt-3 text-sm font-semibold text-slate-800">Click to upload documents</span>
            <span className="mt-1 text-xs text-slate-500">PDF, JPG, PNG, DOC, DOCX · Maximum 10 MB per file</span>
          </button>

          {documents.length > 0 && (
            <div className="mt-4 space-y-2">
              {documents.map((document) => (
                <div
                  key={document.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                      <FileText size={17} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{document.name}</p>
                      <p className="text-xs text-slate-400">{document.size}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeDocument(document.id)}
                    aria-label={`Remove ${document.name}`}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Section>

        <div className="sticky bottom-3 z-10 flex flex-col-reverse gap-2 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <Link
            to="/admin/hrms/employees/employee-directory"
            className="inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
          >
            Cancel
          </Link>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={saveAndOpenDirectory}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Save & return to directory
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              <Plus size={17} />
              Create employee
            </button>
          </div>
        </div>
      </form>
    </main>
  );
}

export default function AddEmployeePage() {
  return isHrmsApiEnabled ? <HrmsEmployeeApiForm /> : <DemoAddEmployeePage />;
}
