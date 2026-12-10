import { useId, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { FileImage, FileSpreadsheet, FileText, Upload } from "lucide-react";

type FileUploadProps = {
  accept?: string;
  ariaLabel?: string;
  browseLabel?: string;
  className?: string;
  description?: string;
  disabled?: boolean;
  multiple?: boolean;
  onFilesAccepted?: (files: File[]) => void;
  required?: boolean;
  selectedFiles?: File[];
  title?: string;
  name?: string;
};

const DEFAULT_ACCEPT = ".pdf,.doc,.docx,.xlsx,.csv,.png,.jpg,.jpeg,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,image/png,image/jpeg";
const FILE_ICONS = [FileImage, FileText, FileSpreadsheet];

function matchesAccept(file: File, accept: string): boolean {
  return accept.split(",").some((rawToken) => {
    const token = rawToken.trim().toLowerCase();
    if (!token) return false;
    if (token.startsWith(".")) return file.name.toLowerCase().endsWith(token);
    if (token.endsWith("/*")) return file.type.toLowerCase().startsWith(token.slice(0, -1));
    return file.type.toLowerCase() === token;
  });
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const unitIndex = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** unitIndex).toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

export function FileUpload({
  accept = DEFAULT_ACCEPT,
  ariaLabel = "Upload files",
  browseLabel = "Browse files",
  className = "",
  description = "PDF, DOC/DOCX, XLSX, CSV, PNG, or JPG",
  disabled = false,
  multiple = false,
  onFilesAccepted,
  required = false,
  selectedFiles,
  title = "Click to upload or drop files",
  name,
}: FileUploadProps) {
  const generatedId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [localFiles, setLocalFiles] = useState<File[]>([]);
  const [rejectionMessage, setRejectionMessage] = useState("");
  const files = selectedFiles ?? localFiles;

  function acceptFiles(fileList: FileList | File[]) {
    const incoming = Array.from(fileList);
    const accepted = incoming.filter((file) => matchesAccept(file, accept)).slice(0, multiple ? undefined : 1);
    if (!accepted.length) {
      setRejectionMessage("That file type is not accepted here.");
      return;
    }

    setRejectionMessage(accepted.length === incoming.length ? "" : "Some files were not included because their type is not accepted.");
    if (selectedFiles === undefined) setLocalFiles(accepted);
    onFilesAccepted?.(accepted);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    dragDepth.current = 0;
    setIsDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files;
    if (!dropped.length) return;

    const accepted = Array.from(dropped).filter((file) => matchesAccept(file, accept)).slice(0, multiple ? undefined : 1);
    if (inputRef.current) {
      const transfer = new DataTransfer();
      accepted.forEach((file) => transfer.items.add(file));
      inputRef.current.files = transfer.files;
    }
    acceptFiles(dropped);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    inputRef.current?.click();
  }

  return (
    <div className={`space-y-3 ${className}`}>
      <div
        role="button"
        aria-label={ariaLabel}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        className={`group relative flex min-h-56 cursor-pointer flex-col items-center justify-center gap-5 overflow-hidden rounded-[18px] border border-dashed px-5 py-8 text-center transition-[border-color,background-color,box-shadow] duration-200 motion-reduce:transition-none ${
          disabled
            ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60"
            : isDragging
              ? "border-[#8A1538]/60 bg-[#8A1538]/[0.06] shadow-[inset_0_0_0_1px_rgba(138,21,56,.14)]"
              : "border-slate-300 bg-white hover:border-[#8A1538]/45 hover:bg-[#FDFBFA]"
        }`}
        onClick={() => {
          if (!disabled) inputRef.current?.click();
        }}
        onKeyDown={handleKeyDown}
        onDragEnter={(event) => {
          event.preventDefault();
          if (disabled) return;
          dragDepth.current += 1;
          setIsDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          if (disabled) return;
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (!dragDepth.current) setIsDragging(false);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
      >
        <div className="relative flex h-14 w-36 items-center justify-center" aria-hidden="true">
          {FILE_ICONS.map((Icon, index) => {
            const transforms = ["-translate-x-8 -rotate-[8deg]", "z-10", "translate-x-8 rotate-[8deg]"];
            return (
              <span
                key={index}
                className={`absolute grid size-12 place-items-center rounded-xl border border-slate-200 bg-white text-[#716D78] shadow-sm transition duration-300 ${
                  isDragging ? "scale-110 text-[#8A1538]" : ""
                } ${transforms[index]}`}
              >
                <Icon className="size-5" />
              </span>
            );
          })}
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#1C1A24]">{isDragging ? "Drop to add" : title}</p>
          <p className="text-xs text-[#716D78]">{description}</p>
          {rejectionMessage && <p role="status" className="text-xs text-rose-700">{rejectionMessage}</p>}
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm">
          <Upload className="size-3.5 text-[#8A1538]" aria-hidden="true" />
          {browseLabel}
        </span>
        <input
          ref={inputRef}
          id={generatedId}
          name={name}
          type="file"
          accept={accept}
          multiple={multiple}
          required={required && !(selectedFiles !== undefined && files.length > 0)}
          disabled={disabled}
          aria-label={`${ariaLabel} file input`}
          className="sr-only"
          onClick={(event) => {
            event.stopPropagation();
            if (selectedFiles !== undefined && !name) event.currentTarget.value = "";
          }}
          onChange={(event) => acceptFiles(event.currentTarget.files ?? [])}
        />
      </div>
      {files.length > 0 && (
        <div role="list" className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {files.map((file) => {
            const Icon = file.type.startsWith("image/") ? FileImage : file.type.includes("sheet") || file.type.includes("csv") ? FileSpreadsheet : FileText;
            return (
              <div key={`${file.name}-${file.size}-${file.lastModified}`} role="listitem" className="flex items-center gap-3 border-b border-slate-100 px-3 py-2.5 last:border-b-0">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#8A1538]/[0.06] text-[#8A1538]">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-sm font-medium text-[#1C1A24]">{file.name}</span>
                  <span className="block truncate text-xs text-[#716D78]">{file.type || "Unknown type"} · {formatBytes(file.size)}</span>
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">Ready</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default FileUpload;
