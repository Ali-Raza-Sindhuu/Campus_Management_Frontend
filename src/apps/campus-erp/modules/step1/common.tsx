import { ReactNode } from "react";
import { Label } from "@/apps/campus-erp/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/apps/campus-erp/components/ui/select";

export const Field = ({ l, children }: { l: string; children: ReactNode }) => (
  <div className="space-y-1"><Label>{l}</Label>{children}</div>
);
export const Pick = ({ v, set, opts, off }: { v: string; set: (s: string) => void; opts: string[]; off?: boolean }) => (
  <Select value={v} onValueChange={set} disabled={off}>
    <SelectTrigger><SelectValue /></SelectTrigger>
    <SelectContent>{opts.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
  </Select>
);
