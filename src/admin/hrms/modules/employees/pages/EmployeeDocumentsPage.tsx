import { useMemo, useRef, useState } from "react";
import {
  Check,
  Download,
  Eye,
  FileImage,
  FileText,
  FileUp,
  Filter,
  MoreHorizontal,
  Search,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

type DocumentStatus = "Verified" | "Pending Review" | "Rejected";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50";

type EmployeeDocument = {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  documentName: string;
  category: string;
  uploadedAt: string;
  fileName: string;
  fileSize: string;
  mimeType: string;
  status: DocumentStatus;
  notes: string;
  fileData?: string;
};

const initialDocuments: EmployeeDocument[] = [
  {
    id: "DOC-2001",
    employeeId: "EMP-1001",
    employeeName: "Ayesha Khan",
    employeeCode: "EMP-1001",
    department: "Computer Science",
    documentName: "Appointment Letter",
    category: "Employment",
    uploadedAt: "2025-10-14",
    fileName: "ayesha-appointment-letter.pdf",
    fileSize: "420 KB",
    mimeType: "application/pdf",
    status: "Verified",
    notes: "Signed appointment letter received.",
  },
  {
    id: "DOC-2002",
    employeeId: "EMP-1001",
    employeeName: "Ayesha Khan",
    employeeCode: "EMP-1001",
    department: "Computer Science",
    documentName: "CNIC Copy",
    category: "Identity",
    uploadedAt: "2025-10-14",
    fileName: "ayesha-cnic.pdf",
    fileSize: "310 KB",
    mimeType: "application/pdf",
    status: "Verified",
    notes: "Identity document checked.",
  },
  {
    id: "DOC-2003",
    employeeId: "EMP-1002",
    employeeName: "Hamza Ahmed",
    employeeCode: "EMP-1002",
    department: "Human Resources",
    documentName: "Academic Transcript",
    category: "Academic",
    uploadedAt: "2025-10-18",
    fileName: "hamza-transcript.pdf",
    fileSize: "860 KB",
    mimeType: "application/pdf",
    status: "Pending Review",
    notes: "",
  },
  {
    id: "DOC-2004",
    employeeId: "EMP-1003",
    employeeName: "Fatima Noor",
    employeeCode: "EMP-1003",
    department: "Finance",
    documentName: "Experience Certificate",
    category: "Experience",
    uploadedAt: "2025-10-20",
    fileName: "fatima-experience.pdf",
    fileSize: "540 KB",
    mimeType: "application/pdf",
    status: "Rejected",
    notes: "Document is unclear. Please upload a readable copy.",
  },
  {
    id: "DOC-2005",
    employeeId: "EMP-1004",
    employeeName: "Usman Tariq",
    employeeCode: "EMP-1004",
    department: "Information Technology",
    documentName: "Profile Photograph",
    category: "Identity",
    uploadedAt: "2025-10-22",
    fileName: "usman-profile.jpg",
    fileSize: "190 KB",
    mimeType: "image/jpeg",
    status: "Pending Review",
    notes: "",
  },
  {
    id: "DOC-2006",
    employeeId: "EMP-1005",
    employeeName: "Zainab Malik",
    employeeCode: "EMP-1005",
    department: "Admissions",
    documentName: "Degree Certificate",
    category: "Academic",
    uploadedAt: "2025-10-25",
    fileName: "zainab-degree.pdf",
    fileSize: "720 KB",
    mimeType: "application/pdf",
    status: "Verified",
    notes: "Original sighted by HR.",
  },
];

const categories = ["All Categories", "Identity", "Academic", "Employment", "Experience", "Medical", "Other"];
const statuses = ["All Statuses", "Verified", "Pending Review", "Rejected"];

const statusStyles: Record<DocumentStatus, string> = {
  Verified: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  "Pending Review": "bg-amber-50 text-amber-700 ring-amber-600/20",
  Rejected: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function fileSizeLabel(size: number) {
  return size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(2)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`;
}

export default function EmployeeDocumentsPage() {
  const [documents, setDocuments] = useState<EmployeeDocument[]>(initialDocuments);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [status, setStatus] = useState("All Statuses");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewDocument, setPreviewDocument] = useState<EmployeeDocument | null>(null);
  const [notesDocument, setNotesDocument] = useState<EmployeeDocument | null>(null);
  const [notes, setNotes] = useState("");
  const [uploadEmployee, setUploadEmployee] = useState("EMP-1001");
  const [uploadCategory, setUploadCategory] = useState("Identity");
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredDocuments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return documents.filter((document) => {
      const matchesSearch =
        !query ||
        [
          document.employeeName,
          document.employeeCode,
          document.documentName,
          document.fileName,
          document.department,
        ].some((value) => value.toLowerCase().includes(query));
      const matchesCategory = category === "All Categories" || document.category === category;
      const matchesStatus = status === "All Statuses" || document.status === status;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [documents, search, category, status]);

  const verifiedCount = documents.filter((document) => document.status === "Verified").length;
  const pendingCount = documents.filter((document) => document.status === "Pending Review").length;
  const rejectedCount = documents.filter((document) => document.status === "Rejected").length;

  const toggleSelected = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const toggleAllVisible = () => {
    const visibleIds = filteredDocuments.map((document) => document.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    setSelectedIds((current) =>
      allSelected
        ? current.filter((id) => !visibleIds.includes(id))
        : Array.from(new Set([...current, ...visibleIds])),
    );
  };

  const updateStatus = (id: string, nextStatus: DocumentStatus) => {
    setDocuments((current) =>
      current.map((document) =>
        document.id === id ? { ...document, status: nextStatus } : document,
      ),
    );
    setSelectedIds((current) => current.filter((item) => item !== id));
  };

  const bulkVerify = () => {
    if (selectedIds.length === 0) return;
    setDocuments((current) =>
      current.map((document) =>
        selectedIds.includes(document.id) ? { ...document, status: "Verified" } : document,
      ),
    );
    setSelectedIds([]);
  };

  const removeDocument = (id: string) => {
    setDocuments((current) => current.filter((document) => document.id !== id));
    setSelectedIds((current) => current.filter((item) => item !== id));
    if (previewDocument?.id === id) setPreviewDocument(null);
  };

  const handleUpload = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUploadError("");

    if (!uploadTitle.trim()) {
      setUploadError("Enter a document title.");
      return;
    }

    if (!uploadFile) {
      setUploadError("Choose a file to upload.");
      return;
    }

    const allowed =
      uploadFile.type === "application/pdf" ||
      uploadFile.type.startsWith("image/") ||
      uploadFile.type.includes("word");

    if (!allowed) {
      setUploadError("Only PDF, image, and Word documents are supported.");
      return;
    }

    if (uploadFile.size > 10 * 1024 * 1024) {
      setUploadError("The selected file is larger than 10 MB.");
      return;
    }

    const employeeMap: Record<string, { name: string; department: string }> = {
      "EMP-1001": { name: "Ayesha Khan", department: "Computer Science" },
      "EMP-1002": { name: "Hamza Ahmed", department: "Human Resources" },
      "EMP-1003": { name: "Fatima Noor", department: "Finance" },
      "EMP-1004": { name: "Usman Tariq", department: "Information Technology" },
      "EMP-1005": { name: "Zainab Malik", department: "Admissions" },
    };

    const employee = employeeMap[uploadEmployee] || {
      name: "New Employee",
      department: "Unassigned",
    };

    const reader = new FileReader();
    reader.onload = () => {
      const newDocument: EmployeeDocument = {
        id: `DOC-${Date.now()}`,
        employeeId: uploadEmployee,
        employeeName: employee.name,
        employeeCode: uploadEmployee,
        department: employee.department,
        documentName: uploadTitle.trim(),
        category: uploadCategory,
        uploadedAt: new Date().toISOString().slice(0, 10),
        fileName: uploadFile.name,
        fileSize: fileSizeLabel(uploadFile.size),
        mimeType: uploadFile.type,
        status: "Pending Review",
        notes: "",
        fileData: typeof reader.result === "string" ? reader.result : undefined,
      };

      setDocuments((current) => [newDocument, ...current]);
      setUploadOpen(false);
      setUploadTitle("");
      setUploadFile(null);
      setUploadEmployee("EMP-1001");
      setUploadCategory("Identity");
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.readAsDataURL(uploadFile);
  };

  const downloadDocument = (document: EmployeeDocument) => {
    if (!document.fileData) {
      const content = [
        `Document: ${document.documentName}`,
        `Employee: ${document.employeeName}`,
        `Employee ID: ${document.employeeCode}`,
        `Category: ${document.category}`,
        `Status: ${document.status}`,
        `Original filename: ${document.fileName}`,
        "This is a sample record. The original file is not attached.",
      ].join("\n");
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = window.document.createElement("a");
      anchor.href = url;
      anchor.download = `${document.id}-record.txt`;
      anchor.click();
      URL.revokeObjectURL(url);
      return;
    }

    const anchor = window.document.createElement("a");
    anchor.href = document.fileData;
    anchor.download = document.fileName;
    anchor.click();
  };

  const openNotes = (document: EmployeeDocument) => {
    setNotesDocument(document);
    setNotes(document.notes);
  };

  const saveNotes = () => {
    if (!notesDocument) return;
    setDocuments((current) =>
      current.map((document) =>
        document.id === notesDocument.id ? { ...document, notes } : document,
      ),
    );
    setNotesDocument(null);
  };

  return (
    <main className="min-h-screen space-y-6 bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
            <span>Employee Management</span>
            <span>/</span>
            <span className="font-medium text-slate-700">Employee Documents</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Employee Documents
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Organize, review, and manage employee identity and employment documents.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <FileUp size={17} />
          Upload document
        </button>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Total documents</span>
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600"><FileText size={19} /></div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{documents.length}</p>
          <p className="mt-1 text-xs text-slate-400">Across all employees</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Verified</span>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600"><ShieldCheck size={19} /></div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{verifiedCount}</p>
          <p className="mt-1 text-xs text-emerald-600">Approved records</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Pending review</span>
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600"><Eye size={19} /></div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{pendingCount}</p>
          <p className="mt-1 text-xs text-amber-600">Awaiting HR verification</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Rejected</span>
            <div className="rounded-xl bg-rose-50 p-2.5 text-rose-600"><X size={19} /></div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{rejectedCount}</p>
          <p className="mt-1 text-xs text-rose-600">Requires replacement</p>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="space-y-4 border-b border-slate-100 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">Document register</h2>
              <p className="mt-1 text-sm text-slate-500">
                {filteredDocuments.length} matching document{filteredDocuments.length === 1 ? "" : "s"}
              </p>
            </div>
            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-slate-500">{selectedIds.length} selected</span>
                <button
                  type="button"
                  onClick={bulkVerify}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <Check size={15} />
                  Verify selected
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 md:grid-cols-[minmax(220px,1fr)_190px_180px]">
            <div className="relative">
              <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search employee or document..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
              />
            </div>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400"
            >
              {categories.map((item) => <option key={item}>{item}</option>)}
            </select>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400"
            >
              {statuses.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1050px] text-left">
            <thead className="bg-slate-50/80">
              <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="w-12 px-5 py-3.5">
                  <input
                    type="checkbox"
                    checked={filteredDocuments.length > 0 && filteredDocuments.every((document) => selectedIds.includes(document.id))}
                    onChange={toggleAllVisible}
                    aria-label="Select all visible documents"
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="px-3 py-3.5">Document</th>
                <th className="px-3 py-3.5">Employee</th>
                <th className="px-3 py-3.5">Category</th>
                <th className="px-3 py-3.5">Uploaded</th>
                <th className="px-3 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDocuments.map((document) => (
                <tr key={document.id} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(document.id)}
                      onChange={() => toggleSelected(document.id)}
                      aria-label={`Select ${document.documentName}`}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                  </td>
                  <td className="px-3 py-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                        {document.mimeType.startsWith("image/") ? <FileImage size={18} /> : <FileText size={18} />}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{document.documentName}</p>
                        <p className="mt-0.5 text-xs text-slate-400">{document.fileName} · {document.fileSize}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-4">
                    <p className="text-sm font-medium text-slate-700">{document.employeeName}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{document.employeeCode} · {document.department}</p>
                  </td>
                  <td className="px-3 py-4 text-sm text-slate-600">{document.category}</td>
                  <td className="px-3 py-4 text-sm text-slate-600">{formatDate(document.uploadedAt)}</td>
                  <td className="px-3 py-4">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[document.status]}`}>
                      {document.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <button type="button" onClick={() => setPreviewDocument(document)} aria-label="Preview document" className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"><Eye size={16} /></button>
                      <button type="button" onClick={() => downloadDocument(document)} aria-label="Download document" className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"><Download size={16} /></button>
                      <button type="button" onClick={() => openNotes(document)} aria-label="Edit review notes" className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"><MoreHorizontal size={16} /></button>
                      <button type="button" onClick={() => removeDocument(document.id)} aria-label="Delete document" className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="divide-y divide-slate-100 md:hidden">
          {filteredDocuments.map((document) => (
            <article key={document.id} className="p-4">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(document.id)}
                  onChange={() => toggleSelected(document.id)}
                  aria-label={`Select ${document.documentName}`}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="rounded-lg bg-blue-50 p-2 text-blue-600"><FileText size={17} /></div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">{document.documentName}</p>
                        <p className="truncate text-xs text-slate-400">{document.fileName}</p>
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${statusStyles[document.status]}`}>
                      {document.status}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-slate-700">{document.employeeName}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{document.employeeCode} · {document.category} · {formatDate(document.uploadedAt)}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setPreviewDocument(document)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600">Preview</button>
                    <button type="button" onClick={() => downloadDocument(document)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600">Download</button>
                    <button type="button" onClick={() => openNotes(document)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600">Review notes</button>
                    <button type="button" onClick={() => removeDocument(document.id)} className="rounded-lg border border-rose-100 px-2.5 py-1.5 text-xs font-semibold text-rose-600">Delete</button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        {filteredDocuments.length === 0 && (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><Filter size={21} /></div>
            <h3 className="mt-3 font-semibold text-slate-900">No documents found</h3>
            <p className="mt-1 text-sm text-slate-500">Try another search or adjust your filters.</p>
            <button type="button" onClick={() => { setSearch(""); setCategory("All Categories"); setStatus("All Statuses"); }} className="mt-3 text-sm font-semibold text-blue-600">Clear filters</button>
          </div>
        )}

        <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400 sm:px-5">
          Demo records are held in component state. Uploaded files remain in browser memory only.
        </div>
      </section>

      {uploadOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Upload employee document</h2>
                <p className="mt-1 text-sm text-slate-500">Add a document to the employee record.</p>
              </div>
              <button type="button" onClick={() => setUploadOpen(false)} aria-label="Close upload dialog" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleUpload} className="mt-5 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Employee</span>
                <select value={uploadEmployee} onChange={(event) => setUploadEmployee(event.target.value)} className={inputClass}>
                  <option value="EMP-1001">Ayesha Khan · EMP-1001</option>
                  <option value="EMP-1002">Hamza Ahmed · EMP-1002</option>
                  <option value="EMP-1003">Fatima Noor · EMP-1003</option>
                  <option value="EMP-1004">Usman Tariq · EMP-1004</option>
                  <option value="EMP-1005">Zainab Malik · EMP-1005</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Document title</span>
                <input value={uploadTitle} onChange={(event) => setUploadTitle(event.target.value)} placeholder="e.g. Master's Degree Certificate" className={inputClass} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Category</span>
                <select value={uploadCategory} onChange={(event) => setUploadCategory(event.target.value)} className={inputClass}>
                  {categories.filter((item) => item !== "All Categories").map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <div>
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Select file</span>
                <input ref={fileInputRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx" onChange={(event) => setUploadFile(event.target.files?.[0] || null)} className="block w-full rounded-xl border border-slate-200 p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-blue-700" />
                {uploadFile && <p className="mt-1 text-xs text-slate-500">{uploadFile.name} · {fileSizeLabel(uploadFile.size)}</p>}
              </div>
              {uploadError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{uploadError}</p>}
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setUploadOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><UploadCloud size={16} /> Upload document</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewDocument && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900">Document preview</h2>
                <p className="mt-1 text-sm text-slate-500">{previewDocument.documentName}</p>
              </div>
              <button type="button" onClick={() => setPreviewDocument(null)} aria-label="Close preview" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm"><FileText size={26} /></div>
              <p className="mt-3 break-all text-center text-sm font-semibold text-slate-800">{previewDocument.fileName}</p>
              <p className="mt-1 text-center text-xs text-slate-500">{previewDocument.fileSize} · {previewDocument.category}</p>
              {previewDocument.fileData && previewDocument.mimeType.startsWith("image/") && (
                <img src={previewDocument.fileData} alt={previewDocument.documentName} className="mx-auto mt-4 max-h-64 rounded-lg object-contain" />
              )}
              {previewDocument.fileData && previewDocument.mimeType === "application/pdf" && (
                <p className="mt-4 text-center text-xs text-slate-500">PDF attached. Use Download to open the original file.</p>
              )}
              {!previewDocument.fileData && (
                <p className="mt-4 text-center text-xs text-slate-500">This is a sample record. The original file is not available.</p>
              )}
            </div>
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setPreviewDocument(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Close</button>
              <button type="button" onClick={() => downloadDocument(previewDocument)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><Download size={16} /> Download</button>
            </div>
          </div>
        </div>
      )}

      {notesDocument && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900">Review notes</h2>
                <p className="mt-1 text-sm text-slate-500">{notesDocument.documentName} · {notesDocument.employeeName}</p>
              </div>
              <button type="button" onClick={() => setNotesDocument(null)} aria-label="Close notes" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={4} placeholder="Add verification notes or explain why the document was rejected..." className={`${inputClass} mt-5 resize-y`} />
            <div className="mt-4 flex flex-wrap justify-between gap-2">
              <button type="button" onClick={() => { updateStatus(notesDocument.id, "Rejected"); setNotesDocument(null); }} className="rounded-xl border border-rose-200 px-3.5 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50">Reject</button>
              <div className="flex gap-2">
                <button type="button" onClick={() => setNotesDocument(null)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
                <button type="button" onClick={saveNotes} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Save notes</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
