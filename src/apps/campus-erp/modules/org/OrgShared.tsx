import { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/apps/campus-erp/lib/utils";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";

// Helpers shared by the Department and Faculty tabs (Institutional Setup > Faculties, Departments & Rooms).

export const PAGE_SIZE = 10;

export type Status = "Active" | "Inactive";
export type NoticeState = { kind: "ok" | "err"; text: string } | null;

export const fmtDate = (iso: string) =>
  iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export function Notice({ notice }: { notice: NoticeState }) {
  if (!notice) return null;
  return (
    <p
      role={notice.kind === "err" ? "alert" : "status"}
      className={cn("rounded-2xl px-4 py-3 text-sm ring-1", notice.kind === "ok" ? "bg-emerald-50 text-emerald-700 ring-emerald-100" : "bg-amber-50 text-amber-700 ring-amber-100")}
    >
      {notice.text}
    </p>
  );
}

export function StatusToggle({ value, onChange }: { value: Status; onChange: (s: Status) => void }) {
  return (
    <div className="inline-flex rounded-xl bg-ink/5 p-1">
      {(["Active", "Inactive"] as const).map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          className={cn(
            "rounded-lg px-4 py-1.5 text-sm font-medium transition-colors",
            value === s ? (s === "Active" ? "bg-brand text-white shadow-sm" : "bg-ink text-white shadow-sm") : "text-ink/60 hover:text-ink"
          )}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

export const StatusBadge = ({ status }: { status: Status }) => (
  <Badge className={cn("rounded-full font-medium", status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-ink/10 text-ink/60")}>{status}</Badge>
);

// Label / value pair for the read-only "View" dialogs.
export const Detail = ({ l, children }: { l: string; children: ReactNode }) => (
  <div className="space-y-0.5">
    <p className="text-xs font-medium text-ink/50">{l}</p>
    <div className="text-sm">{children}</div>
  </div>
);

// Delete confirmation. When `blocked` is set the delete is refused and the reason is shown instead.
export function ConfirmDelete({ open, title, message, blocked, onConfirm, onCancel }: {
  open: boolean; title: string; message: string; blocked?: string; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{blocked || message}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>{blocked ? "Close" : "Cancel"}</Button>
          {!blocked && <Button variant="destructive" onClick={onConfirm}>Delete</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function Pager({ page, pageCount, total, onPage }: { page: number; pageCount: number; total: number; onPage: (p: number) => void }) {
  if (total === 0) return null;
  const from = (page - 1) * PAGE_SIZE + 1, to = Math.min(page * PAGE_SIZE, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/5 px-4 py-3 text-sm text-ink/60">
      <span>Showing {from}–{to} of {total}</span>
      <div className="flex items-center gap-2">
        <Button size="icon-sm" variant="outline" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft className="size-4" /></Button>
        <span>Page {page} of {pageCount}</span>
        <Button size="icon-sm" variant="outline" aria-label="Next page" disabled={page >= pageCount} onClick={() => onPage(page + 1)}><ChevronRight className="size-4" /></Button>
      </div>
    </div>
  );
}